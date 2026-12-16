import Dexie from 'dexie'
import { db, getSetting, setSetting } from '../lib/db'
import { addDays, monthEnd, monthKey, monthStart, now, range, today, weekKey, weekStart, weekday } from '../lib/dates'
import { DEFAULT_QUESTS } from '../data/quests'
import { questXp, splitAttrs } from '../engine/rpg'
import { adherence } from '../engine/nutrition'
import { computeStreak } from '../engine/streak'
import * as M from './metrics'
import type { DayStatus, Profile, QuestInstance, QuestTemplate, Task, XpEvent } from '../types'

export async function seedQuestsIfNeeded() {
  const existing = new Set((await db.questTemplates.toArray()).map((t) => t.id))
  const createdAt = today()
  const toAdd = DEFAULT_QUESTS.filter((q) => !existing.has(q.id)).map((q) => ({ ...q, active: true, builtin: true, createdAt }))
  if (toAdd.length) await db.questTemplates.bulkAdd(toAdd)
}

// ---------- Periods ----------
export function periodFor(kind: QuestTemplate['kind'], date: string) {
  if (kind === 'weekly') return weekKey(date)
  if (kind === 'monthly') return monthKey(date)
  return date
}
export function periodRange(kind: QuestTemplate['kind'], date: string): [string, string] {
  if (kind === 'weekly') {
    const s = weekStart(date)
    return [s, addDays(s, 6)]
  }
  if (kind === 'monthly') return [monthStart(date), monthEnd(date)]
  return [date, date]
}
export const instanceId = (templateId: string, period: string) => `${templateId}|${period}`

// ---------- Scheduling ----------
export function isScheduled(t: QuestTemplate, date: string, profile?: Profile) {
  if (t.kind !== 'daily') return true
  const wd = weekday(date)
  if (t.weekdays && !t.weekdays.includes(wd)) return false
  if (t.area === 'fitness' && profile?.restWeekdays?.includes(wd)) return false
  return true
}
export async function dayStatusMap() {
  const all = await db.dayStatus.toArray()
  return new Map(all.map((d) => [d.date, d]))
}

/** Create missing instances (backfills up to 31 days so missed days are recorded), then evaluate & close past ones. */
export async function syncQuests() {
  const t = today()
  const profile = await M.getProfile()
  const templates = (await db.questTemplates.toArray()).filter((q) => q.active)
  const last = await getSetting<string>('lastSync', t)
  const from = [last, addDays(t, -31)].sort().reverse()[0]
  const days = range(from <= t ? from : t, t)
  const toCreate: QuestInstance[] = []
  for (const q of templates) {
    const periods = new Map<string, string>()
    for (const d of days) {
      if (d < q.createdAt) continue
      if (!isScheduled(q, d, profile)) continue
      periods.set(periodFor(q.kind, d), d)
    }
    for (const [period, d] of periods) {
      const [, end] = periodRange(q.kind, d)
      toCreate.push({ id: instanceId(q.id, period), templateId: q.id, period, dueDate: q.kind === 'daily' ? d : end, status: 'open' })
    }
  }
  // bulkAdd ignoring existing keys
  const existing = new Set(await db.questInstances.where('id').anyOf(toCreate.map((i) => i.id)).primaryKeys())
  const fresh = toCreate.filter((i) => !existing.has(i.id))
  if (fresh.length) await db.questInstances.bulkAdd(fresh)
  await setSetting('lastSync', t)
  await evaluateOpen()
}

// ---------- Verification ----------
export interface VerifyResult {
  ok: boolean
  quality: number
  progress: number // 0..1 for the UI
  detail: string
}

export async function verify(q: QuestTemplate, inst: QuestInstance): Promise<VerifyResult> {
  const v = q.verify
  const scale = q.scale ?? 1
  const [from, to] = periodRange(q.kind, q.kind === 'daily' ? inst.period : inst.dueDate)
  const R = (ok: boolean, progress: number, detail: string, quality = 1): VerifyResult => ({ ok, progress: Math.min(1, Math.max(0, progress)), detail, quality })
  switch (v.type) {
    case 'workout': {
      const w = await M.workoutsIn(from, to)
      const minutes = w.reduce((s, x) => s + x.minutes, 0)
      return R(w.length > 0, w.length ? 1 : 0, w.length ? `${w.length} حصة، ${minutes} دقيقة` : 'لم تُسجَّل حصة بعد', Math.min(1.25, Math.max(0.75, minutes / 45)))
    }
    case 'meals': {
      const target = await M.kcalTarget()
      const eaten = await M.kcalOn(from)
      const closed = (await getSetting<string[]>('nutritionClosed', [])).includes(from) || from < today()
      const a = adherence(eaten, target, v.tolerance)
      const detail = `${eaten} / ${target} kcal${closed ? '' : ' — اضغط "إنهاء يوم التغذية" للتحقق'}`
      return R(closed && a > 0, target ? eaten / target : 0, detail, a || 1)
    }
    case 'pages': {
      const min = Math.max(1, Math.round(v.min * scale))
      const p = await M.pagesIn(from, to)
      return R(p >= min, p / min, `${p} / ${min} صفحة`, Math.min(1.25, p / min))
    }
    case 'vocabLearn': {
      const min = Math.max(1, Math.round(v.min * scale))
      const n = await M.wordsLearnedIn(from, to)
      return R(n >= min, n / min, `${n} / ${min} كلمة اجتازت الاختبار`)
    }
    case 'vocabReview': {
      const logs = (await M.englishLogsIn(from, to)).filter((l) => l.kind === 'review')
      const due = await db.vocab.where('due').belowOrEqual(from).filter((x) => !!x.learnedOn).count()
      const reviewed = logs.reduce((s, l) => s + (l.count ?? 0), 0)
      return R(reviewed > 0 && due === 0, due === 0 ? (reviewed > 0 ? 1 : 0) : reviewed / (reviewed + due), due ? `${due} بطاقة مستحقة` : reviewed ? `راجعت ${reviewed}` : 'لا توجد مراجعات بعد')
    }
    case 'sentences': {
      const min = Math.max(1, Math.round(v.min * scale))
      const n = (await M.englishLogsIn(from, to)).filter((l) => l.kind === 'sentences').reduce((s, l) => s + (l.count ?? 0), 0)
      return R(n >= min, n / min, `${n} / ${min} جمل`)
    }
    case 'grammar': {
      const best = Math.max(0, ...(await M.englishLogsIn(from, to)).filter((l) => l.kind === 'grammar').map((l) => l.score ?? 0))
      return R(best >= v.minScore, best / v.minScore, best ? `أفضل نتيجة ${best}%` : 'لم تحل تمريناً بعد', best >= 90 ? 1.25 : 1)
    }
    case 'readingEn': {
      const logs = (await M.englishLogsIn(from, to)).filter((l) => l.kind === 'reading' && (l.score ?? 0) >= 66)
      return R(logs.length > 0, logs.length ? 1 : 0, logs.length ? 'تم' : 'لم يُنجز بعد')
    }
    case 'til': {
      const n = await M.tilIn(from, to)
      return R(n > 0, n ? 1 : 0, n ? 'تم التدوين' : 'اكتب ما تعلمته اليوم')
    }
    case 'skillDay': {
      const sp = await db.skills.get(weekKey(from))
      const done = sp ? Object.values(sp.days).some((d) => d.at.slice(0, 10) === from) : false
      return R(done, done ? 1 : 0, done ? 'تم تسليم مهمة اليوم' : 'نفّذ مهمة اليوم من صفحة المهارات')
    }
    case 'skillProject': {
      const sp = await db.skills.get(weekKey(from))
      return R(!!sp?.project, sp?.project ? 1 : 0, sp?.project ? 'تم التسليم' : 'لم يُسلَّم بعد')
    }
    case 'weeklyTest': {
      const best = Math.max(0, ...(await M.englishLogsIn(from, to)).filter((l) => l.kind === 'weeklyTest').map((l) => l.score ?? 0))
      return R(best >= v.minScore, best / v.minScore, best ? `أفضل نتيجة ${best}%` : 'لم يُجرَ بعد', best >= 90 ? 1.25 : 1)
    }
    case 'workoutsCount': {
      const min = Math.max(1, Math.round(v.min * scale))
      const n = (await M.workoutsIn(from, to)).length
      return R(n >= min, n / min, `${n} / ${min} حصص`)
    }
    case 'pagesCount': {
      const min = Math.max(1, Math.round(v.min * scale))
      const p = await M.pagesIn(from, to)
      return R(p >= min, p / min, `${p} / ${min} صفحة`)
    }
    case 'evidence':
      return R(false, 0, 'يتطلب دليلاً مكتوباً')
  }
}

// ---------- XP ----------
export async function awardXp(e: XpEvent): Promise<boolean> {
  try {
    if (await db.xpEvents.get(e.id)) return false
    await db.xpEvents.add(e)
    return true
  } catch (err) {
    if (err instanceof Dexie.ConstraintError || (err as Error)?.name === 'ConstraintError') return false
    throw err
  }
}

/** Completes an instance exactly once. Returns XP awarded (0 if it was already done). */
export async function completeInstance(instId: string, quality: number, evidence?: string): Promise<number> {
  return db.transaction('rw', db.questInstances, db.questTemplates, db.xpEvents, async () => {
    const inst = await db.questInstances.get(instId)
    if (!inst || inst.status === 'done') return 0
    const q = await db.questTemplates.get(inst.templateId)
    if (!q) return 0
    const xp = questXp(q.difficulty, q.minutes, q.importance, quality)
    const at = now().toISOString()
    const date = inst.dueDate < today() ? inst.dueDate : today()
    const ok = await awardXp({ id: `quest|${inst.id}`, at, date, amount: xp, attrs: splitAttrs(xp, q.attrs), source: 'quest', label: q.title })
    if (!ok) return 0
    await db.questInstances.update(inst.id, { status: 'done', completedAt: at, quality, xp, evidence })
    return xp
  })
}

export async function completeWithEvidence(instId: string, evidence: string) {
  const inst = await db.questInstances.get(instId)
  const q = inst && (await db.questTemplates.get(inst.templateId))
  if (!inst || !q || q.verify.type !== 'evidence') throw new Error('هذه المهمة تُتحقق تلقائياً من بياناتك')
  if (evidence.trim().length < q.verify.minChars) throw new Error(`اكتب دليلاً من ${q.verify.minChars} حرفاً على الأقل`)
  return completeInstance(instId, 1, evidence.trim())
}

/** Checks every open instance against the data; completes the satisfied ones and closes expired ones. */
export async function evaluateOpen() {
  const t = today()
  const open = await db.questInstances.where('status').equals('open').toArray()
  const templates = new Map((await db.questTemplates.toArray()).map((q) => [q.id, q]))
  const statuses = await dayStatusMap()
  let gained = 0
  for (const inst of open) {
    const q = templates.get(inst.templateId)
    if (!q) continue
    if (q.verify.type !== 'evidence') {
      const r = await verify(q, inst)
      if (r.ok) {
        gained += await completeInstance(inst.id, r.quality)
        continue
      }
    }
    if (inst.dueDate < t) {
      const excused = q.kind === 'daily' && statuses.has(inst.dueDate)
      let status: QuestInstance['status'] = excused ? 'excused' : 'failed'
      if (!excused && q.verify.type === 'vocabReview') {
        // nothing was due that day ⇒ neutral, not a failure
        const due = await db.vocab.where('due').belowOrEqual(inst.dueDate).filter((x) => !!x.learnedOn).count()
        if (due === 0) status = 'excused'
      }
      await db.questInstances.update(inst.id, { status })
    }
  }
  return gained
}

// ---------- Day status (rest / vacation / sick / grace) ----------
export const GRACE_PER_MONTH = 2
export async function setDayStatus(d: DayStatus) {
  const t = today()
  if (d.date < addDays(t, -7)) throw new Error('يمكن تعديل حالة الأيام خلال آخر 7 أيام فقط')
  if (d.status === 'grace') {
    const used = (await db.dayStatus.toArray()).filter((x) => x.status === 'grace' && x.date.slice(0, 7) === d.date.slice(0, 7) && x.date !== d.date).length
    if (used >= GRACE_PER_MONTH) throw new Error(`استخدمت ${GRACE_PER_MONTH} أيام سماح هذا الشهر`)
  }
  await db.dayStatus.put(d)
  // failed dailies on that day become excused (no punishment for circumstances)
  const inst = await db.questInstances.where('period').equals(d.date).toArray()
  for (const i of inst) if (i.status === 'failed') await db.questInstances.update(i.id, { status: 'excused' })
}
export async function clearDayStatus(date: string) {
  await db.dayStatus.delete(date)
  if (date < today()) {
    const inst = await db.questInstances.where('period').equals(date).toArray()
    for (const i of inst) if (i.status === 'excused') await db.questInstances.update(i.id, { status: 'failed' })
  }
}

// ---------- Streaks ----------
export async function streaks() {
  const t = today()
  const profile = await M.getProfile()
  const templates = (await db.questTemplates.toArray()).filter((q) => q.kind === 'daily' && q.active)
  const statuses = await dayStatusMap()
  const inst = await db.questInstances.toArray()
  const doneSet = new Set(inst.filter((i) => i.status === 'done').map((i) => i.id))
  const excusedSet = new Set(inst.filter((i) => i.status === 'excused').map((i) => i.id))
  return templates.map((q) => ({
    template: q,
    ...computeStreak({
      start: q.createdAt,
      today: t,
      scheduled: (d) => isScheduled(q, d, profile),
      excused: (d) => statuses.has(d) || excusedSet.has(instanceId(q.id, d)),
      done: (d) => doneSet.has(instanceId(q.id, d)),
    }),
  }))
}

// ---------- Tasks (special quests, reschedulable) ----------
export async function completeTask(id: number, evidence: string) {
  const task = await db.tasks.get(id)
  if (!task || task.done) return 0
  if (evidence.trim().length < 10) throw new Error('اكتب دليلاً قصيراً على الإنجاز (10 أحرف على الأقل)')
  const xp = questXp(task.difficulty, task.minutes, 2, 1)
  const at = now().toISOString()
  const ok = await awardXp({ id: `task|${id}`, at, date: today(), amount: xp, attrs: splitAttrs(xp, { DIS: 1, END: 1 }), source: 'task', label: task.title })
  if (ok) await db.tasks.update(id, { done: true, doneAt: at, evidence: evidence.trim() })
  return ok ? xp : 0
}
export async function rescheduleTask(id: number, date: string) {
  const task = await db.tasks.get(id)
  if (!task || task.done) return
  await db.tasks.update(id, { dueDate: date, rescheduledCount: task.rescheduledCount + 1 })
}
export async function addTask(t: Omit<Task, 'id' | 'done' | 'rescheduledCount' | 'createdAt'>) {
  return db.tasks.add({ ...t, done: false, rescheduledCount: 0, createdAt: now().toISOString() })
}
