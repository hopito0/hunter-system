import { db } from '../lib/db'
import { now, today, weekKey } from '../lib/dates'
import { BUILTIN_VOCAB } from '../data/vocab'
import { GRAMMAR, type Mcq } from '../data/english'
import { newSrs, review } from '../engine/srs'
import { cefrIndex } from '../engine/rpg'
import type { Cefr, EnglishLog, Vocab } from '../types'

export async function logEnglish(l: Omit<EnglishLog, 'id' | 'createdAt' | 'date'> & { date?: string }) {
  return db.englishLogs.add({ ...l, date: l.date ?? today(), createdAt: now().toISOString() })
}

/** Next built-in words not yet in the notebook, at or around the user's level. */
export async function nextNewWords(level: Cefr, n = 10) {
  const have = new Set((await db.vocab.toArray()).map((v) => v.word.toLowerCase()))
  const order: Cefr[] = level === 'A1' || level === 'A2' ? ['A2', 'B1', 'B2'] : level === 'B1' ? ['B1', 'A2', 'B2'] : ['B2', 'B1', 'A2']
  const pool = order.flatMap((l) => BUILTIN_VOCAB.filter((v) => v.level === l))
  return pool.filter((v) => !have.has(v.word.toLowerCase())).slice(0, n)
}

/** Words added for learning today but whose quiz isn't passed yet. */
export async function pendingLearn() {
  return (await db.vocab.toArray()).filter((v) => !v.learnedOn)
}

export async function addWord(w: { word: string; meaning: string; example?: string; level: Cefr; source: Vocab['source'] }) {
  const word = w.word.trim()
  if (!word || !w.meaning.trim()) throw new Error('الكلمة والمعنى مطلوبان')
  const exists = await db.vocab.where('word').equals(word).first()
  if (exists) throw new Error('الكلمة موجودة في دفترك')
  return db.vocab.add({ ...w, word, meaning: w.meaning.trim(), addedAt: now().toISOString(), ...newSrs(today()) })
}

/** A word counts as learned only when its quiz question is answered correctly. */
export async function markLearned(id: number) {
  const v = await db.vocab.get(id)
  if (!v || v.learnedOn) return false
  await db.vocab.update(id, { learnedOn: today(), ...review(newSrs(today()), 4, today()) })
  return true
}

export async function dueCards(limit = 50) {
  const t = today()
  return (await db.vocab.where('due').belowOrEqual(t).toArray()).filter((v) => v.learnedOn).slice(0, limit)
}

export async function gradeCard(id: number, grade: number) {
  const v = await db.vocab.get(id)
  if (!v) return
  const next = review(v, grade, today())
  await db.vocab.update(id, next)
}

/** Multiple-choice question: pick the Arabic meaning. Distractors come from other words. */
export function meaningQuestion(target: { word: string; meaning: string }, pool: { meaning: string }[]): Mcq {
  const others = shuffle(pool.map((p) => p.meaning).filter((m) => m !== target.meaning)).slice(0, 3)
  const options = shuffle([target.meaning, ...others])
  return { q: target.word, options, answer: options.indexOf(target.meaning) }
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Sentence check: at least 4 words and uses one of the given vocabulary words (or a simple inflection). */
export function sentenceUsesWord(sentence: string, words: string[]) {
  const s = sentence.toLowerCase()
  const tokens = s.split(/[^a-z']+/).filter(Boolean)
  if (tokens.length < 4) return null
  for (const w of words) {
    const base = w.toLowerCase()
    if (base.includes(' ')) {
      if (s.includes(base)) return w
      continue
    }
    const stem = base.replace(/e$/, '')
    if (tokens.some((t) => t === base || (t.startsWith(stem) && t.length - stem.length <= 4))) return w
  }
  return null
}

export function grammarTopicForToday(level: Cefr, date = today()) {
  const allowed = GRAMMAR.filter((g) => cefrIndex(g.level) <= Math.max(cefrIndex(level) + 1, 2))
  const day = Math.floor(new Date(date).getTime() / 86400000)
  return allowed[day % allowed.length]
}

/** Weekly test: 10 vocabulary questions from learned words + 10 grammar questions. */
export async function buildWeeklyTest(level: Cefr): Promise<Mcq[]> {
  const learned = (await db.vocab.toArray()).filter((v) => v.learnedOn)
  const pool = learned.length >= 4 ? learned : BUILTIN_VOCAB
  const vocabQs = shuffle(learned).slice(0, 10).map((v) => meaningQuestion(v, pool))
  const grammar = GRAMMAR.filter((g) => cefrIndex(g.level) <= Math.max(cefrIndex(level) + 1, 2))
  const grammarQs = shuffle(grammar.flatMap((g) => g.questions)).slice(0, 20 - vocabQs.length)
  return shuffle([...vocabQs, ...grammarQs])
}
export async function weeklyTestDone() {
  const wk = weekKey(today())
  return (await db.englishLogs.where('kind').equals('weeklyTest').toArray()).filter((l) => weekKey(l.date) === wk)
}

/**
 * Internal CEFR progress estimate (not an official certificate).
 * Next level requires: words learned, weekly tests ≥ 80%, and an external free placement test to confirm.
 */
export const LEVEL_GOALS: Partial<Record<Cefr, { words: number; tests80: number }>> = {
  A2: { words: 250, tests80: 4 },
  B1: { words: 600, tests80: 8 },
  B2: { words: 1000, tests80: 12 },
  C1: { words: 1500, tests80: 16 },
}
