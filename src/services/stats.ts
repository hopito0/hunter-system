import { db } from '../lib/db'
import { ATTRS, type Attr, type Cefr } from '../types'
import { levelFromXp, rankFor, nextRankReq, type RankStats } from '../engine/rpg'
import { isMastered } from '../engine/srs'
import { streaks } from './quests'

export interface Stats {
  totalXp: number
  level: ReturnType<typeof levelFromXp>
  attrPoints: Record<Attr, number>
  rankStats: RankStats
  rank: ReturnType<typeof rankFor>
  nextRank: ReturnType<typeof nextRankReq>
  workouts: number
  pages: number
  wordsLearned: number
  wordsMastered: number
  til: number
  notes: number
  bestStreak: number
  currentBestStreak: number
  questsDone: number
  tasksDone: number
  englishLevel: Cefr
}

export async function computeStats(): Promise<Stats> {
  const [events, profile, bosses, books, skills, logs, vocab, workouts, reading, notes, inst, tasks] = await Promise.all([
    db.xpEvents.toArray(),
    db.profile.get('me'),
    db.bossRuns.toArray(),
    db.books.toArray(),
    db.skills.toArray(),
    db.englishLogs.toArray(),
    db.vocab.toArray(),
    db.workouts.count(),
    db.readingLogs.toArray(),
    db.notes.toArray(),
    db.questInstances.where('status').equals('done').count(),
    db.tasks.toArray(),
  ])
  const totalXp = events.reduce((s, e) => s + e.amount, 0)
  const attrPoints = Object.fromEntries(ATTRS.map((a) => [a, 0])) as Record<Attr, number>
  for (const e of events) for (const a of ATTRS) attrPoints[a] += e.attrs[a] ?? 0
  const level = levelFromXp(totalXp)
  const testsPassed =
    logs.filter((l) => l.kind === 'weeklyTest' && (l.score ?? 0) >= 70).length +
    books.filter((b) => b.finalTest).length +
    skills.filter((s) => (s.quizScore ?? 0) >= 70).length
  const englishLevel = profile?.englishLevel ?? 'A2'
  const rankStats: RankStats = {
    level: level.level,
    activeDays: new Set(events.map((e) => e.date)).size,
    bossesWon: bosses.filter((b) => b.status === 'won').length,
    booksDone: books.filter((b) => b.status === 'done').length,
    testsPassed,
    skillsDone: skills.filter((s) => s.completedAt).length,
    english: englishLevel,
  }
  const st = await streaks()
  return {
    totalXp,
    level,
    attrPoints,
    rankStats,
    rank: rankFor(rankStats),
    nextRank: nextRankReq(rankStats),
    workouts,
    pages: reading.reduce((s, r) => s + r.pages, 0),
    wordsLearned: vocab.filter((v) => v.learnedOn).length,
    wordsMastered: vocab.filter((v) => v.learnedOn && isMastered(v)).length,
    til: notes.filter((n) => n.kind === 'til').length,
    notes: notes.length,
    bestStreak: Math.max(0, ...st.map((s) => s.best)),
    currentBestStreak: Math.max(0, ...st.map((s) => s.current)),
    questsDone: inst,
    tasksDone: tasks.filter((t) => t.done).length,
    englishLevel,
  }
}
