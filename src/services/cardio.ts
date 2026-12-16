import { db, getSetting, setSetting } from '../lib/db'
import { now, today } from '../lib/dates'
import { CARDIO, cooperVo2, sessionMinutes, type CardioSession } from '../data/cardio'

export interface CardioProgress {
  done: Record<string, string> // session key -> date
  tests: { date: string; meters: number }[]
}
const KEY = 'cardioProgress'
const EMPTY: CardioProgress = { done: {}, tests: [] }

export async function getCardioProgress(): Promise<CardioProgress> {
  const p = await getSetting<CardioProgress>(KEY, EMPTY)
  return { done: { ...(p.done ?? {}) }, tests: [...(p.tests ?? [])] }
}

export function nextSession(p: CardioProgress): CardioSession | undefined {
  return CARDIO.find((s) => !p.done[s.key])
}

/** Sessions already done on a given date (to keep at most one session per day). */
export function doneOn(p: CardioProgress, date: string) {
  return Object.entries(p.done).filter(([, d]) => d === date).map(([k]) => k)
}

/**
 * Finish a session: saves it as a workout (counts for the training quest) and marks it done.
 * A Cooper test needs the distance in meters (500–5000).
 */
export async function completeCardio(key: string, opts: { meters?: number; minutes?: number; date?: string } = {}) {
  const s = CARDIO.find((x) => x.key === key)
  if (!s) throw new Error('حصة غير معروفة')
  const date = opts.date ?? today()
  const p = await getCardioProgress()
  if (p.done[key]) throw new Error('هذه الحصة مسجلة بالفعل')
  if (s.isTest) {
    const m = Number(opts.meters)
    if (!(m >= 500 && m <= 5000)) throw new Error('اكتب المسافة التي قطعتها في 12 دقيقة بالمتر (500–5000)')
    p.tests.push({ date, meters: Math.round(m) })
  }
  const minutes = Math.max(5, Math.round(opts.minutes ?? sessionMinutes(s)))
  await db.transaction('rw', db.workouts, db.settings, async () => {
    await db.workouts.add({
      date,
      title: `كارديو ${s.key}: ${s.title}`,
      minutes,
      exercises: [],
      notes: s.isTest ? `اختبار كوبر: ${opts.meters} م (VO2max تقريبي ${cooperVo2(Number(opts.meters))})` : s.goal,
      createdAt: now().toISOString(),
    })
    p.done[key] = date
    await setSetting(KEY, p)
  })
  return s
}

/** Undo a mistaken mark (keeps the saved workout; the user can delete it from history). */
export async function unmarkCardio(key: string) {
  const p = await getCardioProgress()
  const s = CARDIO.find((x) => x.key === key)
  const date = p.done[key]
  delete p.done[key]
  if (s?.isTest && date) {
    const i = p.tests.findIndex((t) => t.date === date)
    if (i >= 0) p.tests.splice(i, 1)
  }
  await setSetting(KEY, p)
}

export function cardioStats(p: CardioProgress) {
  const doneCount = Object.keys(p.done).length
  const next = nextSession(p)
  const first = p.tests[0]
  const last = p.tests[p.tests.length - 1]
  return {
    doneCount,
    total: CARDIO.length,
    week: next?.week ?? 12,
    next,
    firstTest: first,
    lastTest: last,
    improvement: first && last && last !== first ? last.meters - first.meters : 0,
    vo2: last ? cooperVo2(last.meters) : undefined,
  }
}
