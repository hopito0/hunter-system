// Pure RPG math. Everything here is deterministic and unit-tested (see engine/*.test.ts).
import type { Attr, AttrMap, Cefr, Difficulty } from '../types'
import { ATTRS } from '../types'

export const DIFFICULTY_BASE: Record<Difficulty, number> = { easy: 10, medium: 20, hard: 40, epic: 80 }
export const IMPORTANCE_MULT: Record<1 | 2 | 3, number> = { 1: 1, 2: 1.25, 3: 1.5 }

/** Duration factor: 1.0 at 0 min, rising linearly to 2.0 at 120 min (capped). */
export function durationFactor(minutes: number) {
  return 1 + Math.min(Math.max(minutes, 0), 120) / 120
}
/** Result quality is clamped to 0.5 … 1.25 */
export function clampQuality(q: number) {
  return Math.min(1.25, Math.max(0.5, q))
}

/** XP = base(difficulty) × duration × importance × quality */
export function questXp(difficulty: Difficulty, minutes: number, importance: 1 | 2 | 3, quality = 1) {
  return Math.round(DIFFICULTY_BASE[difficulty] * durationFactor(minutes) * IMPORTANCE_MULT[importance] * clampQuality(quality))
}

/** Split an XP amount into attribute points following the quest's weights. */
export function splitAttrs(xp: number, weights: AttrMap): AttrMap {
  const total = ATTRS.reduce((s, a) => s + (weights[a] ?? 0), 0)
  if (!total) return {}
  const out: AttrMap = {}
  for (const a of ATTRS) {
    const w = weights[a] ?? 0
    if (w > 0) out[a] = Math.round((xp * w) / total)
  }
  return out
}

/** XP required to go from `level` to `level + 1`. */
export function xpToNext(level: number) {
  return Math.round(40 * Math.pow(level, 1.2) + 60)
}
export function levelFromXp(totalXp: number) {
  let level = 1
  let rest = Math.max(0, totalXp)
  while (rest >= xpToNext(level)) {
    rest -= xpToNext(level)
    level++
  }
  return { level, into: rest, need: xpToNext(level), pct: rest / xpToNext(level) }
}
export function totalXpForLevel(level: number) {
  let t = 0
  for (let l = 1; l < level; l++) t += xpToNext(l)
  return t
}

/** Attribute value shown on the status window: 10 + ⌊√points⌋ */
export function attrValue(points: number) {
  return 10 + Math.floor(Math.sqrt(Math.max(0, points)))
}
export function attrProgress(points: number) {
  const v = Math.floor(Math.sqrt(Math.max(0, points)))
  const lo = v * v
  const hi = (v + 1) * (v + 1)
  return { value: 10 + v, pct: (points - lo) / (hi - lo), nextAt: hi }
}

export const ATTR_INFO: Record<Attr, { name: string; desc: string; color: string }> = {
  STR: { name: 'القوة', desc: 'التدريب البدني والأحمال', color: '#ef4444' },
  INT: { name: 'الذكاء', desc: 'القراءة والإنجليزية والتعلم', color: '#3b82f6' },
  DIS: { name: 'الانضباط', desc: 'الالتزام بالمهام اليومية والتغذية', color: '#f59e0b' },
  WIS: { name: 'الحكمة', desc: 'التأمل والكتب الفكرية والملخصات', color: '#a855f7' },
  COM: { name: 'التواصل', desc: 'الإنجليزية والكتابة والتحدث', color: '#22c55e' },
  END: { name: 'التحمل', desc: 'الاستمرارية والستريك والمدة', color: '#06b6d4' },
  CRE: { name: 'الإبداع', desc: 'مشاريع المهارات والكتابة', color: '#ec4899' },
}

// ---------------- Ranks ----------------
export type Rank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS'
export const RANKS: Rank[] = ['E', 'D', 'C', 'B', 'A', 'S', 'SS']
export interface RankStats {
  level: number
  activeDays: number
  bossesWon: number
  booksDone: number
  testsPassed: number
  skillsDone: number
  english: Cefr
}
export interface RankReq {
  rank: Rank
  level: number
  activeDays: number
  bossesWon: number
  booksDone: number
  testsPassed: number
  skillsDone: number
  english?: Cefr
}
export const RANK_REQS: RankReq[] = [
  { rank: 'E', level: 1, activeDays: 0, bossesWon: 0, booksDone: 0, testsPassed: 0, skillsDone: 0 },
  { rank: 'D', level: 5, activeDays: 7, bossesWon: 0, booksDone: 0, testsPassed: 0, skillsDone: 0 },
  { rank: 'C', level: 12, activeDays: 30, bossesWon: 1, booksDone: 0, testsPassed: 1, skillsDone: 1 },
  { rank: 'B', level: 22, activeDays: 75, bossesWon: 2, booksDone: 2, testsPassed: 4, skillsDone: 3 },
  { rank: 'A', level: 35, activeDays: 150, bossesWon: 4, booksDone: 5, testsPassed: 10, skillsDone: 8, english: 'B1' },
  { rank: 'S', level: 48, activeDays: 250, bossesWon: 7, booksDone: 10, testsPassed: 20, skillsDone: 16, english: 'B2' },
  { rank: 'SS', level: 60, activeDays: 365, bossesWon: 10, booksDone: 15, testsPassed: 30, skillsDone: 26, english: 'C1' },
]
const CEFR_ORDER: Cefr[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const cefrIndex = (c: Cefr) => CEFR_ORDER.indexOf(c)

export function meetsRank(s: RankStats, r: RankReq) {
  return (
    s.level >= r.level &&
    s.activeDays >= r.activeDays &&
    s.bossesWon >= r.bossesWon &&
    s.booksDone >= r.booksDone &&
    s.testsPassed >= r.testsPassed &&
    s.skillsDone >= r.skillsDone &&
    (!r.english || cefrIndex(s.english) >= cefrIndex(r.english))
  )
}
/** Ranks must be earned in order: you hold the highest rank whose requirements (and all below) are met. */
export function rankFor(s: RankStats): Rank {
  let rank: Rank = 'E'
  for (const r of RANK_REQS) {
    if (meetsRank(s, r)) rank = r.rank
    else break
  }
  return rank
}
export function nextRankReq(s: RankStats): RankReq | null {
  const i = RANKS.indexOf(rankFor(s))
  return RANK_REQS[i + 1] ?? null
}
