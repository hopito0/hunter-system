// Core data models for HUNTER SYSTEM. All records live in IndexedDB (see lib/db.ts).

export type Attr = 'STR' | 'INT' | 'DIS' | 'WIS' | 'COM' | 'END' | 'CRE'
export const ATTRS: Attr[] = ['STR', 'INT', 'DIS', 'WIS', 'COM', 'END', 'CRE']
export type AttrMap = Partial<Record<Attr, number>>

export type Difficulty = 'easy' | 'medium' | 'hard' | 'epic'
export type QuestKind = 'daily' | 'weekly' | 'monthly' | 'special'
export type Area = 'fitness' | 'nutrition' | 'english' | 'reading' | 'skill' | 'discipline' | 'mind'
export type Cefr = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
export type Sex = 'male' | 'female'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
export type Goal = 'lose' | 'maintain' | 'gain'

export interface Profile {
  id: 'me'
  name: string
  age: number
  heightCm: number
  weightKg: number
  sex: Sex
  activity: Activity
  goal: Goal
  englishLevel: Cefr
  englishTarget: Cefr
  restWeekdays: number[] // 0=Sunday … 6=Saturday: training rest days
  title?: string // equipped title
  aura?: string // equipped cosmetic
  monthlyRewardBudget?: number
  createdAt: string
  onboarded: boolean
}

/** How a quest is verified. Only `evidence` relies on the user's own words; everything else is checked against logged data. */
export type VerifyRule =
  | { type: 'workout' } // a workout session logged that day
  | { type: 'meals'; tolerance: number } // calories logged within ±tolerance of target
  | { type: 'pages'; min: number } // book pages logged that day
  | { type: 'vocabLearn'; min: number } // new words passed in the learn quiz that day
  | { type: 'vocabReview' } // all due reviews done (and at least 1 review or nothing due)
  | { type: 'sentences'; min: number } // sentences written that use today's words
  | { type: 'grammar'; minScore: number } // grammar exercise score
  | { type: 'readingEn' } // graded English text read + quiz passed
  | { type: 'til' } // "What did I learn today" entry
  | { type: 'skillDay' } // weekly skill day task submitted
  | { type: 'skillProject' } // weekly skill project submitted
  | { type: 'weeklyTest'; minScore: number }
  | { type: 'workoutsCount'; min: number } // in the quest period
  | { type: 'pagesCount'; min: number } // in the quest period
  | { type: 'evidence'; minChars: number } // user writes proof

export interface QuestTemplate {
  id: string
  title: string
  description?: string
  area: Area
  kind: QuestKind
  difficulty: Difficulty
  minutes: number
  importance: 1 | 2 | 3
  attrs: AttrMap // relative weights; XP is split across them
  verify: VerifyRule
  active: boolean
  builtin: boolean
  /** weekdays this daily quest is scheduled (undefined = every day) */
  weekdays?: number[]
  /** adaptive target scale, adjusted by the planner (1 = normal) */
  scale?: number
  createdAt: string
}

export type InstanceStatus = 'open' | 'done' | 'failed' | 'excused'
export interface QuestInstance {
  id: string // `${templateId}|${period}` — unique ⇒ a quest can't be counted twice
  templateId: string
  period: string // YYYY-MM-DD, YYYY-Www or YYYY-MM
  dueDate: string // may differ from period when rescheduled
  status: InstanceStatus
  completedAt?: string
  evidence?: string
  quality?: number
  xp?: number
}

/** One-off tasks that can be rescheduled / redistributed. */
export interface Task {
  id?: number
  title: string
  area: Area
  difficulty: Difficulty
  minutes: number
  dueDate: string
  done: boolean
  doneAt?: string
  evidence?: string
  rescheduledCount: number
  createdAt: string
}

/** Immutable ledger of XP. The primary key is a deterministic source key, so the same achievement can never be credited twice. */
export interface XpEvent {
  id: string
  at: string
  date: string
  amount: number
  attrs: AttrMap // attribute points awarded with this event
  source: 'quest' | 'task' | 'boss' | 'achievement' | 'book' | 'skill' | 'test' | 'bonus'
  label: string
}

export type DayStatusKind = 'rest' | 'vacation' | 'sick' | 'grace'
export interface DayStatus {
  date: string
  status: DayStatusKind
  note?: string
}

// ---------- Nutrition ----------
export interface Food {
  id?: number
  name: string
  kcal100: number
  protein100: number
  carbs100: number
  fat100: number
  source: string // label / website the user took values from
  createdAt: string
}
export interface MealItem {
  foodId?: number
  name: string
  grams?: number
  kcal: number
  protein: number
  carbs: number
  fat: number
}
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export interface Meal {
  id?: number
  date: string
  type: MealType
  items: MealItem[]
  createdAt: string
}
export interface MealTemplate {
  id?: number
  name: string
  items: MealItem[]
}
export interface WeightLog {
  date: string
  kg: number
}

// ---------- Training ----------
export interface SetEntry {
  reps: number
  weight: number
}
export interface ExerciseEntry {
  name: string
  sets: SetEntry[]
}
export interface Workout {
  id?: number
  date: string
  title: string
  minutes: number
  exercises: ExerciseEntry[]
  notes?: string
  createdAt: string
}
export interface WorkoutPlanDay {
  weekday: number
  title: string
  exercises: string[]
}

// ---------- English ----------
export interface Vocab {
  id?: number
  word: string
  meaning: string
  example?: string
  level: Cefr
  source: 'builtin' | 'user'
  addedAt: string
  learnedOn?: string // date the learn quiz was passed
  // SM-2 spaced repetition
  ease: number
  interval: number
  reps: number
  lapses: number
  due: string
}
export interface EnglishLog {
  id?: number
  date: string
  kind: 'learn' | 'review' | 'sentences' | 'grammar' | 'reading' | 'listening' | 'speaking' | 'weeklyTest' | 'quiz'
  ref?: string
  score?: number // 0..100
  count?: number
  minutes?: number
  text?: string
  createdAt: string
}

// ---------- Books ----------
export type BookStatus = 'planned' | 'current' | 'done' | 'paused'
export interface BookProgress {
  id: string // catalog id or `user-…`
  title: string
  author: string
  totalPages: number
  pagesRead: number
  status: BookStatus
  startedAt?: string
  finishedAt?: string
  summary?: string
  finalTest?: { answers: string[]; passedAt: string }
  application?: string
}
export interface ReadingLog {
  id?: number
  date: string
  bookId: string
  pages: number
  minutes: number
  createdAt: string
}

// ---------- Skills ----------
export interface SkillProgress {
  id: string // `${week}` e.g. 2026-W51
  skillId: string
  week: string
  days: Record<number, { text: string; at: string }> // day index 1..7
  quizScore?: number
  project?: { text: string; link?: string; at: string }
  selfEval?: { score: number; reflection: string; at: string }
  completedAt?: string
}

// ---------- Notes ----------
export type NoteKind = 'note' | 'quote' | 'summary' | 'til' | 'knowledge'
export interface Note {
  id?: number
  kind: NoteKind
  title: string
  body: string
  category: string
  tags: string[]
  link?: { type: 'book' | 'skill' | 'workout'; id: string; label: string }
  date: string
  createdAt: string
  updatedAt: string
}

// ---------- RPG ----------
export interface BossRun {
  id: string // month key
  bossId: string
  month: string
  startedAt: string
  status: 'active' | 'won' | 'lost'
  endedAt?: string
  report?: string
}
export interface AchievementUnlock {
  id: string
  at: string
}
export interface Reward {
  id?: number
  title: string
  description?: string
  condition: { type: 'level' | 'streak' | 'xp' | 'boss' | 'books'; value: number }
  cost?: number
  status: 'locked' | 'available' | 'claimed'
  claimedAt?: string
  createdAt: string
}
export interface Setting {
  key: string
  value: unknown
}

export interface FriendCard {
  id: string
  name: string
  level: number
  rank: string
  xp: number
  weekXp: number
  bestStreak: number
  importedAt: string
  generatedAt: string
}
