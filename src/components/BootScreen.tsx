import { useEffect, useState } from 'react'

const LINES = ['[SYSTEM INITIALIZED]', 'WELCOME BACK, HUNTER.', 'YOUR DAILY QUESTS ARE READY.']

export default function BootScreen({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (n < LINES.length) {
      const id = setTimeout(() => setN(n + 1), n === 0 ? 350 : 650)
      return () => clearTimeout(id)
    }
    const id = setTimeout(onDone, 1100)
    return () => clearTimeout(id)
  }, [n, onDone])
  return (
    <button onClick={onDone} className="flex min-h-screen w-full flex-col items-center justify-center gap-4 p-6 text-center" aria-label="متابعة">
      <div className="scanline" />
      <div className="relative mb-4 h-24 w-24">
        <div className="levelup-ring absolute inset-0 rounded-full border-2 border-volt" />
        <svg viewBox="0 0 64 64" className="relative h-24 w-24">
          <path d="M32 6 54 19v26L32 58 10 45V19z" fill="none" stroke="#2f8cff" strokeWidth="2.5" />
          <path d="M32 14 47 23v18L32 50 17 41V23z" fill="none" stroke="#8b5cf6" strokeWidth="1.5" />
        </svg>
      </div>
      {LINES.slice(0, n).map((l, i) => (
        <div key={l} className={`hud-title anim-boot ltr ${i === 0 ? 'text-xs text-arcane-soft' : 'glow-text text-lg font-extrabold text-volt-soft sm:text-2xl'}`}>
          {l}
        </div>
      ))}
      <div className="mt-6 text-[11px] text-slate-500">اضغط للمتابعة</div>
    </button>
  )
}
