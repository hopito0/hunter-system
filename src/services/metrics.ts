// Read-only queries over logged data. Used by quest verification, bosses, achievements and reports.
import { db } from '../lib/db'
import { addDays, diffDays, range, today } from '../lib/dates'
import { targets } from '../engine/nutrition'
import { isMastered } from '../engine/srs'
import type { Profile } from '../types'

export async function getProfile(): Promise<Profile | undefined> {
  return db.profile.get('me')
}

export async function workoutsIn(from: string, to: string) {
  return db.workouts.where('date').between(from, to, true, true).toArray()
}
export async function pagesIn(from: string, to: string) {
  const logs = await db.readingLogs.where('date').between(from, to, true, true).toArray()
  return logs.reduce((s, l) => s + l.pages, 0)
}
export async function readingMinutesIn(from: string, to: string) {
  const logs = await db.readingLogs.where('date').between(from, to, true, true).toArray()
  return logs.reduce((s, l) => s + (l.minutes || 0), 0)
}
export async function wordsLearnedIn(from: string, to: string) {
  return db.vocab.where('learnedOn').between(from, to, true, true).count()
}
export async function masteredWords() {
  return (await db.vocab.toArray()).filter((v) => v.learnedOn && isMastered(v)).length
}
export async function englishLogsIn(from: string, to: string) {
  return db.englishLogs.where('date').between(from, to, true, true).toArray()
}
export async function kcalOn(date: string) {
  const meals = await db.meals.where('date').equals(date).toArray()
  return meals.reduce((s, m) => s + m.items.reduce((a, i) => a + i.kcal, 0), 0)
}
export async function macrosOn(date: string) {
  const meals = await db.meals.where('date').equals(date).toArray()
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  for (const m of meals) for (const i of m.items) {
    t.kcal += i.kcal
    t.protein += i.protein
    t.carbs += i.carbs
    t.fat += i.fat
  }
  return t
}
export async function kcalTarget(): Promise<number> {
  const p = await getProfile()
  if (!p) return 0
  return targets(p).kcal
}
export async function questDoneCount(templateId: string, from: string, to: string) {
  const all = await db.questInstances.where('templateId').equals(templateId).toArray()
  return all.filter((i) => i.status === 'done' && i.period >= from && i.period <= to).length
}
export async function tilIn(from: string, to: string) {
  return db.notes.where('date').between(from, to, true, true).filter((n) => n.kind === 'til').count()
}
export async function knowledgeNotesIn(from: string, to: string) {
  return db.notes.where('date').between(from, to, true, true).filter((n) => n.kind !== 'til').count()
}
export async function booksFinishedIn(from: string, to: string) {
  return (await db.books.toArray()).filter((b) => b.status === 'done' && b.finishedAt && b.finishedAt.slice(0, 10) >= from && b.finishedAt.slice(0, 10) <= to).length
}
export async function skillProjectsIn(from: string, to: string) {
  return (await db.skills.toArray()).filter((s) => s.project && s.project.at.slice(0, 10) >= from && s.project.at.slice(0, 10) <= to).length
}
export async function testsPassedIn(from: string, to: string, min = 70) {
  const logs = await englishLogsIn(from, to)
  return logs.filter((l) => l.kind === 'weeklyTest' && (l.score ?? 0) >= min).length
}
export async function xpIn(from: string, to: string) {
  const ev = await db.xpEvents.where('date').between(from, to, true, true).toArray()
  return ev.reduce((s, e) => s + e.amount, 0)
}

/** Share of scheduled daily quests completed in the range (excused days are excluded). */
export async function dailyCompletion(from: string, to: string) {
  const inst = await db.questInstances.where('period').between(from, to, true, true).toArray()
  const daily = inst.filter((i) => /^\d{4}-\d{2}-\d{2}$/.test(i.period) && i.status !== 'excused')
  const done = daily.filter((i) => i.status === 'done').length
  return { done, total: daily.length, pct: daily.length ? done / daily.length : 0 }
}

export async function activeDays() {
  const ev = await db.xpEvents.toArray()
  return new Set(ev.map((e) => e.date)).size
}

/** Days since the first record, for context in reports. */
export async function daysSinceStart() {
  const p = await getProfile()
  return p ? diffDays(today(), p.createdAt.slice(0, 10)) + 1 : 0
}

export async function weightSeries(days = 90) {
  const from = addDays(today(), -days)
  return db.weights.where('date').aboveOrEqual(from).sortBy('date')
}

export async function kcalSeries(from: string, to: string) {
  const out: { date: string; kcal: number }[] = []
  for (const d of range(from, to)) out.push({ date: d, kcal: await kcalOn(d) })
  return out
}
