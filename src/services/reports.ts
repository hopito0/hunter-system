// Weekly / monthly reports and the local rule-based planner ("smart engine").
import { db } from '../lib/db'
import { addDays, monthEnd, monthStart, prevMonth, range, today, weekday } from '../lib/dates'
import { ATTRS, type Attr, type QuestTemplate } from '../types'
import * as M from './metrics'
import { dayStatusMap, isScheduled, instanceId } from './quests'

export interface PeriodReport {
  from: string
  to: string
  questsDone: number
  questsFailed: number
  learningMinutes: number
  pages: number
  words: number
  workouts: number
  trainingMinutes: number
  volume: number
  xp: number
  attrs: Record<Attr, number>
  avgKcal: number
  nutritionDays: number
  testsAvg: number | null
  books: number
  skills: number
  til: number
}

export async function periodReport(from: string, to: string): Promise<PeriodReport> {
  const [inst, events, workouts, eng, reading, skills] = await Promise.all([
    db.questInstances.where('dueDate').between(from, to, true, true).toArray(),
    db.xpEvents.where('date').between(from, to, true, true).toArray(),
    M.workoutsIn(from, to),
    M.englishLogsIn(from, to),
    db.readingLogs.where('date').between(from, to, true, true).toArray(),
    db.skills.toArray(),
  ])
  const attrs = Object.fromEntries(ATTRS.map((a) => [a, 0])) as Record<Attr, number>
  for (const e of events) for (const a of ATTRS) attrs[a] += e.attrs[a] ?? 0
  const days = range(from, to > today() ? today() : to)
  let kcalSum = 0
  let kcalDays = 0
  for (const d of days) {
    const k = await M.kcalOn(d)
    if (k > 0) {
      kcalSum += k
      kcalDays++
    }
  }
  const tests = eng.filter((l) => l.kind === 'weeklyTest').map((l) => l.score ?? 0)
  const skillMinutes = skills.reduce((s, p) => s + Object.values(p.days).filter((d) => d.at.slice(0, 10) >= from && d.at.slice(0, 10) <= to).length * 30, 0)
  return {
    from,
    to,
    questsDone: inst.filter((i) => i.status === 'done').length,
    questsFailed: inst.filter((i) => i.status === 'failed').length,
    learningMinutes: reading.reduce((s, r) => s + (r.minutes || 0), 0) + eng.reduce((s, l) => s + (l.minutes ?? 0), 0) + skillMinutes,
    pages: reading.reduce((s, r) => s + r.pages, 0),
    words: await M.wordsLearnedIn(from, to),
    workouts: workouts.length,
    trainingMinutes: workouts.reduce((s, w) => s + w.minutes, 0),
    volume: Math.round(workouts.reduce((s, w) => s + w.exercises.reduce((a, e) => a + e.sets.reduce((b, st) => b + st.reps * st.weight, 0), 0), 0)),
    xp: events.reduce((s, e) => s + e.amount, 0),
    attrs,
    avgKcal: kcalDays ? Math.round(kcalSum / kcalDays) : 0,
    nutritionDays: await M.questDoneCount('d-meals', from, to),
    testsAvg: tests.length ? Math.round(tests.reduce((a, b) => a + b, 0) / tests.length) : null,
    books: await M.booksFinishedIn(from, to),
    skills: skills.filter((s) => s.completedAt && s.completedAt.slice(0, 10) >= from && s.completedAt.slice(0, 10) <= to).length,
    til: await M.tilIn(from, to),
  }
}

export interface HabitRate {
  template: QuestTemplate
  done: number
  scheduled: number
  rate: number
}
/** Completion rate of each daily habit over a window, ignoring unscheduled and excused days. */
export async function habitRates(from: string, to: string): Promise<HabitRate[]> {
  const profile = await M.getProfile()
  const templates = (await db.questTemplates.toArray()).filter((q) => q.kind === 'daily' && q.active)
  const statuses = await dayStatusMap()
  const inst = new Map((await db.questInstances.where('period').between(from, to, true, true).toArray()).map((i) => [i.id, i]))
  const end = to >= today() ? addDays(today(), -1) : to // today isn't over yet
  return templates
    .map((q) => {
      let done = 0
      let scheduled = 0
      for (const d of range(from > q.createdAt ? from : q.createdAt, end)) {
        if (!isScheduled(q, d, profile) || statuses.has(d)) continue
        const i = inst.get(instanceId(q.id, d))
        if (i?.status === 'excused') continue
        scheduled++
        if (i?.status === 'done') done++
      }
      return { template: q, done, scheduled, rate: scheduled ? done / scheduled : 0 }
    })
    .filter((h) => h.scheduled > 0)
}

export async function monthlyReport(month: string) {
  const from = month + '-01'
  const to = monthEnd(from)
  const pm = prevMonth(from)
  const [cur, prev, rates] = await Promise.all([periodReport(from, to), periodReport(pm + '-01', monthEnd(pm + '-01')), habitRates(from, to)])
  const sorted = [...rates].sort((a, b) => b.rate - a.rate)
  const weights = (await db.weights.where('date').between(from, to, true, true).sortBy('date'))
  const weightChange = weights.length >= 2 ? Math.round((weights[weights.length - 1].kg - weights[0].kg) * 10) / 10 : null
  return { cur, prev, best: sorted.slice(0, 2), worst: sorted.slice(-2).reverse(), weightChange, recommendations: await recommendations(cur, rates) }
}

/** Data-driven recommendations. Each rule cites the number that triggered it. */
export async function recommendations(r: PeriodReport, rates: HabitRate[]): Promise<string[]> {
  const out: string[] = []
  const days = Math.max(1, Math.min(range(r.from, r.to).length, range(r.from, today()).length))
  for (const h of rates) {
    if (h.scheduled >= 5 && h.rate < 0.5) out.push(`"${h.template.title}": نسبة الالتزام ${Math.round(h.rate * 100)}% فقط. خفّض الهدف مؤقتاً أو انقله لوقت أسهل من يومك.`)
    if (h.scheduled >= 10 && h.rate >= 0.9) out.push(`"${h.template.title}": التزام ${Math.round(h.rate * 100)}%. جاهز لرفع الصعوبة 10%.`)
  }
  const pagesPerDay = r.pages / days
  if (pagesPerDay < 10) out.push(`متوسط القراءة ${pagesPerDay.toFixed(1)} صفحة/يوم. هدف 20 صفحة يحتاج ~30 دقيقة؛ جرّب ربطها بعادة ثابتة (بعد العشاء مثلاً).`)
  if (r.workouts / (days / 7) < 3) out.push(`${r.workouts} حصص تدريب في ${days} يوماً (أقل من 3 أسبوعياً). حدد أيام التدريب في جدولك ليتعرف عليها النظام.`)
  if (r.testsAvg !== null && r.testsAvg < 70) out.push(`متوسط الاختبار الأسبوعي ${r.testsAvg}%. ركز على المراجعة المتباعدة قبل تعلم كلمات جديدة.`)
  if (r.nutritionDays / days < 0.5) out.push(`أيام التغذية ضمن الهدف: ${r.nutritionDays} من ${days}. سجّل الوجبات فور تناولها واحفظ وجباتك المتكررة لتسهيل التسجيل.`)
  if (r.words / days < 5 && days >= 5) out.push(`${r.words} كلمة جديدة فقط. حتى 5 كلمات يومياً تكفي للوصول إلى B1 خلال أشهر.`)
  if (!out.length) out.push('أداء متوازن. حافظ على الإيقاع وارفع هدفاً واحداً فقط الشهر القادم.')
  return out
}

// ---------------- Planner ----------------
export interface Suggestion {
  id: string
  text: string
  apply?: () => Promise<void>
}

export async function plannerSuggestions(): Promise<Suggestion[]> {
  const t = today()
  const rates = await habitRates(addDays(t, -14), addDays(t, -1))
  const out: Suggestion[] = []
  for (const h of rates) {
    const scale = h.template.scale ?? 1
    const scalable = ['pages', 'vocabLearn', 'sentences', 'workoutsCount', 'pagesCount'].includes(h.template.verify.type)
    if (!scalable) continue
    if (h.scheduled >= 7 && h.rate < 0.5 && scale > 0.5)
      out.push({ id: 'down-' + h.template.id, text: `تخفيف "${h.template.title}" إلى ${Math.round((scale - 0.25) * 100)}% (التزامك ${Math.round(h.rate * 100)}% في آخر 14 يوماً).`, apply: () => db.questTemplates.update(h.template.id, { scale: Math.round((scale - 0.25) * 100) / 100 }).then(() => undefined) })
    if (h.scheduled >= 10 && h.rate >= 0.9 && scale < 1.5)
      out.push({ id: 'up-' + h.template.id, text: `رفع "${h.template.title}" إلى ${Math.round((scale + 0.1) * 100)}% (التزامك ${Math.round(h.rate * 100)}%).`, apply: () => db.questTemplates.update(h.template.id, { scale: Math.round((scale + 0.1) * 100) / 100 }).then(() => undefined) })
  }
  const overdue = (await db.tasks.toArray()).filter((x) => !x.done && x.dueDate < t)
  if (overdue.length)
    out.push({ id: 'redistribute', text: `لديك ${overdue.length} مهام متأخرة. إعادة توزيعها على الأيام القادمة (2 يومياً كحد أقصى، مع تجنب أيام الراحة).`, apply: () => redistributeOverdue() })
  return out
}

/** Spread overdue tasks over upcoming days: max 2 per day, skipping rest/vacation days and rest weekdays. */
export async function redistributeOverdue() {
  const t = today()
  const profile = await M.getProfile()
  const statuses = await dayStatusMap()
  const all = await db.tasks.toArray()
  const overdue = all.filter((x) => !x.done && x.dueDate < t).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const load = new Map<string, number>()
  for (const x of all) if (!x.done && x.dueDate >= t) load.set(x.dueDate, (load.get(x.dueDate) ?? 0) + 1)
  let d = t
  for (const task of overdue) {
    for (let guard = 0; guard < 60; guard++) {
      const free = !statuses.has(d) && !profile?.restWeekdays.includes(weekday(d)) && (load.get(d) ?? 0) < 2
      if (free) break
      d = addDays(d, 1)
    }
    await db.tasks.update(task.id!, { dueDate: d, rescheduledCount: task.rescheduledCount + 1 })
    load.set(d, (load.get(d) ?? 0) + 1)
  }
}

const EN_FOCUS = ['Listening', 'Grammar', 'Reading', 'Speaking', 'Writing', 'Vocabulary review', 'Weekly test']
/** Suggested 7-day schedule starting today, built from rest days, the training plan and English focus rotation. */
export async function weeklySchedule() {
  const profile = await M.getProfile()
  const statuses = await dayStatusMap()
  const plan = await db.settings.get('trainingPlan')
  const planDays = (plan?.value as { weekday: number; title: string }[] | undefined) ?? []
  const start = today()
  return range(start, addDays(start, 6)).map((d) => {
    const wd = weekday(d)
    const status = statuses.get(d)?.status
    const rest = profile?.restWeekdays.includes(wd)
    const train = status ? '—' : rest ? 'راحة واستشفاء' : planDays.find((p) => p.weekday === wd)?.title ?? 'تدريب'
    return {
      date: d,
      status,
      training: train,
      english: EN_FOCUS[(wd + 6) % 7], // Monday = Listening … Sunday = Weekly test
      reading: status === 'sick' ? 'اختياري' : 'الصفحات اليومية',
      skill: `يوم ${((wd + 6) % 7) + 1} من خطة المهارة`,
    }
  })
}

export async function attrDelta(from: string, to: string) {
  return (await periodReport(from, to)).attrs
}
export const monthOf = (d: string) => monthStart(d).slice(0, 7)
