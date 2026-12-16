import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { addDays, fmtDate, monthKey, prevMonth, weekStart } from '../lib/dates'
import { useToday } from '../lib/hooks'
import { Button, Empty, PageHeader, Panel, Stat, Tabs, useAction } from '../components/ui'
import { BarChart } from '../components/charts'
import { habitRates, monthlyReport, periodReport, plannerSuggestions, recommendations, weeklySchedule } from '../services/reports'
import { ATTRS } from '../types'

type Tab = 'week' | 'month' | 'planner'
export default function Reports() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'week'
  return (
    <div>
      <PageHeader title="التقارير والتحليل" en="ANALYTICS" />
      <Tabs value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} items={[{ id: 'week', label: 'أسبوعي' }, { id: 'month', label: 'شهري' }, { id: 'planner', label: 'المحرك الذكي' }]} />
      {tab === 'week' && <Weekly />}
      {tab === 'month' && <Monthly />}
      {tab === 'planner' && <Planner />}
    </div>
  )
}

function Weekly() {
  const t = useToday()
  const [offset, setOffset] = useState(0)
  const from = addDays(weekStart(t), -7 * offset)
  const to = addDays(from, 6)
  const r = useLiveQuery(async () => {
    const rep = await periodReport(from, to)
    const rates = await habitRates(from, to)
    return { rep, rates, rec: await recommendations(rep, rates) }
  }, [from])
  if (!r) return null
  const { rep } = r
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" className="!px-3" onClick={() => setOffset(offset + 1)}>→</Button>
        <div className="flex-1 text-center text-sm">{fmtDate(from)} – {fmtDate(to)}</div>
        <Button variant="ghost" className="!px-3" disabled={!offset} onClick={() => setOffset(offset - 1)}>←</Button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="مهام مكتملة" value={rep.questsDone} />
        <Stat label="مهام فاشلة" value={rep.questsFailed} />
        <Stat label="XP مكتسب" value={rep.xp} />
        <Stat label="ساعات تعلم" value={(rep.learningMinutes / 60).toFixed(1)} />
        <Stat label="صفحات" value={rep.pages} />
        <Stat label="كلمات جديدة" value={rep.words} />
        <Stat label="حصص تدريب" value={rep.workouts} />
        <Stat label="دقائق تدريب" value={rep.trainingMinutes} />
        <Stat label="متوسط السعرات" value={rep.avgKcal || '-'} />
      </div>
      <Panel title="السمات المتطورة هذا الأسبوع"><BarChart data={ATTRS.map((a) => ({ x: a, y: rep.attrs[a] }))} color="#2f8cff" /></Panel>
      <Panel title="الالتزام بكل عادة">
        {!r.rates.length ? <Empty>لا بيانات كافية.</Empty> : (
          <ul className="space-y-1 text-xs">{r.rates.map((h) => <li key={h.template.id} className="flex justify-between"><span>{h.template.title}</span><span className={h.rate >= 0.8 ? 'text-ok' : h.rate < 0.5 ? 'text-bad' : 'text-warn'}>{h.done}/{h.scheduled} · {Math.round(h.rate * 100)}%</span></li>)}</ul>
        )}
      </Panel>
      <Panel title="توصيات مبنية على بياناتك"><ul className="list-disc space-y-1 ps-5 text-xs text-slate-300">{r.rec.map((x) => <li key={x}>{x}</li>)}</ul></Panel>
    </div>
  )
}

function Monthly() {
  const t = useToday()
  const [month, setMonth] = useState(monthKey(t))
  const r = useLiveQuery(() => monthlyReport(month), [month])
  if (!r) return null
  const { cur, prev } = r
  const cmp = (a: number, b: number) => (b ? `${a >= b ? '▲' : '▼'} ${Math.round(((a - b) / b) * 100)}%` : a ? 'جديد' : '-')
  const rows: [string, number, number][] = [
    ['XP', cur.xp, prev.xp], ['مهام مكتملة', cur.questsDone, prev.questsDone], ['صفحات', cur.pages, prev.pages], ['كلمات', cur.words, prev.words],
    ['حصص تدريب', cur.workouts, prev.workouts], ['حجم التدريب (كغ)', cur.volume, prev.volume], ['أيام تغذية ضمن الهدف', cur.nutritionDays, prev.nutritionDays], ['ساعات تعلم', Math.round(cur.learningMinutes / 6) / 10, Math.round(prev.learningMinutes / 6) / 10],
  ]
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" className="!px-3" onClick={() => setMonth(prevMonth(month + '-01'))}>→</Button>
        <div className="hud-title flex-1 text-center text-sm">{month}</div>
        <Button variant="ghost" className="!px-3" disabled={month >= monthKey(t)} onClick={() => setMonth(monthKey(addDays(month + '-28', 5)))}>←</Button>
      </div>
      <Panel title="مقارنة بالشهر السابق">
        <table className="w-full text-xs"><tbody>{rows.map(([l, a, b]) => <tr key={l} className="border-b border-edge/40"><td className="py-1.5">{l}</td><td className="ltr text-end font-bold text-white">{a}</td><td className="ltr text-end text-slate-500">{b}</td><td className={`ltr w-16 text-end ${a >= b ? 'text-ok' : 'text-bad'}`}>{cmp(a, b)}</td></tr>)}</tbody></table>
      </Panel>
      <div className="grid grid-cols-2 gap-3">
        <Panel title="الأكثر التزاماً">{r.best.map((h) => <div key={h.template.id} className="text-xs">{h.template.title} <b className="text-ok">{Math.round(h.rate * 100)}%</b></div>)}</Panel>
        <Panel title="الأكثر إهمالاً">{r.worst.map((h) => <div key={h.template.id} className="text-xs">{h.template.title} <b className="text-bad">{Math.round(h.rate * 100)}%</b></div>)}</Panel>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="كتب منجزة" value={cur.books} />
        <Stat label="مهارات مكتسبة" value={cur.skills} />
        <Stat label="متوسط الاختبارات" value={cur.testsAvg !== null ? `${cur.testsAvg}%` : '-'} />
        <Stat label="تغير الوزن" value={r.weightChange !== null ? `${r.weightChange}` : '-'} sub="كغ" />
        <Stat label="تدوينات TIL" value={cur.til} />
        <Stat label="متوسط السعرات" value={cur.avgKcal || '-'} />
      </div>
      <Panel title="توصيات الشهر القادم"><ul className="list-disc space-y-1 ps-5 text-xs text-slate-300">{r.recommendations.map((x) => <li key={x}>{x}</li>)}</ul></Panel>
    </div>
  )
}

function Planner() {
  const sug = useLiveQuery(() => plannerSuggestions(), [])
  const plan = useLiveQuery(() => weeklySchedule(), [])
  const { run } = useAction()
  return (
    <div className="space-y-4">
      <Panel title="اقتراحات المحرك">
        <p className="mb-2 text-xs text-slate-400">محرك محلي بقواعد واضحة: يخفف العادة التي التزامك بها أقل من 50% في آخر 14 يوماً، ويرفع الصعوبة 10% عند التزام 90%+، ويعيد توزيع المهام المتأخرة مع احترام أيام الراحة. لا يغيّر شيئاً دون موافقتك.</p>
        {!sug?.length ? <Empty>لا اقتراحات الآن. خطتك متوازنة مع أدائك.</Empty> : (
          <ul className="space-y-2">{sug.map((s) => <li key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-arcane/40 p-3 text-xs"><span>{s.text}</span>{s.apply && <Button className="!min-h-8 shrink-0 !py-1 text-xs" onClick={() => run(s.apply!, 'طُبّق')}>تطبيق</Button>}</li>)}</ul>
        )}
      </Panel>
      <Panel title="الجدول المقترح للأيام السبعة القادمة">
        <ul className="space-y-2">
          {plan?.map((d) => (
            <li key={d.date} className="rounded-lg border border-edge p-2 text-xs">
              <b className="text-white">{fmtDate(d.date)}</b> {d.status && <span className="text-warn">· {d.status}</span>}
              <div className="mt-1 grid grid-cols-2 gap-x-2 text-slate-300"><span>🏋 {d.training}</span><span>📖 {d.reading}</span><span dir="ltr" className="text-start">🇬🇧 {d.english}</span><span>🛠 {d.skill}</span></div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-slate-500">حدّث أيام الراحة وجدول التمارين من صفحة التدريب ليتكيف الجدول معك.</p>
      </Panel>
    </div>
  )
}
