import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { addDays, today, weekKey } from '../lib/dates'
import { useProfile, useStats, useToday } from '../lib/hooks'
import { canSpeak, speak } from '../lib/speech'
import { Bar, Button, Empty, Field, Input, PageHeader, Panel, Select, Stat, Tabs, Textarea, useAction } from '../components/ui'
import Quiz from '../components/Quiz'
import { BarChart } from '../components/charts'
import { CEFR_DESC, GRAMMAR, READINGS, type Reading } from '../data/english'
import { BUILTIN_VOCAB } from '../data/vocab'
import { addWord, buildWeeklyTest, dueCards, gradeCard, grammarTopicForToday, LEVEL_GOALS, logEnglish, markLearned, meaningQuestion, nextNewWords, pendingLearn, sentenceUsesWord, shuffle, weeklyTestDone } from '../services/english'
import { testsPassedIn } from '../services/metrics'
import { cefrIndex } from '../engine/rpg'
import { isMastered } from '../engine/srs'
import { wordCount } from '../services/learning'
import type { Cefr, Vocab } from '../types'

type Tab = 'overview' | 'learn' | 'review' | 'write' | 'grammar' | 'read' | 'listen' | 'speak' | 'test' | 'dict'
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'نظرة عامة' }, { id: 'learn', label: 'كلمات جديدة' }, { id: 'review', label: 'مراجعة' }, { id: 'write', label: 'Writing' },
  { id: 'grammar', label: 'Grammar' }, { id: 'read', label: 'Reading' }, { id: 'listen', label: 'Listening' }, { id: 'speak', label: 'Speaking' },
  { id: 'test', label: 'اختبار أسبوعي' }, { id: 'dict', label: 'قاموسي' },
]

export default function English() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'overview'
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true })
  return (
    <div>
      <PageHeader title="الإنجليزية" en="ENGLISH TRAINING" />
      <Tabs value={tab} onChange={setTab} items={TABS} />
      {tab === 'overview' && <Overview go={setTab} />}
      {tab === 'learn' && <Learn />}
      {tab === 'review' && <Review />}
      {tab === 'write' && <Write />}
      {tab === 'grammar' && <Grammar />}
      {tab === 'read' && <Read />}
      {tab === 'listen' && <Listen />}
      {tab === 'speak' && <Speak />}
      {tab === 'test' && <WeeklyTest />}
      {tab === 'dict' && <Dictionary />}
    </div>
  )
}

function Overview({ go }: { go: (t: Tab) => void }) {
  const p = useProfile()
  const s = useStats()
  const t = useToday()
  const data = useLiveQuery(async () => {
    const vocab = await db.vocab.toArray()
    const logs = await db.englishLogs.where('date').aboveOrEqual(addDays(t, -55)).toArray()
    const tests80 = await testsPassedIn('2000-01-01', t, 80)
    const due = vocab.filter((v) => v.learnedOn && v.due <= t).length
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const end = addDays(t, -7 * (7 - i))
      const start = addDays(end, -6)
      return { x: end.slice(5), y: vocab.filter((v) => v.learnedOn && v.learnedOn >= start && v.learnedOn <= end).length }
    })
    const tests = logs.filter((l) => l.kind === 'weeklyTest').map((l) => ({ x: l.date, y: l.score ?? 0 }))
    return { learned: vocab.filter((v) => v.learnedOn).length, mastered: vocab.filter((v) => v.learnedOn && isMastered(v)).length, due, tests80, weeks, tests }
  }, [t])
  if (!p || !data) return null
  const goal = LEVEL_GOALS[p.englishLevel]
  const next = (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as Cefr[])[cefrIndex(p.englishLevel) + 1]
  return (
    <div className="space-y-4">
      <Panel>
        <div className="flex items-center justify-between">
          <div><div className="hud-title text-3xl font-extrabold text-white">{p.englishLevel}</div><div className="text-[11px] text-slate-400">{CEFR_DESC[p.englishLevel]}</div></div>
          <div className="text-end text-xs text-slate-400">الهدف<div className="hud-title text-xl text-volt-soft">{p.englishTarget}</div></div>
        </div>
        {goal && next && (
          <div className="mt-3 space-y-2 text-xs">
            <div className="text-slate-300">التقدم نحو {next} (تقدير داخلي):</div>
            <div><div className="flex justify-between"><span>كلمات مكتسبة</span><span className="ltr">{data.learned}/{goal.words}</span></div><Bar value={data.learned} max={goal.words} /></div>
            <div><div className="flex justify-between"><span>اختبارات أسبوعية ≥ 80%</span><span className="ltr">{data.tests80}/{goal.tests80}</span></div><Bar value={data.tests80} max={goal.tests80} /></div>
            <p className="text-[11px] text-slate-500">عند اكتمال الشرطين، أكّد مستواك باختبار تحديد مستوى مجاني (مثل EF SET على efset.org) ثم حدّث مستواك من نافذة الحالة. هذا يمنع الترقية الوهمية.</p>
          </div>
        )}
      </Panel>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="كلمات مكتسبة" value={data.learned} />
        <Stat label="متقنة (≥21 يوماً)" value={data.mastered} />
        <Stat label="مراجعات مستحقة" value={data.due} />
      </div>
      <Panel title="المهام اليومية للإنجليزية">
        <div className="grid grid-cols-2 gap-2">
          {([['learn', 'تعلّم 10 كلمات'], ['review', 'مراجعة الكلمات'], ['write', 'كتابة 5 جمل'], ['grammar', 'تمرين قواعد'], ['read', 'نص + اختبار'], ['listen', 'استماع وإملاء'], ['speak', 'تحدث وتسجيل'], ['test', 'الاختبار الأسبوعي']] as [Tab, string][]).map(([id, l]) => (
            <Button key={id} variant="ghost" className="text-xs" onClick={() => go(id)}>{l}</Button>
          ))}
        </div>
      </Panel>
      <Panel title="كلمات مكتسبة أسبوعياً"><BarChart data={data.weeks} target={70} color="#2f8cff" /></Panel>
      {data.tests.length > 0 && <Panel title="نتائج الاختبارات الأسبوعية"><BarChart data={data.tests} target={80} /></Panel>}
      <p className="text-center text-[11px] text-slate-500">مستواك: {s?.englishLevel}. كل المحتوى مجاني ويعمل دون إنترنت؛ النطق يستخدم أصوات جهازك.</p>
    </div>
  )
}

function SpeakBtn({ text }: { text: string }) {
  if (!canSpeak()) return null
  return <button aria-label="استمع" className="rounded-full border border-edge px-2 py-0.5 text-xs text-volt-soft" onClick={() => speak(text)}>🔊</button>
}

function Learn() {
  const p = useProfile()
  const t = useToday()
  const pending = useLiveQuery(() => pendingLearn(), [])
  const learnedToday = useLiveQuery(() => db.vocab.where('learnedOn').equals(t).count(), [t])
  const { run, busy } = useAction()
  const [quiz, setQuiz] = useState<{ words: Vocab[]; key: number } | null>(null)
  const pool = useMemo(() => BUILTIN_VOCAB, [])
  if (!p || pending === undefined) return null
  const loadNew = () => run(async () => {
    const need = Math.max(0, 10 - (learnedToday ?? 0) - pending.length)
    if (!need) throw new Error('لديك كلمات بانتظار الاختبار، أو أنهيت هدف اليوم')
    const words = await nextNewWords(p.englishLevel, need)
    if (!words.length) throw new Error('أنهيت القائمة المدمجة! أضف كلماتك الخاصة من "قاموسي"')
    for (const w of words) await addWord({ ...w, source: 'builtin' })
  })
  return (
    <div className="space-y-4">
      <Panel title={`اليوم: ${learnedToday ?? 0}/10 كلمات اجتازت الاختبار`}>
        <Bar value={learnedToday ?? 0} max={10} />
        <p className="mt-2 text-xs text-slate-400">1) ادرس الكلمات واستمع لنطقها. 2) اجتز الاختبار. الكلمة لا تُحتسب إلا إذا أجبت عنها صحيحاً؛ الخاطئة تبقى للمحاولة مجدداً.</p>
        {!pending.length && <Button className="mt-3 w-full" disabled={busy || (learnedToday ?? 0) >= 10} onClick={loadNew}>{(learnedToday ?? 0) >= 10 ? 'أنجزت هدف اليوم ✓' : 'أعطني كلمات اليوم'}</Button>}
      </Panel>
      {!!pending.length && !quiz && (
        <Panel title="ادرس هذه الكلمات">
          <ul className="space-y-2">
            {pending.map((v) => (
              <li key={v.id} className="rounded-lg border border-edge p-3">
                <div className="flex items-center justify-between"><span dir="ltr" className="text-lg font-bold text-white">{v.word}</span><span className="flex items-center gap-2"><span className="text-[10px] text-slate-500">{v.level}</span><SpeakBtn text={v.word} /></span></div>
                <div className="text-sm text-volt-soft">{v.meaning}</div>
                {v.example && <div dir="ltr" className="text-xs text-slate-400">{v.example} <SpeakBtn text={v.example} /></div>}
              </li>
            ))}
          </ul>
          <Button className="mt-3 w-full" onClick={() => setQuiz({ words: shuffle(pending), key: Date.now() })}>ابدأ الاختبار</Button>
        </Panel>
      )}
      {quiz && (
        <Panel title="اختبار الكلمات">
          <Quiz
            key={quiz.key}
            questions={quiz.words.map((w) => meaningQuestion(w, [...pool, ...quiz.words]))}
            onFinish={(score, correct) =>
              run(async () => {
                let n = 0
                for (const [i, ok] of correct.entries()) if (ok && (await markLearned(quiz.words[i].id!))) n++
                await logEnglish({ kind: 'learn', count: n, score, minutes: 10 })
                setTimeout(() => setQuiz(null), 1500)
                return n
              }, (n) => `اكتسبت ${n} كلمات`)
            }
          />
        </Panel>
      )}
    </div>
  )
}

function Review() {
  const cards = useLiveQuery(() => dueCards(), [])
  const [i, setI] = useState(0)
  const [show, setShow] = useState(false)
  const [count, setCount] = useState(0)
  const { run } = useAction()
  const card = cards?.[0]
  useEffect(() => {
    setShow(false)
  }, [card?.id])
  if (!cards) return null
  if (!card)
    return <Empty>{count ? `أحسنت! راجعت ${count} بطاقة. لا مراجعات مستحقة الآن.` : 'لا توجد مراجعات مستحقة اليوم. تظهر الكلمات هنا حسب جدول التكرار المتباعد.'}</Empty>
  const grade = (g: number) => run(async () => {
    await gradeCard(card.id!, g)
    await logEnglish({ kind: 'review', count: 1, minutes: 1 })
    setCount(count + 1)
    setI(i + 1)
  })
  return (
    <Panel title={`مراجعة متباعدة · متبقٍ ${cards.length}`}>
      <div className="py-6 text-center">
        <div dir="ltr" className="text-3xl font-bold text-white">{card.word}</div>
        <div className="mt-2"><SpeakBtn text={card.word} /></div>
        {show ? (
          <div className="mt-4">
            <div className="text-lg text-volt-soft">{card.meaning}</div>
            {card.example && <div dir="ltr" className="mt-1 text-xs text-slate-400">{card.example}</div>}
          </div>
        ) : (
          <Button variant="ghost" className="mt-6" onClick={() => setShow(true)}>أظهر المعنى</Button>
        )}
      </div>
      {show && (
        <div className="grid grid-cols-4 gap-2">
          <Button variant="danger" className="!px-1 text-xs" onClick={() => grade(1)}>نسيت</Button>
          <Button variant="ghost" className="!px-1 text-xs" onClick={() => grade(3)}>صعبة</Button>
          <Button variant="ghost" className="!px-1 text-xs" onClick={() => grade(4)}>جيدة</Button>
          <Button className="!px-1 text-xs" onClick={() => grade(5)}>سهلة</Button>
        </div>
      )}
      <p className="mt-3 text-[11px] text-slate-500">كن صادقاً: "نسيت" تعيد الكلمة غداً، و"سهلة" تؤجلها أطول. الكلمة تصبح "متقنة" عندما تتجاوز فترة مراجعتها 21 يوماً.</p>
    </Panel>
  )
}

function Write() {
  const t = useToday()
  const words = useLiveQuery(async () => (await db.vocab.toArray()).filter((v) => v.learnedOn).sort((a, b) => (b.learnedOn ?? '').localeCompare(a.learnedOn ?? '')).slice(0, 30), [])
  const todays = useLiveQuery(() => db.englishLogs.where('date').equals(t).filter((l) => l.kind === 'sentences').toArray(), [t])
  const { run, busy } = useAction()
  const [text, setText] = useState('')
  if (!words) return null
  const list = words.map((w) => w.word)
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  const checked = lines.map((l) => ({ l, w: sentenceUsesWord(l, list) }))
  const valid = checked.filter((c) => c.w)
  const doneCount = todays?.reduce((s, l) => s + (l.count ?? 0), 0) ?? 0
  return (
    <div className="space-y-4">
      <Panel title={`Writing · اليوم ${doneCount}/5 جمل`}>
        {!words.length ? <Empty>تعلّم كلمات أولاً لتكتب بها.</Empty> : (
          <>
            <p className="mb-2 text-xs text-slate-400">اكتب جملة في كل سطر (4 كلمات على الأقل) تستخدم كلمة من كلماتك. يقبل النظام الجمل الصحيحة الشكل فقط؛ القواعد مسؤوليتك.</p>
            <div dir="ltr" className="mb-2 flex flex-wrap gap-1">{words.slice(0, 15).map((w) => <span key={w.id} className="rounded bg-volt/10 px-2 py-0.5 text-[11px] text-volt-soft">{w.word}</span>)}</div>
            <Textarea dir="ltr" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="I want to improve my English every day." />
            <ul dir="ltr" className="mt-2 space-y-0.5 text-[11px]">{checked.map((c, i) => <li key={i} className={c.w ? 'text-ok' : 'text-warn'}>{c.w ? `✓ uses "${c.w}"` : '✗ needs ≥4 words and one of your words'}: {c.l.slice(0, 40)}</li>)}</ul>
            <Button className="mt-3 w-full" disabled={busy || !valid.length} onClick={() => run(async () => {
              await logEnglish({ kind: 'sentences', count: valid.length, text: valid.map((v) => v.l).join('\n'), minutes: 10 })
              await db.notes.add({ kind: 'note', title: `English sentences ${today()}`, body: valid.map((v) => v.l).join('\n'), category: 'English', tags: ['writing'], date: today(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
              setText('')
              return valid.length
            }, (n) => `حُفظت ${n} جمل`)}>حفظ {valid.length} جمل صالحة</Button>
          </>
        )}
      </Panel>
    </div>
  )
}

function Grammar() {
  const p = useProfile()
  const [topicId, setTopicId] = useState<string>('')
  const [key, setKey] = useState(0)
  const { run } = useAction()
  const results = useLiveQuery(() => db.englishLogs.where('kind').equals('grammar').toArray(), [])
  if (!p) return null
  const topic = GRAMMAR.find((g) => g.id === topicId) ?? grammarTopicForToday(p.englishLevel)
  const best = (id: string) => Math.max(0, ...(results ?? []).filter((r) => r.ref === id).map((r) => r.score ?? 0))
  return (
    <div className="space-y-4">
      <Select value={topic.id} onChange={(e) => { setTopicId(e.target.value); setKey(key + 1) }}>
        {GRAMMAR.map((g) => <option key={g.id} value={g.id}>{g.level} · {g.title} {best(g.id) ? `(${best(g.id)}%)` : ''}</option>)}
      </Select>
      <Panel title={topic.title}>
        <p className="mb-4 rounded-lg bg-white/[0.03] p-3 text-sm leading-7 text-slate-200">{topic.explain}</p>
        <Quiz key={topic.id + key} dir="ltr" questions={shuffle(topic.questions)} onFinish={(score) => run(() => logEnglish({ kind: 'grammar', ref: topic.id, score, minutes: 10 }), `النتيجة ${score}%${score >= 70 ? ' ✓' : ' — أعد المحاولة'}`)} />
        <Button variant="subtle" className="mt-2 w-full text-xs" onClick={() => setKey(key + 1)}>إعادة التمرين</Button>
      </Panel>
    </div>
  )
}

function Read() {
  const p = useProfile()
  const done = useLiveQuery(() => db.englishLogs.where('kind').equals('reading').toArray(), [])
  const { run, busy } = useAction()
  const [sel, setSel] = useState<Reading | null>(null)
  const [custom, setCustom] = useState({ title: '', text: '', summary: '' })
  const [mode, setMode] = useState<'graded' | 'custom'>('graded')
  if (!p) return null
  const maxIdx = Math.max(cefrIndex(p.englishLevel) + 1, 2)
  const list = READINGS.filter((r) => cefrIndex(r.level) <= maxIdx)
  const passed = new Set((done ?? []).filter((d) => (d.score ?? 0) >= 66).map((d) => d.ref))
  if (sel)
    return (
      <Panel title={sel.title} action={<button className="text-xs text-slate-400" onClick={() => setSel(null)}>رجوع</button>}>
        <div className="mb-2 flex items-center gap-2 text-[11px] text-slate-500">{sel.level} · {wordCount(sel.text)} words <SpeakBtn text={sel.text} /></div>
        <p dir="ltr" className="mb-4 text-[15px] leading-7 text-slate-100">{sel.text}</p>
        <Quiz dir="ltr" questions={sel.questions} onFinish={(score) => run(() => logEnglish({ kind: 'reading', ref: sel.id, score, minutes: 15 }), `النتيجة ${score}%`)} />
      </Panel>
    )
  return (
    <div className="space-y-4">
      <Tabs value={mode} onChange={setMode} items={[{ id: 'graded', label: 'نصوص متدرجة' }, { id: 'custom', label: 'نص من اختيارك' }]} />
      {mode === 'graded' ? (
        <ul className="space-y-2">
          {list.map((r) => (
            <li key={r.id}>
              <button onClick={() => setSel(r)} className="hud-panel flex w-full items-center justify-between p-3 text-start">
                <span><span dir="ltr" className="font-bold text-white">{r.title}</span><span className="block text-[11px] text-slate-500">{r.level} · {r.questions.length} أسئلة</span></span>
                {passed.has(r.id) && <span className="text-ok">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Panel title="اقرأ أي نص إنجليزي ولخّصه">
          <p className="mb-2 text-xs text-slate-400">الصق نصاً قرأته (مقال، خبر، فصل) ثم اكتب ملخصاً بالإنجليزية من 40 كلمة على الأقل. يُحفظ في ملاحظاتك.</p>
          <Input dir="ltr" placeholder="Title" value={custom.title} onChange={(e) => setCustom({ ...custom, title: e.target.value })} />
          <Textarea dir="ltr" className="mt-2" rows={5} placeholder="Paste the text (optional, stays on your device)" value={custom.text} onChange={(e) => setCustom({ ...custom, text: e.target.value })} />
          <Textarea dir="ltr" className="mt-2" rows={4} placeholder="Your summary in English (≥ 40 words)" value={custom.summary} onChange={(e) => setCustom({ ...custom, summary: e.target.value })} />
          <div className="text-[11px] text-slate-500">{wordCount(custom.summary)}/40 words</div>
          <Button className="mt-2 w-full" disabled={busy || !custom.title.trim() || wordCount(custom.summary) < 40} onClick={() => run(async () => {
            await logEnglish({ kind: 'reading', ref: 'custom', score: 100, minutes: 20, text: custom.summary })
            await db.notes.add({ kind: 'summary', title: custom.title, body: custom.summary + (custom.text ? `\n\n---\n${custom.text}` : ''), category: 'English', tags: ['reading'], date: today(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
            setCustom({ title: '', text: '', summary: '' })
          }, 'حُفظ الملخص')}>حفظ</Button>
        </Panel>
      )}
    </div>
  )
}

function Listen() {
  const pool = useLiveQuery(async () => {
    const learned = (await db.vocab.toArray()).filter((v) => v.learnedOn && v.example)
    return learned.length >= 5 ? learned : BUILTIN_VOCAB.slice(0, 40)
  }, [])
  const { run } = useAction()
  const [item, setItem] = useState<{ example?: string } | null>(null)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<number | null>(null)
  const [session, setSession] = useState<number[]>([])
  if (!canSpeak()) return <Empty>جهازك لا يدعم تحويل النص إلى كلام في المتصفح. جرّب Safari أو Chrome المحدث.</Empty>
  if (!pool) return null
  const next = () => {
    setItem(pool[Math.floor(Math.random() * pool.length)])
    setAnswer('')
    setResult(null)
  }
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, '').split(/\s+/).filter(Boolean)
  const check = () => {
    const target = norm(item!.example!)
    const got = norm(answer)
    const hits = target.filter((w, i) => got[i] === w || got.includes(w)).length
    const score = Math.round((hits / target.length) * 100)
    setResult(score)
    setSession([...session, score])
  }
  return (
    <Panel title="Listening · إملاء">
      <p className="mb-3 text-xs text-slate-400">استمع للجملة واكتب ما تسمعه. يمكنك الإعادة بسرعة أبطأ. بعد 5 جمل احفظ الجلسة.</p>
      {!item ? <Button className="w-full" onClick={next}>ابدأ</Button> : (
        <>
          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => speak(item.example!)}>🔊 استمع</Button>
            <Button variant="ghost" className="flex-1" onClick={() => speak(item.example!, 0.6)}>🐢 أبطأ</Button>
          </div>
          <Textarea dir="ltr" className="mt-3" rows={2} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type what you hear…" />
          {result === null ? <Button className="mt-2 w-full" disabled={!answer.trim()} onClick={check}>تحقق</Button> : (
            <div className="mt-2 rounded-lg border border-edge p-3 text-sm">
              <div className={result >= 80 ? 'text-ok' : 'text-warn'}>دقة {result}%</div>
              <div dir="ltr" className="text-slate-300">{item.example}</div>
              <Button className="mt-2 w-full" onClick={next}>الجملة التالية</Button>
            </div>
          )}
        </>
      )}
      {session.length >= 5 && (
        <Button variant="ghost" className="mt-3 w-full" onClick={() => run(async () => {
          const avg = Math.round(session.reduce((a, b) => a + b, 0) / session.length)
          await logEnglish({ kind: 'listening', score: avg, count: session.length, minutes: session.length * 2 })
          setSession([])
          return avg
        }, (a) => `حُفظت الجلسة: ${a}%`)}>حفظ الجلسة ({session.length} جمل)</Button>
      )}
    </Panel>
  )
}

function Speak() {
  const { run } = useAction()
  const [rec, setRec] = useState<MediaRecorder | null>(null)
  const [url, setUrl] = useState('')
  const [start, setStart] = useState(0)
  const [text] = useState(() => READINGS[Math.floor(Math.random() * READINGS.length)])
  const chunks = useRef<Blob[]>([])
  const supported = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  const begin = () => run(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const r = new MediaRecorder(stream)
    chunks.current = []
    r.ondataavailable = (e) => chunks.current.push(e.data)
    r.onstop = () => {
      stream.getTracks().forEach((tr) => tr.stop())
      setUrl(URL.createObjectURL(new Blob(chunks.current, { type: r.mimeType })))
    }
    r.start()
    setRec(r)
    setStart(Date.now())
  })
  const stop = () => {
    rec?.stop()
    setRec(null)
    const minutes = Math.max(1, Math.round((Date.now() - start) / 60000))
    run(() => logEnglish({ kind: 'speaking', minutes }), `سُجّلت ${minutes} دقيقة تحدث`)
  }
  return (
    <Panel title="Speaking · اقرأ بصوت عالٍ وسجّل نفسك">
      <p className="mb-2 text-xs text-slate-400">اقرأ النص بصوت عالٍ، ثم استمع لتسجيلك وقارنه بنطق الجهاز. التسجيل يبقى على جهازك ولا يُحفظ أو يُرسل.</p>
      <div className="mb-2 flex items-center gap-2"><b dir="ltr" className="text-white">{text.title}</b><SpeakBtn text={text.text} /></div>
      <p dir="ltr" className="mb-3 text-sm leading-7 text-slate-200">{text.text}</p>
      {!supported ? <Empty>التسجيل غير مدعوم في هذا المتصفح.</Empty> : rec ? <Button variant="danger" className="w-full" onClick={stop}>■ إيقاف التسجيل</Button> : <Button className="w-full" onClick={begin}>● ابدأ التسجيل</Button>}
      {url && <audio className="mt-3 w-full" controls src={url} />}
    </Panel>
  )
}

function WeeklyTest() {
  const p = useProfile()
  const done = useLiveQuery(() => weeklyTestDone(), [])
  const [qs, setQs] = useState<Awaited<ReturnType<typeof buildWeeklyTest>> | null>(null)
  const { run } = useAction()
  if (!p || !done) return null
  const best = Math.max(0, ...done.map((d) => d.score ?? 0))
  return (
    <Panel title={`الاختبار الأسبوعي · ${weekKey(today())}`}>
      <p className="mb-3 text-xs text-slate-400">20 سؤالاً من كلماتك المكتسبة والقواعد. النجاح من 70%، و80%+ يحتسب لتقدم مستواك وللـ Boss. أفضل نتيجة هذا الأسبوع: <b className="text-white">{best || '-'}%</b> ({done.length} محاولات)</p>
      {!qs ? <Button className="w-full" onClick={() => run(async () => setQs(await buildWeeklyTest(p.englishLevel)))}>ابدأ الاختبار</Button> : (
        <>
          <Quiz dir="ltr" questions={qs} onFinish={(score) => run(() => logEnglish({ kind: 'weeklyTest', score, minutes: 20 }), `النتيجة ${score}%`)} />
          <Button variant="subtle" className="mt-2 w-full text-xs" onClick={() => setQs(null)}>محاولة جديدة</Button>
        </>
      )}
    </Panel>
  )
}

function Dictionary() {
  const all = useLiveQuery(() => db.vocab.orderBy('word').toArray(), [])
  const { run, busy } = useAction()
  const [q, setQ] = useState('')
  const [f, setF] = useState({ word: '', meaning: '', example: '', level: 'B1' as Cefr })
  const list = (all ?? []).filter((v) => !q || v.word.toLowerCase().includes(q.toLowerCase()) || v.meaning.includes(q))
  return (
    <div className="space-y-4">
      <Panel title="أضف كلمة إلى قاموسك الشخصي">
        <div className="grid grid-cols-2 gap-2">
          <Input dir="ltr" placeholder="word" value={f.word} onChange={(e) => setF({ ...f, word: e.target.value })} />
          <Input placeholder="المعنى" value={f.meaning} onChange={(e) => setF({ ...f, meaning: e.target.value })} />
        </div>
        <Input dir="ltr" className="mt-2" placeholder="Example sentence (optional)" value={f.example} onChange={(e) => setF({ ...f, example: e.target.value })} />
        <div className="mt-2 flex gap-2">
          <Select value={f.level} onChange={(e) => setF({ ...f, level: e.target.value as Cefr })}>{['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => <option key={l}>{l}</option>)}</Select>
          <Button disabled={busy} onClick={() => run(async () => {
            await addWord({ ...f, source: 'user' })
            setF({ word: '', meaning: '', example: '', level: f.level })
          }, 'أُضيفت. ستظهر في "كلمات جديدة" للاختبار')}>إضافة</Button>
        </div>
      </Panel>
      <Field label={`دفتر الكلمات (${all?.length ?? 0})`}><Input placeholder="ابحث بالإنجليزية أو العربية" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
      <ul className="space-y-1">
        {list.slice(0, 200).map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-2 rounded border border-edge/60 px-3 py-2 text-sm">
            <span><b dir="ltr">{v.word}</b> · {v.meaning} <span className="text-[10px] text-slate-500">{v.learnedOn ? (isMastered(v) ? 'متقنة' : `مراجعة ${v.due}`) : 'لم تُختبر'}</span></span>
            <span className="flex shrink-0 items-center gap-2"><SpeakBtn text={v.word} /><button className="text-xs text-red-300" onClick={() => window.confirm(`حذف "${v.word}"؟`) && run(() => db.vocab.delete(v.id!))}>✕</button></span>
          </li>
        ))}
      </ul>
    </div>
  )
}
