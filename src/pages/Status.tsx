import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { useProfile, useStats } from '../lib/hooks'
import { Bar, Button, Field, Input, PageHeader, Panel, Select, Tabs, useAction } from '../components/ui'
import { Radar } from '../components/charts'
import { ATTR_INFO, attrProgress, RANK_REQS, RANKS, DIFFICULTY_BASE, xpToNext } from '../engine/rpg'
import { ACHIEVEMENTS, AURAS, BOSSES } from '../data/rpg'
import { ACTIVITY_LABEL, GOAL_LABEL } from '../engine/nutrition'
import { ATTRS, type Activity, type Cefr, type Goal } from '../types'
import { now, today } from '../lib/dates'

type Tab = 'stats' | 'rank' | 'achievements' | 'profile' | 'log'

export default function Status() {
  const [tab, setTab] = useState<Tab>('stats')
  return (
    <div>
      <PageHeader title="نافذة الحالة" en="STATUS WINDOW" />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'stats', label: 'السمات' }, { id: 'rank', label: 'الرتبة' }, { id: 'achievements', label: 'الإنجازات' }, { id: 'profile', label: 'الملف الشخصي' }, { id: 'log', label: 'سجل XP' }]} />
      {tab === 'stats' && <Attributes />}
      {tab === 'rank' && <RankView />}
      {tab === 'achievements' && <Achievements />}
      {tab === 'profile' && <ProfileEdit />}
      {tab === 'log' && <XpLog />}
    </div>
  )
}

function Attributes() {
  const s = useStats()
  if (!s) return null
  const values = ATTRS.map((a) => attrProgress(s.attrPoints[a]).value)
  return (
    <div className="space-y-4">
      <Panel>
        <Radar values={values} labels={ATTRS} max={Math.max(30, ...values)} />
      </Panel>
      <Panel title="السمات السبع">
        <ul className="space-y-3">
          {ATTRS.map((a) => {
            const p = attrProgress(s.attrPoints[a])
            return (
              <li key={a}>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm"><b className="hud-title ltr" style={{ color: ATTR_INFO[a].color }}>{a}</b> <span className="text-white">{ATTR_INFO[a].name}</span> <span className="text-[11px] text-slate-500">· {ATTR_INFO[a].desc}</span></span>
                  <span className="hud-title ltr text-lg font-bold text-white">{p.value}</span>
                </div>
                <Bar value={p.pct} color={ATTR_INFO[a].color} />
                <div className="ltr text-end text-[10px] text-slate-500">{s.attrPoints[a]} pts · next at {p.nextAt}</div>
              </li>
            )
          })}
        </ul>
      </Panel>
      <Panel title="كيف تُحسب؟">
        <ul className="list-disc space-y-1 pe-4 ps-4 text-xs text-slate-300">
          <li>كل مهمة لها XP = أساس الصعوبة ({Object.entries(DIFFICULTY_BASE).map(([k, v]) => `${k}:${v}`).join('، ')}) × عامل المدة (1 إلى 2 حسب الدقائق حتى 120) × الأهمية (1، 1.25، 1.5) × جودة النتيجة (0.5–1.25).</li>
          <li>يُوزّع XP المهمة على السمات المرتبطة بها بحسب أوزانها (مثلاً التدريب: STR 3 : END 1)، فتصبح نقاط سمات.</li>
          <li>قيمة السمة = 10 + الجذر التربيعي لنقاطها (تقريب للأسفل). النمو يتباطأ مع الارتفاع، مثل الألعاب.</li>
          <li>XP المطلوب للمستوى التالي = 40 × المستوى^1.2 + 60 (المستوى الحالي يحتاج {xpToNext(s.level.level)}).</li>
          <li>لا يُفقد XP أبداً بسبب الفشل، ولا تُحتسب المهمة نفسها مرتين.</li>
        </ul>
      </Panel>
    </div>
  )
}

function RankView() {
  const s = useStats()
  if (!s) return null
  const cur = RANKS.indexOf(s.rank)
  const rows: [string, keyof typeof s.rankStats][] = [['المستوى', 'level'], ['أيام نشطة', 'activeDays'], ['Bosses مهزومة', 'bossesWon'], ['كتب مكتملة', 'booksDone'], ['اختبارات ناجحة', 'testsPassed'], ['مهارات مكتملة', 'skillsDone']]
  return (
    <div className="space-y-4">
      <Panel>
        <div className="text-center">
          <div className="hud-title text-[10px] text-slate-400">CURRENT RANK</div>
          <div className="hud-title glow-text text-6xl font-extrabold text-arcane-soft">{s.rank}</div>
        </div>
        <div className="mt-4 flex justify-between">
          {RANKS.map((r, i) => <span key={r} className={`hud-title grid h-9 w-9 place-items-center rounded-md border text-xs ${i <= cur ? 'border-arcane bg-arcane/20 text-white' : 'border-edge text-slate-600'}`}>{r}</span>)}
        </div>
      </Panel>
      {s.nextRank && (
        <Panel title={`شروط الرتبة ${s.nextRank.rank}`}>
          <p className="mb-3 text-xs text-slate-400">الرتب لا تُشترى بالـ XP وحده: تحتاج التزاماً واختبارات وانتصارات حقيقية.</p>
          <ul className="space-y-2">
            {rows.map(([label, key]) => {
              const need = s.nextRank![key as keyof typeof s.nextRank] as number
              const have = s.rankStats[key] as number
              if (!need) return null
              return (
                <li key={key}>
                  <div className="flex justify-between text-xs"><span>{label}</span><span className="ltr">{have}/{need}</span></div>
                  <Bar value={have} max={need} color={have >= need ? '#22c55e' : undefined} />
                </li>
              )
            })}
            {s.nextRank.english && <li className="text-xs">الإنجليزية: {s.rankStats.english} → يلزم {s.nextRank.english} {s.rankStats.english >= s.nextRank.english ? '✓' : ''}</li>}
          </ul>
        </Panel>
      )}
      <Panel title="جدول الرتب">
        <div className="overflow-x-auto">
          <table className="ltr w-full text-center text-[11px]">
            <thead className="text-slate-400"><tr><th>Rank</th><th>LV</th><th>Days</th><th>Boss</th><th>Books</th><th>Tests</th><th>Skills</th><th>EN</th></tr></thead>
            <tbody>{RANK_REQS.map((r) => <tr key={r.rank} className="border-t border-edge/50"><td className="hud-title py-1">{r.rank}</td><td>{r.level}</td><td>{r.activeDays}</td><td>{r.bossesWon}</td><td>{r.booksDone}</td><td>{r.testsPassed}</td><td>{r.skillsDone}</td><td>{r.english ?? '-'}</td></tr>)}</tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

function Achievements() {
  const unlocked = useLiveQuery(() => db.achievements.toArray(), [])
  const wins = useLiveQuery(() => db.bossRuns.where('status').equals('won').toArray(), [])
  const profile = useProfile()
  const s = useStats()
  const { run } = useAction()
  const map = new Map(unlocked?.map((a) => [a.id, a.at]))
  const titles = [...ACHIEVEMENTS.filter((a) => a.title && map.has(a.id)).map((a) => a.title!), ...(wins ?? []).map((w) => BOSSES.find((b) => b.id === w.bossId)?.reward.title).filter(Boolean) as string[]]
  const rankIdx = s ? RANKS.indexOf(s.rank) : 0
  return (
    <div className="space-y-4">
      <Panel title="الألقاب والمظهر">
        <div className="grid grid-cols-2 gap-2">
          <Field label="اللقب">
            <Select value={profile?.title ?? ''} onChange={(e) => run(() => db.profile.update('me', { title: e.target.value || undefined }))}>
              <option value="">بلا لقب</option>
              {[...new Set(titles)].map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="الهالة (حسب الرتبة)">
            <Select value={profile?.aura ?? 'none'} onChange={(e) => run(() => db.profile.update('me', { aura: e.target.value }))}>
              {AURAS.map((a) => <option key={a.id} value={a.id} disabled={RANKS.indexOf(a.rank as never) > rankIdx}>{a.name} {RANKS.indexOf(a.rank as never) > rankIdx ? `🔒 ${a.rank}` : ''}</option>)}
            </Select>
          </Field>
        </div>
      </Panel>
      <Panel title={`الإنجازات (${map.size}/${ACHIEVEMENTS.length})`}>
        <ul className="grid grid-cols-1 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const got = map.has(a.id)
            const hide = a.hidden && !got
            return (
              <li key={a.id} className={`rounded-lg border p-3 ${got ? 'border-warn/50 bg-warn/5' : 'border-edge opacity-70'}`}>
                <div className="flex justify-between"><b className="text-sm">{got ? '🏆 ' : '🔒 '}{hide ? 'إنجاز مخفي' : a.name}</b><span className="ltr text-[11px] text-volt-soft">+{a.xp} XP</span></div>
                <div className="text-[11px] text-slate-400">{hide ? 'سيُكشف عند تحقيقه.' : a.desc}{a.title && !hide ? ` · لقب: ${a.title}` : ''}</div>
              </li>
            )
          })}
        </ul>
      </Panel>
    </div>
  )
}

function ProfileEdit() {
  const p = useProfile()
  const { run, busy } = useAction()
  const [f, setF] = useState<Record<string, string>>({})
  if (!p) return null
  const v = (k: string, d: unknown) => f[k] ?? String(d)
  return (
    <Panel title="بياناتي">
      <div className="space-y-2">
        <Field label="الاسم"><Input value={v('name', p.name)} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="العمر"><Input inputMode="numeric" value={v('age', p.age)} onChange={(e) => setF({ ...f, age: e.target.value })} /></Field>
          <Field label="الطول"><Input inputMode="decimal" value={v('heightCm', p.heightCm)} onChange={(e) => setF({ ...f, heightCm: e.target.value })} /></Field>
          <Field label="الوزن"><Input inputMode="decimal" value={v('weightKg', p.weightKg)} onChange={(e) => setF({ ...f, weightKg: e.target.value })} /></Field>
        </div>
        <Field label="النشاط"><Select value={v('activity', p.activity)} onChange={(e) => setF({ ...f, activity: e.target.value })}>{Object.entries(ACTIVITY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="الهدف"><Select value={v('goal', p.goal)} onChange={(e) => setF({ ...f, goal: e.target.value })}>{Object.entries(GOAL_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          <Field label="الإنجليزية الآن"><Select value={v('englishLevel', p.englishLevel)} onChange={(e) => setF({ ...f, englishLevel: e.target.value })}>{['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((l) => <option key={l}>{l}</option>)}</Select></Field>
          <Field label="هدف الإنجليزية"><Select value={v('englishTarget', p.englishTarget)} onChange={(e) => setF({ ...f, englishTarget: e.target.value })}>{['B1', 'B2', 'C1', 'C2'].map((l) => <option key={l}>{l}</option>)}</Select></Field>
        </div>
        <Button className="w-full" disabled={busy || !Object.keys(f).length} onClick={() => run(async () => {
          const age = Number(v('age', p.age)), heightCm = Number(v('heightCm', p.heightCm)), weightKg = Number(v('weightKg', p.weightKg))
          if (!(age >= 13 && age <= 100 && heightCm >= 120 && heightCm <= 230 && weightKg >= 30 && weightKg <= 300)) throw new Error('قيم غير صالحة')
          await db.profile.update('me', { name: v('name', p.name).trim() || p.name, age, heightCm, weightKg, activity: v('activity', p.activity) as Activity, goal: v('goal', p.goal) as Goal, englishLevel: v('englishLevel', p.englishLevel) as Cefr, englishTarget: v('englishTarget', p.englishTarget) as Cefr })
          if (f.weightKg) await db.weights.put({ date: today(), kg: weightKg })
          setF({})
        }, 'تم الحفظ')}>حفظ</Button>
        <p className="text-[11px] text-slate-500">عضو منذ {p.createdAt.slice(0, 10)} · آخر تحديث {now().toISOString().slice(0, 10)}</p>
      </div>
    </Panel>
  )
}

function XpLog() {
  const ev = useLiveQuery(() => db.xpEvents.orderBy('date').reverse().limit(100).toArray(), [])
  return (
    <Panel title="آخر 100 حدث خبرة">
      <ul className="divide-y divide-edge/50 text-xs">
        {ev?.map((e) => (
          <li key={e.id} className="flex justify-between gap-2 py-2">
            <span className="text-slate-300">{e.label} <span className="text-slate-500">· {e.date}</span></span>
            <span className="ltr shrink-0 text-volt-soft">+{e.amount} <span className="text-slate-500">{Object.entries(e.attrs).map(([k, x]) => `${k}${x}`).join(' ')}</span></span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
