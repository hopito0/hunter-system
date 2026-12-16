import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting } from '../lib/db'
import { useProfile, useStats, useTargets, useToday } from '../lib/hooks'
import { diffDays, monthKey, weekKey, weekday } from '../lib/dates'
import { Bar, Panel, Stat } from '../components/ui'
import { CountUp, Ring } from '../components/Fx'
import QuestList, { useQuestRows } from '../components/QuestList'
import { streaks } from '../services/quests'
import { macrosOn, pagesIn, wordsLearnedIn } from '../services/metrics'
import { bossOfMonth, bossProgress } from '../services/progress'
import { skillForWeek } from '../data/skills'
import { BOSSES } from '../data/rpg'
import { plannerSuggestions } from '../services/reports'
import { cardioStats, getCardioProgress } from '../services/cardio'
import { sessionMinutes } from '../data/cardio'

export default function Dashboard() {
  const t = useToday()
  const profile = useProfile()
  const stats = useStats()
  const tg = useTargets()
  const rows = useQuestRows('daily')
  const data = useLiveQuery(async () => {
    const [macros, workouts, pages, words, current, st, lastBackup, run, sug] = await Promise.all([
      macrosOn(t),
      db.workouts.where('date').equals(t).toArray(),
      pagesIn(t, t),
      wordsLearnedIn(t, t),
      db.books.where('status').equals('current').first(),
      streaks(),
      getSetting<string>('lastBackup', ''),
      db.bossRuns.get(monthKey(t)),
      plannerSuggestions(),
    ])
    const cardio = cardioStats(await getCardioProgress())
    const boss = run ? BOSSES.find((b) => b.id === run.bossId)! : bossOfMonth(monthKey(t))
    const bp = await bossProgress(boss, monthKey(t))
    return { macros, workouts, pages, words, current, st, lastBackup, run, boss, bp, sug: sug.length, cardio }
  }, [t])
  const skill = skillForWeek(weekKey(t))
  const done = rows?.filter((r) => r.inst.status === 'done').length ?? 0
  const total = rows?.filter((r) => r.inst.status !== 'excused').length ?? 0
  const best = data?.st.length ? Math.max(...data.st.map((x) => x.current)) : 0
  const backupDays = data?.lastBackup ? diffDays(t, data.lastBackup.slice(0, 10)) : null

  return (
    <div className="space-y-4">
      <div className="anim-rise">
        <div className="hud-title text-[10px] text-arcane-soft ltr text-end">[DAILY QUESTS READY]</div>
        <h1 className="text-lg font-bold text-white">مرحباً، {profile?.name ?? 'Hunter'}</h1>
        {profile?.title && <div className="text-xs text-warn">« {profile.title} »</div>}
      </div>

      {stats && (
        <Panel>
          <div className="flex items-center gap-4">
            <Link to="/status" className="rank-glow relative grid h-20 w-20 shrink-0 place-items-center rounded-xl border-2 border-arcane bg-arcane/10">
              <span className="hud-title text-3xl font-extrabold text-arcane-soft glow-text">{stats.rank}</span>
              <span className="absolute -bottom-2 rounded bg-void px-1.5 text-[9px] text-slate-400 hud-title">RANK</span>
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between">
                <span className="hud-title ltr text-2xl font-extrabold text-white">LV.{stats.level.level}</span>
                <span className="ltr text-[11px] text-slate-400"><CountUp value={stats.level.into} /> / {stats.level.need} XP</span>
              </div>
              <Bar value={stats.level.pct} className="mt-2 h-2.5" />
              <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                <span>مجموع الخبرة <b className="ltr text-slate-200"><CountUp value={stats.totalXp} /></b></span>
                <span>🔥 أفضل ستريك حالي <b className="text-warn">{best}</b></span>
              </div>
            </div>
          </div>
        </Panel>
      )}

      {backupDays !== null && backupDays >= 7 ? (
        <Link to="/settings" className="block rounded-lg border border-warn/50 bg-warn/10 p-3 text-xs text-warn">آخر نسخة احتياطية قبل {backupDays} يوماً. اضغط لتنزيل نسخة جديدة.</Link>
      ) : backupDays === null && stats && stats.totalXp > 0 ? (
        <Link to="/settings" className="block rounded-lg border border-warn/50 bg-warn/10 p-3 text-xs text-warn">لم تحفظ أي نسخة احتياطية بعد. بياناتك على هذا الجهاز فقط؛ اضغط لحفظ نسخة.</Link>
      ) : null}

      <Panel title={`المهام اليومية (${done}/${total})`} action={<Link to="/quests" className="text-xs text-volt-soft">الكل ←</Link>}>
        <div className="mb-3 flex items-center gap-3">
          <Ring pct={total ? done / total : 0} size={58} color={done === total && total ? '#22c55e' : '#2f8cff'}>
            <span className="hud-title ltr text-xs font-bold text-white">{total ? Math.round((done / total) * 100) : 0}%</span>
          </Ring>
          <div className="text-xs text-slate-400">{done === total && total ? <b className="text-ok">[ALL DAILY QUESTS CLEARED]</b> : `${total - done} مهام متبقية اليوم. كل مهمة تُكمل تلقائياً عند تسجيل دليلها.`}</div>
        </div>
        <QuestList rows={rows} compact />
      </Panel>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/nutrition" className="hud-panel p-3">
          <div className="text-[11px] text-slate-400">السعرات</div>
          <div className="ltr text-end text-lg font-bold text-white">{Math.round(data?.macros.kcal ?? 0)} <span className="text-xs text-slate-500">/ {tg?.kcal ?? '-'}</span></div>
          <Bar value={data?.macros.kcal ?? 0} max={tg?.kcal ?? 1} className="mt-1" />
          <div className="mt-1 text-[10px] text-slate-500">متبقٍ {Math.max(0, (tg?.kcal ?? 0) - Math.round(data?.macros.kcal ?? 0))} · بروتين {Math.round(data?.macros.protein ?? 0)}/{tg?.protein ?? '-'}غ</div>
        </Link>
        <Link to="/training" className="hud-panel p-3">
          <div className="text-[11px] text-slate-400">التمارين اليوم</div>
          <div className="text-lg font-bold text-white">{data?.workouts.length ? `${data.workouts.length} حصة` : profile?.restWeekdays.includes(weekday(t)) ? 'يوم راحة' : 'لم تُسجَّل'}</div>
          <div className="text-[10px] text-slate-500">{data?.workouts.map((w) => w.title).join('، ') || 'سجّل حصتك'}</div>
        </Link>
        <Link to="/library" className="hud-panel p-3">
          <div className="text-[11px] text-slate-400">القراءة اليوم</div>
          <div className="text-lg font-bold text-white">{data?.pages ?? 0} صفحة</div>
          <div className="truncate text-[10px] text-slate-500">{data?.current ? `${data.current.title} · ${Math.round((data.current.pagesRead / data.current.totalPages) * 100)}%` : 'اختر كتاباً من المسار'}</div>
        </Link>
        <Link to="/english" className="hud-panel p-3">
          <div className="text-[11px] text-slate-400">الإنجليزية · {profile?.englishLevel}→{profile?.englishTarget}</div>
          <div className="text-lg font-bold text-white">{data?.words ?? 0}/10 كلمات</div>
          <div className="text-[10px] text-slate-500">متقنة إجمالاً: {stats?.wordsMastered ?? 0}</div>
        </Link>
      </div>

      {data?.cardio.next && (
        <Link to="/training?tab=cardio" className="hud-panel anim-next block p-4">
          <div className="hud-title text-[10px] text-volt">CARDIO · {data.cardio.next.key} · {data.cardio.doneCount}/{data.cardio.total}</div>
          <div className="font-bold text-white">{data.cardio.next.title}</div>
          <div className="text-xs text-slate-400">{sessionMinutes(data.cardio.next)} دقيقة · {data.cardio.next.goal}</div>
        </Link>
      )}

      <Link to="/skills" className="hud-panel block p-4">
        <div className="hud-title text-[10px] text-arcane-soft">WEEKLY SKILL</div>
        <div className="font-bold text-white">{skill.name} <span className="ltr text-xs text-slate-400">· {skill.nameEn}</span></div>
        <div className="text-xs text-slate-400">{skill.definition}</div>
      </Link>

      {data && (
        <Link to="/bosses" className="hud-panel block p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="hud-title text-[10px] text-bad">MONTHLY BOSS {data.run ? `· ${data.run.status.toUpperCase()}` : ''}</div>
              <div className="font-bold text-white">{data.boss.reward.badge} {data.boss.name}</div>
            </div>
            <span className="text-xs text-slate-400">{data.bp.rows.filter((r) => r.done).length}/{data.bp.rows.length} أهداف</span>
          </div>
          <div className="mt-2 space-y-1">
            {data.bp.rows.map((r) => (
              <div key={r.metric}>
                <div className="flex justify-between text-[11px] text-slate-400"><span>{r.label}</span><span className="ltr">{r.value}/{r.target}</span></div>
                <Bar value={r.value} max={r.target} color="#ef4444" />
              </div>
            ))}
          </div>
        </Link>
      )}

      {stats && (
        <div className="grid grid-cols-3 gap-2">
          <Stat label="مهام مكتملة" value={stats.questsDone} />
          <Stat label="أفضل ستريك" value={stats.bestStreak} />
          <Stat label="أيام نشطة" value={stats.rankStats.activeDays} />
        </div>
      )}
      {!!data?.sug && (
        <Link to="/reports?tab=planner" className="block rounded-lg border border-arcane/50 bg-arcane/10 p-3 text-xs text-arcane-soft">
          [SYSTEM] لدى المحرك الذكي {data.sug} اقتراحات لتعديل خطتك. اضغط للمراجعة.
        </Link>
      )}
    </div>
  )
}
