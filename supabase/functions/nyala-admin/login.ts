/** nyala-admin's password and code rules, free of any Supabase call so they can be tested on their own (login.test.ts). */

const ROUNDS = 600_000 // PBKDF2 with SHA-256: slow on purpose, so a stolen list of hashes is of little use
const CODE_SECONDS = 30
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

const bytes = (s: string) => new TextEncoder().encode(s)
const hex = (b: Uint8Array) => Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join('')
const unhex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], (x) => parseInt(x, 16))

/** Compares without giving away, by how long it takes, how much of the text matched. */
function same(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export const sha256 = async (s: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(s))))
export const newToken = () => hex(crypto.getRandomValues(new Uint8Array(32)))

async function derive(password: string, salt: Uint8Array, rounds: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', bytes(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: rounds }, key, 256)))
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `pbkdf2-sha256$${ROUNDS}$${hex(salt)}$${await derive(password, salt, ROUNDS)}`
}

/** With no stored password (an unknown address) it does the same work and says no, so the two can't be told apart. */
export async function checkPassword(stored: string | null, password: string): Promise<boolean> {
  const [kind, rounds, salt, hash] = (stored ?? '').split('$')
  const known = kind === 'pbkdf2-sha256' && Number(rounds) > 0 && Boolean(hash)
  const made = await derive(password, known ? unhex(salt) : new Uint8Array(16), known ? Number(rounds) : ROUNDS)
  return known && same(made, hash)
}

/** What is wrong with a new password, in words for the person choosing it, or null. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 12) return 'Use at least 12 characters. Three or four unrelated words work well.'
  if (password.length > 200) return 'Use 200 characters or fewer.'
  const plain = password.toLowerCase()
  if (new Set(plain).size < 6 || /^(.{1,4})\1+$/.test(plain)) return 'That password is too easy to guess. Try three or four unrelated words.'
  if (plain.includes('nyala') || plain.includes(email.split('@')[0].toLowerCase())) return 'Leave out the business’s name and your email address.'
  return null
}

/** A new key for an authenticator app: 160 random bits, as the letters and digits the apps read. */
export function newSecret(): string {
  let bits = 0, n = 0, out = ''
  for (const b of crypto.getRandomValues(new Uint8Array(20))) {
    bits = (bits << 8) | b; n += 8
    while (n >= 5) { n -= 5; out += ALPHABET[(bits >> n) & 31]; bits &= (1 << n) - 1 }
  }
  return out
}
export const isSecret = (s: unknown): s is string => typeof s === 'string' && /^[A-Z2-7]{32}$/.test(s)

function unbase32(s: string): Uint8Array {
  let bits = 0, n = 0
  const out: number[] = []
  for (const c of s) {
    bits = (bits << 5) | ALPHABET.indexOf(c); n += 5
    if (n >= 8) { n -= 8; out.push((bits >> n) & 255); bits &= (1 << n) - 1 }
  }
  return Uint8Array.from(out)
}

/** The 6-digit code for one 30-second step (RFC 6238, as Google Authenticator and the others make it). */
export async function codeAt(secret: string, step: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', unbase32(secret) as BufferSource, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign'])
  const counter = new Uint8Array(8)
  new DataView(counter.buffer).setBigUint64(0, BigInt(step))
  const mac = new DataView(await crypto.subtle.sign('HMAC', key, counter))
  return String((mac.getUint32(mac.getUint8(19) & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}
export const stepNow = (now = Date.now()) => Math.floor(now / 1000 / CODE_SECONDS)

/** The step this code belongs to, or null. One step either side is allowed, for a phone whose clock is a little off. */
export async function matchCode(secret: string, code: string, now = Date.now()): Promise<number | null> {
  const at = stepNow(now)
  let found: number | null = null
  for (const step of [at - 1, at, at + 1]) if (same(await codeAt(secret, step), code)) found = step
  return found
}
