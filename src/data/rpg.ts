import type { Stats } from '../services/stats'

export type BossMetric = 'workouts' | 'pages' | 'words' | 'mealsDays' | 'skillProjects' | 'til' | 'tests80' | 'books' | 'dailyPct' | 'knowledge'
export const METRIC_LABEL: Record<BossMetric, string> = {
  workouts: 'حصص تدريب',
  pages: 'صفحات مقروءة',
  words: 'كلمات إنجليزية مكتسبة',
  mealsDays: 'أيام تغذية ضمن الهدف',
  skillProjects: 'مشاريع مهارات مسلّمة',
  til: 'تدوينات "ماذا تعلمت"',
  tests80: 'اختبارات أسبوعية ≥ 80%',
  books: 'كتب مكتملة',
  dailyPct: 'نسبة إنجاز المهام اليومية %',
  knowledge: 'ملاحظات معرفية',
}

export interface BossDef {
  id: string
  name: string
  nameEn: string
  lore: string
  difficulty: 1 | 2 | 3 | 4 | 5
  minLevel: number
  objectives: { metric: BossMetric; target: number }[]
  reward: { xp: number; title: string; badge: string }
}

export const BOSSES: BossDef[] = [
  { id: 'library-warden', name: 'حارس المكتبة', nameEn: 'The Library Warden', lore: 'حارس قديم لا يسمح بالمرور إلا لمن أتم كتاباً كاملاً.', difficulty: 2, minLevel: 1, objectives: [{ metric: 'books', target: 1 }, { metric: 'pages', target: 300 }], reward: { xp: 600, title: 'قارئ الظلال', badge: '📕' } },
  { id: 'iron-giant', name: 'العملاق الحديدي', nameEn: 'The Iron Giant', lore: 'لا يسقط إلا أمام من يعود إلى الحديد مرة بعد مرة.', difficulty: 3, minLevel: 3, objectives: [{ metric: 'workouts', target: 16 }], reward: { xp: 700, title: 'قاهر الحديد', badge: '🛡️' } },
  { id: 'word-wraith', name: 'شبح الكلمات', nameEn: 'The Word Wraith', lore: 'يتغذى على الكلمات المنسية. هزيمته تتطلب ذاكرة صلبة.', difficulty: 3, minLevel: 3, objectives: [{ metric: 'words', target: 150 }, { metric: 'tests80', target: 2 }], reward: { xp: 700, title: 'آكل الكلمات', badge: '🗝️' } },
  { id: 'discipline-lord', name: 'سيد الفوضى', nameEn: 'Lord of Chaos', lore: 'يهزم كل من يأكل دون حساب. الانضباط وحده يكسر سلاسله.', difficulty: 3, minLevel: 5, objectives: [{ metric: 'mealsDays', target: 22 }], reward: { xp: 700, title: 'سيد الانضباط', badge: '⚖️' } },
  { id: 'architect', name: 'المعماري الصامت', nameEn: 'The Silent Architect', lore: 'يحترم فقط من يبني أشياء حقيقية بيديه.', difficulty: 4, minLevel: 6, objectives: [{ metric: 'skillProjects', target: 3 }], reward: { xp: 900, title: 'الصانع', badge: '🛠️' } },
  { id: 'chronicler', name: 'المؤرخ الأعمى', nameEn: 'The Blind Chronicler', lore: 'لا يرى إلا ما دونته بيدك من معرفة.', difficulty: 2, minLevel: 4, objectives: [{ metric: 'til', target: 25 }, { metric: 'knowledge', target: 10 }], reward: { xp: 600, title: 'حافظ المعرفة', badge: '📜' } },
  { id: 'page-storm', name: 'عاصفة الصفحات', nameEn: 'The Page Storm', lore: 'إعصار من الورق، لا ينجو منه إلا القارئ الثابت.', difficulty: 4, minLevel: 8, objectives: [{ metric: 'pages', target: 600 }, { metric: 'books', target: 1 }], reward: { xp: 900, title: 'سيد العاصفة', badge: '🌪️' } },
  { id: 'tongue-hydra', name: 'هيدرا الألسنة', nameEn: 'The Tongue Hydra', lore: 'كل رأس يتحدث بلغة. اقطعها بالاختبارات.', difficulty: 4, minLevel: 10, objectives: [{ metric: 'tests80', target: 3 }, { metric: 'words', target: 120 }], reward: { xp: 900, title: 'لسان الصياد', badge: '🐉' } },
  { id: 'balanced-knight', name: 'الفارس المتوازن', nameEn: 'The Balanced Knight', lore: 'يقاتل بالسيف والكتاب معاً. عليك أن تفعل المثل.', difficulty: 5, minLevel: 12, objectives: [{ metric: 'workouts', target: 12 }, { metric: 'pages', target: 300 }, { metric: 'words', target: 100 }], reward: { xp: 1200, title: 'المحارب المتكامل', badge: '⚔️' } },
  { id: 'chain-king', name: 'ملك السلاسل', nameEn: 'The Chain King', lore: 'سلاسله تنكسر فقط أمام الالتزام اليومي.', difficulty: 5, minLevel: 12, objectives: [{ metric: 'dailyPct', target: 80 }], reward: { xp: 1200, title: 'كاسر السلاسل', badge: '⛓️' } },
  { id: 'explorer', name: 'المستكشف التائه', nameEn: 'The Lost Explorer', lore: 'يحتاج خريطة معرفة لا يرسمها إلا قارئ يدون.', difficulty: 3, minLevel: 6, objectives: [{ metric: 'knowledge', target: 20 }, { metric: 'books', target: 1 }], reward: { xp: 800, title: 'رسام الخرائط', badge: '🧭' } },
  { id: 'monarch-trial', name: 'محاكمة العاهل', nameEn: "The Monarch's Trial", lore: 'الاختبار الأخير لكل شهر: كل المحاور في آن واحد.', difficulty: 5, minLevel: 15, objectives: [{ metric: 'dailyPct', target: 75 }, { metric: 'workouts', target: 12 }, { metric: 'books', target: 1 }, { metric: 'skillProjects', target: 2 }], reward: { xp: 1500, title: 'المختار', badge: '👑' } },
]

export interface AchievementDef {
  id: string
  name: string
  desc: string
  hidden?: boolean
  xp: number
  title?: string
  check: (s: Stats) => boolean
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-quest', name: 'الصحوة', desc: 'أكمل أول مهمة.', xp: 20, check: (s) => s.questsDone >= 1 },
  { id: 'quests-50', name: 'صياد مبتدئ', desc: 'أكمل 50 مهمة.', xp: 100, check: (s) => s.questsDone >= 50 },
  { id: 'quests-300', name: 'صياد محترف', desc: 'أكمل 300 مهمة.', xp: 300, title: 'الصياد المحترف', check: (s) => s.questsDone >= 300 },
  { id: 'level-5', name: 'أول ارتقاء', desc: 'بلغ المستوى 5.', xp: 50, check: (s) => s.level.level >= 5 },
  { id: 'level-20', name: 'نجم صاعد', desc: 'بلغ المستوى 20.', xp: 200, check: (s) => s.level.level >= 20 },
  { id: 'level-40', name: 'نخبة', desc: 'بلغ المستوى 40.', xp: 400, title: 'النخبة', check: (s) => s.level.level >= 40 },
  { id: 'workout-1', name: 'أول قطرة عرق', desc: 'سجّل أول حصة تدريب.', xp: 20, check: (s) => s.workouts >= 1 },
  { id: 'workout-50', name: 'جسد من حديد', desc: 'سجّل 50 حصة تدريب.', xp: 200, check: (s) => s.workouts >= 50 },
  { id: 'workout-200', name: 'آلة التدريب', desc: 'سجّل 200 حصة تدريب.', xp: 500, title: 'الحديد الحي', check: (s) => s.workouts >= 200 },
  { id: 'pages-500', name: 'دودة الكتب', desc: 'اقرأ 500 صفحة.', xp: 100, check: (s) => s.pages >= 500 },
  { id: 'pages-3000', name: 'مكتبة متنقلة', desc: 'اقرأ 3000 صفحة.', xp: 300, check: (s) => s.pages >= 3000 },
  { id: 'book-1', name: 'الكتاب الأول', desc: 'أكمل أول كتاب.', xp: 100, check: (s) => s.rankStats.booksDone >= 1 },
  { id: 'book-12', name: 'عام القراءة', desc: 'أكمل 12 كتاباً.', xp: 600, title: 'الحكيم', check: (s) => s.rankStats.booksDone >= 12 },
  { id: 'words-100', name: 'مئة كلمة', desc: 'تعلّم 100 كلمة.', xp: 100, check: (s) => s.wordsLearned >= 100 },
  { id: 'words-mastered-100', name: 'ذاكرة فولاذية', desc: 'أتقن 100 كلمة في المراجعة المتباعدة.', xp: 300, check: (s) => s.wordsMastered >= 100 },
  { id: 'streak-7', name: 'أسبوع كامل', desc: 'ستريك 7 أيام في أي عادة.', xp: 70, check: (s) => s.bestStreak >= 7 },
  { id: 'streak-30', name: 'شهر بلا انقطاع', desc: 'ستريك 30 يوماً.', xp: 300, title: 'الثابت', check: (s) => s.bestStreak >= 30 },
  { id: 'streak-100', name: 'المئوية', desc: 'ستريك 100 يوم.', xp: 1000, title: 'الذي لا ينكسر', check: (s) => s.bestStreak >= 100 },
  { id: 'til-30', name: 'عقل متعلم', desc: '30 تدوينة "ماذا تعلمت اليوم".', xp: 150, check: (s) => s.til >= 30 },
  { id: 'boss-1', name: 'قاتل الزعماء', desc: 'اهزم أول Boss.', xp: 150, check: (s) => s.rankStats.bossesWon >= 1 },
  { id: 'rank-c', name: 'رتبة C', desc: 'ارتقِ إلى الرتبة C.', xp: 200, check: (s) => ['C', 'B', 'A', 'S', 'SS'].includes(s.rank) },
  { id: 'rank-a', name: 'رتبة A', desc: 'ارتقِ إلى الرتبة A.', xp: 800, check: (s) => ['A', 'S', 'SS'].includes(s.rank) },
  // ---- hidden ----
  { id: 'h-balanced', name: '؟؟؟ التوازن', desc: 'كل سماتك السبع فوق 15.', hidden: true, xp: 400, title: 'المتوازن', check: (s) => Object.values(s.attrPoints).every((p) => p >= 36) },
  { id: 'h-scholar', name: '؟؟؟ العالِم', desc: 'INT أعلى من 30.', hidden: true, xp: 400, check: (s) => s.attrPoints.INT >= 441 },
  { id: 'h-titan', name: '؟؟؟ العملاق', desc: 'STR أعلى من 30.', hidden: true, xp: 400, check: (s) => s.attrPoints.STR >= 441 },
  { id: 'h-notes', name: '؟؟؟ الأرشيف', desc: '100 ملاحظة في قاعدة المعرفة.', hidden: true, xp: 300, check: (s) => s.notes >= 100 },
  { id: 'h-task', name: '؟؟؟ صياد المهام الجانبية', desc: 'أنجز 20 مهمة خاصة.', hidden: true, xp: 200, check: (s) => s.tasksDone >= 20 },
]

/** Cosmetic auras unlocked by rank. */
export const AURAS: { id: string; name: string; rank: string; color: string }[] = [
  { id: 'none', name: 'بلا هالة', rank: 'E', color: 'transparent' },
  { id: 'azure', name: 'الهالة الزرقاء', rank: 'D', color: '#2f8cff' },
  { id: 'violet', name: 'الهالة البنفسجية', rank: 'C', color: '#8b5cf6' },
  { id: 'crimson', name: 'الهالة القرمزية', rank: 'B', color: '#ef4444' },
  { id: 'gold', name: 'الهالة الذهبية', rank: 'A', color: '#f59e0b' },
  { id: 'shadow', name: 'هالة الظل', rank: 'S', color: '#a855f7' },
  { id: 'monarch', name: 'هالة العاهل', rank: 'SS', color: '#e0f2fe' },
]
