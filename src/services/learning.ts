// Books and weekly skills.
import { db } from '../lib/db'
import { now, today, weekKey } from '../lib/dates'
import { BOOKS } from '../data/books'
import { SKILLS, skillForWeek } from '../data/skills'
import { splitAttrs } from '../engine/rpg'
import { awardXp } from './quests'
import type { BookProgress, SkillProgress } from '../types'

export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length

export async function startBook(id: string) {
  const cat = BOOKS.find((b) => b.id === id)
  const existing = await db.books.get(id)
  if (existing) {
    await db.books.update(id, { status: 'current', startedAt: existing.startedAt ?? now().toISOString() })
    return
  }
  if (!cat) throw new Error('الكتاب غير موجود')
  await db.books.add({ id, title: cat.title, author: cat.author, totalPages: cat.pages, pagesRead: 0, status: 'current', startedAt: now().toISOString() })
}
export async function addCustomBook(b: { title: string; author: string; totalPages: number }) {
  if (!b.title.trim() || b.totalPages <= 0) throw new Error('العنوان وعدد الصفحات مطلوبان')
  const id = 'user-' + Date.now()
  await db.books.add({ id, title: b.title.trim(), author: b.author.trim(), totalPages: b.totalPages, pagesRead: 0, status: 'planned' })
  return id
}
export async function setBookStatus(id: string, status: BookProgress['status']) {
  if (status === 'done') throw new Error('يُكمل الكتاب عبر الاختبار النهائي')
  await db.books.update(id, { status })
}

/** Logs pages; pagesRead can never exceed totalPages. */
export async function logPages(bookId: string, pages: number, minutes: number) {
  if (!Number.isFinite(pages) || pages <= 0) throw new Error('أدخل عدد صفحات صحيحاً')
  const b = await db.books.get(bookId)
  if (!b) throw new Error('الكتاب غير موجود')
  const allowed = Math.min(pages, b.totalPages - b.pagesRead)
  if (allowed <= 0) throw new Error('أنهيت صفحات هذا الكتاب. أكمل الاختبار النهائي.')
  await db.transaction('rw', db.books, db.readingLogs, async () => {
    await db.readingLogs.add({ date: today(), bookId, pages: allowed, minutes: Math.max(0, minutes || 0), createdAt: now().toISOString() })
    await db.books.update(bookId, { pagesRead: b.pagesRead + allowed })
  })
  return allowed
}

/**
 * Completing a book requires: all pages logged, a summary (≥ 80 words), every final-test answer (≥ 25 words)
 * and a practical application note. XP is awarded once per book.
 */
export async function finishBook(bookId: string, summary: string, answers: string[], application: string) {
  const b = await db.books.get(bookId)
  if (!b) throw new Error('الكتاب غير موجود')
  if (b.pagesRead < b.totalPages) throw new Error(`سجّل كل الصفحات أولاً (${b.pagesRead}/${b.totalPages})`)
  if (wordCount(summary) < 80) throw new Error('الملخص يجب أن يكون 80 كلمة على الأقل')
  if (answers.some((a) => wordCount(a) < 25)) throw new Error('كل إجابة في الاختبار النهائي تحتاج 25 كلمة على الأقل')
  if (wordCount(application) < 20) throw new Error('صف التطبيق العملي في 20 كلمة على الأقل')
  const at = now().toISOString()
  await db.books.update(bookId, { status: 'done', finishedAt: at, summary, application, finalTest: { answers, passedAt: at } })
  const xp = Math.round(200 + b.totalPages * 0.5)
  await awardXp({ id: `book|${bookId}`, at, date: today(), amount: xp, attrs: splitAttrs(xp, { INT: 2, WIS: 2, END: 1 }), source: 'book', label: `أنهيت: ${b.title}` })
  await db.notes.add({ kind: 'summary', title: `ملخص: ${b.title}`, body: summary, category: 'كتب', tags: ['ملخص'], link: { type: 'book', id: bookId, label: b.title }, date: today(), createdAt: at, updatedAt: at })
  return xp
}

// ---------------- Skills ----------------
export function currentSkill() {
  const week = weekKey(today())
  return { week, skill: skillForWeek(week) }
}
export async function getSkillProgress(week: string): Promise<SkillProgress> {
  const existing = await db.skills.get(week)
  if (existing) return existing
  return { id: week, week, skillId: skillForWeek(week).id, days: {} }
}
async function save(p: SkillProgress) {
  await db.skills.put(p)
}
/** A day's task counts only with written output (≥ 30 words). One submission per calendar day. */
export async function submitSkillDay(week: string, day: number, text: string) {
  if (wordCount(text) < 30) throw new Error('اكتب ناتج التمرين في 30 كلمة على الأقل — المشاهدة وحدها لا تكفي')
  const p = await getSkillProgress(week)
  if (p.days[day]) throw new Error('تم تسليم هذا اليوم')
  if (Object.values(p.days).some((d) => d.at.slice(0, 10) === today())) throw new Error('سلّمت مهمة اليوم بالفعل؛ نفّذ اليوم التالي غداً')
  p.days[day] = { text, at: now().toISOString() }
  await save(p)
}
export async function submitSkillQuiz(week: string, score: number) {
  const p = await getSkillProgress(week)
  p.quizScore = Math.max(p.quizScore ?? 0, score)
  await save(p)
}
export async function submitSkillProject(week: string, text: string, link?: string) {
  if (wordCount(text) < 60) throw new Error('صف المشروع ونتيجته في 60 كلمة على الأقل')
  if (link && !/^https?:\/\/\S+$/.test(link)) throw new Error('الرابط غير صالح')
  const p = await getSkillProgress(week)
  p.project = { text, link: link || undefined, at: now().toISOString() }
  await save(p)
}
/** Final evaluation completes the skill: needs ≥ 5 day tasks, quiz ≥ 70 and the project. */
export async function completeSkill(week: string, score: number, reflection: string) {
  const p = await getSkillProgress(week)
  if (p.completedAt) return 0
  if (Object.keys(p.days).length < 5) throw new Error('أكمل 5 أيام على الأقل من الخطة')
  if ((p.quizScore ?? 0) < 70) throw new Error('اجتز الاختبار بنسبة 70% على الأقل')
  if (!p.project) throw new Error('سلّم المشروع الصغير أولاً')
  if (wordCount(reflection) < 30) throw new Error('اكتب تقييماً ذاتياً من 30 كلمة على الأقل')
  const at = now().toISOString()
  p.selfEval = { score, reflection, at }
  p.completedAt = at
  await save(p)
  const skill = SKILLS.find((s) => s.id === p.skillId)
  const xp = 400
  await awardXp({ id: `skill|${week}`, at, date: today(), amount: xp, attrs: splitAttrs(xp, { CRE: 2, INT: 1, COM: 1 }), source: 'skill', label: `مهارة: ${skill?.name ?? p.skillId}` })
  return xp
}
