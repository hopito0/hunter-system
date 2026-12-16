import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useStats, useProfile } from '../lib/hooks'
import { getSetting, isDemo, setSetting, db } from '../lib/db'
import { AURAS } from '../data/rpg'
import { pushProfileQuiet } from '../services/online'
import { refresh } from '../services/boot'
import ErrorBoundary from './ErrorBoundary'
import { Sparks, XpFloater } from './Fx'

const NAV = [
  { to: '/', label: 'الرئيسية', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { to: '/quests', label: 'المهام', icon: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2' },
  { to: '/status', label: 'الحالة', icon: 'M12 3l8 4v6c0 4-3.5 7-8 8-4.5-1-8-4-8-8V7z' },
  { to: '/reports', label: 'التقارير', icon: 'M4 20V10M10 20V4M16 20v-8M22 20H2' },
  { to: '/more', label: 'المزيد', icon: 'M4 6h16M4 12h16M4 18h16' },
]

export default function Layout() {
  const stats = useStats()
  const profile = useProfile()
  const loc = useLocation()
  const [levelUp, setLevelUp] = useState<{ level: number; rank?: string } | null>(null)
  const unlockedCount = useLiveQuery(() => db.achievements.count(), [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])

  // Any change in logged data re-verifies quests, bosses, achievements and rewards.
  const signature = useLiveQuery(async () => {
    const [w, m, r, e, v, n, sk, b, ns, ds, wt] = await Promise.all([
      db.workouts.count(), db.meals.count(), db.readingLogs.count(), db.englishLogs.count(),
      db.vocab.where('learnedOn').above('').count(), db.notes.count(), db.skills.toArray(), db.books.toArray(),
      db.settings.get('nutritionClosed'), db.dayStatus.count(), db.weights.count(),
    ])
    return [w, m, r, e, v, n, JSON.stringify(sk).length, JSON.stringify(b).length, JSON.stringify(ns ?? '').length, ds, wt].join('.')
  }, [])
  useEffect(() => {
    if (!signature) return
    let timer = 0
    void refresh().then(() => {
      // Optional online sync (no-op unless signed in); debounced so bursts of edits upload once.
      timer = window.setTimeout(() => void pushProfileQuiet(), 1500)
    })
    return () => window.clearTimeout(timer)
  }, [signature])

  // Level-up / rank-up detection: compares with what the user has already seen.
  useEffect(() => {
    if (!stats) return
    ;(async () => {
      const seen = await getSetting<number>('seenLevel', 0)
      const seenRank = await getSetting<string>('seenRank', 'E')
      if (seen === 0) {
        await setSetting('seenLevel', stats.level.level)
        await setSetting('seenRank', stats.rank)
        return
      }
      if (stats.level.level > seen || stats.rank !== seenRank) {
        setLevelUp({ level: stats.level.level, rank: stats.rank !== seenRank ? stats.rank : undefined })
        navigator.vibrate?.([60, 40, 120])
        await setSetting('seenLevel', stats.level.level)
        await setSetting('seenRank', stats.rank)
      }
    })()
  }, [stats])

  const aura = AURAS.find((a) => a.id === profile?.aura)
  return (
    <div className="mx-auto min-h-screen max-w-xl">
      <div className="scanline" />
      <header className="sticky top-0 z-30 border-b border-edge/60 bg-void/85 px-4 py-2 backdrop-blur safe-top">
        <div className="flex items-center justify-between">
          <NavLink to="/" className="hud-title text-sm font-extrabold text-volt-soft glow-text">
            HUNTER<span className="text-arcane-soft"> SYSTEM</span>
          </NavLink>
          {stats && (
            <NavLink to="/status" className="flex items-center gap-2 text-xs">
              {isDemo() && <span className="rounded bg-warn/20 px-1.5 py-0.5 text-[10px] font-bold text-warn">تجريبي</span>}
              <span className="ltr hud-title text-slate-300">LV.{stats.level.level}</span>
              <span className="hud-title rank-glow grid h-7 w-7 place-items-center rounded-md border border-arcane text-[11px] font-extrabold text-arcane-soft" style={aura && aura.id !== 'none' ? { boxShadow: `0 0 12px ${aura.color}` } : undefined}>
                {stats.rank}
              </span>
            </NavLink>
          )}
        </div>
        {stats && (
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/5">
            <div className="bar-fill h-full" style={{ width: `${stats.level.pct * 100}%` }} />
          </div>
        )}
      </header>

      <main className="relative z-10 px-4 pb-28 pt-4">
        <ErrorBoundary key={loc.pathname + loc.search}>
          <div key={loc.pathname} className="page-in">
            <Outlet />
          </div>
        </ErrorBoundary>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-edge/70 bg-void/90 backdrop-blur safe-bottom">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => `flex flex-col items-center gap-0.5 pt-2 text-[10px] ${isActive ? 'text-volt-soft' : 'text-slate-500'}`}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={n.icon} />
              </svg>
              {n.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <XpFloater />
      {levelUp && <div className="screen-flash z-[69]" key={levelUp.level + (levelUp.rank ?? '')} />}
      {levelUp && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-6" onClick={() => setLevelUp(null)} role="dialog" aria-label="ارتقاء">
          <div className="relative text-center">
            <div className="levelup-ring absolute inset-0 m-auto h-40 w-40 rounded-full border-2 border-volt" />
            <Sparks />
            <div className="hud-title anim-boot text-xs text-arcane-soft">[SYSTEM]</div>
            <div className="hud-title anim-boot glow-text ltr my-3 text-3xl font-extrabold text-white">LEVEL UP!</div>
            <div className="hud-title ltr text-5xl font-extrabold text-volt-soft">LV.{levelUp.level}</div>
            {levelUp.rank && <div className="hud-title ltr mt-4 text-lg text-warn">RANK {levelUp.rank} UNLOCKED</div>}
            <div className="mt-6 text-xs text-slate-400">اضغط للمتابعة · الإنجازات المفتوحة: {unlockedCount ?? 0}</div>
          </div>
        </div>
      )}
    </div>
  )
}
