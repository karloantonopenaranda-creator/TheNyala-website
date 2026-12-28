// node --test supabase/functions/nyala-submit/guard.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { channelOf, checkPass, cleanSource, connectionCode, issuePass, PASS_MAX_MS, Recent, text } from './guard.ts'

const why = async (...a: Parameters<typeof checkPass>) => { const r = await checkPass(...a); return r.ok ? 'ok' : r.why }

test('a pass works from three seconds to two hours after it was issued, and only if this function signed it', async () => {
  const t = 1_800_000_000_000, p = await issuePass('s', t)
  assert.equal(await why('s', p, t + 1000), 'early')
  assert.equal(await why('s', p, t + 5000), 'ok')
  assert.equal(await why('s', p, t + PASS_MAX_MS + 1), 'expired')
  assert.equal(await why('other', p, t + 5000), 'forged')
  const [at, id, sig] = p.split('.')
  assert.equal(await why('s', [(t + 9e6).toString(36), id, sig].join('.'), t + 9e6 + 5000), 'forged', 'its time cannot be moved')
  for (const bad of ['', undefined, null]) assert.equal(await why('s', bad, t), 'missing')
  for (const bad of ['x', 5, {}, 'a'.repeat(9999), `${at}.${id}`]) assert.equal(await why('s', bad, t), 'forged')
})

test('a connection code hides the address, holds across one IPv6 network, and differs between connections', async () => {
  assert.equal(await connectionCode('s', '2001:db8:1:2:aaaa::1'), await connectionCode('s', '2001:db8:1:2:bbbb::9'))
  assert.notEqual(await connectionCode('s', '203.0.113.7'), await connectionCode('s', '203.0.113.8'))
  assert.notEqual(await connectionCode('s', '203.0.113.7'), await connectionCode('t', '203.0.113.7'))
  assert.equal(await connectionCode('s', ''), null)
})

test('the in-memory counter restarts after its window and stays small', () => {
  const r = new Recent(1000, 100)
  assert.deepEqual([r.hit('a', 0), r.hit('a', 10), r.hit('a', 2000)], [1, 2, 1])
  for (let i = 0; i < 5000; i++) r.hit('k' + i, 3000)
  assert.ok((r as unknown as { seen: Map<string, unknown> }).seen.size <= 100)
})

test('text never keeps what the database would refuse', () => {
  assert.equal(text('a\u0000b', 9), 'ab')
  assert.equal(text('ab🌙', 3), 'ab')
  assert.equal(text('ab🌙', 4), 'ab🌙')
  assert.equal(text('  ', 9), null)
})

test('attribution keeps long click ids whole, the first touch, and nothing unexpected', () => {
  const fb = 'IwY2x'.repeat(60)
  const s = cleanSource({ utm_source: 'facebook', fbclid: fb, visits: 3, evil: 'x', first: { utm_campaign: 'launch', evil: 'x' } })
  assert.deepEqual(s, { utm_source: 'facebook', fbclid: fb, visits: '3', first: { utm_campaign: 'launch' } })
  assert.deepEqual(cleanSource('nope'), {})
})

test('channels', () => {
  const cases: [Record<string, string>, string][] = [
    [{ utm_source: 'facebook', utm_medium: 'paid_social', fbclid: 'x' }, 'Paid ad'], [{ gclid: 'x' }, 'Paid ad'], [{ utm_source: 'google', utm_medium: 'CPC' }, 'Paid ad'],
    [{ fbclid: 'x' }, 'Social'], [{ referrer: 'https://l.instagram.com/' }, 'Social'], [{ referrer: 'https://www.google.com.ph/' }, 'Search'],
    [{ referrer: 'https://chatgpt.com/' }, 'AI answer'], [{ utm_medium: 'email', utm_source: 'news' }, 'Email'], [{ utm_source: 'flyer' }, 'Campaign link'],
    [{ referrer: 'https://blog.example/' }, 'Other website'], [{ referrer: 'https://notfacebook.com/' }, 'Other website'], [{ referrer: 'direct' }, 'Direct'], [{}, 'Direct'],
  ]
  for (const [s, want] of cases) assert.equal(channelOf(s), want, JSON.stringify(s))
})
