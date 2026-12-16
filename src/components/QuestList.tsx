import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { monthKey, today, weekKey } from '../lib/dates'
import { verify, completeWithEvidence, type VerifyResult } from '../services/quests'
import { refresh } from '../services/boot'
import { questXp } from '../engine/rpg'
import { AREA_LABEL, DIFF_LABEL } from '../data/quests'
import { Bar, Button, Empty, Modal, Textarea, useAction } from './ui'
import type { QuestInstance, QuestTemplate } from '../types'

const LINK: Record<string, string> = {
  workout: '/training', workoutsCount: '/training', meals: '/nutrition', pages: '/library', pagesCount: '/library',
  vocabLearn: '/english?tab=learn', vocabReview: '/english?tab=review', sentences: '/english?tab=write', grammar: '/english?tab=grammar',
  readingEn: '/english?tab=read', weeklyTest: '/english?tab=test', til: '/notes?til=1', skillDay: '/skills', skillProject: '/skills',
}

export interface QuestRow {
  inst: QuestInstance
  q: QuestTemplate
  v: VerifyResult
}

export function useQuestRows(kind: QuestTemplate['kind'] | 'all' = 'all') {
  return useLiveQuery(async () => {
    const t = today()
    const periods = [t, weekKey(t), monthKey(t)]
    const inst = await db.questInstances.where('period').anyOf(periods).toArray()
    const templates = new Map((await db.questTemplates.toArray()).map((q) => [q.id, q]))
    const rows: QuestRow[] = []
    for (const i of inst) {
      const q = templates.get(i.templateId)
      if (!q || !q.active || (kind !== 'all' && q.kind !== kind)) continue
      rows.push({ inst: i, q, v: await verify(q, i) })
    }
    const order = { open: 0, done: 1, excused: 2, failed: 3 }
    return rows.sort((a, b) => order[a.inst.status] - order[b.inst.status] || b.q.importance - a.q.importance)
  }, [kind])
}

export default function QuestList({ rows, compact = false }: { rows?: QuestRow[]; compact?: boolean }) {
  const [evidenceFor, setEvidenceFor] = useState<QuestRow | null>(null)
  const [text, setText] = useState('')
  const { run, busy } = useAction()
  // remember which quests were open, so a quest that just got completed can celebrate
  const prev = useRef<Map<string, string>>(new Map())
  const [justDone, setJustDone] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!rows) return
    const fresh = rows.filter((r) => r.inst.status === 'done' && prev.current.get(r.inst.id) === 'open').map((r) => r.inst.id)
    prev.current = new Map(rows.map((r) => [r.inst.id, r.inst.status]))
    if (fresh.length) {
      setJustDone(new Set(fresh))
      const t = setTimeout(() => setJustDone(new Set()), 1200)
      return () => clearTimeout(t)
    }
  }, [rows])
  if (!rows) return <div className="h-24" />
  if (!rows.length) return <Empty>لا توجد مهام لهذه الفترة.</Empty>
  return (
    <>
      <ul className="space-y-2">
        {rows.map(({ inst, q, v }, idx) => {
          const done = inst.status === 'done'
          const xp = inst.xp ?? questXp(q.difficulty, q.minutes, q.importance, 1)
          return (
            <li key={inst.id} style={{ animationDelay: `${Math.min(idx, 12) * 45}ms` }} className={`anim-rise rounded-lg border p-3 transition ${justDone.has(inst.id) ? 'anim-quest-done ' : ''}${done ? 'border-ok/40 bg-ok/5' : inst.status === 'excused' ? 'border-edge/50 opacity-60' : 'border-edge bg-white/[0.02]'}`}>
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded border text-xs ${done ? 'border-ok bg-ok/20 text-ok' : 'border-volt/60 text-volt-soft'}`} aria-hidden>
                  {done ? <span key={inst.id + 'ok'} className="anim-pop">✓</span> : inst.status === 'excused' ? '–' : inst.status === 'open' && v.progress > 0 ? <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-volt" /> : ''}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm font-bold ${done ? 'text-slate-300' : 'text-white'}`}>{q.title}</span>
                    <span className="ltr hud-title shrink-0 text-[11px] text-volt-soft">+{xp} XP</span>
                  </div>
                  {!compact && <div className="text-[11px] text-slate-500">{AREA_LABEL[q.area]} · {DIFF_LABEL[q.difficulty]} · {q.minutes} د</div>}
                  <div className="mt-1 text-[11px] text-slate-400">{done ? 'مكتملة ومُتحقق منها' : inst.status === 'excused' ? 'معفاة (يوم راحة/عذر)' : v.detail}</div>
                  {inst.status === 'open' && <Bar value={v.progress} className="mt-1.5" />}
                </div>
                {inst.status === 'open' &&
                  (q.verify.type === 'evidence' ? (
                    <Button variant="ghost" className="shrink-0 !px-3 text-xs" onClick={() => setEvidenceFor({ inst, q, v })}>
                      إثبات
                    </Button>
                  ) : (
                    LINK[q.verify.type] && (
                      <Link to={LINK[q.verify.type]} className="shrink-0 rounded-lg border border-edge px-3 py-2 text-xs font-bold text-volt-soft">
                        ابدأ
                      </Link>
                    )
                  ))}
              </div>
            </li>
          )
        })}
      </ul>
      <Modal open={!!evidenceFor} onClose={() => setEvidenceFor(null)} title={evidenceFor?.q.title ?? ''}>
        <p className="mb-2 text-xs text-slate-400">صف ما أنجزته بالتحديد (النتيجة، الرقم، الرابط). هذا سجلك الشخصي للإنجاز.</p>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} />
        <Button
          className="mt-3 w-full"
          disabled={busy}
          onClick={() =>
            run(async () => {
              const xp = await completeWithEvidence(evidenceFor!.inst.id, text)
              await refresh()
              setEvidenceFor(null)
              setText('')
              return xp
            }, (xp) => (xp ? `+${xp} XP` : undefined))
          }
        >
          تأكيد الإنجاز
        </Button>
      </Modal>
    </>
  )
}
