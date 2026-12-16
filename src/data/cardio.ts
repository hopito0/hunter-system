// 12-week conditioning (kondition) program: 3 sessions per week, progressing from run/walk intervals
// to 50 minutes of continuous easy running, tempo and interval work. Weeks 4 and 8 are lighter (recovery).
// Intensity scale (RPE 1–10): easy = you can talk in full sentences (Zone 2), tempo = 7/10, hard = 8–9/10.

export interface Segment {
  label: string
  seconds: number
  kind: 'warm' | 'easy' | 'run' | 'walk' | 'hard' | 'rest' | 'tempo' | 'test' | 'cool'
}
export interface CardioSession {
  key: string // W1S1
  week: number
  index: number
  title: string
  goal: string
  how: string
  segments: Segment[]
  isTest?: boolean
}

const m = (min: number) => Math.round(min * 60)
const warm = (min = 5): Segment => ({ label: 'إحماء: مشي سريع وتحريك المفاصل', seconds: m(min), kind: 'warm' })
const cool = (min = 5): Segment => ({ label: 'تهدئة: مشي بطيء ثم إطالة', seconds: m(min), kind: 'cool' })

function interval(run: number, walk: number, reps: number) {
  const segs: Segment[] = [warm()]
  for (let i = 0; i < reps; i++) {
    segs.push({ label: `جري خفيف (${i + 1}/${reps})`, seconds: m(run), kind: 'run' })
    if (i < reps - 1) segs.push({ label: 'مشي سريع للاستشفاء', seconds: m(walk), kind: 'walk' })
  }
  segs.push(cool())
  return { title: `جري/مشي ${reps} × ${run} د`, goal: 'بناء القاعدة الهوائية دون إرهاق المفاصل', how: 'الجري بسرعة تسمح لك بالكلام (4–5 من 10). إن تعبت كثيراً، أبطئ ولا تتوقف.', segments: segs }
}
function steady(min: number, walking = false) {
  return {
    title: walking ? `مشي سريع ${min} د (Zone 2)` : `جري هادئ متواصل ${min} د`,
    goal: 'تحمّل هوائي: قلب أقوى وتعافٍ أسرع',
    how: 'وتيرة سهلة جداً تستطيع فيها الكلام بجمل كاملة (Zone 2). التنفس من الأنف قدر الإمكان.',
    segments: [warm(), { label: walking ? 'مشي سريع متواصل' : 'جري هادئ متواصل', seconds: m(min), kind: 'easy' as const }, cool()],
  }
}
function hiit(work: number, rest: number, reps: number) {
  const segs: Segment[] = [warm(8)]
  for (let i = 0; i < reps; i++) {
    segs.push({ label: `جهد عالٍ 8/10 (${i + 1}/${reps})`, seconds: work, kind: 'hard' })
    segs.push({ label: 'راحة نشطة: مشي', seconds: rest, kind: 'rest' })
  }
  segs.push(cool())
  return { title: `فترات عالية ${reps} × ${work} ث`, goal: 'رفع القدرة القصوى (VO2max) والسرعة', how: 'جهد قوي لكن متحكم به، ليس سباقاً. حافظ على نفس السرعة في كل التكرارات.', segments: segs }
}
function tempo(min: number) {
  return { title: `جري إيقاعي ${min} د`, goal: 'رفع العتبة: الجري أسرع لفترة أطول', how: 'وتيرة "مريحة-صعبة" 7/10: تستطيع قول كلمات قليلة فقط.', segments: [warm(8), { label: 'جري إيقاعي 7/10', seconds: m(min), kind: 'tempo' as const }, cool()] }
}
function test() {
  return { title: 'اختبار كوبر 12 دقيقة', goal: 'قياس تقدّمك الحقيقي', how: 'اجرِ (أو امشِ إن لزم) أبعد مسافة ممكنة في 12 دقيقة على مسار مستوٍ، ثم سجّل المسافة بالأمتار (من ساعة/تطبيق خرائط أو مضمار 400م).', segments: [warm(8), { label: 'أقصى مسافة في 12 دقيقة', seconds: 720, kind: 'test' as const }, cool()], isTest: true }
}

type Def = ReturnType<typeof interval>
const PLAN: Def[][] = [
  [interval(1, 2, 6), steady(20, true), test()],
  [interval(2, 2, 6), steady(25, true), interval(2, 1.5, 7)],
  [interval(3, 2, 5), steady(30, true), interval(3, 1.5, 6)],
  [interval(4, 2, 4), steady(25, true), interval(5, 2, 3)],
  [interval(6, 1.5, 3), steady(20), hiit(30, 90, 6)],
  [interval(8, 1.5, 3), steady(25), test()],
  [steady(25), tempo(10), steady(30)],
  [steady(20), hiit(30, 60, 8), steady(30)],
  [steady(30), tempo(15), steady(40)],
  [hiit(45, 75, 8), steady(30), steady(45)],
  [tempo(20), hiit(60, 60, 6), steady(50)],
  [steady(30), tempo(20), test()],
]

export const CARDIO: CardioSession[] = PLAN.flatMap((week, w) =>
  week.map((s, i) => ({ ...s, key: `W${w + 1}S${i + 1}`, week: w + 1, index: i + 1 })),
)
export const sessionMinutes = (s: CardioSession) => Math.round(s.segments.reduce((a, x) => a + x.seconds, 0) / 60)

export const CARDIO_RULES = [
  '3 جلسات أسبوعياً بينها يوم راحة على الأقل. لا جلستان في يوم واحد.',
  'الأسبوعان 4 و8 أخف عمداً: الجسم يتقوى في الراحة.',
  'إن لم تستطع إكمال جلسة، كررها قبل الانتقال للتالية. التقدم ليس سباقاً.',
  'بديل الجري: دراجة، حبل، درج، أو سباحة بنفس المدة والشدة.',
  'ألم حاد في المفاصل أو الصدر = توقف فوراً واستشر مختصاً.',
]

/** Estimated VO2max from the Cooper test: (meters − 504.9) / 44.73 */
export const cooperVo2 = (meters: number) => Math.max(0, Math.round(((meters - 504.9) / 44.73) * 10) / 10)
