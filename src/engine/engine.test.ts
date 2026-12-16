import { describe, expect, it } from 'vitest'
import { questXp, levelFromXp, xpToNext, totalXpForLevel, splitAttrs, attrValue, rankFor, RANK_REQS, durationFactor } from './rpg'
import { computeStreak } from './streak'
import { bmr, tdee, targets, adherence, scaleFood, est1RM } from './nutrition'
import { review, newSrs, isMastered } from './srs'
import { addDays, weekKey, monthEnd } from '../lib/dates'

describe('XP formula', () => {
  it('base × duration × importance × quality', () => {
    expect(questXp('easy', 0, 1, 1)).toBe(10)
    expect(questXp('medium', 60, 1, 1)).toBe(30) // 20 × 1.5
    expect(questXp('hard', 120, 3, 1)).toBe(120) // 40 × 2 × 1.5
    expect(questXp('epic', 500, 3, 9)).toBe(Math.round(80 * 2 * 1.5 * 1.25)) // capped duration & quality
    expect(questXp('easy', 0, 1, 0)).toBe(5) // quality floor 0.5
    expect(durationFactor(-10)).toBe(1)
  })
  it('splits attribute points by weight', () => {
    expect(splitAttrs(40, { STR: 3, END: 1 })).toEqual({ STR: 30, END: 10 })
    expect(splitAttrs(40, {})).toEqual({})
  })
})

describe('levels', () => {
  it('starts at level 1 and is monotonic', () => {
    expect(levelFromXp(0).level).toBe(1)
    expect(levelFromXp(xpToNext(1) - 1).level).toBe(1)
    expect(levelFromXp(xpToNext(1)).level).toBe(2)
    let prev = 0
    for (let xp = 0; xp < 200000; xp += 997) {
      const l = levelFromXp(xp).level
      expect(l).toBeGreaterThanOrEqual(prev)
      prev = l
    }
  })
  it('totalXpForLevel matches levelFromXp', () => {
    for (const L of [2, 5, 10, 30, 60]) expect(levelFromXp(totalXpForLevel(L)).level).toBe(L)
  })
  it('level 60 needs roughly 150k XP (≈ 1.5 years of strong daily work)', () => {
    const t = totalXpForLevel(60)
    expect(t).toBeGreaterThan(120000)
    expect(t).toBeLessThan(200000)
  })
  it('attribute value = 10 + floor(sqrt(points))', () => {
    expect(attrValue(0)).toBe(10)
    expect(attrValue(99)).toBe(19)
    expect(attrValue(100)).toBe(20)
  })
})

describe('ranks', () => {
  const base = { level: 1, activeDays: 0, bossesWon: 0, booksDone: 0, testsPassed: 0, skillsDone: 0, english: 'A2' as const }
  it('E by default, D at level 5 + 7 days', () => {
    expect(rankFor(base)).toBe('E')
    expect(rankFor({ ...base, level: 5, activeDays: 7 })).toBe('D')
    expect(rankFor({ ...base, level: 50, activeDays: 6 })).toBe('E') // XP alone is not enough
  })
  it('requires every condition and earlier ranks', () => {
    const c = RANK_REQS[2]
    expect(rankFor({ ...base, ...c, english: 'A2' })).toBe('C')
    expect(rankFor({ ...base, ...c, bossesWon: 0, english: 'A2' })).toBe('D')
    const a = RANK_REQS[4]
    expect(rankFor({ ...base, ...a, english: 'A2' })).toBe('B') // A needs B1 English
    expect(rankFor({ ...base, ...a, english: 'B1' })).toBe('A')
  })
})

describe('streaks', () => {
  const start = '2026-12-01'
  const mk = (done: string[], opts: { excused?: string[]; rest?: number[]; today?: string } = {}) =>
    computeStreak({
      start,
      today: opts.today ?? '2026-12-10',
      scheduled: (d) => !(opts.rest ?? []).includes(new Date(d + 'T12:00').getDay()),
      excused: (d) => (opts.excused ?? []).includes(d),
      done: (d) => done.includes(d),
    })
  const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i))
  it('counts consecutive done days; today pending does not break', () => {
    expect(mk(days('2026-12-01', 9)).current).toBe(9)
  })
  it('a missed day breaks the streak but keeps best', () => {
    const r = mk([...days('2026-12-01', 5), ...days('2026-12-07', 3)])
    expect(r.current).toBe(3)
    expect(r.best).toBe(5)
  })
  it('excused (sick/vacation/grace) days are neutral', () => {
    const r = mk([...days('2026-12-01', 5), ...days('2026-12-07', 3)], { excused: ['2026-12-06'] })
    expect(r.current).toBe(8)
  })
  it('rest weekdays are neutral', () => {
    // 2026-12-06 is a Sunday
    const r = mk([...days('2026-12-01', 5), ...days('2026-12-07', 3)], { rest: [0] })
    expect(r.current).toBe(8)
  })
})

describe('nutrition', () => {
  it('Mifflin–St Jeor', () => {
    expect(bmr('male', 80, 180, 30)).toBe(1780) // 800 + 1125 − 150 + 5
    expect(bmr('female', 60, 165, 25)).toBe(1345) // 600 + 1031.25 − 125 − 161 = 1345.25
    expect(tdee(1780, 'moderate')).toBe(2759)
  })
  it('targets respect a safe floor and macros add up', () => {
    const t = targets({ sex: 'male', weightKg: 80, heightCm: 180, age: 30, activity: 'moderate', goal: 'lose' })
    expect(t.kcal).toBe(2259)
    expect(t.protein).toBe(160)
    const kcalFromMacros = t.protein * 4 + t.carbs * 4 + t.fat * 9
    expect(Math.abs(kcalFromMacros - t.kcal)).toBeLessThan(10)
    const small = targets({ sex: 'female', weightKg: 45, heightCm: 150, age: 60, activity: 'sedentary', goal: 'lose' })
    expect(small.kcal).toBeGreaterThanOrEqual(1200)
    expect(small.notes.length).toBe(1)
  })
  it('adherence', () => {
    expect(adherence(2000, 2000)).toBe(1.25)
    expect(adherence(2150, 2000)).toBe(1)
    expect(adherence(2300, 2000)).toBe(0)
    expect(adherence(0, 2000)).toBe(0)
  })
  it('scales per-100g values', () => {
    expect(scaleFood({ kcal100: 165, protein100: 31, carbs100: 0, fat100: 3.6 }, 150)).toEqual({ kcal: 248, protein: 46.5, carbs: 0, fat: 5.4 })
  })
  it('Epley 1RM', () => {
    expect(est1RM(100, 1)).toBe(100)
    expect(est1RM(100, 10)).toBe(133.3)
    expect(est1RM(0, 5)).toBe(0)
  })
})

describe('spaced repetition (SM-2)', () => {
  it('intervals grow 1 → 6 → ×ease; failure resets', () => {
    let s = newSrs('2026-12-01')
    s = review(s, 4, '2026-12-01')
    expect(s.interval).toBe(1)
    s = review(s, 4, '2026-12-02')
    expect(s.interval).toBe(6)
    s = review(s, 4, '2026-12-08')
    expect(s.interval).toBe(15)
    expect(s.due).toBe('2026-12-23')
    s = review(s, 1, '2026-12-23')
    expect(s.interval).toBe(1)
    expect(s.lapses).toBe(1)
    expect(s.ease).toBeGreaterThanOrEqual(1.3)
    expect(isMastered({ interval: 21 })).toBe(true)
  })
})

describe('dates', () => {
  it('ISO week keys and month ends', () => {
    expect(weekKey('2026-12-16')).toBe('2026-W51')
    expect(weekKey('2027-01-01')).toBe('2026-W53')
    expect(weekKey('2024-12-30')).toBe('2025-W01')
    expect(monthEnd('2028-02-10')).toBe('2028-02-29')
  })
})
