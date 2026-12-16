import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Button, Input, Panel, Stat, useAction, confirmAction } from '../components/ui'
import { LineChart } from '../components/charts'
import { Ring, Sparks } from '../components/Fx'
import { CARDIO, CARDIO_RULES, cooperVo2, sessionMinutes, type CardioSession, type Segment } from '../data/cardio'
import { cardioStats, completeCardio, getCardioProgress, unmarkCardio } from '../services/cardio'
import { fmtDate } from '../lib/dates'

const KIND: Record<Segment['kind'], { name: string; color: string }> = {
  warm: { name: 'WARM-UP', color: '#f5b84a' },
  easy: { name: 'EASY', color: '#22d3a5' },
  run: { name: 'RUN', color: '#2f8cff' },
  walk: { name: 'WALK', color: '#94a3b8' },
  hard: { name: 'HARD', color: '#ff4d6d' },
  rest: { name: 'REST', color: '#94a3b8' },
  tempo: { name: 'TEMPO', color: '#8b5cf6' },
  test: { name: 'TEST', color: '#ff4d6d' },
  cool: { name: 'COOL-DOWN', color: '#22d3a5' },
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`

export default function Cardio() {
  const p = useLiveQuery(getCardioProgress, [])
  const [open, setOpen] = useState<CardioSession | null>(null)
  if (!p) return null
  const st = cardioStats(p)
  if (open) return <Runner session={open} onClose={() => setOpen(null)} done={!!p.done[open.key]} />
  return (
    <div className="space-y-3">
      <Panel title="برنامج اللياقة القلبية (12 أسبوعاً)">
        <p className="mb-3 text-xs leading-6 text-slate-400">3 حصص أسبوعياً تبدأ بالجري والمشي بالتناوب وتنتهي بـ 50 دقيقة جري متواصل، مع اختبار كوبر (12 دقيقة) في الأسبوع 1 و6 و12 لقياس تحسنك. كل حصة تنهيها تُسجل كتمرين وتحقق مهمة التدريب اليومية.</p>
        <div className="flex items-center gap-3">
          <Ring pct={st.doneCount / st.total} size={74}><span className="hud-title text-xs text-white">{st.doneCount}/{st.total}</span></Ring>
          <div className="grid flex-1 grid-cols-2 gap-2">
            <Stat label="الأسبوع الحالي" value={`W${st.week}`} />
            <Stat label="VO2max تقريبي" value={st.vo2 ?? '—'} sub={st.lastTest ? `${st.lastTest.meters} م` : 'بعد أول اختبار'} />
          </div>
        </div>
        {st.next ? (
          <button className="mt-3 w-full rounded-xl border border-volt/60 bg-volt/10 p-3 text-start anim-next" onClick={() => setOpen(st.next!)}>
            <div className="hud-title text-[10px] text-volt">NEXT SESSION · {st.next.key}</div>
            <div className="font-bold text-white">{st.next.title}</div>
            <div className="text-xs text-slate-400">{sessionMinutes(st.next)} دقيقة · {st.next.goal}</div>
            <div className="mt-2 text-xs font-bold text-volt-soft">ابدأ الحصة الموجهة ▶</div>
          </button>
        ) : (
          <p className="mt-3 rounded-lg border border-ok/50 bg-ok/10 p-3 text-sm text-ok">أنهيت البرنامج كاملاً. أعد اختبار كوبر كل شهر وكرر الأسابيع 9 إلى 12 للحفاظ على مستواك.</p>
        )}
      </Panel>

      <Panel title="الخطة">
        <div className="space-y-2">
          {Array.from({ length: 12 }, (_, w) => (
            <div key={w} className="flex items-center gap-2">
              <span className="hud-title w-8 text-[10px] text-slate-400">W{w + 1}</span>
              <div className="grid flex-1 grid-cols-3 gap-1.5">
                {CARDIO.filter((s) => s.week === w + 1).map((s) => {
                  const d = p.done[s.key]
                  const isNext = st.next?.key === s.key
                  return (
                    <button key={s.key} onClick={() => setOpen(s)} className={`rounded-lg border px-1.5 py-1.5 text-start text-[11px] leading-4 transition ${d ? 'border-ok/60 bg-ok/10 text-ok' : isNext ? 'border-volt bg-volt/10 text-white' : 'border-edge text-slate-300'}`}>
                      <div className="line-clamp-2 font-bold">{s.isTest ? '⚑ ' : ''}{s.title}</div>
                      <div className="text-[10px] opacity-70">{d ? `✓ ${fmtDate(d)}` : `${sessionMinutes(s)} د`}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {p.tests.length > 0 && (
        <Panel title="اختبار كوبر (متر في 12 دقيقة)">
          <LineChart data={p.tests.map((t) => ({ x: t.date.slice(5), y: t.meters }))} unit="م" color="#22d3a5" />
          {st.improvement !== 0 && <p className="mt-2 text-xs text-slate-300">التحسن منذ أول اختبار: <b className={st.improvement > 0 ? 'text-ok' : 'text-bad'}>{st.improvement > 0 ? '+' : ''}{st.improvement} م</b></p>}
        </Panel>
      )}

      <Panel title="قواعد مهمة">
        <ul className="list-disc space-y-1.5 ps-5 text-xs leading-6 text-slate-300">
          {CARDIO_RULES.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </Panel>
    </div>
  )
}

function beep(ctx: AudioContext | null, freq = 880, ms = 180, times = 1) {
  if (!ctx) return
  for (let i = 0; i < times; i++) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = freq
    o.connect(g)
    g.connect(ctx.destination)
    const t0 = ctx.currentTime + i * (ms / 1000 + 0.08)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000)
    o.start(t0)
    o.stop(t0 + ms / 1000 + 0.02)
  }
}

function Runner({ session, onClose, done }: { session: CardioSession; onClose: () => void; done: boolean }) {
  const segs = session.segments
  const total = segs.reduce((a, s) => a + s.seconds, 0)
  const [idx, setIdx] = useState(0)
  const [left, setLeft] = useState(segs[0].seconds)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const [meters, setMeters] = useState('')
  const [elapsedSec, setElapsedSec] = useState(0)
  const endAt = useRef(0)
  const audio = useRef<AudioContext | null>(null)
  const lock = useRef<{ release: () => Promise<void> } | null>(null)
  const { run, busy } = useAction()

  const releaseLock = () => {
    lock.current?.release().catch(() => {})
    lock.current = null
  }
  useEffect(() => releaseLock, [])

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      const rem = Math.ceil((endAt.current - Date.now()) / 1000)
      if (rem > 0) {
        setLeft(rem)
        if (rem <= 3) beep(audio.current, 660, 90)
        return
      }
      // segment finished
      setElapsedSec((e) => e + segs[idx].seconds)
      if (idx + 1 >= segs.length) {
        setRunning(false)
        setFinished(true)
        setLeft(0)
        beep(audio.current, 1046, 260, 3)
        navigator.vibrate?.([200, 100, 200, 100, 400])
        releaseLock()
        return
      }
      const n = idx + 1
      setIdx(n)
      setLeft(segs[n].seconds)
      endAt.current = Date.now() + segs[n].seconds * 1000
      beep(audio.current, 988, 220, 2)
      navigator.vibrate?.([250, 120, 250])
    }, 250)
    return () => window.clearInterval(id)
  }, [running, idx, segs])

  const start = async () => {
    if (!audio.current) {
      try {
        audio.current = new AudioContext()
      } catch {
        audio.current = null
      }
    }
    void audio.current?.resume()
    endAt.current = Date.now() + left * 1000
    setRunning(true)
    beep(audio.current, 880, 150)
    try {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
      if (wl && !lock.current) lock.current = await wl.request('screen')
    } catch {
      /* wake lock is optional */
    }
  }
  const pause = () => {
    setRunning(false)
    releaseLock()
  }
  const skip = () => {
    const spent = segs[idx].seconds - left
    setElapsedSec((e) => e + spent)
    if (idx + 1 >= segs.length) {
      setRunning(false)
      setFinished(true)
      releaseLock()
      return
    }
    setIdx(idx + 1)
    setLeft(segs[idx + 1].seconds)
    endAt.current = Date.now() + segs[idx + 1].seconds * 1000
  }
  const save = () =>
    run(async () => {
      const minutes = finished && elapsedSec > 0 ? elapsedSec / 60 : sessionMinutes(session)
      await completeCardio(session.key, { meters: session.isTest ? Number(meters) : undefined, minutes })
      onClose()
    }, 'سُجلت حصة الكارديو كتمرين ✓')

  const seg = segs[idx]
  const k = KIND[seg.kind]
  const passed = segs.slice(0, idx).reduce((a, s) => a + s.seconds, 0) + (seg.seconds - left)
  const nextSeg = segs[idx + 1]

  return (
    <div className="space-y-3">
      <Button variant="ghost" className="text-xs" onClick={() => { pause(); onClose() }}>→ رجوع للخطة</Button>
      <Panel title={`${session.key} · ${session.title}`}>
        <p className="text-xs leading-6 text-slate-300"><b className="text-volt-soft">الهدف:</b> {session.goal}</p>
        <p className="mt-1 text-xs leading-6 text-slate-400"><b className="text-volt-soft">كيف:</b> {session.how}</p>
      </Panel>

      <section className="hud-panel relative overflow-hidden p-5 text-center" style={{ boxShadow: running ? `0 0 40px -10px ${k.color}` : undefined }}>
        {finished && <Sparks />}
        <div className="hud-title text-xs tracking-widest" style={{ color: k.color }}>{finished ? 'SESSION COMPLETE' : k.name}</div>
        <div key={idx} className="anim-pop mt-1 min-h-[2.5rem] text-base font-bold text-white">{finished ? 'أحسنت! سجّل الحصة لتحصل على XP' : seg.label}</div>
        <div className={`hud-title my-3 text-6xl font-black tabular-nums ${running && left <= 3 ? 'text-bad' : 'text-white'}`} style={{ textShadow: `0 0 24px ${k.color}` }}>{mmss(finished ? 0 : left)}</div>
        <div className="h-2 overflow-hidden rounded-full bg-white/5">
          <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, (passed / total) * 100)}%`, background: `linear-gradient(90deg, #2f8cff, #8b5cf6)` }} />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-slate-400">
          <span>المقطع {Math.min(idx + 1, segs.length)}/{segs.length}</span>
          <span>متبقٍ {mmss(Math.max(0, total - passed))}</span>
        </div>
        {nextSeg && !finished && <div className="mt-2 text-xs text-slate-400">التالي: <span style={{ color: KIND[nextSeg.kind].color }}>{nextSeg.label}</span> ({mmss(nextSeg.seconds)})</div>}
        {!finished && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            {running ? <Button variant="ghost" onClick={pause}>⏸ إيقاف مؤقت</Button> : <Button onClick={start}>{passed > 0 ? '▶ متابعة' : '▶ ابدأ'}</Button>}
            <Button variant="ghost" onClick={skip}>⏭ تخطي المقطع</Button>
          </div>
        )}
      </section>

      <Panel title="مقاطع الحصة">
        <ol className="space-y-1 text-xs">
          {segs.map((s, i) => (
            <li key={i} className={`flex justify-between rounded px-2 py-1 ${i === idx && !finished ? 'bg-volt/10 text-white' : i < idx || finished ? 'text-slate-500 line-through' : 'text-slate-300'}`}>
              <span><span className="me-1" style={{ color: KIND[s.kind].color }}>●</span>{s.label}</span>
              <span className="tabular-nums">{mmss(s.seconds)}</span>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title={done ? 'هذه الحصة مسجلة' : 'تسجيل الحصة'}>
        {done ? (
          <Button variant="ghost" className="w-full text-xs" disabled={busy} onClick={() => run(async () => { if (confirmAction('إلغاء علامة الإنجاز؟ (التمرين المحفوظ يبقى في السجل ويمكنك حذفه من هناك)')) await unmarkCardio(session.key) }, undefined)}>إلغاء علامة الإنجاز</Button>
        ) : (
          <div className="space-y-2">
            {session.isTest && (
              <label className="block text-xs text-slate-300">
                المسافة التي قطعتها في 12 دقيقة (متر)
                <Input inputMode="numeric" value={meters} onChange={(e) => setMeters(e.target.value)} placeholder="مثال: 2100" className="mt-1" />
                {Number(meters) >= 500 && <span className="mt-1 block text-volt-soft">VO2max تقريبي: {cooperVo2(Number(meters))}</span>}
              </label>
            )}
            <Button className="w-full" disabled={busy} onClick={save}>{finished ? 'سجّل الحصة' : 'أنهيتها بدون المؤقت؟ سجّلها'}</Button>
            <p className="text-[11px] text-slate-500">تُحفظ كتمرين اليوم ({finished && elapsedSec ? Math.round(elapsedSec / 60) : sessionMinutes(session)} دقيقة) فتحقق مهمة التدريب.</p>
          </div>
        )}
      </Panel>
    </div>
  )
}
