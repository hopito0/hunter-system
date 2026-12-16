import Dexie, { type Table } from 'dexie'
import type {
  AchievementUnlock,
  BookProgress,
  BossRun,
  DayStatus,
  EnglishLog,
  Food,
  FriendCard,
  Meal,
  MealTemplate,
  Note,
  Profile,
  QuestInstance,
  QuestTemplate,
  ReadingLog,
  Reward,
  Setting,
  SkillProgress,
  Task,
  Vocab,
  WeightLog,
  Workout,
  XpEvent,
} from '../types'

export class HunterDB extends Dexie {
  profile!: Table<Profile, string>
  questTemplates!: Table<QuestTemplate, string>
  questInstances!: Table<QuestInstance, string>
  tasks!: Table<Task, number>
  xpEvents!: Table<XpEvent, string>
  dayStatus!: Table<DayStatus, string>
  foods!: Table<Food, number>
  meals!: Table<Meal, number>
  mealTemplates!: Table<MealTemplate, number>
  weights!: Table<WeightLog, string>
  workouts!: Table<Workout, number>
  vocab!: Table<Vocab, number>
  englishLogs!: Table<EnglishLog, number>
  books!: Table<BookProgress, string>
  readingLogs!: Table<ReadingLog, number>
  skills!: Table<SkillProgress, string>
  notes!: Table<Note, number>
  bossRuns!: Table<BossRun, string>
  achievements!: Table<AchievementUnlock, string>
  rewards!: Table<Reward, number>
  settings!: Table<Setting, string>
  friends!: Table<FriendCard, string>

  constructor(name: string) {
    super(name)
    this.version(1).stores({
      profile: 'id',
      questTemplates: 'id, kind, area, active',
      questInstances: 'id, templateId, period, dueDate, status',
      tasks: '++id, dueDate, done',
      xpEvents: 'id, date, source',
      dayStatus: 'date',
      foods: '++id, name',
      meals: '++id, date',
      mealTemplates: '++id, name',
      weights: 'date',
      workouts: '++id, date',
      vocab: '++id, &word, due, level, learnedOn',
      englishLogs: '++id, date, kind',
      books: 'id, status',
      readingLogs: '++id, date, bookId',
      skills: 'id, skillId',
      notes: '++id, kind, category, date, *tags',
      bossRuns: 'id, status',
      achievements: 'id',
      rewards: '++id, status',
      settings: 'key',
      friends: 'id',
    })
  }
}

export const REAL_DB = 'hunter-system'
export const DEMO_DB = 'hunter-system-demo'

function pickDbName(): string {
  try {
    return localStorage.getItem('hunter-mode') === 'demo' ? DEMO_DB : REAL_DB
  } catch {
    return REAL_DB
  }
}

export let db = new HunterDB(pickDbName())
export const isDemo = () => db.name === DEMO_DB

/** Used by tests to get a fresh database. */
export function resetDbForTests(name = 'test-' + Math.random().toString(36).slice(2)) {
  db = new HunterDB(name)
  return db
}

export const TABLES = [
  'profile',
  'questTemplates',
  'questInstances',
  'tasks',
  'xpEvents',
  'dayStatus',
  'foods',
  'meals',
  'mealTemplates',
  'weights',
  'workouts',
  'vocab',
  'englishLogs',
  'books',
  'readingLogs',
  'skills',
  'notes',
  'bossRuns',
  'achievements',
  'rewards',
  'settings',
  'friends',
] as const
export type TableName = (typeof TABLES)[number]

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key)
  return (s?.value as T) ?? fallback
}
export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value })
}
