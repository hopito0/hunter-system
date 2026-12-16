import { addDays } from '../lib/dates'

export interface SrsState {
  ease: number
  interval: number
  reps: number
  lapses: number
  due: string
}
export const newSrs = (today: string): SrsState => ({ ease: 2.5, interval: 0, reps: 0, lapses: 0, due: today })

/**
 * SM-2 spaced repetition. grade: 0..5 (we use 1 = wrong, 3 = hard, 4 = good, 5 = easy).
 */
export function review(s: SrsState, grade: number, today: string): SrsState {
  let { ease, interval, reps, lapses } = s
  if (grade < 3) {
    reps = 0
    interval = 1
    lapses++
  } else {
    reps++
    interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(interval * ease)
  }
  ease = Math.max(1.3, ease + 0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02))
  ease = Math.round(ease * 100) / 100
  return { ease, interval, reps, lapses, due: addDays(today, interval) }
}
export const isMastered = (s: { interval: number }) => s.interval >= 21
