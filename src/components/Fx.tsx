import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import type { XpEvent } from '../types'

/** Number that counts up smoothly to its value. */
export function CountUp({ value, duration = 700 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    let raf = 0
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / duration)
      const e = 1 - Math.pow(1 - k, 3)
      setShown(Math.round(a + (value - a) * e))
      if (k < 1) raf = requestAnimationFrame(step)
      else from.current = value
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  return <>{shown.toLocaleString('en')}</>
}

/** Floating "+XP" whenever a new XP event is written (any page). */
export function XpFloater() {
  const latest = useLiveQuery(async () => {
    const all = await db.xpEvents.orderBy('date').reverse().limit(40).toArray()
    return all.sort((a, b) => b.at.localeCompare(a.at))[0] ?? null
  }, [])
  const seen = useRef<string | null | undefined>(undefined)
  const [items, setItems] = useState<(XpEvent & { k: number })[]>([])
  useEffect(() => {
    if (latest === undefined) return
    if (seen.current === undefined) {
      seen.current = latest?.id ?? null
      return
    }
    if (latest && latest.id !== seen.current) {
      seen.current = latest.id
      const k = Date.now()
      setItems((x) => [...x, { ...latest, k }])
      navigator.vibrate?.(30)
      setTimeout(() => setItems((x) => x.filter((i) => i.k !== k)), 1900)
    }
  }, [latest])
  return (
    <>
      {items.map((i) => (
        <div key={i.k} className="xp-float text-center">
          <div className="hud-title ltr glow-text text-3xl font-extrabold text-volt-soft">+{i.amount} XP</div>
          <div className="ltr mt-1 text-xs font-bold text-arcane-soft">{Object.entries(i.attrs).map(([a, v]) => `${a}+${v}`).join('  ')}</div>
          <div className="mt-1 max-w-[70vw] truncate text-[11px] text-slate-300">{i.label}</div>
        </div>
      ))}
    </>
  )
}

/** Burst of sparks for level-up. */
export function Sparks({ n = 18 }: { n?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="spark" style={{ ['--a' as string]: `${(360 / n) * i}deg`, ['--d' as string]: `${(i % 3) * 0.08}s` }} />
      ))}
    </>
  )
}

/** Circular progress ring. */
export function Ring({ pct, size = 64, color = '#2f8cff', children }: { pct: number; size?: number; color?: string; children?: React.ReactNode }) {
  const r = size / 2 - 5
  const len = 2 * Math.PI * r
  const off = len * (1 - Math.max(0, Math.min(1, pct)))
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.07)" strokeWidth="5" fill="none" />
        <circle className="ring-anim" cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={off} style={{ ['--len' as string]: len, filter: `drop-shadow(0 0 4px ${color})` }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
