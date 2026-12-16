import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { addDays, fmtDate, now } from '../lib/dates'
import { useToday } from '../lib/hooks'
import { Button, Empty, Field, Input, Modal, PageHeader, Panel, Select, Tabs, Textarea, useAction } from '../components/ui'
import QuestList, { useQuestRows } from '../components/QuestList'
import { addTask, clearDayStatus, completeTask, rescheduleTask, setDayStatus, streaks, syncQuests, GRACE_PER_MONTH } from '../services/quests'
import { refresh } from '../services/boot'
import { AREA_LABEL, DIFF_LABEL } from '../data/quests'
import { questXp } from '../engine/rpg'
import type { Area, Attr, DayStatusKind, Difficulty, Task } from '../types'
import { ATTRS } from '../types'

type Tab = 'daily' | 'weekly' | 'monthly' | 'special' | 'streaks' | 'days' | 'manage'
const STATUS_LABEL: Record<DayStatusKind, string> = { rest: 'راحة', vacation: 'إجازة', sick: 'مرض', grace: 'يوم سماح' }

export default function Quests() {
  const [tab, setTab] = useState<Tab>('daily')
  return (
    <div>
      <PageHeader title="المهام" en="QUEST LOG" />
      <Tabs value={tab} onChange={setTab} items={[
        { id: 'daily', label: 'يومية' }, { id: 'weekly', label: 'أسبوعية' }, { id: 'monthly', label: 'شهرية' }, { id: 'special', label: 'خاصة' },
        { id: 'streaks', label: 'الستريك' }, { id: 'days', label: 'الراحة والأعذار' }, { id: 'manage', label: 'إدارة' },
      ]} />
      {(tab === 'daily' || tab === 'weekly' || tab === 'monthly') && <PeriodQuests kind={tab} />}
      {tab === 'special' && <Special />}
      {tab === 'streaks' && <Streaks />}
      {tab === 'days' && <Days />}
      {tab === 'manage' && <Manage />}
    </div>
  )
}

function PeriodQuests({ kind }: { kind: 'daily' | 'weekly' | 'monthly' }) {
  const rows = useQuestRows(kind)
  return (
    <Panel>
      <p className="mb-3 text-xs text-slate-400">تُكمل المهام تلقائياً عندما تسجّل البيانات الحقيقية التي تثبتها (حصة، صفحات، اختبار…). لا يوجد زر "تم" مجاني، ولا تُحتسب المهمة مرتين.</p>
      <QuestList rows={rows} />
    </Panel>
  )
}

function Special() {
  const t = useToday()
  const tasks = useLiveQuery(() => db.tasks.orderBy('dueDate').toArray(), [])
  const { run, busy } = useAction()
  const [form, setForm] = useState({ title: '', area: 'discipline' as Area, difficulty: 'medium' as Difficulty, minutes: '30', dueDate: t })
  const [doneFor, setDoneFor] = useState<Task | null>(null)
  const [ev, setEv] = useState('')
  const open = tasks?.filter((x) => !x.done) ?? []
  const done = tasks?.filter((x) => x.done).slice(-10).reverse() ?? []
  return (
    <div className="space-y-4">
      <Panel title="مهمة خاصة جديدة">
        <div className="space-y-2">
          <Input placeholder="مثال: تجهيز السيرة الذاتية" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Select value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value as Area })}>
              {Object.entries(AREA_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as Difficulty })}>
              {Object.entries(DIFF_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
            <Field label="المدة (دقيقة)"><Input inputMode="numeric" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} /></Field>
            <Field label="الموعد"><Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
          </div>
          <Button className="w-full" disabled={busy || !form.title.trim()} onClick={() => run(async () => {
            await addTask({ title: form.title.trim(), area: form.area, difficulty: form.difficulty, minutes: Math.max(5, Number(form.minutes) || 30), dueDate: form.dueDate || t })
            setForm({ ...form, title: '' })
          }, 'تمت الإضافة')}>إضافة</Button>
        </div>
      </Panel>
      <Panel title={`المفتوحة (${open.length})`}>
        {!open.length ? <Empty>لا مهام مفتوحة.</Empty> : (
          <ul className="space-y-2">
            {open.map((x) => (
              <li key={x.id} className={`rounded-lg border p-3 ${x.dueDate < t ? 'border-bad/50' : 'border-edge'}`}>
                <div className="flex justify-between gap-2">
                  <b className="text-sm text-white">{x.title}</b>
                  <span className="ltr text-[11px] text-volt-soft">+{questXp(x.difficulty, x.minutes, 2)} XP</span>
                </div>
                <div className="text-[11px] text-slate-400">{fmtDate(x.dueDate)} {x.dueDate < t && <span className="text-bad">· متأخرة</span>} {x.rescheduledCount ? `· أُجّلت ${x.rescheduledCount}×` : ''}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button variant="ghost" className="!min-h-8 !py-1 text-xs" onClick={() => setDoneFor(x)}>أنجزتها</Button>
                  <Button variant="subtle" className="!min-h-8 !py-1 text-xs" onClick={() => run(() => rescheduleTask(x.id!, addDays(x.dueDate < t ? t : x.dueDate, 1)), 'أُجّلت يوماً')}>تأجيل يوم</Button>
                  <Input type="date" aria-label="إعادة جدولة" className="!w-auto !py-1 text-xs" value={x.dueDate} onChange={(e) => e.target.value && run(() => rescheduleTask(x.id!, e.target.value), 'تمت إعادة الجدولة')} />
                  <Button variant="subtle" className="!min-h-8 !py-1 text-xs text-red-300" onClick={() => window.confirm('حذف المهمة؟') && run(() => db.tasks.delete(x.id!))}>حذف</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {!!done.length && (
        <Panel title="أُنجزت مؤخراً">
          <ul className="space-y-1 text-xs text-slate-400">{done.map((x) => <li key={x.id}>✓ {x.title} — <span className="text-slate-500">{x.evidence}</span></li>)}</ul>
        </Panel>
      )}
      <Modal open={!!doneFor} onClose={() => setDoneFor(null)} title={doneFor?.title ?? ''}>
        <Textarea placeholder="ما الدليل على الإنجاز؟ (النتيجة بالتحديد)" value={ev} onChange={(e) => setEv(e.target.value)} />
        <Button className="mt-3 w-full" disabled={busy} onClick={() => run(async () => {
          const xp = await completeTask(doneFor!.id!, ev)
          setDoneFor(null)
          setEv('')
          await refresh()
          return xp
        }, (xp) => (xp ? `+${xp} XP` : undefined))}>تأكيد</Button>
      </Modal>
    </div>
  )
}

function Streaks() {
  const st = useLiveQuery(() => streaks(), [])
  return (
    <Panel title="ستريك كل عادة">
      <p className="mb-3 text-xs text-slate-400">لكل عادة ستريك مستقل. اليوم الفائت دون إنجاز يقطع ستريك تلك العادة فقط، ولا تخسر أي XP مكتسب. أيام الراحة والإجازة والمرض والسماح محايدة.</p>
      <ul className="space-y-2">
        {st?.map((s) => (
          <li key={s.template.id} className="flex items-center justify-between rounded-lg border border-edge p-3">
            <span className="text-sm text-white">{s.template.title}</span>
            <span className="text-xs text-slate-400">🔥 <b className="text-warn">{s.current}</b> · الأفضل {s.best}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Days() {
  const t = useToday()
  const list = useLiveQuery(() => db.dayStatus.orderBy('date').reverse().limit(30).toArray(), [])
  const { run, busy } = useAction()
  const [date, setDate] = useState(t)
  const [status, setStatus] = useState<DayStatusKind>('rest')
  const [note, setNote] = useState('')
  return (
    <div className="space-y-4">
      <Panel title="تسجيل يوم راحة أو عذر">
        <p className="mb-3 text-xs text-slate-400">لا يعاقبك النظام على ظروف خارجة عن إرادتك. اليوم المُعفى لا يقطع الستريك ولا يُحسب فشلاً. يمكن التعديل لآخر 7 أيام، ويمكن تخطيط الإجازات مسبقاً. أيام السماح: {GRACE_PER_MONTH} شهرياً.</p>
        <div className="grid grid-cols-2 gap-2">
          <Input type="date" value={date} max={addDays(t, 60)} onChange={(e) => setDate(e.target.value)} />
          <Select value={status} onChange={(e) => setStatus(e.target.value as DayStatusKind)}>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <Input className="mt-2" placeholder="ملاحظة (اختياري)" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button className="mt-3 w-full" disabled={busy} onClick={() => run(async () => {
          await setDayStatus({ date, status, note: note || undefined })
          await syncQuests()
        }, 'تم الحفظ')}>حفظ</Button>
      </Panel>
      <Panel title="الأيام المسجلة">
        {!list?.length ? <Empty>لا توجد أيام مسجلة.</Empty> : (
          <ul className="space-y-1">
            {list.map((d) => (
              <li key={d.date} className="flex items-center justify-between rounded border border-edge/60 px-3 py-2 text-sm">
                <span>{fmtDate(d.date)} · <b className="text-arcane-soft">{STATUS_LABEL[d.status]}</b> <span className="text-xs text-slate-500">{d.note}</span></span>
                <button className="text-xs text-red-300" onClick={() => run(() => clearDayStatus(d.date))}>إلغاء</button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

function Manage() {
  const templates = useLiveQuery(() => db.questTemplates.toArray(), [])
  const { run, busy } = useAction()
  const [f, setF] = useState({ title: '', area: 'discipline' as Area, difficulty: 'easy' as Difficulty, minutes: '15', importance: '2', attr: 'DIS' as Attr })
  return (
    <div className="space-y-4">
      <Panel title="عادة يومية مخصصة">
        <p className="mb-2 text-xs text-slate-400">للعادات التي لا يستطيع التطبيق قياسها تلقائياً (مثل: الصلاة في وقتها، النوم قبل 11). تتطلب كتابة دليل عند الإنجاز.</p>
        <Input placeholder="اسم العادة" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Select value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value as Difficulty })}>{Object.entries(DIFF_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          <Select value={f.attr} onChange={(e) => setF({ ...f, attr: e.target.value as Attr })}>{ATTRS.map((a) => <option key={a}>{a}</option>)}</Select>
          <Field label="المدة (دقيقة)"><Input inputMode="numeric" value={f.minutes} onChange={(e) => setF({ ...f, minutes: e.target.value })} /></Field>
          <Field label="الأهمية"><Select value={f.importance} onChange={(e) => setF({ ...f, importance: e.target.value })}><option value="1">عادية</option><option value="2">مهمة</option><option value="3">حرجة</option></Select></Field>
        </div>
        <Button className="mt-3 w-full" disabled={busy || !f.title.trim()} onClick={() => run(async () => {
          await db.questTemplates.add({ id: 'c-' + Date.now(), title: f.title.trim(), area: f.area, kind: 'daily', difficulty: f.difficulty, minutes: Math.max(1, Number(f.minutes) || 15), importance: Number(f.importance) as 1 | 2 | 3, attrs: { [f.attr]: 1 }, verify: { type: 'evidence', minChars: 15 }, active: true, builtin: false, createdAt: now().toISOString().slice(0, 10) })
          await syncQuests()
          setF({ ...f, title: '' })
        }, 'أُضيفت العادة')}>إضافة</Button>
      </Panel>
      <Panel title="تفعيل/إيقاف المهام">
        <ul className="space-y-1">
          {templates?.map((q) => (
            <li key={q.id} className="flex items-center justify-between gap-2 rounded border border-edge/60 px-3 py-2 text-sm">
              <span className={q.active ? 'text-white' : 'text-slate-500 line-through'}>{q.title} <span className="text-[10px] text-slate-500">{q.scale && q.scale !== 1 ? `· ${Math.round(q.scale * 100)}%` : ''}</span></span>
              <div className="flex gap-2">
                <button className="text-xs text-volt-soft" onClick={() => run(async () => { await db.questTemplates.update(q.id, { active: !q.active }); await syncQuests() })}>{q.active ? 'إيقاف' : 'تفعيل'}</button>
                {!q.builtin && <button className="text-xs text-red-300" onClick={() => window.confirm('حذف العادة؟ XP المكتسب منها يبقى.') && run(() => db.questTemplates.delete(q.id))}>حذف</button>}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-slate-500">إيقاف مهمة لا يحذف تاريخها ولا XP المكتسب منها.</p>
      </Panel>
    </div>
  )
}
