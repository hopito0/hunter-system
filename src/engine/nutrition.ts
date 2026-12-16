import type { Activity, Goal, MealItem, Sex } from '../types'

export const ACTIVITY_FACTOR: Record<Activity, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
}
export const ACTIVITY_LABEL: Record<Activity, string> = {
  sedentary: 'خامل (عمل مكتبي بلا تمارين)',
  light: 'خفيف (1–3 تمارين أسبوعياً)',
  moderate: 'متوسط (3–5 تمارين أسبوعياً)',
  active: 'عالٍ (6–7 تمارين أسبوعياً)',
  very_active: 'عالٍ جداً (عمل بدني + تدريب يومي)',
}
export const GOAL_LABEL: Record<Goal, string> = { lose: 'خسارة الدهون', maintain: 'المحافظة', gain: 'بناء العضل' }

/** Mifflin–St Jeor equation (kcal/day). */
export function bmr(sex: Sex, weightKg: number, heightCm: number, age: number) {
  return Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'male' ? 5 : -161))
}
export function tdee(bmrValue: number, activity: Activity) {
  return Math.round(bmrValue * ACTIVITY_FACTOR[activity])
}

export interface Targets {
  bmr: number
  tdee: number
  kcal: number
  protein: number
  carbs: number
  fat: number
  notes: string[]
}

/**
 * Daily targets.
 * lose: TDEE − 500 kcal (never below a safe floor: 1500 men / 1200 women, nor below BMR)
 * gain: TDEE + 300 kcal
 * protein: 2.0 g/kg (lose), 1.6 (maintain), 1.8 (gain)
 * fat: 25% of kcal; carbs: the remainder.
 */
export function targets(p: { sex: Sex; weightKg: number; heightCm: number; age: number; activity: Activity; goal: Goal }): Targets {
  const b = bmr(p.sex, p.weightKg, p.heightCm, p.age)
  const t = tdee(b, p.activity)
  const notes: string[] = []
  let kcal = t
  if (p.goal === 'lose') {
    kcal = t - 500
    const floor = Math.max(p.sex === 'male' ? 1500 : 1200, b)
    if (kcal < floor) {
      kcal = floor
      notes.push('تم رفع الهدف إلى الحد الآمن الأدنى؛ لا يُنصح بعجز أكبر دون إشراف مختص.')
    }
  } else if (p.goal === 'gain') kcal = t + 300
  const perKg = p.goal === 'lose' ? 2.0 : p.goal === 'gain' ? 1.8 : 1.6
  const protein = Math.round(p.weightKg * perKg)
  const fat = Math.round((kcal * 0.25) / 9)
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { bmr: b, tdee: t, kcal: Math.round(kcal), protein, carbs, fat, notes }
}

/** Scale per-100g values to a quantity in grams. */
export function scaleFood(f: { kcal100: number; protein100: number; carbs100: number; fat100: number }, grams: number) {
  const k = grams / 100
  const r1 = (n: number) => Math.round(n * 10) / 10
  return { kcal: Math.round(f.kcal100 * k), protein: r1(f.protein100 * k), carbs: r1(f.carbs100 * k), fat: r1(f.fat100 * k) }
}

export function sumItems(items: MealItem[]) {
  return items.reduce(
    (s, i) => ({ kcal: s.kcal + i.kcal, protein: s.protein + i.protein, carbs: s.carbs + i.carbs, fat: s.fat + i.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  )
}

/** Adherence quality used for XP: 1.25 within ±5%, 1.0 within ±tolerance, 0 otherwise (not completed). */
export function adherence(eaten: number, target: number, tolerance = 0.1) {
  if (!target || !eaten) return 0
  const dev = Math.abs(eaten - target) / target
  if (dev <= 0.05) return 1.25
  if (dev <= tolerance) return 1
  return 0
}

/** Epley estimated one-rep max. */
export function est1RM(weight: number, reps: number) {
  if (reps <= 0 || weight <= 0) return 0
  if (reps === 1) return weight
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}
