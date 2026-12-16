import { addDays } from '../lib/dates'

export interface StreakInput {
  start: string // first day the habit existed
  today: string
  scheduled: (date: string) => boolean // is the habit expected on this weekday?
  excused: (date: string) => boolean // rest / vacation / sick / grace day
  done: (date: string) => boolean
}
export interface StreakResult {
  current: number
  best: number
  lastBreak?: string
}

/**
 * Per-habit streak.
 * - a completed scheduled day adds 1
 * - unscheduled or excused days are neutral (they neither add nor break)
 * - a missed scheduled day breaks the streak (but never removes XP)
 * - today is pending until it ends, so it never breaks the streak
 */
export function computeStreak({ start, today, scheduled, excused, done }: StreakInput): StreakResult {
  let current = 0
  let best = 0
  let lastBreak: string | undefined
  for (let d = start; d <= today; d = addDays(d, 1)) {
    if (done(d)) {
      current++
      best = Math.max(best, current)
      continue
    }
    if (!scheduled(d) || excused(d)) continue
    if (d === today) continue
    if (current > 0) lastBreak = d
    current = 0
  }
  return { current, best, lastBreak }
}
