// node --test supabase/functions/nyala-admin/index.test.ts : the whole function on the real migrations, in a throwaway
// database on this computer (needs once: npm i --no-save @electric-sql/pglite)
import test from 'node:test'
import assert from 'node:assert/strict'
import { startLocal } from '../../../tools/nyala-local-db.mjs'
import { codeAt, stepNow } from './login.ts'

const SITE = 'http://localhost:8080', PASSWORD = 'amber kettle orbit moss'
const local = await startLocal({ origins: SITE })
let ip = 0 // each call comes from its own connection unless told otherwise
const ask = async (body: any, o: { session?: string; ip?: string; origin?: string } = {}) => {
  const r = await local.functions['nyala-admin'](new Request('http://f/', { method: 'POST', body: JSON.stringify(body),
    headers: { origin: o.origin ?? SITE, 'cf-connecting-ip': o.ip ?? `10.0.${ip >> 8}.${ip++ & 255}`, ...(o.session ? { 'x-nyala-session': o.session } : {}) } }))
  return { status: r.status, ...(await r.json()) }
}
const one = async (sql: string, params: any[] = []) => (await local.db.query(sql, params)).rows[0] as any
const freshCodes = (email: string) => local.db.query('update public.nyala_admins set totp_last_step = 0 where email = $1', [email])
const clearTries = () => local.db.query('delete from public.nyala_admin_tries')
const secretOf = async (email: string) => (await one('select totp_secret from public.nyala_admins where email = $1', [email])).totp_secret
async function join(email: string, name: string) {
  const setup = (await local.invite(email, name)).split('#setup=')[1]
  const { secret } = await ask({ action: 'setup', setup })
  const done = await ask({ action: 'finish', setup, secret, password: PASSWORD, code: await codeAt(secret, stepNow()) })
  return { setup, secret, session: done.session as string }
}
const login = async (email: string, o: any = {}) => ask({ action: 'login', email, password: o.password ?? PASSWORD, code: o.code ?? await codeAt(await secretOf(email), stepNow()) }, o)

const day = await one(`insert into public.nyala_intakes (reading, name, email, answers) values ('Birth Chart Reading', 'Ines Prado', 'ines@example.com', '{"dob":"1990-04-12"}') returning id`)
await local.db.query(`insert into public.nyala_messages (name, email, message, status) values ('Tomas Reed', 'tomas@example.com', 'Hello', 'held')`)

test('setup: the link works once, asks for a strong password and the right code, then signs in', async () => {
  const setup = (await local.invite('Asst@Example.com ', 'Assistant')).split('#setup=')[1]
  const start = await ask({ action: 'setup', setup })
  assert.deepEqual([start.status, start.email, start.name], [200, 'asst@example.com', 'Assistant'])
  const code = await codeAt(start.secret, stepNow()), base = { action: 'finish', setup, secret: start.secret, code }
  for (const password of ['short', 'aaaaaaaaaaaaaa', 'abababababababab', 'thenyala-forever', 'my asst password']) assert.equal((await ask({ ...base, password })).field, 'password', password)
  assert.equal((await ask({ ...base, password: PASSWORD, code: code === '000000' ? '000001' : '000000' })).field, 'code')
  const done = await ask({ ...base, password: PASSWORD })
  assert.equal(done.status, 200)
  assert.equal((await ask({ action: 'list', status: 'new' }, { session: done.session })).me.name, 'Assistant')
  assert.equal((await ask({ ...base, password: PASSWORD })).status, 410)
  assert.equal((await ask({ action: 'setup', setup })).status, 410)
  const kept = JSON.stringify(await one('select * from public.nyala_admins where email = $1', ['asst@example.com'])) + JSON.stringify(await one('select * from public.nyala_admin_sessions'))
  assert.ok(!kept.includes(PASSWORD) && !kept.includes(done.session) && !kept.includes(setup), 'the password, session and link are not stored')
})
test('a setup link lapses after three days', async () => {
  const setup = (await local.invite('late@example.com', 'Late')).split('#setup=')[1]
  await local.db.query(`update public.nyala_admins set setup_until = now() - interval '1 second' where email = 'late@example.com'`)
  assert.equal((await ask({ action: 'setup', setup })).status, 410)
})
test('sign-in: all three must be right, the answer never says which was not, and a code works once', async () => {
  await clearTries(); await freshCodes('asst@example.com')
  const good = await codeAt(await secretOf('asst@example.com'), stepNow()), bad = good === '123456' ? '123457' : '123456'
  const answers = [await login('asst@example.com', { password: 'wrong password here' }), await login('asst@example.com', { code: bad }), await ask({ action: 'login', email: 'nobody@example.com', password: PASSWORD, code: good })]
  assert.deepEqual(answers.map((a) => a.status), [401, 401, 401]); assert.equal(new Set(answers.map((a: any) => a.error)).size, 1)
  assert.equal((await ask({ action: 'login', email: ' ASST@example.com ', password: PASSWORD, code: good })).status, 200)
  assert.equal((await login('asst@example.com', { code: good })).status, 401, 'the same code again')
})
test('guessing: one connection gets 10 tries; someone with the password gets 10 codes an hour, however many computers they use', async () => {
  await clearTries(); await freshCodes('asst@example.com')
  const many = await Promise.all(Array.from({ length: 25 }, () => ask({ action: 'login', email: 'asst@example.com', password: 'wrong password here', code: '111111' }, { ip: '10.9.0.1' })))
  assert.deepEqual([many.filter((a) => a.status === 401).length, many.filter((a) => a.status === 429).length], [10, 15])
  const spread = await Promise.all(Array.from({ length: 25 }, () => login('asst@example.com', { code: '111111' })))
  assert.ok(spread.filter((a) => a.status !== 429).length <= 10, 'codes checked')
  assert.equal((await login('asst@example.com')).status, 429, 'even the right code waits')
  await clearTries()
})
test('nothing is given without a session, or to another website', async () => {
  for (const body of [{ action: 'list', status: 'new' }, { action: 'item', kind: 'booking', id: day.id }, { action: 'mark', kind: 'booking', id: day.id, status: 'spam' }]) {
    for (const session of [undefined, 'f'.repeat(64), "' or 1=1 --"]) assert.deepEqual(Object.keys(await ask(body, { session })), ['status', 'error'])
  }
  assert.equal((await one('select status from public.nyala_intakes where id = $1', [day.id])).status, 'new')
  const { session } = await join('two@example.com', 'Two')
  assert.equal((await ask({ action: 'list' }, { session, origin: 'https://evil.example' })).status, 403)
})
test('reading, marking, and the held and spam tabs', async () => {
  const { session } = await join('work@example.com', 'Worker'), s = { session }
  const list = await ask({ action: 'list', status: 'new' }, s)
  assert.deepEqual([list.items.map((i: any) => i.name), list.counts, list.more], [['Ines Prado'], { new: 1, held: 1 }, false])
  assert.ok(!JSON.stringify(list.items).includes('@'), 'the list carries no addresses')
  assert.equal((await ask({ action: 'item', kind: 'booking', id: day.id }, s)).item.answers.dob, '1990-04-12')
  assert.equal((await ask({ action: 'item', kind: 'booking', id: 999 }, s)).item, null)
  assert.equal((await ask({ action: 'mark', kind: 'booking', id: day.id, status: 'replied' }, s)).ok, true)
  assert.equal((await ask({ action: 'mark', kind: 'booking', id: day.id, status: 'held' }, s)).ok, false)
  assert.equal((await ask({ action: 'mark', kind: 'booking', id: 999, status: 'done' }, s)).ok, false)
  assert.equal((await ask({ action: 'list', status: 'replied' }, s)).items.length, 1)
  const held = (await ask({ action: 'list', status: 'held' }, s)).items[0]
  assert.equal((await ask({ action: 'item', kind: 'message', id: held.id }, s)).item.message, 'Hello')
})
test('older ones come fifty at a time, none twice and none missed', async () => {
  const { session } = await join('page@example.com', 'Pager')
  await local.db.query(`insert into public.nyala_messages (name, email, message, status, created_at) select 'P' || n, 'p@example.com', 'x', 'done', now() - n * interval '1 minute' from generate_series(1, 120) n`)
  const seen: string[] = []; let before: string | null = null
  for (;;) { const l: any = await ask({ action: 'list', status: 'done', before }, { session }); seen.push(...l.items.map((i: any) => i.name)); if (!l.more) break; before = l.items.at(-1).created_at }
  assert.equal(seen.length, 120); assert.equal(new Set(seen).size, 120)
})
test('a session ends after an hour without use, after 12 hours, and on signing out; the page looking by itself is not use', async () => {
  const { session } = await join('time@example.com', 'Timer'), s = { session }, list = (quiet = false) => ask({ action: 'list', status: 'new', quiet }, s).then((a) => a.status)
  const age = (col: string, by: string) => local.db.query(`update public.nyala_admin_sessions set ${col} = ${col} - interval '${by}' where admin_id = (select id from public.nyala_admins where email = 'time@example.com')`)
  await age('seen_at', '50 minutes'); assert.equal(await list(true), 200); await age('seen_at', '11 minutes'); assert.equal(await list(true), 401)
  const again = await join('time@example.com', 'Timer'); s.session = again.session
  await age('seen_at', '50 minutes'); assert.equal(await list(), 200); await age('seen_at', '50 minutes'); assert.equal(await list(), 200)
  await age('expires_at', '12 hours'); assert.equal(await list(), 401)
  s.session = (await join('time@example.com', 'Timer')).session
  assert.equal((await ask({ action: 'logout' }, s)).ok, true); assert.equal(await list(), 401)
})
test('a new invite shuts out the old phone, password and sessions at once; removing someone does too', async () => {
  const { session } = await join('lost@example.com', 'Lost'); await freshCodes('lost@example.com')
  const old = await secretOf('lost@example.com'), code = await codeAt(old, stepNow())
  await local.invite('lost@example.com', 'Lost')
  assert.equal((await ask({ action: 'list' }, { session })).status, 401)
  assert.equal((await ask({ action: 'login', email: 'lost@example.com', password: PASSWORD, code })).status, 401)
  const back = await join('lost@example.com', 'Lost')
  await local.db.query(`delete from public.nyala_admins where email = 'lost@example.com'`)
  assert.equal((await ask({ action: 'list' }, { session: back.session })).status, 401)
})
test('the project’s public roles reach none of it, and the function cannot invite', async () => {
  for (const role of ['anon', 'authenticated']) {
    for (const t of ['nyala_admins', 'nyala_admin_sessions', 'nyala_admin_tries', 'nyala_intakes', 'nyala_messages', 'nyala_leads']) await assert.rejects(local.as(role, `select * from public.${t}`), /permission denied/, `${role} ${t}`)
  }
  const { rows } = await local.db.query(`select p.oid::regprocedure::text as f, r.rolname as role from pg_proc p cross join pg_roles r where p.pronamespace = 'public'::regnamespace and p.proname like 'nyala%'
    and r.rolname in ('anon', 'authenticated') and has_function_privilege(r.oid, p.oid, 'execute')`)
  assert.deepEqual(rows, [])
  await assert.rejects(local.as('service_role', `select public.nyala_admin_invite('x@example.com', 'X')`), /permission denied/)
})
test('when the database can’t be reached it says so, and does not sign anyone out', async () => {
  const { session } = await join('down@example.com', 'Down'); local.state.down = true
  try { assert.equal((await ask({ action: 'list' }, { session })).status, 503) } finally { local.state.down = false }
  assert.equal((await ask({ action: 'list' }, { session })).status, 200)
})
