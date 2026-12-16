import { beforeEach, describe, expect, it } from 'vitest'
import { resetDbForTests, db } from '../lib/db'
import { setNow } from '../lib/dates'
import { createProfile, refresh } from './boot'
import { instanceId } from './quests'
import { cardioStats, completeCardio, getCardioProgress, nextSession, unmarkCardio } from './cardio'
import { CARDIO, cooperVo2, sessionMinutes } from '../data/cardio'

const T0 = '2026-12-10'
beforeEach(async () => {
  resetDbForTests()
  setNow(new Date(T0 + 'T10:00:00'))
  await createProfile({ name: 'T', age: 30, heightCm: 180, weightKg: 80, sex: 'male', activity: 'moderate', goal: 'lose', englishLevel: 'A2', englishTarget: 'B2', restWeekdays: [5] })
})

describe('cardio program', () => {
  it('has 36 sessions with 3 Cooper tests and sane durations', () => {
    expect(CARDIO).toHaveLength(36)
    expect(CARDIO.filter((s) => s.isTest).map((s) => s.key)).toEqual(['W1S3', 'W6S3', 'W12S3'])
    for (const s of CARDIO) {
      expect(sessionMinutes(s)).toBeGreaterThanOrEqual(15)
      expect(sessionMinutes(s)).toBeLessThanOrEqual(65)
    }
    expect(cooperVo2(2400)).toBeCloseTo(42.4, 1)
  })

  it('completing a session saves a workout, completes the training quest and advances', async () => {
    const p0 = await getCardioProgress()
    expect(nextSession(p0)?.key).toBe('W1S1')
    await completeCardio('W1S1')
    const w = await db.workouts.toArray()
    expect(w).toHaveLength(1)
    expect(w[0].title).toContain('W1S1')
    await refresh()
    expect((await db.questInstances.get(instanceId('d-train', T0)))?.status).toBe('done')
    const p1 = await getCardioProgress()
    expect(nextSession(p1)?.key).toBe('W1S2')
    await expect(completeCardio('W1S1')).rejects.toThrow()
  })

  it('a Cooper test requires meters and records VO2', async () => {
    await expect(completeCardio('W1S3')).rejects.toThrow()
    await completeCardio('W1S3', { meters: 2100 })
    const st = cardioStats(await getCardioProgress())
    expect(st.lastTest?.meters).toBe(2100)
    expect(st.vo2).toBe(cooperVo2(2100))
    await unmarkCardio('W1S3')
    expect((await getCardioProgress()).tests).toHaveLength(0)
  })
})
