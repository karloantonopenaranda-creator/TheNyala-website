import { connectionCode, isObject, readBody, Recent, text } from '../nyala-submit/guard.ts'
import { checkPassword, hashPassword, isSecret, matchCode, newSecret, newToken, passwordProblem, sha256 } from './login.ts'

/**
 * nyala-admin: what TheNyala's admin page (admin.html) talks to. It signs people in and hands them the bookings and
 * messages that nyala-submit saved.
 *
 * The accounts are TheNyala's own (public.nyala_admins), not Supabase Auth users, so they open nothing but this page. The
 * page holds no key and no client details: it sends its session's code, and the database checks that session again before it
 * gives anything back (supabase/migrations, nyala_admin). Deployed with JWT checking off, because the sign-in is its own.
 *
 * Signing in takes the email, a password and a 6-digit code from an authenticator app, all at once, so a wrong answer never
 * says which part was wrong. Tries are limited per connection and per account; the codes, which are short, much more tightly,
 * and only someone who already has the password can use those up. A session ends after 12 hours, or an hour without use.
 *
 * People are added by the owner in the SQL editor: select public.nyala_admin_invite('their@email', 'Their name');
 *
 * Secrets: NYALA_ORIGINS, the optional extra allowed origins, as in nyala-submit. The others are provided by Supabase.
 */

const ORIGINS = new Set([
  'https://thenyala.com',
  'https://karloantonopenaranda-creator.github.io', // the first address; it forwards to the domain
  ...(Deno.env.get('NYALA_ORIGINS') ?? '').split(',').map((o) => o.trim()).filter(Boolean),
])
const KEY = serviceKey()
const minute = new Recent(60_000)
const PER_MINUTE = 120

const WRONG = 'That email, password or code didn’t match. Check all three and try again with a new code.'
const WAIT = 'Too many tries. Please wait 15 minutes, then try again.'
const DOWN = 'The admin page can’t reach the bookings just now. Please try again in a minute.'
const OLD_LINK = 'This setup link has been used or is more than three days old. Ask for a new one.'

class Down extends Error {}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? ''
  const headers = {
    'Access-Control-Allow-Origin': ORIGINS.has(origin) ? origin : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, x-nyala-session',
    'Access-Control-Max-Age': '86400',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  }
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } })
  if (req.method === 'OPTIONS') return new Response(null, { status: ORIGINS.has(origin) ? 204 : 403, headers })

  const client = await connectionCode(KEY, (req.headers.get('cf-connecting-ip') ?? '').trim()) ?? 'unknown'
  if (minute.hit(client) > PER_MINUTE) return reply(429, { error: 'Too many requests. Please wait a minute.' })
  if (!ORIGINS.has(origin)) return reply(403, { error: 'This can only be used from TheNyala’s admin page.' })
  if (req.method !== 'POST') return reply(405, { error: 'POST only' })
  const body = await readBody(req, 10_000)
  if (!body) return reply(400, { error: 'That could not be read.' })

  try {
    if (body.action === 'login') return reply(...await login(body, client))
    if (body.action === 'setup') return reply(...await setup(body, client))
    if (body.action === 'finish') return reply(...await finish(body, client))

    const session = req.headers.get('x-nyala-session') ?? ''
    const answer = /^[0-9a-f]{64}$/.test(session) ? await signedIn(body, await sha256(session)) : null
    return answer ? reply(200, answer) : reply(401, { error: 'You’ve been signed out. Please sign in again.' })
  } catch (e) {
    if (!(e instanceof Down)) console.error('nyala-admin', e instanceof Error ? e.name : 'failed') // never what was sent
    return reply(503, { error: DOWN })
  }
})

type Answer = [number, Record<string, unknown>]

async function login(body: Record<string, unknown>, client: string): Promise<Answer> {
  const email = (text(body.email, 320) ?? '').toLowerCase(), password = typeof body.password === 'string' ? body.password.slice(0, 200) : ''
  const code = String(body.code ?? '').replace(/\s/g, '')
  if (!email || !password || !/^\d{6}$/.test(code)) return [400, { error: 'Fill in your email, your password and the 6-digit code.' }]
  if (!await rpc('nyala_admin_try', { p_tries: { [`c:${client}`]: [10, 15], [`a:${(await sha256(email)).slice(0, 32)}`]: [200, 60] } })) return [429, { error: WAIT }]

  const admin = await rpc<{ id: number; name: string; password_hash: string; totp_secret: string }>('nyala_admin_find', { p_email: email })
  if (!await checkPassword(admin?.password_hash ?? null, password) || !admin) return [401, { error: WRONG }]
  if (!await rpc('nyala_admin_try', { p_tries: { [`t:${admin.id}`]: [10, 60] } })) return [429, { error: 'Too many tries. Please wait an hour, then try again.' }]
  const step = await matchCode(admin.totp_secret, code)
  if (step === null) return [401, { error: WRONG }]
  const token = newToken()
  if (!await rpc('nyala_admin_open', { p_admin: admin.id, p_step: step, p_token: await sha256(token) })) {
    return [401, { error: 'That code has already been used. Wait for your app to show the next one.' }]
  }
  return [200, { session: token, name: admin.name }]
}

/** The setup link, opened: whose it is, and a new key for their authenticator app. Nothing is saved until finish. */
async function setup(body: Record<string, unknown>, client: string): Promise<Answer> {
  if (!await rpc('nyala_admin_try', { p_tries: { [`s:${client}`]: [30, 60] } })) return [429, { error: WAIT }]
  const link = String(body.setup ?? '')
  const who = /^[0-9a-f]{64}$/.test(link) ? await rpc('nyala_admin_setup', { p_setup: await sha256(link) }) : null
  return isObject(who) ? [200, { ...who, secret: newSecret() }] : [410, { error: OLD_LINK }]
}

async function finish(body: Record<string, unknown>, client: string): Promise<Answer> {
  if (!await rpc('nyala_admin_try', { p_tries: { [`s:${client}`]: [30, 60] } })) return [429, { error: WAIT }]
  const link = String(body.setup ?? ''), password = typeof body.password === 'string' ? body.password : ''
  const hashed = await sha256(link)
  const who = /^[0-9a-f]{64}$/.test(link) ? await rpc<{ email: string; name: string }>('nyala_admin_setup', { p_setup: hashed }) : null
  if (!who || !isSecret(body.secret)) return [410, { error: OLD_LINK }]
  const problem = passwordProblem(password, who.email)
  if (problem) return [400, { error: problem, field: 'password' }]
  const step = await matchCode(body.secret, String(body.code ?? '').replace(/\s/g, ''))
  if (step === null) return [400, { error: 'That code didn’t match. Type the one your app is showing now.', field: 'code' }]
  const token = newToken()
  const done = await rpc('nyala_admin_setup_finish', {
    p_setup: hashed, p_password: await hashPassword(password), p_totp: body.secret, p_step: step, p_token: await sha256(token),
  })
  return done ? [200, { session: token, name: who.name }] : [410, { error: OLD_LINK }]
}

/** Everything that needs a session. Null when there is none: the database decides, not this function. */
async function signedIn(body: Record<string, unknown>, session: string): Promise<unknown> {
  const kind = body.kind === 'booking' ? 'booking' : 'message', id = Number.isSafeInteger(body.id) ? body.id : 0
  switch (body.action) {
    case 'list': {
      const status = ['new', 'payments', 'replied', 'done', 'held', 'spam'].includes(String(body.status)) ? body.status : 'new'
      const before = typeof body.before === 'string' && !Number.isNaN(Date.parse(body.before)) ? body.before : null
      const only = body.kind === 'booking' || body.kind === 'message' ? body.kind : null // null: both together
      return await rpc('nyala_admin_list', { p_token: session, p_status: status, p_before: before, p_quiet: body.quiet === true, p_kind: only })
    }
    case 'item': return await rpc('nyala_admin_item', { p_token: session, p_kind: kind, p_id: id })
    case 'mark': return await rpc('nyala_admin_mark', { p_token: session, p_kind: kind, p_id: id, p_status: String(body.status) })
    // the assistant has looked for the payment in the business's own bank or e-wallet app, and says what they found
    case 'pay': return await rpc('nyala_admin_pay', { p_token: session, p_id: id, p_state: String(body.state) })
    case 'logout': await rpc('nyala_admin_close', { p_token: session }); return { ok: true }
  }
  return null
}

/** Calls one of the nyala_admin_* database functions. Throws Down when the database can't answer, so that is never taken for a "no". */
async function rpc<T = unknown>(fn: string, args: unknown): Promise<T | null> {
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: KEY, ...(KEY.startsWith('eyJ') ? { Authorization: `Bearer ${KEY}` } : {}), 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(10_000),
  }).catch((e) => { console.error(fn, e instanceof Error ? e.name : 'failed'); throw new Down() })
  if (!res.ok) { console.error(fn, res.status, (await res.json().catch(() => ({}))).code); throw new Down() }
  const said = await res.text()
  return said ? JSON.parse(said) : null
}

/** The legacy service-role key, or the first of the newer secret keys. */
function serviceKey(): string {
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (legacy) return legacy
  const first = Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')).find((v) => typeof v === 'string')
  if (typeof first !== 'string') throw new Error('No service key')
  return first
}
