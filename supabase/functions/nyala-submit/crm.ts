import { text } from './guard.ts'

/**
 * nyala-submit's copy of each form to GoHighLevel (GHL), where the reader's assistant works. It is free of any Supabase call,
 * so it can be tested on its own (crm.test.ts).
 *
 * Each form becomes a contact (found by email, or made), a card on a board ("pipeline"), and a note with everything the client
 * wrote, attached to both. A booking's card also has boxes (custom fields) for what the assistant looks for most; this makes
 * them itself. The boards are made by hand in GHL, and found by name:
 *   Bookings: New, Payments, Held, Replied       Messages: New, Held, Replied       (GHL adds Won and Lost to both)
 * GHL's setting "Allow Multiple Opportunities per Contact" should be on, so a client's second booking gets its own card.
 *
 * Secrets: NYALA_GHL_TOKEN, a Private Integration token of TheNyala's own sub-account, with permission to edit contacts, to
 * view and edit opportunities, to edit notes, and to view and edit custom fields; and NYALA_GHL_LOCATION, that sub-account's
 * Location ID. GHL doesn't want the ID sent: it is used to check that the token is TheNyala's before any client's details are.
 */

const API = 'https://services.leadconnectorhq.com'
const VERSION = 'v4'
const SITE = 'https://thenyala.com'

export interface Key { token: string; location: string }
/** One form, as the database has it. crm is how far its copy has come. */
export interface Item {
  kind: 'booking' | 'message'; id: number; name: string; email: string; status: string; channel?: string | null
  reading?: string | null; answers?: Record<string, unknown> | null; pay_code?: string | null; pay_reference?: string | null
  message?: string | null; crm?: Progress | null
}
export interface Progress { at?: string; contact?: string; card?: string; done?: string }

/** GHL said no, or nothing. Its message never holds what was sent. */
export class Trouble extends Error {
  status: number; code: string; existing?: string
  constructor(step: string, status: number, code = '', existing?: string) {
    super(`${step} ${status} ${code}`.trim()); this.status = status; this.code = code; this.existing = existing
  }
}

export const pause = { ms: [1_000, 4_000] } // before the second and the third try
async function call(key: Key, method: string, path: string, body?: unknown, tries = 3): Promise<any> {
  const step = `${method} ${path.split('/')[1]}` // without ids
  for (let i = 0; ; i++) {
    let trouble: Trouble
    try {
      const res = await fetch(API + path, {
        method, headers: { Authorization: `Bearer ${key.token}`, Version: VERSION, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10_000),
      })
      const said = await res.json().catch(() => null)
      if (res.ok && said) return said
      const code = String(said?.code ?? said?.error?.code ?? '')
      trouble = new Trouble(step, res.status, /^[A-Z_]{3,60}$/.test(code) ? code : '', text(said?.meta?.existingId, 60) ?? undefined)
    } catch (e) {
      trouble = new Trouble(step, 0, e instanceof Error ? e.name : 'failed')
    }
    if (i + 1 >= tries || (trouble.status !== 0 && trouble.status !== 429 && trouble.status < 500)) throw trouble
    await new Promise((r) => setTimeout(r, pause.ms[i]))
  }
}

interface Board { id: string; name: string; locationId?: string; stages: { id: string; name: string }[] }
let boards: { of: string; until: number; list: Board[] } | null = null
export const forgetBoards = () => { boards = null; boxed = null }

/** Where a card goes. Looked up first, before anything about the client is sent, so a wrong token never gets any of it. */
async function place(key: Key, kind: Item['kind'], stage: string): Promise<{ pipelineId: string; pipelineStageId: string }> {
  if (!boards || boards.of !== key.token || boards.until < Date.now()) {
    const said = await call(key, 'GET', '/opportunities/pipelines')
    boards = { of: key.token, until: Date.now() + 5 * 60_000, list: Array.isArray(said.pipelines) ? said.pipelines : [] }
  }
  const is = (a: string, b: string) => a?.trim().toLowerCase() === b.toLowerCase()
  if (boards.list.some((b) => b.locationId && b.locationId !== key.location)) { boards = null; throw new Trouble('board', 0, 'WRONG_ACCOUNT') }
  const board = boards.list.find((b) => is(b.name, kind === 'booking' ? 'Bookings' : 'Messages'))
  if (!board?.stages?.length) { boards = null; throw new Trouble('board', 0, 'BOARD_NOT_FOUND') }
  const found = board.stages.find((s) => is(s.name, stage))
  if (!found) console.error('crm: no stage called', stage)
  return { pipelineId: board.id, pipelineStageId: (found ?? board.stages[0]).id }
}

// A card's boxes. GHL knows them by key, so their names can be changed there; one that is deleted there is made again.
const BOXES: Record<string, string> = {
  reading: 'Reading', tarot_format: 'Tarot format', preferred_date: 'Preferred date', dob: 'Date of birth', birth_time: 'Birth time',
  birthplace: 'Birthplace', pay_reference: 'Payment reference',
}
const boxKey = (k: string) => `website_${k}`
let boxed: { of: string; until: number } | null = null
/** Makes the boxes GHL doesn't have yet. A booking must never wait for a box or be lost over one: one try, and trouble is only logged. */
async function makeBoxes(key: Key): Promise<void> {
  if (boxed && boxed.of === key.token && boxed.until > Date.now()) return
  try {
    const said = await call(key, 'GET', '/custom-fields/?objectKey=opportunity&documentType=FIELD&includeStandards=false&limit=1000', undefined, 1)
    const there = new Set((Array.isArray(said.customFields) ? said.customFields : []).map((f: { fieldKey?: string }) => f.fieldKey))
    const missing = Object.keys(BOXES).filter((k) => !there.has(`opportunity.${boxKey(k)}`))
    if (missing.length) {
      const folder = await call(key, 'POST', '/custom-fields/', { objectKey: 'opportunity', documentType: 'FOLDER', name: 'TheNyala booking' }, 1) // or the one there is
      for (const k of missing) {
        const box = { objectKey: 'opportunity', name: BOXES[k], fieldKey: `opportunity.${boxKey(k)}`, dataType: 'TEXT', parentId: folder.id }
        await call(key, 'POST', '/custom-fields/', box, 1).catch((e) => { if (e.status !== 409) throw e }) // 409: made by another form just now
      }
    }
    boxed = { of: key.token, until: Date.now() + 5 * 60_000 }
  } catch (e) { console.error('crm: no boxes', e instanceof Trouble ? e.message : 'failed') }
}
/** What goes in the boxes, as text: a date box could show a birthday a day off, by GHL's time zone. */
function boxesOf(item: Item, blank?: string): { key: string; fieldValue: string }[] {
  if (item.kind !== 'booking') return []
  const given: Record<string, unknown> = { ...item.answers, reading: item.reading, pay_reference: item.pay_reference }
  return Object.keys(BOXES).flatMap((k) => {
    const value = given[k] ? text(pretty(k, String(given[k])), 255) : blank
    return value ? [{ key: boxKey(k), fieldValue: value }] : []
  })
}
/** Makes or changes a card, with its boxes; without them if GHL refuses it so. */
async function saveCard(key: Key, method: 'POST' | 'PUT', path: string, card: Record<string, unknown>, customFields: { key: string; fieldValue: string }[]): Promise<any> {
  if (customFields.length) {
    await makeBoxes(key)
    try { return await call(key, method, path, { ...card, customFields }) } catch (e) {
      if (!(e instanceof Trouble) || (e.status !== 400 && e.status !== 422) || e.code === 'OPPORTUNITY_NO_DUPLICATE') throw e
      console.error('crm: card refused with its boxes', e.message)
    }
  }
  return await call(key, method, path, card)
}

/** Copies a form, writing in p each part that is done, so that a second try goes on from there. Throws Trouble when it can't finish. */
export async function copyToCrm(key: Key, item: Item, p: Progress): Promise<void> {
  const held = item.status === 'held'
  const spot = await place(key, item.kind, held ? 'Held' : item.pay_reference ? 'Payments' : 'New')
  if (!p.contact) {
    // by email alone: anyone can type a client's address in the form, and that mustn't change the client's name in GHL
    const { new: made, contact } = await call(key, 'POST', '/contacts/upsert', { email: item.email })
    if (!contact?.id || contact.locationId !== key.location) throw new Trouble('contact', 0, 'WRONG_ACCOUNT')
    if (made || !(contact.name || contact.firstName || contact.lastName)) {
      await call(key, 'PATCH', `/contacts/${contact.id}`, { name: item.name, source: 'TheNyala website' })
    }
    p.contact = String(contact.id)
  }
  if (!p.card) {
    const format = item.answers?.tarot_format
    const name = text(item.kind === 'booking' ? `${item.name}: ${item.reading}${format ? ` (${format})` : ''}` : item.name, 255)
    try {
      const said = await saveCard(key, 'POST', '/opportunities/', { ...spot, name, status: 'open', contactId: p.contact, source: 'TheNyala website' }, boxesOf(item))
      p.card = String(said.opportunity.id)
    } catch (e) { // one card a client, when GHL's setting is off: the card they have comes back to the front
      if (!(e instanceof Trouble && e.code === 'OPPORTUNITY_NO_DUPLICATE' && e.existing)) throw e
      // every box is filled, so that none keeps an answer from the booking before
      if (!held) await saveCard(key, 'PUT', `/opportunities/${e.existing}`, { ...spot, name, status: 'open' }, boxesOf(item, 'Not in this booking'))
      p.card = e.existing
    }
  }
  await note(key, p, item.kind === 'booking' ? `Website booking: ${item.reading}` : 'Website message', noteOf(item))
}

/** The payment page's "I've paid", for a booking already in GHL. */
export async function paidInCrm(key: Key, p: Progress, reference: string): Promise<void> {
  const spot = await place(key, 'booking', 'Payments')
  await saveCard(key, 'PUT', `/opportunities/${p.card}`, { ...spot, status: 'open' }, [{ key: boxKey('pay_reference'), fieldValue: reference }])
  await note(key, p, 'Payment to check', [part('Payment', toCheck(reference))])
}

const note = (key: Key, p: Progress, title: string, parts: string[]) => call(key, 'POST', '/notes/', {
  title: text(title, 255), body: fit(parts), relations: [{ objectKey: 'contact', recordId: p.contact }, { objectKey: 'opportunity', recordId: p.card }],
})

// GHL reads a note as HTML: what the client typed is written so that it can only ever be text
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const part = (label: string, value: string) => `<p><strong>${safe(label)}</strong><br>${safe(value).replace(/\r?\n/g, '<br>')}</p>`
const CUT = part('There is more', 'This was too long for one note. The rest is in the website’s own records.')
function fit(parts: string[], max = 65_000 - CUT.length): string {
  let body = ''
  for (const p of parts) { if (body.length + p.length > max) return body + CUT; body += p }
  return body
}
const toCheck = (reference: string) => `Reference number: ${reference}\nLook for it in your own bank or e-wallet app. It counts as paid only once you see the money there.`

export const ANSWERS: Record<string, string> = { // book.html's fields in the order a reader needs them, as on the admin page (js/admin.js)
  tarot_format: 'Format', preferred_date: 'Preferred date', pronouns: 'Pronouns', dob: 'Date of birth', birth_time: 'Birth time',
  birth_time_confidence: 'How sure of the birth time', birthplace: 'Birthplace', reason: 'Main reason for booking', situation: 'Current situation',
  question: 'Question', question_1: 'Question 1', question_2: 'Question 2', question_3: 'Question 3', questions: 'Questions',
  chart_areas: 'Chart areas, most important first', tarot_areas: 'Tarot areas, most important first', session_areas: 'Areas, most important first',
  focus: 'Wants to focus on', anything_else: 'Anything else',
}
function pretty(key: string, v: string): string {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00Z`) : null
  if ((key === 'dob' || key === 'preferred_date') && day && !Number.isNaN(day.getTime())) {
    return day.toLocaleDateString('en-GB', { ...(key === 'dob' ? {} : { weekday: 'long' }), day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  }
  const time = key === 'birth_time' && /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v)
  if (time) return `${Number(time[1]) % 12 || 12}:${time[2]} ${Number(time[1]) < 12 ? 'am' : 'pm'} (${v})`
  if (key === 'birth_time_confidence') return `${v} out of 10`
  return key.endsWith('_areas') ? v.split('; ').join('\n') : v
}

/** Everything the client sent, a part for each answer. The name and email are repeated as typed: the contact may be older. */
export function noteOf(item: Item): string[] {
  const given = item.answers ?? {}, order = Object.keys(ANSWERS)
  const keys = [...order.filter((k) => k in given), ...Object.keys(given).filter((k) => !order.includes(k))]
  return [
    ...(item.status === 'held' ? [part('Check this one first', 'The website wasn’t sure that a person sent it. If it is a real client, move the card to New. If it is spam, mark it as Lost.')] : []),
    part('From', `${item.name}\n${item.email}`),
    ...(item.kind === 'booking' ? [part('Reading', String(item.reading)), ...keys.map((k) => part(ANSWERS[k] ?? k.replace(/_/g, ' '), pretty(k, String(given[k]))))] : [part('Message', String(item.message))]),
    ...(item.pay_reference ? [part('Payment', toCheck(item.pay_reference))]
      : item.pay_code ? [part('Payment', `No reference number was given. This booking’s payment page:\n${SITE}/pay.html#${item.pay_code}`)] : []),
    ...(item.channel ? [part('Found us through', item.channel)] : []),
  ]
}
