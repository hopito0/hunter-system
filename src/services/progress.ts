// Boss battles, achievements and real-life rewards.
import { db } from '../lib/db'
import { monthEnd, monthKey, monthStart, now, today } from '../lib/dates'
import { ACHIEVEMENTS, BOSSES, METRIC_LABEL, type BossDef, type BossMetric } from '../data/rpg'
import { splitAttrs } from '../engine/rpg'
import * as M from './metrics'
import { awardXp } from './quests'
import { computeStats, type Stats } from './stats'
import type { Reward } from '../types'

export async function metricValue(metric: BossMetric, from: string, to: string): Promise<number> {
  switch (metric) {
    case 'workouts':
      return (await M.workoutsIn(from, to)).length
    case 'pages':
      return M.pagesIn(from, to)
    case 'words':
      return M.wordsLearnedIn(from, to)
    case 'mealsDays':
      return M.questDoneCount('d-meals', from, to)
    case 'skillProjects':
      return M.skillProjectsIn(from, to)
    case 'til':
      return M.tilIn(from, to)
    case 'tests80':
      return M.testsPassedIn(from, to, 80)
    case 'books':
      return M.booksFinishedIn(from, to)
    case 'dailyPct':
      return Math.round((await M.dailyCompletion(from, to)).pct * 100)
    case 'knowledge':
      return M.knowledgeNotesIn(from, to)
  }
}

/** The boss offered this month rotates through the roster. */
export function bossOfMonth(month: string): BossDef {
  const [y, m] = month.split('-').map(Number)
  return BOSSES[(y * 12 + m) % BOSSES.length]
}

export async function bossProgress(boss: BossDef, month: string) {
  const from = month + '-01'
  const to = monthEnd(from)
  const rows = await Promise.all(
    boss.objectives.map(async (o) => {
      const value = await metricValue(o.metric, from, to)
      return { ...o, label: METRIC_LABEL[o.metric], value, done: value >= o.target }
    }),
  )
  return { rows, allDone: rows.every((r) => r.done) }
}

export async function startBoss(bossId: string) {
  const month = monthKey(today())
  const boss = BOSSES.find((b) => b.id === bossId)
  if (!boss) throw new Error('Boss غير موجود')
  const stats = await computeStats()
  if (stats.level.level < boss.minLevel) throw new Error(`شرط الدخول: المستوى ${boss.minLevel}`)
  const existing = await db.bossRuns.get(month)
  if (existing) throw new Error('لديك معركة هذا الشهر بالفعل')
  await db.bossRuns.add({ id: month, bossId, month, startedAt: now().toISOString(), status: 'active' })
}

function report(boss: BossDef, rows: { label: string; value: number; target: number; done: boolean }[], won: boolean) {
  const lines = rows.map((r) => `${r.done ? '✔' : '✘'} ${r.label}: ${r.value} / ${r.target}`)
  const weakest = rows.filter((r) => !r.done).sort((a, b) => a.value / a.target - b.value / b.target)[0]
  return [
    won ? `[BOSS DEFEATED] ${boss.nameEn}` : `[BATTLE LOST] ${boss.nameEn}`,
    ...lines,
    won ? `المكافأة: ${boss.reward.xp} XP + لقب "${boss.reward.title}"` : `أضعف هدف: ${weakest?.label ?? '-'}. لم تخسر أي XP؛ ركز عليه الشهر القادم.`,
  ].join('\n')
}

/** Resolves active battles: won as soon as all objectives are met; lost when the month ends. */
export async function resolveBosses() {
  const runs = await db.bossRuns.where('status').equals('active').toArray()
  for (const run of runs) {
    const boss = BOSSES.find((b) => b.id === run.bossId)
    if (!boss) continue
    const { rows, allDone } = await bossProgress(boss, run.month)
    if (allDone) {
      await awardXp({ id: `boss|${run.id}`, at: now().toISOString(), date: today(), amount: boss.reward.xp, attrs: splitAttrs(boss.reward.xp, { END: 2, DIS: 2, STR: 1, INT: 1, WIS: 1 }), source: 'boss', label: `Boss: ${boss.name}` })
      await db.bossRuns.update(run.id, { status: 'won', endedAt: now().toISOString(), report: report(boss, rows, true) })
    } else if (monthEnd(monthStart(run.month + '-01')) < today()) {
      await db.bossRuns.update(run.id, { status: 'lost', endedAt: now().toISOString(), report: report(boss, rows, false) })
    }
  }
}

export async function checkAchievements(stats?: Stats) {
  const s = stats ?? (await computeStats())
  const unlocked = new Set((await db.achievements.toArray()).map((a) => a.id))
  const fresh: string[] = []
  for (const a of ACHIEVEMENTS) {
    if (unlocked.has(a.id) || !a.check(s)) continue
    await db.achievements.put({ id: a.id, at: now().toISOString() })
    await awardXp({ id: `ach|${a.id}`, at: now().toISOString(), date: today(), amount: a.xp, attrs: splitAttrs(a.xp, { END: 1, DIS: 1 }), source: 'achievement', label: `إنجاز: ${a.name}` })
    fresh.push(a.id)
  }
  return fresh
}

export function rewardReady(r: Reward, s: Stats) {
  const v = r.condition.value
  switch (r.condition.type) {
    case 'level':
      return s.level.level >= v
    case 'streak':
      return s.bestStreak >= v
    case 'xp':
      return s.totalXp >= v
    case 'boss':
      return s.rankStats.bossesWon >= v
    case 'books':
      return s.rankStats.booksDone >= v
  }
}
export async function refreshRewards(s: Stats) {
  const rewards = await db.rewards.toArray()
  for (const r of rewards) {
    if (r.status === 'locked' && rewardReady(r, s)) await db.rewards.update(r.id!, { status: 'available' })
  }
}
/** Spending claimed this month on real rewards (for the budget guard). */
export async function monthlyRewardSpend() {
  const m = monthKey(today())
  return (await db.rewards.toArray()).filter((r) => r.status === 'claimed' && r.claimedAt?.slice(0, 7) === m).reduce((s, r) => s + (r.cost ?? 0), 0)
}
