import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { useToday } from '../lib/hooks'
import { weekKey } from '../lib/dates'
import { Bar, Button, Empty, Field, Input, PageHeader, Panel, Select, Tabs, Textarea, useAction } from '../components/ui'
import Quiz from '../components/Quiz'
import { SKILLS, skillForWeek } from '../data/skills'
import { completeSkill, getSkillProgress, submitSkillDay, submitSkillProject, submitSkillQuiz, wordCount } from '../services/learning'

type Tab = 'week' | 'history' | 'catalog'
export default function Skills() {
  const [tab, setTab] = useState<Tab>('week')
  return (
    <div>
      <PageHeader title="مهارة الأسبوع" en="WEEKLY SKILL" />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'week', label: 'هذا الأسبوع' }, { id: 'history', label: 'السجل' }, { id: 'catalog', label: 'كل المهارات' }]} />
      {tab === 'week' && <Week />}
      {tab === 'history' && <History />}
      {tab === 'catalog' && <Catalog />}
    </div>
  )
}

function Week() {
  const t = useToday()
  const week = weekKey(t)
  const skill = skillForWeek(week)
  const p = useLiveQuery(() => getSkillProgress(week), [week])
  const { run, busy } = useAction()
  const [day, setDay] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [quiz, setQuiz] = useState(false)
  const [proj, setProj] = useState({ text: '', link: '' })
  const [evalF, setEvalF] = useState({ score: '3', reflection: '' })
  if (!p) return null
  const daysDone = Object.keys(p.days).length
  const steps = [daysDone >= 5, (p.quizScore ?? 0) >= 70, !!p.project, !!p.completedAt]
  return (
    <div className="space-y-4">
      <Panel>
        <div className="hud-title text-[10px] text-arcane-soft">{week}</div>
        <h2 className="text-xl font-bold text-white">{skill.name} <span dir="ltr" className="text-sm text-slate-400">{skill.nameEn}</span></h2>
        <p className="mt-2 text-sm text-slate-300"><b className="text-volt-soft">التعريف:</b> {skill.definition}</p>
        <p className="mt-1 text-sm text-slate-300"><b className="text-volt-soft">الأهمية:</b> {skill.importance}</p>
        <div className="mt-3 grid grid-cols-4 gap-1 text-center text-[10px]">
          {['5 أيام تطبيق', 'اختبار ≥70%', 'مشروع', 'تقييم نهائي'].map((l, i) => <div key={l} className={`rounded p-1 ${steps[i] ? 'bg-ok/20 text-ok' : 'bg-white/5 text-slate-400'}`}>{steps[i] ? '✓ ' : ''}{l}</div>)}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">مشاهدة الفيديوهات ليست دليلاً. كل يوم يحتاج ناتجاً مكتوباً، والمهارة تكتمل فقط بمشروع عملي.</p>
      </Panel>

      <Panel title={`خطة 7 أيام (${daysDone}/7)`}>
        <Bar value={daysDone} max={7} className="mb-3" />
        <ol className="space-y-2">
          {skill.days.map((d, i) => {
            const n = i + 1
            const done = p.days[n]
            return (
              <li key={n} className={`rounded-lg border p-3 text-sm ${done ? 'border-ok/40 bg-ok/5' : 'border-edge'}`}>
                <div className="flex items-start justify-between gap-2">
                  <span><b className="text-volt-soft">يوم {n}:</b> {d}</span>
                  {!done && day !== n && <Button variant="ghost" className="!min-h-8 shrink-0 !py-1 text-xs" onClick={() => { setDay(n); setText('') }}>تسليم</Button>}
                  {done && <span className="text-ok">✓</span>}
                </div>
                {done && <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">{done.text}</p>}
                {day === n && (
                  <div className="mt-2">
                    <Textarea rows={4} placeholder="اكتب ناتج التمرين: ماذا فعلت؟ ما النتيجة؟ (30 كلمة+)" value={text} onChange={(e) => setText(e.target.value)} />
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500"><span>{wordCount(text)}/30</span>
                      <Button className="!min-h-8 !py-1 text-xs" disabled={busy} onClick={() => run(async () => { await submitSkillDay(week, n, text); setDay(null) }, 'تم التسليم')}>حفظ</Button>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        <p className="mt-2 text-[11px] text-slate-500">مهمة واحدة في اليوم كحد أقصى، لضمان التعلم الموزع.</p>
      </Panel>

      <Panel title="مصادر مجانية وتمارين">
        <ul className="space-y-1 text-sm">{skill.resources.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer" className="text-volt-soft underline" dir="ltr">{r.label}</a></li>)}</ul>
        <ul className="mt-2 list-disc ps-5 text-xs text-slate-300">{skill.exercises.map((e) => <li key={e}>{e}</li>)}</ul>
      </Panel>

      <Panel title={`الاختبار ${p.quizScore !== undefined ? `· أفضل نتيجة ${p.quizScore}%` : ''}`}>
        {quiz ? <Quiz dir="rtl" questions={skill.quiz} onFinish={(score) => run(async () => { await submitSkillQuiz(week, score); setTimeout(() => setQuiz(false), 1500) }, `النتيجة ${score}%`)} /> : <Button variant="ghost" className="w-full" onClick={() => setQuiz(true)}>{p.quizScore !== undefined ? 'إعادة الاختبار' : 'ابدأ الاختبار'}</Button>}
      </Panel>

      <Panel title="المشروع الصغير">
        <p className="mb-2 text-sm text-slate-300">{skill.project}</p>
        {p.project ? (
          <div className="rounded-lg border border-ok/40 p-3 text-xs text-slate-300"><b className="text-ok">✓ سُلّم</b><p className="mt-1 whitespace-pre-wrap">{p.project.text}</p>{p.project.link && <a className="text-volt-soft underline" href={p.project.link} target="_blank" rel="noreferrer">{p.project.link}</a>}</div>
        ) : (
          <>
            <Textarea rows={5} placeholder="صف ما بنيته ونتيجته (60 كلمة+)" value={proj.text} onChange={(e) => setProj({ ...proj, text: e.target.value })} />
            <Input dir="ltr" className="mt-2" placeholder="https:// رابط الملف أو العمل (اختياري)" value={proj.link} onChange={(e) => setProj({ ...proj, link: e.target.value })} />
            <div className="mt-1 text-[11px] text-slate-500">{wordCount(proj.text)}/60</div>
            <Button className="mt-2 w-full" disabled={busy} onClick={() => run(() => submitSkillProject(week, proj.text, proj.link.trim()), 'سُلّم المشروع')}>تسليم المشروع</Button>
          </>
        )}
      </Panel>

      <Panel title="التقييم النهائي">
        {p.completedAt ? <p className="text-sm text-ok">✓ اكتملت المهارة ({p.selfEval?.score}/5). +400 XP</p> : (
          <>
            <p className="mb-2 text-xs text-slate-400">قيّم مشروعك وفق المعايير:</p>
            <ul className="mb-2 list-disc ps-5 text-xs text-slate-300">{skill.rubric.map((r) => <li key={r}>{r}</li>)}</ul>
            <Field label="تقييمك (1–5)"><Select value={evalF.score} onChange={(e) => setEvalF({ ...evalF, score: e.target.value })}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</Select></Field>
            <Textarea className="mt-2" rows={3} placeholder="ماذا أتقنت؟ وما الذي يحتاج تحسيناً؟ (30 كلمة+)" value={evalF.reflection} onChange={(e) => setEvalF({ ...evalF, reflection: e.target.value })} />
            <Button className="mt-2 w-full" disabled={busy} onClick={() => run(() => completeSkill(week, Number(evalF.score), evalF.reflection), (xp) => (xp ? `اكتملت المهارة! +${xp} XP` : undefined))}>إكمال المهارة</Button>
          </>
        )}
      </Panel>
    </div>
  )
}

function History() {
  const list = useLiveQuery(() => db.skills.orderBy('id').reverse().toArray(), [])
  if (!list?.length) return <Empty>لا سجل بعد.</Empty>
  return (
    <ul className="space-y-2">
      {list.map((p) => {
        const s = SKILLS.find((x) => x.id === p.skillId)
        return (
          <li key={p.id} className="hud-panel p-3 text-sm">
            <div className="flex justify-between"><b>{s?.name}</b><span className="text-[11px] text-slate-400">{p.week}</span></div>
            <div className="text-[11px] text-slate-400">أيام {Object.keys(p.days).length}/7 · اختبار {p.quizScore ?? '-'}% · مشروع {p.project ? '✓' : '✗'} · {p.completedAt ? <span className="text-ok">مكتملة</span> : 'غير مكتملة'}</div>
          </li>
        )
      })}
    </ul>
  )
}

function Catalog() {
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-400">تتناوب المهارات تلقائياً أسبوعاً بعد أسبوع (13 مهارة، 4 دورات في السنة).</p>
      {SKILLS.map((s) => (
        <div key={s.id} className="hud-panel p-3">
          <b className="text-white">{s.name}</b> <span dir="ltr" className="text-xs text-slate-400">{s.nameEn}</span>
          <p className="text-xs text-slate-400">{s.definition}</p>
        </div>
      ))}
    </div>
  )
}
