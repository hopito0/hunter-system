import { describe, expect, it } from 'vitest'
import { challengeStreak, validateConfig } from './online'

const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({ iss: 'supabase', role })).replace(/=+$/, '')}.sig`

describe('online config', () => {
  it('accepts anon and publishable keys, rejects secret keys', () => {
    expect(validateConfig('https://abcd.supabase.co/', jwt('anon')).url).toBe('https://abcd.supabase.co')
    expect(validateConfig('https://abcd.supabase.co', 'sb_publishable_xyz').key).toBe('sb_publishable_xyz')
    expect(() => validateConfig('https://abcd.supabase.co', jwt('service_role'))).toThrow(/service_role/)
    expect(() => validateConfig('https://abcd.supabase.co', 'sb_secret_123')).toThrow()
    expect(() => validateConfig('http://evil.example.com', jwt('anon'))).toThrow()
  })
})

describe('challenge streak (each member judged alone)', () => {
  const ch = { starts: '2026-12-01', ends: '2026-12-14', target_per_day: 1 }
  it('counts consecutive met days and keeps today pending', () => {
    const rows = ['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06'].map((day) => ({ day, value: 1 }))
    const s = challengeStreak(ch, rows, '2026-12-07')
    expect(s).toEqual({ current: 3, best: 3, daysMet: 5, todayMet: false })
    const s2 = challengeStreak(ch, [...rows, { day: '2026-12-07', value: 2 }], '2026-12-07')
    expect(s2.current).toBe(4)
    expect(s2.todayMet).toBe(true)
  })
  it('a missed day resets only this member; after the end the streak is frozen', () => {
    expect(challengeStreak(ch, [{ day: '2026-12-01', value: 1 }], '2026-12-05').current).toBe(0)
    expect(challengeStreak(ch, [{ day: '2026-12-14', value: 1 }], '2026-12-20').current).toBe(1)
    expect(challengeStreak(ch, [], '2026-11-20').current).toBe(0)
  })
})

import { validCode } from './online'
describe('custom invite code', () => {
  it('normalizes and validates', () => {
    expect(validCode(' hunters1 ')).toBe('HUNTERS1')
    expect(() => validCode('ab')).toThrow()
    expect(() => validCode('مرحبا')).toThrow()
    expect(() => validCode('has space')).toThrow()
  })
})
