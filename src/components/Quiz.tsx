import { useState } from 'react'
import { Button } from './ui'
import type { Mcq } from '../data/english'

/** Runs a list of multiple-choice questions and reports the score (0–100) once. */
export default function Quiz({ questions, onFinish, dir = 'ltr' }: { questions: Mcq[]; onFinish: (score: number, correct: boolean[]) => void; dir?: 'ltr' | 'rtl' }) {
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const [done, setDone] = useState(false)
  if (!questions.length) return null
  if (done) {
    const score = Math.round((results.filter(Boolean).length / questions.length) * 100)
    return <div className="py-4 text-center"><div className="hud-title text-3xl font-extrabold text-white">{score}%</div><div className="text-xs text-slate-400">{results.filter(Boolean).length}/{questions.length} صحيحة</div></div>
  }
  const q = questions[i]
  const next = () => {
    const r = [...results, picked === q.answer]
    setResults(r)
    setPicked(null)
    if (i + 1 < questions.length) setI(i + 1)
    else {
      setDone(true)
      onFinish(Math.round((r.filter(Boolean).length / questions.length) * 100), r)
    }
  }
  return (
    <div>
      <div className="mb-1 text-[11px] text-slate-500">سؤال {i + 1} من {questions.length}</div>
      <div dir={dir} className="mb-3 text-base font-bold text-white">{q.q}</div>
      <div className="space-y-2">
        {q.options.map((o, k) => {
          const state = picked === null ? '' : k === q.answer ? 'border-ok bg-ok/15' : k === picked ? 'border-bad bg-bad/15' : 'opacity-50'
          return (
            <button key={k} dir={dir} disabled={picked !== null} onClick={() => setPicked(k)} className={`w-full rounded-lg border border-edge px-3 py-2.5 text-start text-sm ${state}`}>
              {o}
            </button>
          )
        })}
      </div>
      {picked !== null && <Button className="mt-3 w-full" onClick={next}>{i + 1 < questions.length ? 'التالي' : 'النتيجة'}</Button>}
    </div>
  )
}
