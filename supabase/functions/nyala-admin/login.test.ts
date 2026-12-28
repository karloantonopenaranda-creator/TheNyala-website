// node --test supabase/functions/nyala-admin/login.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { checkPassword, codeAt, hashPassword, isSecret, matchCode, newSecret, stepNow } from './login.ts'

test('codes match the published examples for authenticator apps (RFC 6238, SHA-1)', async () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ' // "12345678901234567890"
  for (const [seconds, code] of [[59, '287082'], [1111111109, '081804'], [1111111111, '050471'], [1234567890, '005924'], [2000000000, '279037'], [20000000000, '353130']] as const) {
    assert.equal(await codeAt(secret, stepNow(seconds * 1000)), code)
  }
})
test('a code is good for its own half minute and one either side, no more', async () => {
  const secret = newSecret(), now = 1_800_000_015_000, code = await codeAt(secret, stepNow(now))
  assert.equal(await matchCode(secret, code, now), stepNow(now))
  assert.equal(await matchCode(secret, code, now + 30_000), stepNow(now))
  assert.equal(await matchCode(secret, code, now + 90_000), null)
})
test('keys are 32 letters and digits, and never the same twice', () => {
  const made = new Set(Array.from({ length: 200 }, newSecret))
  assert.equal(made.size, 200); assert.ok([...made].every(isSecret))
})
test('passwords: salted, slow, and the same however the keyboard writes an accent', async () => {
  const a = await hashPassword('caf\u00e9 orbit moss'), b = await hashPassword('caf\u00e9 orbit moss')
  assert.notEqual(a, b); assert.match(a, /^pbkdf2-sha256\$600000\$/)
  assert.ok(await checkPassword(a, 'cafe\u0301 orbit moss')); assert.ok(!await checkPassword(a, 'cafe orbit moss'))
  assert.ok(!await checkPassword(null, 'anything')); assert.ok(!await checkPassword('', ''))
})
