import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Cardio from './Cardio'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, setSetting } from '../lib/db'
import { addDays, dayName, fmtDate, now, weekday } from '../lib/dates'
import { useProfile, useToday } from '../lib/hooks'
import { Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Tabs, Textarea, useAction } from '../components/ui'
import { BarChart, LineChart } from '../components/charts'
import { est1RM } from '../engine/nutrition'
import type { ExerciseEntry, WorkoutPlanDay } from '../types'

type Tab = 'log' | 'cardio' | 'history' | 'progress' | 'plan'
const TABS: Tab[] = ['log', 'cardio', 'history', 'progress', 'plan']
export default function Training() {
  const [sp] = useSearchParams()
  const q = sp.get('tab') as Tab | null
  const [tab, setTab] = useState<Tab>(q && TABS.includes(q) ? q : 'log')
  return (
    <div>
      <PageHeader title="التدريب" en="TRAINING" />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'log', label: 'تسجيل حصة' }, { id: 'cardio', label: 'اللياقة (كارديو)' }, { id: 'history', label: 'السجل' }, { id: 'progress', label: 'تطور القوة' }, { id: 'plan', label: 'الجدول والراحة' }]} />
      {tab === 'log' && <LogWorkout onSaved={() => setTab('history')} />}
      {tab === 'cardio' && <Cardio />}
      {tab === 'history' && <History />}
      {tab === 'progress' && <Progress />}
      {tab === 'plan' && <Plan />}
    </div>
  )
}

function LogWorkout({ onSaved }: { onSaved: () => void }) {
  const t = useToday()
  const plan = useLiveQuery(() => getSetting<WorkoutPlanDay[]>('trainingPlan', []), [])
  const names = useLiveQuery(async () => [...new Set((await db.workouts.toArray()).flatMap((w) => w.exercises.map((e) => e.name)))], [])
  const { run, busy } = useAction()
  const [date, setDate] = useState(t)
  const [title, setTitle] = useState('')
  const [minutes, setMinutes] = useState('45')
  const [notes, setNotes] = useState('')
  const [ex, setEx] = useState<{ name: string; sets: { reps: string; weight: string }[] }[]>([{ name: '', sets: [{ reps: '', weight: '' }] }])
  const today = plan?.find((p) => p.weekday === weekday(date))
  const loadPlan = () => {
    if (!today) return
    setTitle(today.title)
    setEx(today.exercises.map((name) => ({ name, sets: [{ reps: '', weight: '' }] })))
  }
  const upd = (i: number, fn: (e: (typeof ex)[number]) => (typeof ex)[number]) => setEx(ex.map((e, j) => (j === i ? fn(e) : e)))
  const save = () => run(async () => {
    const m = Number(minutes)
    if (!title.trim()) throw new Error('اكتب اسم الحصة')
    if (!(m >= 5 && m <= 400)) throw new Error('المدة بين 5 و 400 دقيقة')
    if (date > t) throw new Error('لا يمكن تسجيل حصة في المستقبل')
    const exercises: ExerciseEntry[] = ex
      .filter((e) => e.name.trim())
      .map((e) => ({ name: e.name.trim(), sets: e.sets.filter((s) => Number(s.reps) > 0).map((s) => ({ reps: Number(s.reps), weight: Math.max(0, Number(s.weight) || 0) })) }))
      .filter((e) => e.sets.length)
    await db.workouts.add({ date, title: title.trim(), minutes: m, exercises, notes: notes.trim() || undefined, createdAt: now().toISOString() })
    setTitle('')
    setNotes('')
    setEx([{ name: '', sets: [{ reps: '', weight: '' }] }])
    onSaved()
  }, 'سُجلت الحصة')
  return (
    <Panel>
      <datalist id="ex-names">{names?.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="space-y-2">
        {today && <Button variant="ghost" className="w-full text-xs" onClick={loadPlan}>تحميل خطة {dayName(today.weekday)}: {today.title}</Button>}
        <div className="grid grid-cols-3 gap-2">
          <Field label="اسم الحصة"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Push / جري" /></Field>
          <Field label="التاريخ"><Input type="date" value={date} max={t} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="المدة (د)"><Input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} /></Field>
        </div>
        {ex.map((e, i) => (
          <div key={i} className="rounded-lg border border-edge p-2">
            <div className="flex gap-2">
              <Input list="ex-names" placeholder={`التمرين ${i + 1}`} value={e.name} onChange={(v) => upd(i, (x) => ({ ...x, name: v.target.value }))} />
              <button className="px-2 text-red-300" aria-label="حذف التمرين" onClick={() => setEx(ex.filter((_, j) => j !== i))}>✕</button>
            </div>
            {e.sets.map((s, k) => (
              <div key={k} className="mt-1 flex items-center gap-2 text-xs">
                <span className="w-10 text-slate-500">مج {k + 1}</span>
                <Input inputMode="numeric" placeholder="تكرار" value={s.reps} onChange={(v) => upd(i, (x) => ({ ...x, sets: x.sets.map((y, z) => (z === k ? { ...y, reps: v.target.value } : y)) }))} />
                <Input inputMode="decimal" placeholder="كغ" value={s.weight} onChange={(v) => upd(i, (x) => ({ ...x, sets: x.sets.map((y, z) => (z === k ? { ...y, weight: v.target.value } : y)) }))} />
              </div>
            ))}
            <button className="mt-1 text-[11px] text-volt-soft" onClick={() => upd(i, (x) => ({ ...x, sets: [...x.sets, { ...(x.sets[x.sets.length - 1] ?? { reps: '', weight: '' }) }] }))}>+ مجموعة</button>
          </div>
        ))}
        <Button variant="ghost" className="w-full text-xs" onClick={() => setEx([...ex, { name: '', sets: [{ reps: '', weight: '' }] }])}>+ تمرين</Button>
        <Textarea rows={2} placeholder="ملاحظات (اختياري)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button className="w-full" disabled={busy} onClick={save}>حفظ الحصة</Button>
        <p className="text-[11px] text-slate-500">للكارديو أو الرياضات دون أوزان: يكفي الاسم والمدة.</p>
      </div>
    </Panel>
  )
}

function History() {
  const w = useLiveQuery(() => db.workouts.orderBy('date').reverse().limit(60).toArray(), [])
  const { run } = useAction()
  if (!w?.length) return <Empty>لا حصص مسجلة بعد.</Empty>
  return (
    <ul className="space-y-2">
      {w.map((x) => (
        <li key={x.id} className="hud-panel p-3">
          <div className="flex justify-between"><b>{x.title}</b><span className="text-xs text-slate-400">{fmtDate(x.date)} · {x.minutes} د</span></div>
          <ul className="mt-1 text-xs text-slate-300">
            {x.exercises.map((e) => <li key={e.name}>{e.name}: <span className="ltr">{e.sets.map((s) => `${s.reps}×${s.weight}`).join('  ')}</span></li>)}
          </ul>
          {x.notes && <p className="mt-1 text-[11px] text-slate-500">{x.notes}</p>}
          <button className="mt-1 text-[11px] text-red-300" onClick={() => window.confirm('حذف هذه الحصة؟ (XP الممنوح سابقاً لا يُسحب)') && run(() => db.workouts.delete(x.id!))}>حذف</button>
        </li>
      ))}
    </ul>
  )
}

function Progress() {
  const t = useToday()
  const all = useLiveQuery(() => db.workouts.orderBy('date').toArray(), [])
  const names = useMemo(() => [...new Set((all ?? []).flatMap((w) => w.exercises.filter((e) => e.sets.some((s) => s.weight > 0)).map((e) => e.name)))], [all])
  const [name, setName] = useState('')
  const sel = name || names[0]
  const series = (all ?? []).flatMap((w) => w.exercises.filter((e) => e.name === sel).map((e) => ({ x: w.date, y: Math.max(...e.sets.map((s) => est1RM(s.weight, s.reps))) })))
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = addDays(t, -7 * (7 - i))
    const start = addDays(end, -6)
    return { x: `${end.slice(5)}`, y: (all ?? []).filter((w) => w.date >= start && w.date <= end).length }
  })
  const month = (all ?? []).filter((w) => w.date >= addDays(t, -29))
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="حصص (30 يوماً)" value={month.length} />
        <Stat label="دقائق" value={month.reduce((s, w) => s + w.minutes, 0)} />
        <Stat label="الحجم (كغ)" value={Math.round(month.reduce((s, w) => s + w.exercises.reduce((a, e) => a + e.sets.reduce((b, x) => b + x.reps * x.weight, 0), 0), 0)).toLocaleString('en')} />
      </div>
      <Panel title="عدد الحصص أسبوعياً (8 أسابيع)"><BarChart data={weeks} target={4} /></Panel>
      <Panel title="القوة المقدرة (1RM – Epley)">
        {!names.length ? <Empty>سجّل تمارين بأوزان لرؤية التطور.</Empty> : (
          <>
            <Select value={sel} onChange={(e) => setName(e.target.value)}>{names.map((n) => <option key={n}>{n}</option>)}</Select>
            <div className="mt-3"><LineChart data={series} unit=" كغ" color="#ef4444" /></div>
            <p className="mt-1 text-[11px] text-slate-500">1RM ≈ الوزن × (1 + التكرارات/30). تقدير للمقارنة مع نفسك فقط.</p>
          </>
        )}
      </Panel>
    </div>
  )
}

function Plan() {
  const profile = useProfile()
  const plan = useLiveQuery(() => getSetting<WorkoutPlanDay[]>('trainingPlan', []), [])
  const { run } = useAction()
  const [draft, setDraft] = useState<Record<number, { title: string; exercises: string }>>({})
  if (!profile || !plan) return null
  const get = (d: number) => draft[d] ?? { title: plan.find((p) => p.weekday === d)?.title ?? '', exercises: plan.find((p) => p.weekday === d)?.exercises.join('، ') ?? '' }
  return (
    <div className="space-y-4">
      <Panel title="أيام الراحة">
        <div className="flex flex-wrap gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6].map((d) => {
            const on = profile.restWeekdays.includes(d)
            return <button key={d} onClick={() => run(() => db.profile.update('me', { restWeekdays: on ? profile.restWeekdays.filter((x) => x !== d) : [...profile.restWeekdays, d] }))} className={`rounded-full px-3 py-1 text-xs ${on ? 'bg-arcane/30 text-white ring-1 ring-arcane' : 'text-slate-400 ring-1 ring-edge'}`}>{dayName(d)}</button>
          })}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">في أيام الراحة لا تظهر مهمة التدريب ولا ينقطع الستريك. الراحة جزء من التقدم.</p>
      </Panel>
      <Panel title="الجدول الأسبوعي">
        <div className="space-y-2">
          {[6, 0, 1, 2, 3, 4, 5].map((d) => {
            const v = get(d)
            const rest = profile.restWeekdays.includes(d)
            return (
              <div key={d} className={`rounded-lg border p-2 ${rest ? 'border-edge/40 opacity-50' : 'border-edge'}`}>
                <div className="mb-1 text-xs font-bold">{dayName(d)} {rest && '· راحة'}</div>
                {!rest && (
                  <div className="grid grid-cols-3 gap-2">
                    <Input placeholder="العنوان" value={v.title} onChange={(e) => setDraft({ ...draft, [d]: { ...v, title: e.target.value } })} />
                    <Input className="col-span-2" placeholder="التمارين مفصولة بفاصلة" value={v.exercises} onChange={(e) => setDraft({ ...draft, [d]: { ...v, exercises: e.target.value } })} />
                  </div>
                )}
              </div>
            )
          })}
          <Button className="w-full" onClick={() => run(async () => {
            const next: WorkoutPlanDay[] = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ weekday: d, title: get(d).title.trim(), exercises: get(d).exercises.split(/[,،]/).map((s) => s.trim()).filter(Boolean) })).filter((p) => p.title)
            await setSetting('trainingPlan', next)
            setDraft({})
          }, 'حُفظ الجدول')}>حفظ الجدول</Button>
        </div>
      </Panel>
    </div>
  )
}
