import { beforeEach, describe, expect, it } from 'vitest'
import { resetDbForTests, db } from '../lib/db'
import { setNow, addDays } from '../lib/dates'
import { createProfile, refresh } from './boot'
import { completeInstance, setDayStatus, streaks, syncQuests, addTask, completeTask, rescheduleTask, instanceId } from './quests'
import { exportAll, importBackup, validateBackup } from './backup'
import { computeStats } from './stats'
import { addWord, markLearned, sentenceUsesWord } from './english'
import { logPages, startBook, finishBook, submitSkillDay } from './learning'
import { redistributeOverdue } from './reports'

const T0 = '2026-12-10'
const at = (k: string) => new Date(k + 'T10:00:00')

async function boot() {
  resetDbForTests()
  setNow(at(T0))
  await createProfile({ name: 'Test', age: 30, heightCm: 180, weightKg: 80, sex: 'male', activity: 'moderate', goal: 'lose', englishLevel: 'A2', englishTarget: 'B2', restWeekdays: [5] })
}
const xp = async () => (await db.xpEvents.toArray()).reduce((s, e) => s + e.amount, 0)

describe('quests & XP', () => {
  beforeEach(boot)

  it('creates today instances and auto-completes the workout quest from logged data', async () => {
    const inst = await db.questInstances.get(instanceId('d-train', T0))
    expect(inst?.status).toBe('open')
    await db.workouts.add({ date: T0, title: 'Legs', minutes: 45, exercises: [], createdAt: '' })
    await refresh()
    expect((await db.questInstances.get(instanceId('d-train', T0)))?.status).toBe('done')
    expect(await xp()).toBeGreaterThan(0)
  })

  it('never credits the same quest twice', async () => {
    const id = instanceId('d-til', T0)
    const a = await completeInstance(id, 1)
    const b = await completeInstance(id, 1)
    await Promise.all([completeInstance(id, 1), completeInstance(id, 1)])
    expect(a).toBeGreaterThan(0)
    expect(b).toBe(0)
    expect((await db.xpEvents.toArray()).filter((e) => e.id === 'quest|' + id)).toHaveLength(1)
  })

  it('missed days fail, streak breaks, XP is kept; excused days do not break', async () => {
    await db.notes.add({ kind: 'til', title: 'x', body: 'x', category: '', tags: [], date: T0, createdAt: '', updatedAt: '' })
    await refresh()
    const before = await xp()
    setNow(at(addDays(T0, 2))) // skip a day
    await syncQuests()
    expect((await db.questInstances.get(instanceId('d-til', addDays(T0, 1))))?.status).toBe('failed')
    let s = (await streaks()).find((x) => x.template.id === 'd-til')!
    expect(s.current).toBe(0)
    expect(s.best).toBe(1)
    expect(await xp()).toBe(before)
    await setDayStatus({ date: addDays(T0, 1), status: 'sick' })
    expect((await db.questInstances.get(instanceId('d-til', addDays(T0, 1))))?.status).toBe('excused')
    s = (await streaks()).find((x) => x.template.id === 'd-til')!
    expect(s.current).toBe(1)
  })

  it('rest weekdays do not schedule the training quest', async () => {
    // T0 is Thursday (4); rest day is Friday (5)
    setNow(at(addDays(T0, 1)))
    await syncQuests()
    expect(await db.questInstances.get(instanceId('d-train', addDays(T0, 1)))).toBeUndefined()
  })

  it('limits grace days per month', async () => {
    await setDayStatus({ date: T0, status: 'grace' })
    await setDayStatus({ date: addDays(T0, -1), status: 'grace' })
    await expect(setDayStatus({ date: addDays(T0, -2), status: 'grace' })).rejects.toThrow()
  })

  it('meals quest needs a closed day within ±10% of target', async () => {
    await db.meals.add({ date: T0, type: 'lunch', items: [{ name: 'x', kcal: 2259, protein: 0, carbs: 0, fat: 0 }], createdAt: '' })
    await refresh()
    expect((await db.questInstances.get(instanceId('d-meals', T0)))?.status).toBe('open') // not closed yet
    setNow(at(addDays(T0, 1)))
    await syncQuests()
    expect((await db.questInstances.get(instanceId('d-meals', T0)))?.status).toBe('done')
  })

  it('tasks need evidence, can be rescheduled and redistributed', async () => {
    const id = await addTask({ title: 'Call', area: 'discipline', difficulty: 'easy', minutes: 10, dueDate: addDays(T0, -3) })
    await expect(completeTask(id, 'ok')).rejects.toThrow()
    await rescheduleTask(id, addDays(T0, -2))
    await redistributeOverdue()
    const t = await db.tasks.get(id)
    expect(t!.dueDate >= T0).toBe(true)
    expect(t!.rescheduledCount).toBe(2)
    expect(await completeTask(id, 'Called the bank and fixed it')).toBeGreaterThan(0)
    expect(await completeTask(id, 'Called the bank and fixed it')).toBe(0)
  })
})

describe('english, books, skills', () => {
  beforeEach(boot)
  it('words count only after passing the quiz', async () => {
    const id = await addWord({ word: 'resilient', meaning: 'صامد', level: 'B2', source: 'user' })
    await expect(addWord({ word: 'resilient', meaning: 'x', level: 'B2', source: 'user' })).rejects.toThrow()
    expect((await computeStats()).wordsLearned).toBe(0)
    expect(await markLearned(id)).toBe(true)
    expect(await markLearned(id)).toBe(false)
    expect((await computeStats()).wordsLearned).toBe(1)
  })
  it('sentence check', () => {
    expect(sentenceUsesWord('I try to be resilient every day', ['resilient'])).toBe('resilient')
    expect(sentenceUsesWord('She achieved her goals', ['achieve'])).toBe('achieve')
    expect(sentenceUsesWord('resilient', ['resilient'])).toBeNull()
    expect(sentenceUsesWord('I like apples very much', ['resilient'])).toBeNull()
  })
  it('a book cannot be finished without pages, summary and test', async () => {
    await startBook('art-of-war')
    await expect(finishBook('art-of-war', 'short', ['a', 'b', 'c'], 'x')).rejects.toThrow()
    const logged = await logPages('art-of-war', 500, 60)
    expect(logged).toBe(110) // capped at total pages
    const long = (n: number) => Array(n).fill('word').join(' ')
    await expect(finishBook('art-of-war', long(79), [long(30), long(30), long(30)], long(25))).rejects.toThrow()
    const gained = await finishBook('art-of-war', long(80), [long(30), long(30), long(30)], long(25))
    expect(gained).toBeGreaterThan(0)
    expect((await computeStats()).rankStats.booksDone).toBe(1)
  })
  it('skill day needs written output, one per day', async () => {
    const wk = '2026-W50'
    await expect(submitSkillDay(wk, 1, 'watched a video')).rejects.toThrow()
    const text = Array(31).fill('done').join(' ')
    await submitSkillDay(wk, 1, text)
    await expect(submitSkillDay(wk, 2, text)).rejects.toThrow()
    await refresh()
    expect((await db.questInstances.get(instanceId('d-skill', T0)))?.status).toBe('done')
  })
})

describe('backup', () => {
  beforeEach(boot)
  it('round-trips all data and rejects bad files', async () => {
    await db.notes.add({ kind: 'note', title: 'keep me', body: 'b', category: 'c', tags: ['t'], date: T0, createdAt: '', updatedAt: '' })
    const file = JSON.parse(JSON.stringify(await exportAll()))
    await db.notes.clear()
    await importBackup(file)
    expect((await db.notes.toArray())[0].title).toBe('keep me')
    expect(() => validateBackup({ app: 'other' })).toThrow()
    expect(() => validateBackup({ app: 'hunter-system', schema: 1, data: { evil: [] } })).toThrow()
    const count = await db.notes.count()
    await expect(importBackup({ app: 'hunter-system', schema: 1, data: { notes: [{ id: 1 }, { id: 1 }] } })).rejects.toThrow()
    expect(await db.notes.count()).toBe(count) // atomic: failed import changes nothing
  })
})
