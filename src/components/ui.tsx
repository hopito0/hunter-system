import { createContext, useCallback, useContext, useEffect, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'

export function Panel({ children, className = '', title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={`hud-panel p-4 anim-rise ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 dir="auto" className="text-sm font-bold text-volt-soft">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

type Variant = 'primary' | 'ghost' | 'danger' | 'subtle'
export function Button({ variant = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: 'bg-gradient-to-l from-volt to-arcane text-white shadow-[0_0_18px_-4px_rgba(47,140,255,0.8)]',
    ghost: 'border border-edge text-volt-soft bg-white/[0.02]',
    danger: 'border border-bad/60 text-red-300 bg-bad/10',
    subtle: 'text-volt-soft/80',
  }
  return <button {...p} className={`min-h-10 rounded-lg px-4 py-2 text-sm font-bold transition active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 ${styles[variant]} ${className}`} />
}

export function LinkButton({ to, children, className = '' }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`inline-flex min-h-10 items-center rounded-lg border border-edge bg-white/[0.02] px-4 py-2 text-sm font-bold text-volt-soft ${className}`}>
      {children}
    </Link>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-slate-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  )
}
const inputCls = 'w-full rounded-lg border border-edge bg-abyss/80 px-3 py-2 text-slate-100 outline-none focus:border-volt focus:shadow-[0_0_0_3px_rgba(47,140,255,0.2)]'
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${inputCls} ${p.className ?? ''}`} />
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${inputCls} ${p.className ?? ''}`} />
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea rows={4} {...p} className={`${inputCls} ${p.className ?? ''}`} />

export function Bar({ value, max = 1, color, className = '' }: { value: number; max?: number; color?: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0))
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-white/5 ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="bar-fill h-full rounded-full" style={{ width: `${pct}%`, ...(color ? { background: color, boxShadow: `0 0 10px ${color}` } : {}) }} />
    </div>
  )
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-lg border border-edge/70 bg-white/[0.02] p-3">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="ltr text-end text-xl font-bold text-white">{value}</div>
      {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
    </div>
  )
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string }[] }) {
  return (
    <div className="no-scrollbar -mx-1 mb-3 flex gap-1 overflow-x-auto px-1">
      {items.map((it) => (
        <button key={it.id} dir="auto" onClick={() => onChange(it.id)} className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition ${value === it.id ? 'bg-volt/20 text-white ring-1 ring-volt' : 'text-slate-400 ring-1 ring-edge'}`}>
          {it.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-edge p-4 text-center text-sm text-slate-400">{children}</p>
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-label={title} className="hud-panel anim-rise max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-b-none p-4 sm:rounded-b-[14px] safe-bottom" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-white">{title}</h3>
          <button onClick={onClose} aria-label="إغلاق" className="h-9 w-9 rounded-full text-xl text-slate-400">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}

// ---------- Toasts ----------
interface Toast {
  id: number
  text: string
  kind: 'ok' | 'err' | 'xp'
}
const ToastCtx = createContext<(text: string, kind?: Toast['kind']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((x) => [...x, { id, text, kind }])
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), kind === 'err' ? 4500 : 2800)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4 safe-top" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`anim-rise rounded-lg border px-4 py-2 text-sm font-bold shadow-lg ${t.kind === 'err' ? 'border-bad/60 bg-[#2a0a12] text-red-200' : t.kind === 'xp' ? 'border-volt bg-abyss text-volt-soft glow-text' : 'border-ok/50 bg-[#062014] text-green-200'}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/** Wraps an async action: shows errors as toasts instead of failing silently. */
export function useAction() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, ok?: string | ((r: T) => string | undefined)): Promise<T | undefined> => {
      setBusy(true)
      try {
        const r = await fn()
        const msg = typeof ok === 'function' ? ok(r) : ok
        if (msg) toast(msg, msg.includes('XP') ? 'xp' : 'ok')
        return r
      } catch (e) {
        toast((e as Error).message || 'حدث خطأ غير متوقع', 'err')
        return undefined
      } finally {
        setBusy(false)
      }
    },
    [toast],
  )
  return { run, busy }
}

export function PageHeader({ title, en, children }: { title: string; en?: string; children?: ReactNode }) {
  return (
    <header className="mb-4 flex items-end justify-between gap-2">
      <div>
        {en && <div className="hud-title text-[10px] text-volt/80">{en}</div>}
        <h1 className="text-xl font-bold text-white">{title}</h1>
      </div>
      {children}
    </header>
  )
}

export function confirmAction(text: string) {
  return window.confirm(text)
}
