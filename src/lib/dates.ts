// All dates are local calendar dates as YYYY-MM-DD strings.

const pad = (n: number) => String(n).padStart(2, '0')

export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export function fromKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d, 12) // noon avoids DST edge cases
}

let clockOverride: Date | null = null
/** Tests can freeze "now". */
export function setNow(d: Date | null) {
  clockOverride = d
}
export function now(): Date {
  return clockOverride ? new Date(clockOverride) : new Date()
}
export const today = () => toKey(now())

export function addDays(k: string, n: number): string {
  const d = fromKey(k)
  d.setDate(d.getDate() + n)
  return toKey(d)
}
export function diffDays(a: string, b: string): number {
  return Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86400000)
}
export const weekday = (k: string) => fromKey(k).getDay()

/** ISO-8601 week key, e.g. 2026-W51 */
export function weekKey(k: string): string {
  const d = fromKey(k)
  const day = (d.getDay() + 6) % 7 // Monday=0
  d.setDate(d.getDate() - day + 3) // Thursday of this week decides the year
  const year = d.getFullYear()
  const jan1 = new Date(year, 0, 1, 12)
  const week = 1 + Math.floor(Math.round((d.getTime() - jan1.getTime()) / 86400000) / 7)
  return `${year}-W${pad(week)}`
}
/** Monday of the week that contains k */
export function weekStart(k: string): string {
  const day = (fromKey(k).getDay() + 6) % 7
  return addDays(k, -day)
}
export const monthKey = (k: string) => k.slice(0, 7)
export function monthStart(k: string) {
  return k.slice(0, 7) + '-01'
}
export function monthEnd(k: string) {
  const d = fromKey(monthStart(k))
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  return toKey(d)
}
export function prevMonth(k: string) {
  return addDays(monthStart(k), -1).slice(0, 7)
}
export function range(from: string, to: string): string[] {
  const out: string[] = []
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k)
  return out
}

const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const dayName = (n: number) => AR_DAYS[n]
export function fmtDate(k: string) {
  const d = fromKey(k)
  return `${AR_DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`
}
