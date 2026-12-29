import { channelOf, checkPass, cleanSource, connectionCode, isObject, issuePass, readBody, Recent, text } from './guard.ts'

/**
 * nyala-submit: receives TheNyala website's two forms (the reading intake on book.html and the message on
 * contact.html), saves each in TheNyala's private tables (public.nyala_intakes / public.nyala_messages) and tells the
 * reader's side that something arrived, by Slack, by email, or both: whichever has its secrets set. It also answers the
 * payment page (pay.html): what a booking's code is for, and "I've paid" with a receipt's reference number.
 *
 * The website never holds a Supabase key: it only knows this function's address, and the function uses the service
 * key, which never leaves Supabase. Keep it that way: send any new backend need through a function like this one.
 *
 * Deployed with JWT checking off, because the callers are website visitors, not signed-in users. Against floods, from
 * the cheapest check to the dearest, so that a flood is turned away before it reaches the database:
 *   1. a connection sending many requests a minute is refused from this instance's memory;
 *   2. the page's address (Origin) and the hidden "company" field stop careless bots. A script can fake both;
 *   3. a form needs a pass: the page asks for one (GET), it is signed, good from 3 seconds to 2 hours, and works once;
 *   4. nyala_save_form (supabase/migrations) counts and saves in one step, so a thousand forms sent at the same moment
 *      are still counted one by one: past the limits in nyala_guard they are held for the reader to check, then refused.
 * Beside those, Google's reCAPTCHA v3 scores each sender. It is sometimes wrong about people (a VPN, a blocker), so a
 * doubtful form is never refused: it is kept under Held, and announced as one to check.
 * Refused attempts are totalled by hour and reason in nyala_blocked, and one alert goes out when a flood starts.
 *
 * Secrets (Edge Function secrets in the dashboard):
 *   (The notices, by Slack or by email, never hold a client's details: those stay in Supabase and are read on the admin page.)
 *   NYALA_SLACK_WEBHOOK a Slack incoming webhook.
 *   RESEND_API_KEY      a resend.com API key, for sending only and only from mail.thenyala.com. Until it is set, no email is sent.
 *   NYALA_NOTIFY_TO     where the notices go: one address, or several separated by commas.
 *   NYALA_NOTIFY_FROM   the sender, e.g. "TheNyala <bookings@mail.thenyala.com>", the domain verified in Resend;
 *                       defaults to Resend's test sender, which can only email the Resend account's own address.
 *   NYALA_RECAPTCHA_SECRET  the secret half of the reCAPTCHA v3 key in js/site.js. Until it is set, Google is not asked.
 *   NYALA_ORIGINS       optional extra allowed origins, comma separated.
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEYS  provided by Supabase.
 */

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void }

const ORIGINS = new Set([
  'https://thenyala.com',
  'https://karloantonopenaranda-creator.github.io', // the first address; it forwards to the domain
  'http://localhost:8080',
  ...(Deno.env.get('NYALA_ORIGINS') ?? '').split(',').map((o) => o.trim()).filter(Boolean),
])
const MAX_BODY = 200_000
const ADMIN_PAGE = 'https://thenyala.com/admin.html'
const PER_MINUTE = 40 // requests a minute from one connection, before anything else is looked at

const KEY = serviceKey()
const minute = new Recent(60_000)
const refused = new Recent(10 * 60_000) // connections the database refused: not asked about again for ten minutes
const blocked: Record<string, number> = {}
let flushing = false
let settings = { requirePass: false, until: 0 }

const SLOW_DOWN = 'Too many forms have been sent just now. Please try again in an hour.'

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? ''
  const cors = corsHeaders(origin)
  const no = (status: number, error: string, reason?: string, code?: string) => {
    if (reason) note(reason)
    return reply({ error, code }, status, cors)
  }
  if (req.method === 'OPTIONS') return new Response(null, { status: ORIGINS.has(origin) ? 204 : 403, headers: cors })

  // the gateway sets cf-connecting-ip itself; x-forwarded-for can be written by the sender, so it is not used
  const client = await connectionCode(KEY, (req.headers.get('cf-connecting-ip') ?? '').trim())
  if (client && minute.hit(client) > PER_MINUTE) return no(429, SLOW_DOWN, 'too_fast')
  if (!ORIGINS.has(origin)) return no(403, 'This form can only be sent from TheNyala website.', 'wrong_site')
  if (req.method === 'GET') return reply({ pass: await issuePass(KEY) }, 200, { ...cors, 'Cache-Control': 'no-store' })
  if (req.method !== 'POST') return no(405, 'POST only')

  const body = await readBody(req, MAX_BODY)
  if (!body) return no(400, 'The form could not be read.', 'unreadable')
  const fields = isObject(body.fields) ? body.fields : {}
  // a field people never see: a bot that fills it gets a polite "sent" and nothing is kept
  if (text(fields.company, 200)) { note('bot_field'); return reply({ ok: true }, 200, cors) }
  if (body.form === 'payment') return await payment(body, no, (b) => reply(b, 200, { ...cors, 'Cache-Control': 'no-store' }))

  const pass = await checkPass(KEY, body.pass)
  if (!pass.ok && (pass.why !== 'missing' || await passRequired())) {
    return no(400, 'This page has been open a while. Please press send again, or reload the page.', `pass_${pass.why}`, 'pass')
  }
  if (client && refused.has(client)) return no(429, SLOW_DOWN, 'connection_limit')

  const form = body.form === 'intake' ? 'intake' : body.form === 'contact' ? 'contact' : null
  if (!form) return no(400, 'Unknown form.')
  const name = text(fields.name, 200), email = text(fields.email, 320)
  if (!name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return no(400, 'A name and a valid email address are needed.')
  const source = cleanSource(body.source)
  const row: Record<string, unknown> = { name, email, source, channel: channelOf(source) }
  if (form === 'intake') {
    row.reading = text(fields.reading, 80)
    if (!row.reading) return no(400, 'Choose a reading.')
    const answers: Record<string, string> = {}
    for (const [k, v] of Object.entries(fields)) {
      if (['name', 'email', 'reading', 'company', 'pay_reference'].includes(k) || !/^[a-z][a-z0-9_]{0,39}$/.test(k)) continue
      const value = text(v, 4000)
      if (value) answers[k] = value
      if (Object.keys(answers).length >= 40) break
    }
    row.answers = answers
    const paid = text(fields.pay_reference, 100) // paid before sending: the assistant checks it on the admin page
    if (paid) {
      row.pay_reference = receiptNumber(paid)
      if (!row.pay_reference) return no(400, BAD_REFERENCE)
    }
  } else {
    row.message = text(fields.message, 5000)
    if (!row.message) return no(400, 'Write a message.')
  }

  const doubtful = !await looksHuman(body.captcha, form)
  if (doubtful) row.hold = true
  const saved = await save(form, row, client, pass.ok ? pass.id : null)
  if (!saved) return no(503, 'The form could not be saved just now.', undefined, 'busy') // the page tries again by itself
  if (saved.alert) EdgeRuntime.waitUntil(alertReader())
  if (saved.result === 'refused') { // already counted in nyala_blocked
    if (client && saved.reason === 'connection_limit') refused.hit(client)
    return no(429, SLOW_DOWN)
  }
  // the notices go after the answer: the visitor's form is already safe, and a failure is only logged
  if (saved.result === 'saved' && (saved.status === 'new' || (doubtful && saved.crowded === false))) EdgeRuntime.waitUntil(notify(form, row, saved.id, doubtful))
  return reply({ ok: true, ...(saved.code ? { code: saved.code } : {}) }, 200, cors) // the code opens the booking's payment page
})

interface Saved { result: 'saved' | 'duplicate' | 'refused' | 'busy'; id: number; status?: string; reason?: string; alert?: boolean; code?: string | null; crowded?: boolean }

const BAD_REFERENCE = 'Type the reference number from your receipt. It has only letters and numbers.'
/** A receipt's reference number as it is kept, in capitals without spaces or dashes; null when it can't be one. */
const receiptNumber = (v: unknown): string | null => /^[A-Z0-9]{4,40}$/.exec(String(v).toUpperCase().replace(/[\s-]/g, ''))?.[0] ?? null

/** The payment page. It needs no pass: a code only ever shows its reading and whether that is paid, and changes only that booking. */
async function payment(body: Record<string, unknown>, no: (status: number, error: string, reason?: string) => Response, yes: (body: unknown) => Response) {
  const code = String(body.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const given = body.reference === undefined ? null : receiptNumber(body.reference)
  if (body.reference !== undefined && !given) return no(400, BAD_REFERENCE)
  const NO_BOOKING = 'This payment link doesn’t match a booking. Open the link again from where you got it.'
  if (!/^[2-9A-HJ-NP-Z]{8}$/.test(code)) return no(404, NO_BOOKING)
  const said = await rpc<{ found: boolean; reading: string; format: string | null; state: string; first: boolean }>('nyala_pay', { p_code: code, p_reference: given })
  if (!said) return no(503, 'The payment page can’t reach your booking just now. Please try again in a minute.')
  if (!said.found) return no(404, NO_BOOKING, 'pay_code')
  if (said.first) {
    EdgeRuntime.waitUntil(Promise.all([
      slack(`A client says they’ve paid for a reading. <${ADMIN_PAGE}|Open the admin page> and check it under Payments.`),
      mail('A payment to check on TheNyala', ['A client says they’ve paid for a reading. Check it under Payments on the admin page:', ADMIN_PAGE]),
    ]))
  }
  return yes({ ok: true, reading: said.reading, format: said.format, state: said.state })
}

const PERSON = 0.5 // reCAPTCHA's own suggestion; its scores run from 0, a bot, to 1, a person

/** Whether Google's reCAPTCHA takes the sender for a person. Yes, too, while it is off or the trouble is ours or Google's: the other checks still stand. */
async function looksHuman(token: unknown, form: string): Promise<boolean> {
  const secret = Deno.env.get('NYALA_RECAPTCHA_SECRET')?.trim()
  if (!secret) return true
  const response = text(token, 8000)
  if (!response) return false
  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response }), signal: AbortSignal.timeout(6_000) })
    const said = await res.json(), wrong: string[] = said['error-codes'] ?? []
    if (!res.ok || wrong.some((w) => /secret|bad-request/.test(w))) { console.error('recaptcha failed', res.status, wrong.join()); return true }
    const ours = [...ORIGINS].some((o) => new URL(o).hostname === said.hostname)
    const person = said.success === true && ours && said.action === form && said.score >= PERSON
    if (!person) console.info('recaptcha: held', form, said.score, wrong.join())
    return person
  } catch (e) {
    console.error('recaptcha failed', e instanceof Error ? e.name : 'failed')
    return true
  }
}

/** Saves through nyala_save_form, trying again for up to about 4 seconds while other forms are being saved. */
async function save(form: string, row: Record<string, unknown>, client: string | null, pass: string | null): Promise<Saved | null> {
  for (let i = 0; i < 12; i++) {
    const answer = await rpc<Saved>('nyala_save_form', { p_form: form, p_row: row, p_client: client, p_pass: pass })
    if (!answer) return null
    if (answer.result !== 'busy') return answer
    await new Promise((r) => setTimeout(r, 40 + Math.random() * 90 * (i + 1)))
  }
  note('busy')
  return null
}

/** nyala_guard.require_pass, asked for at most twice a minute; if it can't be read, a pass is required. */
async function passRequired(): Promise<boolean> {
  if (settings.until > Date.now()) return settings.requirePass
  const res = await db('nyala_guard?select=require_pass').catch(() => null)
  const rows = res?.ok ? await res.json() : null
  settings = { requirePass: rows?.[0]?.require_pass ?? true, until: Date.now() + 30_000 }
  return settings.requirePass
}

/** Totals refused attempts in memory and writes them together every few seconds, so a flood costs a handful of writes. */
function note(reason: string) {
  blocked[reason] = (blocked[reason] ?? 0) + 1
  if (flushing) return
  flushing = true
  EdgeRuntime.waitUntil((async () => {
    await new Promise((r) => setTimeout(r, 3000))
    flushing = false
    const counts = { ...blocked }
    for (const k of Object.keys(blocked)) delete blocked[k]
    if (await rpc<boolean>('nyala_note_blocked', { p_counts: counts })) await alertReader()
  })())
}

/** Says that something arrived, and nothing about the client: what they wrote is read on the admin page. */
async function notify(form: 'intake' | 'contact', row: Record<string, unknown>, id: number, doubtful = false) {
  const what = form === 'intake' ? 'booking' : 'message', check = doubtful ? ' to check' : ''
  const reading = READINGS.find((r) => r === row.reading) // the sender can type anything here, so only our own names are repeated
  const sent = await Promise.all([
    slack(`New ${what}${check} on TheNyala. <${ADMIN_PAGE}|Open the admin page> to read it${doubtful ? ', under Held' : ''}.`),
    mail(`New ${what}${check} on TheNyala${reading ? `: ${reading}` : ''}`, [
      `A new ${what} has arrived${reading ? ` for a ${reading}` : ''}.${row.pay_reference ? ' The client gave a payment reference number to check.' : ''}`,
      ...(doubtful ? ['', 'The website wasn’t sure that a person sent it, so it is under Held. If it is a real client, press “It’s a real client” there.'] : []),
      '', 'Read it and reply on the admin page:', ADMIN_PAGE, '', 'To keep clients’ details private, they are not in this email. Please don’t reply to it.',
    ]),
  ])
  if (sent.includes(true)) {
    await db(`${form === 'intake' ? 'nyala_intakes' : 'nyala_messages'}?id=eq.${id}`, 'PATCH', { notified_at: new Date().toISOString() })
      .catch(() => console.error('notified_at not saved'))
  }
}

function alertReader() {
  const what = 'Far more forms than usual are being sent to the website, which is what a bot attack looks like. The site is blocking it; nothing is needed from you right now.'
  const then = 'While it lasts, forms that look genuine are kept under Held and not announced one by one. Please look through them on the admin page once it is over, in case a real client is among them.'
  return Promise.all([
    slack(`${what}\n${then} <${ADMIN_PAGE}|Open the admin page>`),
    mail('TheNyala website: a flood of forms is being blocked', [what, '', then, ADMIN_PAGE, '', 'This alert comes at most once every 6 hours.']),
  ])
}

async function slack(message: string): Promise<boolean> {
  const url = Deno.env.get('NYALA_SLACK_WEBHOOK')?.trim()
  if (!url) return false
  if (!url.startsWith('https://hooks.slack.com/')) { console.error('NYALA_SLACK_WEBHOOK is not a Slack webhook'); return false }
  try {
    const res = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: message }), signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) console.error('slack failed', res.status)
    return res.ok
  } catch (e) {
    console.error('slack failed', e instanceof Error ? e.name : 'failed') // never the address: it is a secret
    return false
  }
}

async function mail(subject: string, lines: string[]): Promise<boolean> {
  const key = Deno.env.get('RESEND_API_KEY'), to = Deno.env.get('NYALA_NOTIFY_TO')
  if (!key || !to) return false
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('NYALA_NOTIFY_FROM') || 'TheNyala website <onboarding@resend.dev>',
        to: to.split(',').map((t) => t.trim()).filter(Boolean),
        subject: subject.replace(/\s+/g, ' ').slice(0, 200),
        text: lines.join('\n'),
      }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) console.error('email failed', res.status)
    return res.ok
  } catch (e) {
    console.error('email failed', e instanceof Error ? e.message : String(e))
    return false
  }
}

const READINGS = ['Digital Tarot Reading', 'Birth Chart Reading', 'Birth Chart + Tarot Reading'] // book.html's three

function db(path: string, method = 'GET', body?: unknown): Promise<Response> {
  return fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/${path}`, {
    method,
    headers: { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  })
}
async function rpc<T>(fn: string, args: unknown): Promise<T | null> {
  try {
    const res = await db(`rpc/${fn}`, 'POST', args)
    if (res.ok) return await res.json()
    console.error(fn, res.status, (await res.json().catch(() => ({}))).code) // never the visitor's details
  } catch (e) {
    console.error(fn, e instanceof Error ? e.name : 'failed')
  }
  return null
}

function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': ORIGINS.has(origin) ? origin : 'null',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}
function reply(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
}

/** The legacy service-role key, or the first of the newer secret keys. */
function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  const first = Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')).find((v) => typeof v === 'string')
  if (typeof first !== 'string') throw new Error('No service key') // never sign passes with an empty key
  return first
}
