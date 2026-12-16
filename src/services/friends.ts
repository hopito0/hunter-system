import { db } from '../lib/db'
import { addDays, now, today } from '../lib/dates'
import { computeStats } from './stats'
import type { FriendCard } from '../types'

const PREFIX = 'HUNTER1:'
const b64e = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)))
const b64d = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))

/** A shareable snapshot (no personal data beyond name and game stats). */
export async function myCard(): Promise<Omit<FriendCard, 'importedAt'>> {
  const s = await computeStats()
  const p = await db.profile.get('me')
  const from = addDays(today(), -6)
  const weekXp = (await db.xpEvents.where('date').aboveOrEqual(from).toArray()).reduce((a, e) => a + e.amount, 0)
  return { id: 'me', name: p?.name ?? 'Hunter', level: s.level.level, rank: s.rank, xp: s.totalXp, weekXp, bestStreak: s.bestStreak, generatedAt: now().toISOString() }
}
export async function myCode() {
  return PREFIX + b64e(JSON.stringify(await myCard()))
}
export async function importCode(code: string) {
  const c = code.trim()
  if (!c.startsWith(PREFIX)) throw new Error('رمز غير صالح')
  let data: FriendCard
  try {
    data = JSON.parse(b64d(c.slice(PREFIX.length)))
  } catch {
    throw new Error('رمز تالف')
  }
  const ok = typeof data.name === 'string' && [data.level, data.xp, data.weekXp, data.bestStreak].every((n) => Number.isFinite(n) && n >= 0) && typeof data.rank === 'string'
  if (!ok) throw new Error('رمز تالف')
  const id = 'f-' + data.name.slice(0, 40)
  await db.friends.put({ ...data, id, name: data.name.slice(0, 40), importedAt: now().toISOString() })
  return data.name
}
