// Phase 2: optional online accounts, groups and challenges through Supabase (free tier).
// The app stays fully usable offline; nothing here runs unless the user signs in.
// Only game stats are uploaded (name, level, rank, XP, streak, challenge check-ins).
import type { SupabaseClient } from '@supabase/supabase-js'
import { db } from '../lib/db'
import { addDays, range, today } from '../lib/dates'
import { computeStats } from './stats'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config'
import { dailyCompletion, pagesIn, wordsLearnedIn, workoutsIn } from './metrics'

export type Metric = 'workouts' | 'pages' | 'words' | 'quests'
export const METRIC_LABEL: Record<Metric, string> = { workouts: 'حصص تدريب', pages: 'صفحات قراءة', words: 'كلمات إنجليزية', quests: 'مهام يومية' }

export interface OnlineConfig { url: string; key: string }
const LS = 'hunter-supabase'

/** Public project values. Build-time env first, else what the user saved in Settings. The anon key is public by design (RLS protects data). */
export function getConfig(): OnlineConfig | null {
  const env = import.meta.env as Record<string, string | undefined>
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) return { url: env.VITE_SUPABASE_URL, key: env.VITE_SUPABASE_ANON_KEY }
  try {
    const c = JSON.parse(localStorage.getItem(LS) || 'null') as OnlineConfig | null
    if (c?.url && c?.key) return c
  } catch {
    /* ignore broken value */
  }
  return import.meta.env.MODE !== 'test' && SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY ? { url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY } : null
}
export const configFromBuild = () => !!(import.meta.env as Record<string, string | undefined>).VITE_SUPABASE_URL || !!SUPABASE_URL

/** Throws for anything that is not a public (anon/publishable) key, so a secret key is never stored in the browser. */
export function validateConfig(url: string, key: string): OnlineConfig {
  const u = url.trim().replace(/\/+$/, '')
  const k = key.trim()
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(u)) throw new Error('الرابط يجب أن يكون مثل https://xxxx.supabase.co')
  if (k.startsWith('sb_secret_')) throw new Error('هذا مفتاح سري! لا تستخدمه أبداً في التطبيق. استخدم المفتاح العام (anon / publishable) فقط')
  if (k.startsWith('sb_publishable_')) return { url: u, key: k }
  const parts = k.split('.')
  if (parts.length !== 3) throw new Error('المفتاح غير صالح. انسخ مفتاح anon public')
  let role = ''
  try {
    role = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))).role
  } catch {
    throw new Error('المفتاح غير صالح. انسخ مفتاح anon public')
  }
  if (role === 'service_role') throw new Error('هذا مفتاح service_role السري! لا تستخدمه أبداً. استخدم مفتاح anon public فقط')
  if (role !== 'anon') throw new Error('المفتاح ليس مفتاح anon')
  return { url: u, key: k }
}
export function saveConfig(url: string, key: string) {
  const c = validateConfig(url, key)
  localStorage.setItem(LS, JSON.stringify(c))
  client = null
  return c
}
export function clearConfig() {
  localStorage.removeItem(LS)
  client = null
}

let client: SupabaseClient | null = null
export async function sb(): Promise<SupabaseClient> {
  if (client) return client
  const c = getConfig()
  if (!c) throw new Error('الميزة غير مفعّلة بعد')
  const { createClient } = await import('@supabase/supabase-js')
  client = createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'hunter-auth' } })
  return client
}
function check<T = unknown>(r: { data: unknown; error: { message: string } | null }): T {
  if (r.error) throw new Error(translate(r.error.message))
  return r.data as T
}
function translate(m: string) {
  if (/Invalid login credentials/i.test(m)) return 'البريد أو كلمة المرور غير صحيحة'
  if (/already registered/i.test(m)) return 'هذا البريد مسجل بالفعل، سجّل الدخول'
  if (/Email not confirmed/i.test(m)) return 'أكّد بريدك أولاً من الرسالة التي وصلتك'
  if (/invalid invite code/i.test(m)) return 'رمز الدعوة غير صحيح'
  if (/code already taken|duplicate key.*invite_code/i.test(m)) return 'هذا الرمز مستخدم لمجموعة أخرى، اختر رمزاً غيره'
  if (/only the owner/i.test(m)) return 'صاحب المجموعة فقط يستطيع تغيير الرمز'
  if (/set_invite_code/i.test(m)) return 'تغيير الرمز غير مفعّل على الخادم بعد'
  if (/Password should be/i.test(m)) return 'كلمة المرور قصيرة (6 أحرف على الأقل)'
  if (/Failed to fetch|NetworkError/i.test(m)) return 'لا يوجد اتصال بالخادم'
  return m
}

// ---------- Auth ----------
export async function currentUser() {
  if (!getConfig()) return null
  const c = await sb()
  const { data } = await c.auth.getSession()
  return data.session?.user ?? null
}
export async function signUp(email: string, password: string) {
  if (password.length < 6) throw new Error('كلمة المرور 6 أحرف على الأقل')
  const c = await sb()
  const d = check<{ session: unknown }>(await c.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: location.origin + location.pathname } }))
  if (d.session) await pushProfile()
  return { needsConfirm: !d.session }
}
export async function signIn(email: string, password: string) {
  const c = await sb()
  check(await c.auth.signInWithPassword({ email: email.trim(), password }))
  await pushProfile()
}
export async function signOut() {
  const c = await sb()
  await c.auth.signOut()
}

// ---------- Profile ----------
export async function profileSummary() {
  const s = await computeStats()
  const p = await db.profile.get('me')
  const from = addDays(today(), -6)
  const weekXp = (await db.xpEvents.where('date').aboveOrEqual(from).toArray()).reduce((a, e) => a + e.amount, 0)
  return { display_name: (p?.name || 'Hunter').slice(0, 40), level: s.level.level, rank: s.rank, total_xp: s.totalXp, week_xp: weekXp, best_streak: s.bestStreak }
}
let lastPush = ''
/** Upload the game-stats summary and today's challenge check-ins. Silent no-op when offline or signed out. */
export async function pushProfile() {
  const user = await currentUser()
  if (!user) return false
  const c = await sb()
  const row = { id: user.id, ...(await profileSummary()), updated_at: new Date().toISOString() }
  const sig = JSON.stringify({ ...row, updated_at: '' })
  if (sig !== lastPush) {
    check(await c.from('profiles').upsert(row))
    lastPush = sig
  }
  await syncCheckins(user.id)
  return true
}
/** Called after refresh(); never throws. */
export async function pushProfileQuiet() {
  try {
    if (getConfig() && navigator.onLine) await pushProfile()
  } catch {
    /* offline or not configured: ignore */
  }
}

// ---------- Groups ----------
export interface Group { id: string; name: string; invite_code: string; owner: string }
export interface Member { user_id: string; display_name: string; level: number; rank: string; total_xp: number; week_xp: number; best_streak: number; updated_at?: string }

export async function myGroups(): Promise<Group[]> {
  const c = await sb()
  return check<Group[]>(await c.from('groups').select('id,name,invite_code,owner').order('created_at')) ?? []
}
export const normalizeCode = (code: string) => code.trim().toUpperCase()
export function validCode(code: string) {
  const k = normalizeCode(code)
  if (!/^[A-Z0-9]{4,20}$/.test(k)) throw new Error('رمز الدعوة من 4 إلى 20 حرفاً إنجليزياً أو رقماً، بدون مسافات')
  return k
}
export async function createGroup(name: string, code = '') {
  const n = name.trim()
  if (!n || n.length > 40) throw new Error('اسم المجموعة بين 1 و 40 حرفاً')
  const c = await sb()
  const row: { name: string; invite_code?: string } = { name: n }
  if (code.trim()) row.invite_code = validCode(code)
  return check(await c.from('groups').insert(row).select('id,name,invite_code,owner').single()) as Group
}
export async function setInviteCode(groupId: string, code: string) {
  const c = await sb()
  return check(await c.rpc('set_invite_code', { g: groupId, code: validCode(code) })) as string
}
export async function joinGroup(code: string) {
  const k = normalizeCode(code)
  if (!/^[A-Z0-9]{4,20}$/.test(k)) throw new Error('رمز الدعوة غير صحيح')
  const c = await sb()
  const id = check(await c.rpc('join_group', { code: k })) as string
  await pushProfile()
  return id
}
export async function leaveGroup(groupId: string) {
  const c = await sb()
  const user = await currentUser()
  if (!user) throw new Error('سجّل الدخول أولاً')
  check(await c.from('group_members').delete().eq('group_id', groupId).eq('user_id', user.id))
}
export async function members(groupId: string): Promise<Member[]> {
  const c = await sb()
  const ids = (check<{ user_id: string }[]>(await c.from('group_members').select('user_id').eq('group_id', groupId)) ?? []).map((r) => r.user_id)
  if (!ids.length) return []
  const profs = check<(Omit<Member, 'user_id'> & { id: string })[]>(await c.from('profiles').select('id,display_name,level,rank,total_xp,week_xp,best_streak,updated_at').in('id', ids)) ?? []
  return profs.map(({ id, ...p }) => ({ user_id: id, ...p })).sort((a, b) => b.week_xp - a.week_xp)
}
export const inviteLink = (code: string) => `${location.origin}${location.pathname}#/friends?join=${code}`

// ---------- Challenges ----------
export interface Challenge { id: string; group_id: string; title: string; metric: Metric; target_per_day: number; starts: string; ends: string }
export interface Checkin { challenge_id: string; user_id: string; day: string; value: number }

export async function challenges(groupId: string): Promise<Challenge[]> {
  const c = await sb()
  return check<Challenge[]>(await c.from('challenges').select('id,group_id,title,metric,target_per_day,starts,ends').eq('group_id', groupId).order('starts', { ascending: false })) ?? []
}
export async function createChallenge(groupId: string, x: { title: string; metric: Metric; target: number; days: number }) {
  const t = x.title.trim()
  if (!t || t.length > 60) throw new Error('عنوان التحدي بين 1 و 60 حرفاً')
  if (!(x.target >= 1 && x.target <= 1000)) throw new Error('الهدف اليومي بين 1 و 1000')
  if (!(x.days >= 3 && x.days <= 90)) throw new Error('المدة بين 3 و 90 يوماً')
  const c = await sb()
  const starts = today()
  check(await c.from('challenges').insert({ group_id: groupId, title: t, metric: x.metric, target_per_day: Math.round(x.target), starts, ends: addDays(starts, x.days - 1) }))
  await pushProfile()
}
export async function checkins(challengeId: string): Promise<Checkin[]> {
  const c = await sb()
  return check<Checkin[]>(await c.from('challenge_checkins').select('challenge_id,user_id,day,value').eq('challenge_id', challengeId)) ?? []
}

/** The local value of a metric on one day, computed from this device's logs. */
export async function localValue(metric: Metric, day: string) {
  if (metric === 'workouts') return (await workoutsIn(day, day)).length
  if (metric === 'pages') return pagesIn(day, day)
  if (metric === 'words') return wordsLearnedIn(day, day)
  return (await dailyCompletion(day, day)).done
}

/** Upload check-ins for the last 7 days of every active challenge in my groups. */
async function syncCheckins(userId: string) {
  const c = await sb()
  const t = today()
  const all = check<Pick<Challenge, 'id' | 'metric' | 'starts' | 'ends'>[]>(await c.from('challenges').select('id,metric,starts,ends').gte('ends', addDays(t, -7)).lte('starts', t)) ?? []
  const rows: Checkin[] = []
  for (const ch of all) {
    const from = ch.starts > addDays(t, -6) ? ch.starts : addDays(t, -6)
    const to = ch.ends < t ? ch.ends : t
    for (const day of range(from, to)) rows.push({ challenge_id: ch.id, user_id: userId, day, value: Math.round(await localValue(ch.metric, day)) })
  }
  if (rows.length) check(await c.from('challenge_checkins').upsert(rows))
}

/**
 * A member's own challenge streak. Each member is judged only on their own check-ins:
 * missing a day resets that member's streak and nobody else's. Today counts if already met, otherwise it is still pending.
 */
export function challengeStreak(ch: Pick<Challenge, 'starts' | 'ends' | 'target_per_day'>, mine: Pick<Checkin, 'day' | 'value'>[], on = today()) {
  const v = new Map(mine.map((x) => [x.day, x.value]))
  const end = ch.ends < on ? ch.ends : on
  if (end < ch.starts) return { current: 0, best: 0, daysMet: 0, todayMet: false }
  let run = 0
  let best = 0
  let met = 0
  const days = range(ch.starts, end)
  for (const d of days) {
    const ok = (v.get(d) ?? 0) >= ch.target_per_day
    if (ok) {
      run++
      met++
      best = Math.max(best, run)
    } else if (d !== on) run = 0
  }
  const todayMet = (v.get(on) ?? 0) >= ch.target_per_day
  return { current: run, best, daysMet: met, todayMet }
}
