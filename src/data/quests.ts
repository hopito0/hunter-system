import type { QuestTemplate } from '../types'

type Seed = Omit<QuestTemplate, 'active' | 'builtin' | 'createdAt'>

export const DEFAULT_QUESTS: Seed[] = [
  // ---------------- Daily ----------------
  { id: 'd-train', title: 'التدريب البدني', description: 'سجّل حصة تدريب في صفحة التمارين (أيام الراحة مستثناة).', area: 'fitness', kind: 'daily', difficulty: 'hard', minutes: 45, importance: 3, attrs: { STR: 3, END: 1 }, verify: { type: 'workout' } },
  { id: 'd-meals', title: 'تغذية ضمن الهدف', description: 'سجّل وجباتك، ويجب أن يكون المجموع ضمن ±10% من سعراتك المستهدفة.', area: 'nutrition', kind: 'daily', difficulty: 'medium', minutes: 15, importance: 2, attrs: { DIS: 2, END: 1 }, verify: { type: 'meals', tolerance: 0.1 } },
  { id: 'd-read', title: 'قراءة الصفحات اليومية', description: 'سجّل الصفحات المقروءة من كتابك الحالي.', area: 'reading', kind: 'daily', difficulty: 'medium', minutes: 30, importance: 3, attrs: { INT: 2, WIS: 2 }, verify: { type: 'pages', min: 20 } },
  { id: 'd-vocab', title: 'تعلّم 10 كلمات إنجليزية', description: 'تُحتسب الكلمة فقط بعد اجتياز اختبارها.', area: 'english', kind: 'daily', difficulty: 'medium', minutes: 20, importance: 3, attrs: { INT: 1, COM: 2 }, verify: { type: 'vocabLearn', min: 10 } },
  { id: 'd-review', title: 'مراجعة الكلمات المستحقة', description: 'أنهِ جميع بطاقات المراجعة المتباعدة المستحقة اليوم.', area: 'english', kind: 'daily', difficulty: 'easy', minutes: 10, importance: 2, attrs: { INT: 1, DIS: 1 }, verify: { type: 'vocabReview' } },
  { id: 'd-sent', title: 'كتابة جمل بالكلمات الجديدة', description: 'اكتب 5 جمل، كل جملة تستخدم كلمة من كلماتك.', area: 'english', kind: 'daily', difficulty: 'medium', minutes: 15, importance: 2, attrs: { COM: 2, CRE: 1 }, verify: { type: 'sentences', min: 5 } },
  { id: 'd-grammar', title: 'تمرين القواعد', description: 'حل تمرين قواعد بنتيجة 70% فأعلى.', area: 'english', kind: 'daily', difficulty: 'medium', minutes: 15, importance: 2, attrs: { INT: 2, COM: 1 }, verify: { type: 'grammar', minScore: 70 } },
  { id: 'd-enread', title: 'قراءة نص إنجليزي واختبار قصير', description: 'اقرأ نصاً مناسباً لمستواك وأجب عن أسئلته (أو لخّص نصاً من اختيارك).', area: 'english', kind: 'daily', difficulty: 'medium', minutes: 20, importance: 2, attrs: { INT: 1, COM: 2 }, verify: { type: 'readingEn' } },
  { id: 'd-til', title: 'What Did I Learn Today?', description: 'اكتب أهم شيء تعلمته اليوم.', area: 'mind', kind: 'daily', difficulty: 'easy', minutes: 5, importance: 2, attrs: { WIS: 2, DIS: 1 }, verify: { type: 'til' } },
  { id: 'd-skill', title: 'مهمة المهارة الأسبوعية', description: 'نفّذ تمرين اليوم من خطة المهارة واكتب الناتج.', area: 'skill', kind: 'daily', difficulty: 'medium', minutes: 30, importance: 3, attrs: { CRE: 2, INT: 1 }, verify: { type: 'skillDay' } },
  // ---------------- Weekly ----------------
  { id: 'w-workouts', title: '4 حصص تدريب هذا الأسبوع', area: 'fitness', kind: 'weekly', difficulty: 'hard', minutes: 60, importance: 3, attrs: { STR: 2, END: 2 }, verify: { type: 'workoutsCount', min: 4 } },
  { id: 'w-pages', title: 'قراءة 120 صفحة هذا الأسبوع', area: 'reading', kind: 'weekly', difficulty: 'hard', minutes: 60, importance: 3, attrs: { INT: 2, WIS: 1, END: 1 }, verify: { type: 'pagesCount', min: 120 } },
  { id: 'w-test', title: 'الاختبار الإنجليزي الأسبوعي', description: 'اجتز الاختبار الأسبوعي بنتيجة 70% فأعلى.', area: 'english', kind: 'weekly', difficulty: 'hard', minutes: 30, importance: 3, attrs: { INT: 2, COM: 2 }, verify: { type: 'weeklyTest', minScore: 70 } },
  { id: 'w-project', title: 'تسليم مشروع المهارة', description: 'المشاهدة ليست دليلاً: سلّم ناتجاً عملياً يثبت المهارة.', area: 'skill', kind: 'weekly', difficulty: 'epic', minutes: 90, importance: 3, attrs: { CRE: 3, INT: 1 }, verify: { type: 'skillProject' } },
  // ---------------- Monthly ----------------
  { id: 'm-workouts', title: '16 حصة تدريب هذا الشهر', area: 'fitness', kind: 'monthly', difficulty: 'epic', minutes: 120, importance: 3, attrs: { STR: 2, END: 3 }, verify: { type: 'workoutsCount', min: 16 } },
  { id: 'm-pages', title: 'قراءة 500 صفحة هذا الشهر', area: 'reading', kind: 'monthly', difficulty: 'epic', minutes: 120, importance: 3, attrs: { INT: 2, WIS: 2, END: 1 }, verify: { type: 'pagesCount', min: 500 } },
]

export const AREA_LABEL: Record<string, string> = {
  fitness: 'اللياقة',
  nutrition: 'التغذية',
  english: 'الإنجليزية',
  reading: 'القراءة',
  skill: 'المهارات',
  discipline: 'الانضباط',
  mind: 'التفكير',
}
export const DIFF_LABEL: Record<string, string> = { easy: 'سهلة', medium: 'متوسطة', hard: 'صعبة', epic: 'ملحمية' }
export const KIND_LABEL: Record<string, string> = { daily: 'يومية', weekly: 'أسبوعية', monthly: 'شهرية', special: 'خاصة' }
