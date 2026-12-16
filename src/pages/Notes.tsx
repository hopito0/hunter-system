import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { now, today } from '../lib/dates'
import { useToday } from '../lib/hooks'
import { Button, Empty, Field, Input, Modal, PageHeader, Panel, Select, Tabs, Textarea, useAction } from '../components/ui'
import { SKILLS } from '../data/skills'
import type { Note, NoteKind } from '../types'

const KIND: Record<NoteKind, string> = { note: 'ملاحظة', quote: 'اقتباس', summary: 'ملخص', til: 'تعلمت اليوم', knowledge: 'معرفة' }
type Tab = 'til' | 'all' | 'kb'

export default function Notes() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState<Tab>(params.get('til') ? 'til' : 'all')
  return (
    <div>
      <PageHeader title="الملاحظات والمعرفة" en="KNOWLEDGE" />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'til', label: 'What Did I Learn Today?' }, { id: 'all', label: 'كل الملاحظات' }, { id: 'kb', label: 'My Personal Knowledge Base' }]} />
      {tab === 'til' && <Til />}
      {tab === 'all' && <All initialBook={params.get('book') ?? ''} />}
      {tab === 'kb' && <KnowledgeBase />}
    </div>
  )
}

function Til() {
  const t = useToday()
  const list = useLiveQuery(() => db.notes.where('kind').equals('til').reverse().sortBy('date'), [])
  const { run, busy } = useAction()
  const [body, setBody] = useState('')
  const doneToday = list?.some((n) => n.date === t)
  return (
    <div className="space-y-4">
      <Panel title="What Did I Learn Today?">
        <p className="mb-2 text-xs text-slate-400">أهم شيء تعلمته اليوم، في جملتين أو ثلاث. {doneToday && <b className="text-ok">✓ دوّنت اليوم</b>}</p>
        <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="اليوم تعلمت أن…" />
        <Button className="mt-2 w-full" disabled={busy || body.trim().length < 15} onClick={() => run(async () => {
          await db.notes.add({ kind: 'til', title: body.trim().slice(0, 50), body: body.trim(), category: 'تعلمت اليوم', tags: [], date: today(), createdAt: now().toISOString(), updatedAt: now().toISOString() })
          setBody('')
        }, 'حُفظ')}>حفظ</Button>
      </Panel>
      <ul className="space-y-2">
        {list?.map((n) => (
          <li key={n.id} className="hud-panel p-3 text-sm"><div className="text-[11px] text-slate-500">{n.date}</div><p className="whitespace-pre-wrap">{n.body}</p></li>
        ))}
      </ul>
    </div>
  )
}

function All({ initialBook }: { initialBook: string }) {
  const notes = useLiveQuery(async () => (await db.notes.toArray()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [])
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'' | NoteKind>('')
  const [book, setBook] = useState(initialBook)
  const [edit, setEdit] = useState<Partial<Note> | null>(null)
  const filtered = (notes ?? []).filter((n) => {
    if (kind && n.kind !== kind) return false
    if (book && n.link?.id !== book) return false
    if (!q) return true
    const s = q.toLowerCase()
    return n.title.toLowerCase().includes(s) || n.body.toLowerCase().includes(s) || n.tags.some((t) => t.toLowerCase().includes(s)) || n.category.toLowerCase().includes(s)
  })
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input placeholder="ابحث في العنوان والنص والوسوم…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button onClick={() => setEdit({ kind: 'note', link: book ? undefined : undefined })}>+ جديد</Button>
      </div>
      <div className="flex gap-2">
        <Select value={kind} onChange={(e) => setKind(e.target.value as NoteKind | '')}><option value="">كل الأنواع</option>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
        {book && <Button variant="ghost" className="shrink-0 text-xs" onClick={() => setBook('')}>إلغاء فلتر الكتاب ✕</Button>}
      </div>
      {!filtered.length ? <Empty>لا ملاحظات مطابقة.</Empty> : (
        <ul className="space-y-2">
          {filtered.map((n) => (
            <li key={n.id}>
              <button className="hud-panel w-full p-3 text-start" onClick={() => setEdit(n)}>
                <div className="flex justify-between gap-2"><b className="text-sm text-white">{n.title}</b><span className="shrink-0 text-[10px] text-arcane-soft">{KIND[n.kind]}</span></div>
                <p className="line-clamp-2 text-xs text-slate-400">{n.body}</p>
                <div className="mt-1 text-[10px] text-slate-500">{n.category} {n.tags.map((t) => `#${t}`).join(' ')} {n.link ? `· 🔗 ${n.link.label}` : ''} · {n.date}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && <Editor note={edit} defaultBook={book} onClose={() => setEdit(null)} />}
    </div>
  )
}

function Editor({ note, defaultBook, onClose }: { note: Partial<Note>; defaultBook: string; onClose: () => void }) {
  const books = useLiveQuery(() => db.books.toArray(), [])
  const workouts = useLiveQuery(() => db.workouts.orderBy('date').reverse().limit(20).toArray(), [])
  const { run, busy } = useAction()
  const [f, setF] = useState({
    kind: note.kind ?? 'note',
    title: note.title ?? '',
    body: note.body ?? '',
    category: note.category ?? '',
    tags: (note.tags ?? []).join(', '),
    link: note.link ? `${note.link.type}:${note.link.id}` : defaultBook ? `book:${defaultBook}` : '',
  })
  const linkOptions = [
    ...(books ?? []).map((b) => ({ v: `book:${b.id}`, label: `📕 ${b.title}`, type: 'book' as const, id: b.id, name: b.title })),
    ...SKILLS.map((s) => ({ v: `skill:${s.id}`, label: `🛠 ${s.name}`, type: 'skill' as const, id: s.id, name: s.name })),
    ...(workouts ?? []).map((w) => ({ v: `workout:${w.id}`, label: `🏋 ${w.title} ${w.date}`, type: 'workout' as const, id: String(w.id), name: `${w.title} ${w.date}` })),
  ]
  const save = () => run(async () => {
    if (!f.title.trim() && !f.body.trim()) throw new Error('الملاحظة فارغة')
    const l = linkOptions.find((o) => o.v === f.link)
    const data = {
      kind: f.kind as NoteKind,
      title: f.title.trim() || f.body.trim().slice(0, 40),
      body: f.body.trim(),
      category: f.category.trim() || 'عام',
      tags: f.tags.split(/[,،]/).map((t) => t.trim()).filter(Boolean),
      link: l ? { type: l.type, id: l.id, label: l.name } : undefined,
      updatedAt: now().toISOString(),
    }
    if (note.id) await db.notes.update(note.id, data)
    else await db.notes.add({ ...data, date: today(), createdAt: now().toISOString() })
    onClose()
  }, 'حُفظت')
  return (
    <Modal open onClose={onClose} title={note.id ? 'تعديل' : 'ملاحظة جديدة'}>
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as NoteKind })}>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
          <Input placeholder="التصنيف" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} />
        </div>
        <Input placeholder="العنوان" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <Textarea rows={7} placeholder={f.kind === 'quote' ? '"الاقتباس" — المصدر، الصفحة' : 'النص'} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        <Input placeholder="وسوم مفصولة بفاصلة" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} />
        <Field label="ربط بـ"><Select value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })}><option value="">بدون ربط</option>{linkOptions.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}</Select></Field>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={busy} onClick={save}>حفظ</Button>
          {note.id && <Button variant="danger" onClick={() => window.confirm('حذف الملاحظة نهائياً؟') && run(async () => { await db.notes.delete(note.id!); onClose() }, 'حُذفت')}>حذف</Button>}
        </div>
      </div>
    </Modal>
  )
}

function KnowledgeBase() {
  const notes = useLiveQuery(() => db.notes.toArray(), [])
  const [open, setOpen] = useState<string | null>(null)
  if (!notes) return null
  const groups = new Map<string, Note[]>()
  for (const n of notes) groups.set(n.category || 'عام', [...(groups.get(n.category || 'عام') ?? []), n])
  const tags = new Map<string, number>()
  for (const n of notes) for (const t of n.tags) tags.set(t, (tags.get(t) ?? 0) + 1)
  return (
    <div className="space-y-3">
      <Panel>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div><div className="text-xl font-bold text-white">{notes.length}</div>عنصر معرفي</div>
          <div><div className="text-xl font-bold text-white">{groups.size}</div>تصنيف</div>
          <div><div className="text-xl font-bold text-white">{notes.filter((n) => n.kind === 'quote').length}</div>اقتباس</div>
        </div>
        {tags.size > 0 && <div className="mt-3 flex flex-wrap gap-1">{[...tags].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([t, c]) => <span key={t} className="rounded bg-arcane/15 px-2 py-0.5 text-[11px] text-arcane-soft">#{t} {c}</span>)}</div>}
      </Panel>
      {!groups.size && <Empty>أرشيفك المعرفي سينمو مع كل ملاحظة واقتباس وملخص.</Empty>}
      {[...groups].sort((a, b) => b[1].length - a[1].length).map(([cat, list]) => (
        <div key={cat} className="hud-panel p-3">
          <button className="flex w-full justify-between text-start" onClick={() => setOpen(open === cat ? null : cat)}><b className="text-white">{cat}</b><span className="text-xs text-slate-400">{list.length}</span></button>
          {open === cat && (
            <ul className="mt-2 space-y-2 border-t border-edge/50 pt-2">
              {list.sort((a, b) => b.date.localeCompare(a.date)).map((n) => <li key={n.id} className="text-xs"><b className="text-volt-soft">{n.title}</b> <span className="text-slate-500">({KIND[n.kind]} · {n.date})</span><p className="whitespace-pre-wrap text-slate-300">{n.body.slice(0, 400)}</p></li>)}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}
