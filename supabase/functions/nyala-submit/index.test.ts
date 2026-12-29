// node --test supabase/functions/nyala-submit/index.test.ts : the whole function against a stand-in database
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

type Handler = (r: Request) => Promise<Response>
let handler: Handler, pending: Promise<unknown>[] = []
const calls: { url: string; body: any }[] = []
let google: (body: any) => Response = () => { throw new Error('reCAPTCHA was asked while it is off') }
let requirePass = true, answer: (body: any) => any = () => ({ result: 'saved', id: 1, status: 'new' })
const env: Record<string, string> = { SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'eyJtest', RESEND_API_KEY: 'k', NYALA_NOTIFY_TO: 'reader@example.com', NYALA_SLACK_WEBHOOK: 'https://hooks.slack.com/services/T/B/x' }
Object.assign(globalThis, {
  Deno: { env: { get: (k: string) => env[k] }, serve: (h: Handler) => { handler = h } },
  EdgeRuntime: { waitUntil: (p: Promise<unknown>) => pending.push(p) },
  fetch: async (url: string, init: any = {}) => {
    const body = init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : init.body ? JSON.parse(init.body) : null
    calls.push({ url, body })
    if (url.includes('siteverify')) return google(body)
    const json = (v: unknown) => new Response(JSON.stringify(v))
    if (url.includes('nyala_guard')) return json([{ require_pass: requirePass }])
    if (url.includes('nyala_save_form')) return json(answer(body))
    if (url.includes('nyala_note_blocked')) return json(false)
    return json({})
  },
})
await import('./index.ts')

const SITE = 'http://localhost:8080'
let ip = 0
const post = (body: unknown, o: { origin?: string; ip?: string } = {}) => handler(new Request('http://f/', {
  method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { origin: o.origin ?? SITE, 'cf-connecting-ip': o.ip ?? `10.0.0.${++ip}` } }))
const form = { form: 'contact', fields: { name: 'A', email: 'a@b.co', message: 'hi' }, source: { utm_source: 'facebook', utm_medium: 'paid_social', utm_campaign: 'launch' } }
const saves = () => calls.filter((c) => c.url.includes('nyala_save_form'))
const agedPass = async () => { // a real pass, issued as if ten seconds ago
  const now = Date.now; Date.now = () => now() - 10_000
  try { return (await (await handler(new Request('http://f/', { headers: { origin: SITE, 'cf-connecting-ip': '10.9.9.9' } }))).json()).pass } finally { Date.now = now }
}
const settle = async () => { while (pending.length) { const p = pending; pending = []; await Promise.all(p) } }

test('without a pass, a thousand forms never reach the save step, and are written down in a few rows', async () => {
  const res = await Promise.all(Array.from({ length: 1000 }, (_, i) => post(form, { ip: `10.1.${i >> 8}.${i & 255}` })))
  assert.ok(res.every((r) => r.status === 400))
  assert.equal(saves().length, 0)
  await settle()
  const noted = calls.filter((c) => c.url.includes('note_blocked'))
  assert.equal(noted.reduce((n, c) => n + c.body.p_counts.pass_missing, 0), 1000)
  assert.ok(noted.length <= 2)
})
test('one connection sending a flood is cut off after 40 requests a minute', async () => {
  const res = await Promise.all(Array.from({ length: 100 }, () => post(form, { ip: '10.2.0.1' })))
  assert.equal(res.filter((r) => r.status === 429).length, 60)
  await settle()
})
test('a real form is saved with its ad, then emailed', async () => {
  calls.length = 0
  const r = await post({ ...form, pass: await agedPass() })
  assert.deepEqual([r.status, await r.json()], [200, { ok: true }])
  const p = saves()[0].body
  assert.equal(p.p_row.channel, 'Paid ad'); assert.equal(p.p_row.source.utm_campaign, 'launch'); assert.match(p.p_pass, /^[0-9a-f]{32}$/)
  await settle()
  const mail = calls.find((c) => c.url.includes('resend'))!.body
  assert.equal(mail.subject, 'New message on TheNyala'); assert.match(mail.text, /https:\/\/thenyala\.com\/admin(?!\.html)/); assert.deepEqual(mail.to, ['reader@example.com'])
  assert.ok(calls.some((c) => c.url.includes('nyala_messages?id=eq.1')))
})
test('held forms are not emailed; the start of a flood is, once', async () => {
  calls.length = 0; answer = () => ({ result: 'saved', id: 2, status: 'held', alert: true })
  assert.equal((await post({ ...form, pass: await agedPass() })).status, 200)
  await settle()
  const mails = calls.filter((c) => c.url.includes('resend'))
  assert.equal(mails.length, 1); assert.match(mails[0].body.subject, /flood/)
})
test('it waits its turn while other forms are being saved', async () => {
  let n = 0; answer = () => ++n < 4 ? { result: 'busy' } : { result: 'saved', id: 3, status: 'new' }
  assert.equal((await post({ ...form, pass: await agedPass() })).status, 200); assert.equal(n, 4); await settle()
})
test('a connection the database refused is not asked about again', async () => {
  answer = () => ({ result: 'refused', reason: 'connection_limit' }); calls.length = 0
  for (let i = 0; i < 3; i++) assert.equal((await post({ ...form, pass: await agedPass() }, { ip: '10.3.0.1' })).status, 429)
  assert.equal(saves().length, 1); await settle()
})
test('other sites, forged passes, the hidden field, huge and broken bodies are turned away', async () => {
  answer = () => ({ result: 'saved', id: 4, status: 'new' }); calls.length = 0
  const pass = await agedPass()
  assert.equal((await post(form, { origin: 'https://evil.example' })).status, 403)
  assert.equal((await post({ ...form, pass: pass.slice(0, -1) + (pass.endsWith('0') ? '1' : '0') })).status, 400)
  assert.equal((await post({ ...form, pass, fields: { ...form.fields, company: 'x' } })).status, 200)
  assert.equal((await post('x'.repeat(300_000))).status, 400)
  assert.equal((await post('{nope')).status, 400)
  assert.equal(saves().length, 0); await settle()
})
test('every field name on the booking page is kept, with its answer', async () => {
  const page = readFileSync(new URL('../../../book.html', import.meta.url), 'utf8')
  const form = page.slice(page.indexOf('id="intake"'), page.indexOf('</form>'))
  const names = new Set([...form.matchAll(/(?:data-)?name="([^"]+)"/g)].map((m) => m[1]).filter((n) => n !== 'company'))
  assert.ok(names.has('question_1') && names.has('chart_areas') && names.has('preferred_date'))
  answer = () => ({ result: 'saved', id: 5, status: 'new' }); calls.length = 0
  const fields = { ...Object.fromEntries([...names].map((n) => [n, `answer to ${n}`])), email: 'a@b.co', pay_reference: ' 5012 883-417 ' }
  assert.equal((await post({ form: 'intake', fields, pass: await agedPass() })).status, 200)
  const row = saves()[0].body.p_row
  assert.equal(row.pay_reference, '5012883417')
  assert.deepEqual(Object.keys(row.answers).sort(), [...names].filter((n) => !['name', 'email', 'reading', 'pay_reference'].includes(n)).sort()); await settle()
})
test('reCAPTCHA: a person goes through, a doubtful form is held and still announced, and trouble on our side holds nobody', async () => {
  env.NYALA_RECAPTCHA_SECRET = ' s3cret '
  const good = { success: true, score: 0.9, action: 'contact', hostname: 'thenyala.com' }, says = (v: unknown, status = 200) => () => new Response(JSON.stringify(v), { status })
  answer = (b) => ({ result: 'saved', id: 9, status: b.p_row.hold ? 'held' : 'new', crowded: false })
  const send = async (captcha: unknown, g: typeof google, crowded = false) => {
    calls.length = 0; google = g
    if (crowded) answer = () => ({ result: 'saved', id: 9, status: 'held', crowded: true })
    const r = await post({ ...form, captcha, pass: await agedPass() }); await settle()
    assert.deepEqual([r.status, await r.json()], [200, { ok: true }], 'the sender is never told')
    return { held: saves()[0].body.p_row.hold === true, mail: calls.find((c) => c.url.includes('resend'))?.body, asked: calls.filter((c) => c.url.includes('siteverify')) }
  }
  try {
    const person = await send('token', says(good))
    assert.equal(person.held, false); assert.equal(person.mail.subject, 'New message on TheNyala')
    assert.deepEqual(person.asked[0].body, { secret: 's3cret', response: 'token' }, 'Google gets the token and nothing about the client')
    assert.equal((await send('token', says({ ...good, score: 0.5 }))).held, false)
    for (const [why, token, g] of [['a low score', 'token', says({ ...good, score: 0.3 })], ['a used or made-up token', 'token', says({ success: false, 'error-codes': ['timeout-or-duplicate'] })],
      ['a token made for the other form', 'token', says({ ...good, action: 'intake' })], ['a token from another site', 'token', says({ ...good, hostname: 'evil.example' })]] as const) {
      const r = await send(token, g); assert.equal(r.held, true, why); assert.match(r.mail.subject, /to check/, why); assert.match(r.mail.text, /Held/, why)
      assert.ok(!r.mail.text.includes('a@b.co') && !r.mail.text.includes('hi\n'), 'no client details')
    }
    for (const none of [undefined, '', 5]) { const r = await send(none, () => { throw new Error('nothing to ask about') }); assert.equal(r.held, true); assert.equal(r.asked.length, 0); assert.ok(r.mail) }
    for (const [why, g] of [['Google is down', () => { throw new TypeError('no connection') }], ['Google answers with an error', says({}, 500)], ['our secret is wrong', says({ success: false, 'error-codes': ['invalid-input-secret'] })]] as const) {
      assert.equal((await send('token', g)).held, false, why)
    }
    assert.equal((await send('token', says({ ...good, score: 0.1 }), true)).mail, undefined, 'in a flood they are not announced one by one')
  } finally { delete env.NYALA_RECAPTCHA_SECRET; google = () => { throw new Error('off') }; answer = () => ({ result: 'saved', id: 1, status: 'new' }) }
})
test('Slack is told that something arrived, and never who or what', async () => {
  answer = () => ({ result: 'saved', id: 6, status: 'new' }); calls.length = 0
  await post({ ...form, fields: { name: 'Marisol Vega', email: 'marisol@example.com', message: 'my private question' }, pass: await agedPass() }); await settle()
  const said = calls.filter((c) => c.url.startsWith('https://hooks.slack.com/')).map((c) => c.body.text)
  assert.equal(said.length, 1); assert.match(said[0], /New message on TheNyala/); assert.doesNotMatch(said[0], /marisol|vega|private/i)
})
test('the email about a booking names the reading, and nothing the client wrote', async () => {
  const fields = { name: 'Marisol Vega', email: 'marisol@example.com', reading: 'Birth Chart Reading', dob: '1990-02-03', birthplace: 'Cebu City', reason: 'my private question', pay_reference: '5012883417' }
  const told = async (extra = {}) => { answer = () => ({ result: 'saved', id: 7, status: 'new' }); calls.length = 0; await post({ form: 'intake', fields: { ...fields, ...extra }, pass: await agedPass() }); await settle(); return calls.find((c) => c.url.includes('resend'))!.body }
  const mail = await told(), all = JSON.stringify(mail)
  assert.equal(mail.subject, 'New booking on TheNyala: Birth Chart Reading'); assert.match(mail.text, /payment reference number to check/); assert.equal(mail.reply_to, undefined)
  assert.doesNotMatch(all, /marisol|vega|1990|cebu|private question|5012883417/i)
  assert.equal((await told({ reading: 'Win money at http://bad.example' })).subject, 'New booking on TheNyala') // only our own reading names are repeated
})
test('with Resend on hold and no Slack address, forms are still saved and nothing is sent anywhere', async () => {
  const { RESEND_API_KEY: k, NYALA_SLACK_WEBHOOK: w } = env; delete env.RESEND_API_KEY; delete env.NYALA_SLACK_WEBHOOK; calls.length = 0
  assert.equal((await post({ ...form, pass: await agedPass() })).status, 200); await settle()
  assert.equal(calls.filter((c) => !c.url.startsWith('http://db')).length, 0); Object.assign(env, { RESEND_API_KEY: k, NYALA_SLACK_WEBHOOK: w })
})
