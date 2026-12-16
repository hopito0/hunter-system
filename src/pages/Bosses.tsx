import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { monthEnd, monthKey, diffDays } from '../lib/dates'
import { useStats, useToday } from '../lib/hooks'
import { Bar, Button, PageHeader, Panel, useAction } from '../components/ui'
import { BOSSES, METRIC_LABEL } from '../data/rpg'
import { bossOfMonth, bossProgress, startBoss } from '../services/progress'
import { refresh } from '../services/boot'

export default function Bosses() {
  const t = useToday()
  const month = monthKey(t)
  const stats = useStats()
  const { run, busy } = useAction()
  const data = useLiveQuery(async () => {
    const run = await db.bossRuns.get(month)
    const boss = run ? BOSSES.find((b) => b.id === run.bossId)! : bossOfMonth(month)
    const history = (await db.bossRuns.toArray()).filter((r) => r.id !== month).sort((a, b) => b.id.localeCompare(a.id))
    return { run, boss, progress: await bossProgress(boss, month), history }
  }, [month])
  if (!data || !stats) return null
  const { run: r, boss, progress } = data
  const left = diffDays(monthEnd(t), t) + 1
  const level = stats.level.level
  return (
    <div className="space-y-4">
      <PageHeader title="معارك الزعماء" en="BOSS BATTLES" />
      <Panel>
        <div className="text-center">
          <div className="text-5xl">{boss.reward.badge}</div>
          <div className="hud-title mt-2 text-[10px] text-bad">BOSS OF {month}</div>
          <h2 className="text-xl font-bold text-white">{boss.name}</h2>
          <div dir="ltr" className="hud-title text-xs text-slate-400">{boss.nameEn}</div>
          <p className="mt-2 text-sm text-slate-300">{boss.lore}</p>
          <div className="mt-2 text-xs text-slate-400">الصعوبة <span className="text-warn">{'★'.repeat(boss.difficulty)}</span> · شرط الدخول: المستوى {boss.minLevel} · المدة: حتى نهاية الشهر ({left} يوماً متبقياً)</div>
          <div className="mt-1 text-xs text-slate-400">المكافأة: <b className="text-volt-soft">{boss.reward.xp} XP</b> + لقب «{boss.reward.title}» + شارة {boss.reward.badge}</div>
        </div>
        <div className="mt-4 space-y-2">
          {progress.rows.map((o) => (
            <div key={o.metric}>
              <div className="flex justify-between text-xs"><span>{o.done ? '✔ ' : ''}{o.label}</span><span className="ltr">{o.value}/{o.target}</span></div>
              <Bar value={o.value} max={o.target} color={o.done ? '#22c55e' : '#ef4444'} />
            </div>
          ))}
        </div>
        <div className="mt-4">
          {!r ? (
            level >= boss.minLevel ? <Button className="w-full" disabled={busy} onClick={() => run(async () => { await startBoss(boss.id); await refresh() }, '⚔️ بدأت المعركة')}>دخول المعركة</Button>
              : <p className="text-center text-xs text-warn">تحتاج المستوى {boss.minLevel} للدخول (أنت {level}). يمكنك اختيار زعيم آخر متاح أدناه.</p>
          ) : r.status === 'active' ? <p className="text-center text-sm text-volt-soft">⚔️ المعركة جارية. تُحسب بياناتك الحقيقية لهذا الشهر تلقائياً.</p>
            : <pre className="whitespace-pre-wrap rounded-lg bg-black/30 p-3 text-xs text-slate-200">{r.report}</pre>}
        </div>
      </Panel>

      {!r && (
        <Panel title="زعماء آخرون متاحون هذا الشهر">
          <ul className="space-y-2">
            {BOSSES.filter((b) => b.id !== boss.id).map((b) => (
              <li key={b.id} className={`flex items-center justify-between gap-2 rounded-lg border border-edge p-2 text-sm ${level < b.minLevel ? 'opacity-40' : ''}`}>
                <span>{b.reward.badge} {b.name} <span className="block text-[10px] text-slate-500">{b.objectives.map((o) => `${METRIC_LABEL[o.metric]} ${o.target}`).join(' · ')} · LV{b.minLevel}+</span></span>
                <Button variant="ghost" className="!min-h-8 shrink-0 !py-1 text-xs" disabled={busy || level < b.minLevel} onClick={() => run(async () => { await startBoss(b.id); await refresh() }, '⚔️ بدأت المعركة')}>تحدٍّ</Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="تقارير المعارك السابقة">
        {!data.history.length ? <p className="text-xs text-slate-500">لا معارك سابقة.</p> : (
          <ul className="space-y-2">
            {data.history.map((h) => <li key={h.id}><pre className="whitespace-pre-wrap rounded-lg bg-black/30 p-3 text-xs text-slate-300">{h.id}{'\n'}{h.report ?? 'جارية'}</pre></li>)}
          </ul>
        )}
        <p className="mt-2 text-[11px] text-slate-500">الخسارة لا تنقص أي XP. تحصل فقط على تقرير يوضح أضعف نقطة.</p>
      </Panel>
    </div>
  )
}
