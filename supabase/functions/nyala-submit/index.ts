import { createClient } from 'npm:@supabase/supabase-js@2.49.4'

/**
 * nyala-submit: receives TheNyala website's two forms (the reading intake on book.html and the message on
 * contact.html), saves each in TheNyala's private tables (public.nyala_intakes / public.nyala_messages) and emails
 * the reader.
 *
 * The website never holds a Supabase key: it only knows this function's address, and the function uses the service
 * key, which never leaves Supabase. Keep it that way: send any new backend need through a function like this one.
 *
 * Deployed with JWT checking off, because the callers are website visitors, not signed-in users. It protects itself:
 * only TheNyala's own pages may call it from a browser (CORS), every field is checked and capped, a hidden "company"
 * field catches simple bots, one connection can send at most RATE_LIMIT forms an hour and the whole site SITE_LIMIT.
 *
 * Secrets (Edge Function secrets in the dashboard):
 *   RESEND_API_KEY      a resend.com API key. Until it is set, forms are saved but no email is sent.
 *   NYALA_NOTIFY_TO     the reader's email address, where notifications go.
 *   NYALA_NOTIFY_FROM   optional sender, e.g. "TheNyala <bookings@your-domain>" once a domain is verified in Resend;
 *                       defaults to Resend's test sender, which can only email the Resend account's own address.
 *   NYALA_ORIGINS       optional extra allowed origins, comma separated (e.g. the site's own domain later).
 *   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEYS  provided by Supabase.
 */

const ORIGINS = new Set([
  'https://karloantonopenaranda-creator.github.io',
  'http://localhost:8080',
  ...(Deno.env.get('NYALA_ORIGINS') ?? '').split(',').map((o) => o.trim()).filter(Boolean),
])
const RATE_LIMIT = 6 // forms per connection per hour, both forms together
const SITE_LIMIT = 60 // forms per hour from everyone together: far above real use, a ceiling for floods

const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? ''
  const cors = corsHeaders(origin)
  if (req.method === 'OPTIONS') return new Response(null, { status: ORIGINS.has(origin) ? 204 : 403, headers: cors })
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405, cors)
  if (!ORIGINS.has(origin)) return reply({ error: 'This form can only be sent from TheNyala website.' }, 403, cors)

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return reply({ error: 'The form could not be read.' }, 400, cors)
  }
  const fields = isObject(body.fields) ? body.fields : {}
  // a field people never see: a bot that fills it gets a polite "sent" and nothing is kept
  if (text(fields.company, 200)) return reply({ ok: true }, 200, cors)

  const form = body.form === 'intake' ? 'intake' : body.form === 'contact' ? 'contact' : null
  if (!form) return reply({ error: 'Unknown form.' }, 400, cors)

  const name = text(fields.name, 200)
  const email = text(fields.email, 320)
  if (!name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return reply({ error: 'A name and a valid email address are needed.' }, 400, cors)
  }
  const source = cleanSource(body.source)
  const clientHash = await hashClient(req)

  // at most RATE_LIMIT forms an hour from one connection, and SITE_LIMIT from everyone together (so a bot that changes
  // address can't flood the tables or the reader's inbox)
  const since = new Date(Date.now() - 3600_000).toISOString()
  const count = (t: string, mine: boolean) => {
    let q = db.from(t).select('id', { count: 'exact', head: true }).gte('created_at', since)
    if (mine) q = q.eq('client_hash', clientHash)
    return q
  }
  const tables = ['nyala_intakes', 'nyala_messages']
  const counts = await Promise.all([...tables.map((t) => count(t, false)), ...(clientHash ? tables.map((t) => count(t, true)) : [])])
  if (counts.some((c) => c.error)) return reply({ error: 'The form could not be saved just now.' }, 500, cors)
  const total = (counts[0].count ?? 0) + (counts[1].count ?? 0), mine = (counts[2]?.count ?? 0) + (counts[3]?.count ?? 0)
  if (mine >= RATE_LIMIT || total >= SITE_LIMIT) {
    return reply({ error: 'Too many forms have been sent just now. Please try again in an hour, or write to us later.' }, 429, cors)
  }

  let table: string, row: Record<string, unknown>
  if (form === 'intake') {
    const reading = text(fields.reading, 80)
    if (!reading) return reply({ error: 'Choose a reading.' }, 400, cors)
    const answers: Record<string, string> = {}
    for (const [k, v] of Object.entries(fields)) {
      if (['name', 'email', 'reading', 'company'].includes(k) || !/^[a-z_]{1,40}$/.test(k)) continue
      const value = text(v, 4000)
      if (value) answers[k] = value
      if (Object.keys(answers).length >= 40) break
    }
    table = 'nyala_intakes'
    row = { reading, name, email, answers, source, client_hash: clientHash }
  } else {
    const message = text(fields.message, 5000)
    if (!message) return reply({ error: 'Write a message.' }, 400, cors)
    table = 'nyala_messages'
    row = { name, email, message, source, client_hash: clientHash }
  }

  const { data: saved, error } = await db.from(table).insert(row).select('id').single()
  if (error || !saved) {
    console.error('save failed', table, error?.code, error?.message) // never the visitor's details
    return reply({ error: 'The form could not be saved just now.' }, 500, cors)
  }

  // the email is a courtesy: a failure is logged, the visitor's form is already safe
  const notified = await notify(form, row).catch((e) => {
    console.error('notify failed', e instanceof Error ? e.message : String(e))
    return false
  })
  if (notified) await db.from(table).update({ notified_at: new Date().toISOString() }).eq('id', saved.id)

  return reply({ ok: true }, 200, cors)
})

async function notify(form: 'intake' | 'contact', row: Record<string, unknown>): Promise<boolean> {
  const key = Deno.env.get('RESEND_API_KEY'), to = Deno.env.get('NYALA_NOTIFY_TO')
  if (!key || !to) return false
  const lines: string[] = []
  if (form === 'intake') {
    lines.push(`Reading: ${row.reading}`, `Name: ${row.name}`, `Email: ${row.email}`, '')
    for (const [k, v] of Object.entries(row.answers as Record<string, string>)) lines.push(`${label(k)}: ${v}`)
  } else {
    lines.push(`Name: ${row.name}`, `Email: ${row.email}`, '', String(row.message))
  }
  const src = row.source as Record<string, string>
  const from = [src.utm_source, src.utm_medium, src.utm_campaign].filter(Boolean).join(' / ')
  lines.push('', '—', `Came from: ${from || src.referrer || 'direct'}`, `First page: ${src.landing_page || '-'}`,
    'Reply to this email to answer them. All bookings and messages are in Supabase: Table Editor, nyala_intakes and nyala_messages.')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('NYALA_NOTIFY_FROM') || 'TheNyala website <onboarding@resend.dev>',
      to: to.split(',').map((t) => t.trim()).filter(Boolean),
      reply_to: row.email,
      subject: form === 'intake' ? `New ${row.reading} intake from ${row.name}` : `New message from ${row.name}`,
      text: lines.join('\n'),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Resend answered ${res.status}`)
  return true
}

const LABELS: Record<string, string> = { // book.html's field names
  pronouns: 'Pronouns', tarot_format: 'Format', dob: 'Date of birth', birthplace: 'Birthplace', birth_time: 'Birth time',
  birth_time_confidence: 'How sure of the birth time', situation: 'Current situation', reason: 'Reason for the reading',
  focus: 'Focus', description: 'Description', question: 'Question', questions: 'Questions',
  chart_areas: 'Chart areas, most important first', tarot_areas: 'Tarot areas, most important first',
  session_areas: 'Session areas, most important first', preferred_date: 'Preferred date', anything_else: 'Anything else',
}
const label = (k: string) => LABELS[k] ?? k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())

function cleanSource(v: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (!isObject(v)) return out
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'landing_page', 'referrer']) {
    const value = text(v[k], 300)
    if (value) out[k] = value
  }
  return out
}

/**
 * A one-way code for the visitor's connection. The gateway passes the visitor's address in cf-connecting-ip (and
 * x-real-ip); x-forwarded-for inside the function is an internal hop, different on every request. An IPv6 address
 * keeps its network half only (the first four groups): the other half changes from request to request on many home
 * connections, which would let anyone past the hourly limit.
 */
async function hashClient(req: Request): Promise<string | null> {
  let ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || '').trim()
  if (!ip) return null
  if (ip.includes(':')) ip = ip.split(':').slice(0, 4).join(':') + '::/64'
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`nyala:${ip}`))
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
}

function text(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim()
  return t ? t.slice(0, max) : null
}
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': ORIGINS.has(origin) ? origin : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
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
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
    const first = Object.values(keys).find((v) => typeof v === 'string')
    return typeof first === 'string' ? first : ''
  } catch {
    return ''
  }
}
