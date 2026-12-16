import { db } from '../lib/db'
import { addDays, now, today } from '../lib/dates'
import { seedQuestsIfNeeded, syncQuests, evaluateOpen } from './quests'
import { checkAchievements, refreshRewards, resolveBosses } from './progress'
import { computeStats } from './stats'
import { BUILTIN_VOCAB } from '../data/vocab'
import { newSrs, review } from '../engine/srs'
import type { Profile } from '../types'

let running: Promise<void> | null = null

/** Runs on start and after every logged action: verifies quests, resolves bosses, unlocks achievements. */
export function refresh(full = false): Promise<void> {
  if (running) return running.then(() => (full ? refresh(true) : undefined))
  running = (async () => {
    try {
      if (!(await db.profile.get('me'))?.onboarded) return
      await seedQuestsIfNeeded()
      if (full) await syncQuests()
      else await evaluateOpen()
      await resolveBosses()
      const s = await computeStats()
      const fresh = await checkAchievements(s)
      await refreshRewards(fresh.length ? await computeStats() : s)
    } finally {
      running = null
    }
  })()
  return running
}

export async function createProfile(p: Omit<Profile, 'id' | 'createdAt' | 'onboarded'>) {
  await db.profile.put({ ...p, id: 'me', createdAt: now().toISOString(), onboarded: true })
  await seedQuestsIfNeeded()
  await refresh(true)
}

/** Demo data lives in a separate database (hunter-system-demo) and never touches real data. */
export async function seedDemo() {
  if (await db.profile.get('me')) return
  const t = today()
  await db.profile.put({ id: 'me', name: 'صياد تجريبي', age: 27, heightCm: 178, weightKg: 82, sex: 'male', activity: 'moderate', goal: 'lose', englishLevel: 'A2', englishTarget: 'B2', restWeekdays: [5], createdAt: new Date(addDays(t, -13)).toISOString(), onboarded: true })
  await seedQuestsIfNeeded()
  const start = addDays(t, -13)
  await db.questTemplates.toCollection().modify({ createdAt: start })
  const foodId = await db.foods.add({ name: '[تجريبي] صدر دجاج مطبوخ', kcal100: 165, protein100: 31, carbs100: 0, fat100: 3.6, source: 'بيانات تجريبية', createdAt: now().toISOString() })
  await db.books.add({ id: 'atomic-habits', title: 'Atomic Habits', author: 'James Clear', totalPages: 320, pagesRead: 0, status: 'current', startedAt: now().toISOString() })
  let pagesRead = 0
  for (let i = 13; i >= 1; i--) {
    const d = addDays(t, -i)
    if (i % 3 !== 0) await db.workouts.add({ date: d, title: 'Push', minutes: 50, exercises: [{ name: 'Bench Press', sets: [{ reps: 8, weight: 60 + (13 - i) }, { reps: 8, weight: 60 + (13 - i) }] }, { name: 'Overhead Press', sets: [{ reps: 10, weight: 35 }] }], createdAt: now().toISOString() })
    if (i % 4 !== 0) {
      await db.readingLogs.add({ date: d, bookId: 'atomic-habits', pages: 20, minutes: 30, createdAt: now().toISOString() })
      pagesRead += 20
    }
    await db.meals.add({ date: d, type: 'lunch', items: [{ foodId, name: '[تجريبي] وجبة', grams: 300, kcal: 2000 + (i % 3) * 150, protein: 150, carbs: 200, fat: 60 }], createdAt: now().toISOString() })
    await db.weights.put({ date: d, kg: 82 + i * 0.1 })
    await db.notes.add({ kind: 'til', title: 'تعلمت اليوم', body: `[تجريبي] فكرة رقم ${14 - i}`, category: 'عام', tags: [], date: d, createdAt: now().toISOString(), updatedAt: now().toISOString() })
  }
  await db.books.update('atomic-habits', { pagesRead })
  for (const [i, w] of BUILTIN_VOCAB.slice(0, 40).entries()) {
    const d = addDays(t, -Math.floor(i / 10) - 1)
    await db.vocab.add({ ...w, source: 'builtin', addedAt: now().toISOString(), learnedOn: d, ...review(newSrs(d), 4, d) })
  }
  await db.settings.put({ key: 'lastSync', value: start })
  await syncQuests()
}
