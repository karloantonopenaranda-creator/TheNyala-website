/** nyala-submit's rules, free of any Supabase call so they can be tested on their own (guard.test.ts). */

export const PASS_MIN_MS = 3_000 // nobody fills a form in faster than this
export const PASS_MAX_MS = 2 * 3600_000

const bytes = (s: string) => new TextEncoder().encode(s)
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('')

async function sign(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', bytes(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return hex(await crypto.subtle.sign('HMAC', key, bytes(message)))
}

/** A form's pass: when it was issued, a random id, and a signature only this function can make. */
export async function issuePass(secret: string, now = Date.now()): Promise<string> {
  const head = `${now.toString(36)}.${crypto.randomUUID().replaceAll('-', '')}`
  return `${head}.${await sign(secret, `pass:${head}`)}`
}

export type PassCheck = { ok: true; id: string } | { ok: false; why: 'missing' | 'forged' | 'early' | 'expired' }

export async function checkPass(secret: string, pass: unknown, now = Date.now()): Promise<PassCheck> {
  if (pass === undefined || pass === null || pass === '') return { ok: false, why: 'missing' }
  const m = typeof pass === 'string' && pass.length < 200 ? /^([0-9a-z]{6,12})\.([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(pass) : null
  if (!m) return { ok: false, why: 'forged' }
  const good = await sign(secret, `pass:${m[1]}.${m[2]}`)
  let diff = 0
  for (let i = 0; i < 64; i++) diff |= good.charCodeAt(i) ^ m[3].charCodeAt(i)
  if (diff) return { ok: false, why: 'forged' }
  const age = now - parseInt(m[1], 36)
  return age < PASS_MIN_MS ? { ok: false, why: 'early' } : age > PASS_MAX_MS ? { ok: false, why: 'expired' } : { ok: true, id: m[2] }
}

/**
 * A code for the visitor's connection, made with the secret so it can't be turned back into the address by trying
 * every address. IPv6 keeps its network half only: the other half changes often on home connections.
 */
export async function connectionCode(secret: string, ip: string): Promise<string | null> {
  if (!ip) return null
  const net = ip.includes(':') ? ip.split(':').slice(0, 4).join(':') + '::/64' : ip
  return (await sign(secret, `connection:${net}`)).slice(0, 32)
}

/** Counts per key within a window, kept in this instance's memory only: a first, free line before the database. */
export class Recent {
  private seen = new Map<string, { n: number; until: number }>()
  private windowMs: number
  private maxKeys: number
  constructor(windowMs: number, maxKeys = 5000) { this.windowMs = windowMs; this.maxKeys = maxKeys }
  hit(key: string, now = Date.now()): number {
    if (this.seen.size >= this.maxKeys) for (const [k, v] of this.seen) if (v.until <= now || this.seen.size >= this.maxKeys) this.seen.delete(k)
    const e = this.seen.get(key)
    if (!e || e.until <= now) { this.seen.set(key, { n: 1, until: now + this.windowMs }); return 1 }
    return ++e.n
  }
  has(key: string, now = Date.now()): boolean { return (this.seen.get(key)?.until ?? 0) > now }
}

export function text(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  // a null character or half an emoji (cut at max) would make the database refuse the whole form
  const t = v.replaceAll('\u0000', '').trim().slice(0, max).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
  return t || null
}
export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

const TOUCH: Record<string, number> = { // what is kept of a visit, and how much; click ids whole, or they match nothing
  utm_source: 200, utm_medium: 200, utm_campaign: 300, utm_content: 300, utm_term: 300, utm_id: 200,
  fbclid: 1000, gclid: 1000, gbraid: 1000, wbraid: 1000, msclkid: 500, ttclid: 1000, landing_page: 300, referrer: 300, at: 40,
}
export type Touch = Record<string, string>
export type Source = Touch & { first?: Touch }

const touch = (v: unknown): Touch => {
  const out: Touch = {}
  if (isObject(v)) for (const [k, max] of Object.entries(TOUCH)) { const t = text(v[k], max); if (t) out[k] = t }
  return out
}
export function cleanSource(v: unknown): Source {
  const out: Source = touch(v)
  if (!isObject(v)) return out
  for (const k of ['visits', 'credited_from']) { const t = text(typeof v[k] === 'number' ? String(v[k]) : v[k], 20); if (t) out[k] = t }
  const first = touch(v.first)
  if (Object.keys(first).length) out.first = first
  return out
}

/** The plain-words channel. An fbclid alone is not an ad: Facebook adds one to every link, paid or not. */
export function channelOf(s: Touch): string {
  const medium = (s.utm_medium ?? '').toLowerCase()
  if (/^(cpc|ppc|cpm|cpv|ads?|advert.*|display|banner|retargeting|remarketing|paid.*)$/.test(medium)) return 'Paid ad'
  if (s.gclid || s.gbraid || s.wbraid || s.msclkid || s.ttclid) return 'Paid ad'
  if (/^(e-?mail|newsletter)$/.test(medium)) return 'Email'
  if (/social/.test(medium)) return 'Social'
  let host = ''
  try { host = new URL(s.referrer ?? '').hostname.replace(/^www\./, '') } catch { /* 'direct' or none */ }
  const from = (names: string) => new RegExp(`(^|\\.)(${names})$`).test(host)
  if (s.utm_source) return 'Campaign link'
  if (from('chatgpt\\.com|openai\\.com|perplexity\\.ai|gemini\\.google\\.com|copilot\\.microsoft\\.com|claude\\.ai')) return 'AI answer'
  if (s.fbclid || from('facebook\\.com|fb\\.com|messenger\\.com|instagram\\.com|threads\\.net|threads\\.com|tiktok\\.com|t\\.co|x\\.com|twitter\\.com|youtube\\.com|pinterest\\.[a-z.]+|reddit\\.com|linkedin\\.com|lnkd\\.in')) return 'Social'
  if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|yandex|baidu|brave)\.[a-z.]+$/.test(host)) return 'Search'
  return host ? 'Other website' : 'Direct'
}

/** The body as an object, or null when it is too big or not JSON. Stops reading at max bytes. */
export async function readBody(req: Request, max: number): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') ?? 0) > max || !req.body) return null
  const decoder = new TextDecoder()
  let size = 0, json = ''
  try {
    for await (const chunk of req.body) {
      if ((size += chunk.length) > max) return null
      json += decoder.decode(chunk, { stream: true })
    }
    const v = JSON.parse(json + decoder.decode())
    return isObject(v) ? v : null
  } catch {
    return null
  }
}
