import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { now, today } from '../lib/dates'
import { Bar, Button, Empty, Field, Input, Modal, PageHeader, Panel, Tabs, Textarea, useAction } from '../components/ui'
import { BOOKS, bookLinks, pagesPerDay, type CatalogBook } from '../data/books'
import { addCustomBook, finishBook, logPages, setBookStatus, startBook, wordCount } from '../services/learning'
import type { BookProgress } from '../types'

type Tab = 'mine' | 'path' | 'add'
const STATUS: Record<BookProgress['status'], string> = { current: 'حالي', planned: 'مخطط', paused: 'مؤجل', done: 'مكتمل' }

export default function Library() {
  const [tab, setTab] = useState<Tab>('mine')
  return (
    <div>
      <PageHeader title="المكتبة" en="LIBRARY" />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'mine', label: 'كتبي' }, { id: 'path', label: 'مسار السنة (24 كتاباً)' }, { id: 'add', label: 'كتاب خاص' }]} />
      {tab === 'mine' && <Mine goPath={() => setTab('path')} />}
      {tab === 'path' && <Path />}
      {tab === 'add' && <AddBook />}
    </div>
  )
}

function Mine({ goPath }: { goPath: () => void }) {
  const books = useLiveQuery(() => db.books.toArray(), [])
  const [finishing, setFinishing] = useState<BookProgress | null>(null)
  if (!books) return null
  if (!books.length) return <Empty>لم تبدأ أي كتاب. <button className="text-volt-soft underline" onClick={goPath}>افتح مسار السنة</button> وابدأ بالكتاب الأول.</Empty>
  const order = { current: 0, planned: 1, paused: 2, done: 3 }
  return (
    <div className="space-y-3">
      {[...books].sort((a, b) => order[a.status] - order[b.status]).map((b) => <BookCard key={b.id} b={b} onFinish={() => setFinishing(b)} />)}
      {finishing && <FinishModal b={finishing} onClose={() => setFinishing(null)} />}
    </div>
  )
}

function BookCard({ b, onFinish }: { b: BookProgress; onFinish: () => void }) {
  const { run, busy } = useAction()
  const [pages, setPages] = useState('')
  const [minutes, setMinutes] = useState('30')
  const cat = BOOKS.find((x) => x.id === b.id)
  const todayPages = useLiveQuery(() => db.readingLogs.where('date').equals(today()).filter((l) => l.bookId === b.id).toArray(), [b.id])
  const quotes = useLiveQuery(() => db.notes.filter((n) => n.link?.id === b.id).count(), [b.id])
  const pct = b.pagesRead / b.totalPages
  return (
    <Panel>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div dir="ltr" className="text-start font-bold text-white">{b.title}</div>
          <div className="text-[11px] text-slate-400">{cat?.titleAr ?? ''} · {b.author}</div>
        </div>
        <span className={`rounded px-2 py-0.5 text-[10px] ${b.status === 'done' ? 'bg-ok/20 text-ok' : b.status === 'current' ? 'bg-volt/20 text-volt-soft' : 'bg-white/5 text-slate-400'}`}>{STATUS[b.status]}</span>
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-400"><span>{b.pagesRead}/{b.totalPages} صفحة</span><span>{Math.round(pct * 100)}%</span></div>
      <Bar value={pct} />
      {b.status !== 'done' && (
        <>
          {cat && <div className="mt-1 text-[11px] text-slate-500">الخطة: {pagesPerDay(b.totalPages)} صفحة/يوم · اليوم: {todayPages?.reduce((s, l) => s + l.pages, 0) ?? 0}</div>}
          <div className="mt-2 flex gap-2">
            <Input inputMode="numeric" placeholder="صفحات" value={pages} onChange={(e) => setPages(e.target.value)} />
            <Input inputMode="numeric" placeholder="دقائق" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            <Button disabled={busy || !(Number(pages) > 0)} onClick={() => run(async () => {
              const n = await logPages(b.id, Number(pages), Number(minutes))
              if (b.status !== 'current') await setBookStatus(b.id, 'current')
              setPages('')
              return n
            }, (n) => `سُجلت ${n} صفحة`)}>سجّل</Button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            {b.status !== 'paused' ? <button className="text-slate-400" onClick={() => run(() => setBookStatus(b.id, 'paused'))}>تأجيل</button> : <button className="text-volt-soft" onClick={() => run(() => setBookStatus(b.id, 'current'))}>استئناف</button>}
            <Link to={`/notes?book=${b.id}`} className="text-volt-soft">ملاحظات واقتباسات ({quotes ?? 0})</Link>
            {pct >= 1 && <Button className="!min-h-8 !py-1 text-xs" onClick={onFinish}>الاختبار النهائي وإكمال الكتاب</Button>}
            <button className="text-slate-500" onClick={() => {
              const v = window.prompt('عدد صفحات طبعتك؟', String(b.totalPages))
              const n = Number(v)
              if (v && n >= b.pagesRead && n > 0 && n < 5000) run(() => db.books.update(b.id, { totalPages: n }))
            }}>تصحيح عدد الصفحات</button>
          </div>
        </>
      )}
      {b.status === 'done' && b.summary && <details className="mt-2 text-xs text-slate-300"><summary className="cursor-pointer text-volt-soft">ملخصي</summary><p className="mt-1 whitespace-pre-wrap">{b.summary}</p></details>}
    </Panel>
  )
}

function FinishModal({ b, onClose }: { b: BookProgress; onClose: () => void }) {
  const cat = BOOKS.find((x) => x.id === b.id)
  const qs = cat?.finalTest ?? ['ما الفكرة الرئيسية للكتاب؟', 'ما أهم 3 دروس تعلمتها؟', 'كيف ستطبق ما تعلمته؟']
  const [summary, setSummary] = useState('')
  const [answers, setAnswers] = useState(qs.map(() => ''))
  const [app, setApp] = useState('')
  const { run, busy } = useAction()
  return (
    <Modal open onClose={onClose} title={`الاختبار النهائي: ${b.title}`}>
      <div className="space-y-3 text-sm">
        <p className="text-xs text-slate-400">إنهاء الصفحات لا يكفي: اكتب ملخصاً (80 كلمة+)، وأجب عن كل سؤال (25 كلمة+)، وصف تطبيقاً عملياً. هذا هو دليل الفهم.</p>
        <Field label={`الملخص (${wordCount(summary)}/80)`}><Textarea rows={5} value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>
        {qs.map((q, i) => (
          <Field key={i} label={`${i + 1}. ${q} (${wordCount(answers[i])}/25)`}><Textarea rows={3} value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} /></Field>
        ))}
        <Field label={`التطبيق العملي (${wordCount(app)}/20)`} hint={cat?.application}><Textarea rows={3} value={app} onChange={(e) => setApp(e.target.value)} /></Field>
        <Button className="w-full" disabled={busy} onClick={() => run(async () => {
          const xp = await finishBook(b.id, summary, answers, app)
          onClose()
          return xp
        }, (xp) => `أكملت الكتاب! +${xp} XP`)}>تسليم</Button>
      </div>
    </Modal>
  )
}

function Path() {
  const mine = useLiveQuery(() => db.books.toArray(), [])
  const [open, setOpen] = useState<string | null>(null)
  const { run } = useAction()
  const has = new Map(mine?.map((b) => [b.id, b]))
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-400">مسار متدرج: يبدأ بالكتب العملية السهلة (العادات والعقلية) ثم يتعمق تدريجياً حتى الكتب الأصعب (كانيمان وغراهام). كتابان شهرياً، ~15 يوماً لكل كتاب. أعداد الصفحات تقريبية حسب الطبعة.</p>
      {Array.from({ length: 12 }, (_, m) => (
        <div key={m}>
          <div className="hud-title mb-1 mt-3 text-[11px] text-arcane-soft">MONTH {m + 1}</div>
          {BOOKS.filter((b) => b.month === m + 1).map((b) => {
            const p = has.get(b.id)
            return (
              <div key={b.id} className="hud-panel mb-2 p-3">
                <button className="w-full text-start" onClick={() => setOpen(open === b.id ? null : b.id)}>
                  <div className="flex justify-between gap-2"><span dir="ltr" className="font-bold text-white">{b.title}</span><span className="text-[11px] text-warn">{'★'.repeat(b.difficulty)}</span></div>
                  <div className="text-[11px] text-slate-400">{b.titleAr} · {b.author} · {b.domain} · ≈{b.pages} ص · {pagesPerDay(b.pages)} ص/يوم {p ? `· ${STATUS[p.status]}` : ''}</div>
                </button>
                {open === b.id && <BookDetail b={b} started={!!p} onStart={() => run(() => startBook(b.id), 'أُضيف إلى كتبك الحالية')} />}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function BookDetail({ b, started, onStart }: { b: CatalogBook; started: boolean; onStart: () => void }) {
  return (
    <div className="mt-3 space-y-2 border-t border-edge/60 pt-3 text-xs text-slate-300">
      <p><b className="text-volt-soft">لماذا هذا الكتاب؟</b> {b.why}</p>
      <p><b className="text-volt-soft">المهارة:</b> {b.skill}</p>
      <p><b className="text-volt-soft">خطة القراءة:</b> {pagesPerDay(b.pages)} صفحة يومياً لمدة ~{Math.ceil(b.pages / pagesPerDay(b.pages))} يوماً، مع تدوين اقتباس أو فكرة بعد كل جلسة، ومراجعة أسئلة المراجعة في منتصف الكتاب.</p>
      <div><b className="text-volt-soft">أهم المفاهيم:</b><ul className="list-disc ps-5">{b.concepts.map((c) => <li key={c}>{c}</li>)}</ul></div>
      <div><b className="text-volt-soft">أسئلة المراجعة:</b><ul className="list-disc ps-5">{b.questions.map((c) => <li key={c}>{c}</li>)}</ul></div>
      <div><b className="text-volt-soft">الاختبار النهائي:</b><ul className="list-decimal ps-5">{b.finalTest.map((c) => <li key={c}>{c}</li>)}</ul></div>
      <p><b className="text-volt-soft">التطبيق العملي:</b> {b.application}</p>
      <div className="flex flex-wrap gap-2">{bookLinks(b).map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="text-[11px] text-volt-soft underline">{l.label}</a>)}</div>
      {!b.publicDomain && <p className="text-[11px] text-slate-500">هذا الكتاب محمي بحقوق النشر: اشترِه أو استعره من مكتبة عامة. لا نوفر روابط لنسخ غير قانونية.</p>}
      {!started && <Button className="w-full" onClick={onStart}>ابدأ هذا الكتاب</Button>}
    </div>
  )
}

function AddBook() {
  const { run, busy } = useAction()
  const [f, setF] = useState({ title: '', author: '', pages: '' })
  return (
    <Panel title="إضافة كتاب من خارج المسار">
      <div className="space-y-2">
        <Input placeholder="العنوان" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <Input placeholder="المؤلف" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
        <Input inputMode="numeric" placeholder="عدد الصفحات" value={f.pages} onChange={(e) => setF({ ...f, pages: e.target.value })} />
        <Button className="w-full" disabled={busy} onClick={() => run(async () => {
          await addCustomBook({ title: f.title, author: f.author, totalPages: Number(f.pages) })
          setF({ title: '', author: '', pages: '' })
        }, 'أُضيف الكتاب (مخطط)')}>إضافة</Button>
        <p className="text-[11px] text-slate-500">أنشئ في {now().getFullYear()} مكتبتك الخاصة. الاختبار النهائي للكتب الخاصة يتضمن 3 أسئلة عامة.</p>
      </div>
    </Panel>
  )
}
