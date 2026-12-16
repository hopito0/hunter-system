import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Field, Input, Panel, Select, useAction, confirmAction } from '../components/ui'
import {
  challengeStreak, challenges, checkins, clearConfig, configFromBuild, createChallenge, createGroup, currentUser, getConfig, inviteLink,
  joinGroup, leaveGroup, setInviteCode, members, METRIC_LABEL, myGroups, pushProfile, saveConfig, signIn, signOut, signUp,
  type Challenge, type Checkin, type Group, type Member, type Metric,
} from '../services/online'
import { fmtDate } from '../lib/dates'

type User = { id: string; email?: string }

/** Online guild: accounts, groups, live leaderboard and challenges. Optional; the rest of the app never depends on it. */
export default function Online() {
  const [cfg, setCfg] = useState(getConfig())
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [sp] = useSearchParams()
  const joinCode = sp.get('join') ?? ''

  const reload = useCallback(async () => {
    try {
      setUser(cfg ? await currentUser() : null)
    } catch {
      setUser(null)
    }
  }, [cfg])
  useEffect(() => {
    void reload()
  }, [reload])

  if (!cfg) return <Setup onSaved={() => setCfg(getConfig())} joinCode={joinCode} />
  if (user === undefined) return <Panel title="النقابة المباشرة · ONLINE"><p className="text-xs text-slate-400">جارٍ الاتصال…</p></Panel>
  if (!user) return <Login onDone={reload} joinCode={joinCode} onReset={() => { clearConfig(); setCfg(null) }} />
  return <Guild user={user} onSignOut={reload} joinCode={joinCode} />
}

function Setup({ onSaved, joinCode }: { onSaved: () => void; joinCode: string }) {
  const [url, setUrl] = useState('')
  const [key, setKey] = useState('')
  const { run, busy } = useAction()
  return (
    <Panel title="النقابة المباشرة · ONLINE">
      {joinCode && <p className="mb-2 rounded-lg border border-arcane/50 bg-arcane/10 p-2 text-xs text-arcane-soft">وصلتك دعوة (الرمز {joinCode})، لكن الاتصال لم يُفعّل على هذا الجهاز بعد.</p>}
      <p className="mb-3 text-xs leading-6 text-slate-300">لتسجيل الدخول والمجموعات والتحديات المباشرة يلزم مشروع Supabase مجاني. أدخل رابط المشروع والمفتاح العام (anon public) من Project Settings ← API. لا تُدخل مفتاح service_role أبداً؛ التطبيق يرفضه.</p>
      <div className="space-y-2">
        <Field label="Project URL"><Input dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxx.supabase.co" /></Field>
        <Field label="anon public key"><Input dir="ltr" value={key} onChange={(e) => setKey(e.target.value)} placeholder="eyJhbGciOi..." /></Field>
        <Button className="w-full" disabled={busy || !url || !key} onClick={() => run(async () => { saveConfig(url, key); onSaved() }, 'حُفظ الاتصال')}>تفعيل</Button>
      </div>
    </Panel>
  )
}

export function Login({ onDone, joinCode, onReset, initialMode = 'in', onSkip, title = 'النقابة المباشرة · ONLINE' }: { onDone: () => void; joinCode: string; onReset?: () => void; initialMode?: 'in' | 'up'; onSkip?: () => void; title?: string }) {
  const [mode, setMode] = useState<'in' | 'up'>(initialMode)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const { run, busy } = useAction()
  const go = () =>
    run(async () => {
      if (mode === 'up') {
        const r = await signUp(email, pw)
        if (r.needsConfirm) {
          setMsg('أرسلنا رسالة تأكيد إلى بريدك. افتحها ثم عُد وسجّل الدخول.')
          setMode('in')
          return 'أُنشئ الحساب'
        }
      } else await signIn(email, pw)
      onDone()
      return 'مرحباً بك في النقابة'
    }, (m) => m)
  return (
    <Panel title={title}>
      {joinCode && <p className="mb-2 rounded-lg border border-arcane/50 bg-arcane/10 p-2 text-xs text-arcane-soft">دعوة للانضمام إلى مجموعة (الرمز {joinCode}). سجّل الدخول أو أنشئ حساباً أولاً.</p>}
      <p className="mb-3 text-xs leading-6 text-slate-400">يُرفع فقط: اسمك ومستواك ورتبتك وXP والستريك وأرقام التحديات. لا وزن ولا طعام ولا ملاحظات.</p>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-edge p-1">
        <button className={`rounded-md py-1.5 text-sm ${mode === 'in' ? 'bg-volt/20 text-white' : 'text-slate-400'}`} onClick={() => setMode('in')}>تسجيل الدخول</button>
        <button className={`rounded-md py-1.5 text-sm ${mode === 'up' ? 'bg-volt/20 text-white' : 'text-slate-400'}`} onClick={() => setMode('up')}>حساب جديد</button>
      </div>
      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void go() }}>
        <Field label="البريد الإلكتروني"><Input dir="ltr" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="كلمة المرور"><Input dir="ltr" type="password" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Button type="submit" className="w-full" disabled={busy || !email || !pw}>{mode === 'up' ? 'إنشاء حساب' : 'دخول'}</Button>
      </form>
      {msg && <p className="mt-2 text-xs text-ok">{msg}</p>}
      {onSkip && <button className="mt-3 block w-full text-center text-[11px] text-slate-500 underline" onClick={onSkip}>متابعة بدون حساب (يمكنك إنشاؤه لاحقاً من صفحة الأصدقاء)</button>}
      {!configFromBuild() && onReset && <button className="mt-3 text-[11px] text-slate-500 underline" onClick={onReset}>تغيير إعدادات الخادم</button>}
    </Panel>
  )
}

function Guild({ user, onSignOut, joinCode }: { user: User; onSignOut: () => void; joinCode: string }) {
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [gid, setGid] = useState('')
  const [name, setName] = useState('')
  const [newCode, setNewCode] = useState('')
  const [code, setCode] = useState(joinCode)
  const [err, setErr] = useState('')
  const { run, busy } = useAction()
  const load = useCallback(async () => {
    try {
      await pushProfile()
      const g = await myGroups()
      setGroups(g)
      setGid((cur) => (g.some((x) => x.id === cur) ? cur : g[0]?.id ?? ''))
      setErr('')
    } catch (e) {
      setErr((e as Error).message)
      setGroups([])
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  const group = groups?.find((g) => g.id === gid)

  return (
    <div className="space-y-4">
      <Panel title="النقابة المباشرة · ONLINE" action={<button className="text-xs text-slate-400" onClick={() => run(async () => { await signOut(); onSignOut() }, 'سُجل الخروج')}>خروج</button>}>
        <p className="text-xs text-slate-400">متصل باسم <span dir="ltr">{user.email}</span>. تُحدَّث إحصاءاتك تلقائياً بعد كل إنجاز.</p>
        {err && <p className="mt-2 text-xs text-bad">{err}</p>}
        {groups && groups.length > 1 && (
          <Select className="mt-2" value={gid} onChange={(e) => setGid(e.target.value)}>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="رمز الدعوة" dir="ltr" />
            <Button className="mt-1 w-full text-xs" disabled={busy || !code.trim()} onClick={() => run(async () => { const id = await joinGroup(code); setCode(''); await load(); setGid(id) }, 'انضممت إلى المجموعة')}>انضمام</Button>
          </div>
          <div>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="اسم مجموعة جديدة" />
            <Input className="mt-1" dir="ltr" value={newCode} onChange={(e) => setNewCode(e.target.value.toUpperCase())} placeholder="رمز تختاره (اختياري)" />
            <Button variant="ghost" className="mt-1 w-full text-xs" disabled={busy || !name.trim()} onClick={() => run(async () => { const g = await createGroup(name, newCode); setName(''); setNewCode(''); await load(); setGid(g.id) }, 'أُنشئت المجموعة')}>إنشاء</Button>
          </div>
        </div>
      </Panel>
      {groups && !groups.length && !err && <p className="text-center text-xs text-slate-500">أنشئ مجموعة وادعُ أصدقاءك، أو انضم برمز دعوة.</p>}
      {group && <GroupView key={group.id} group={group} me={user.id} onLeft={load} />}
    </div>
  )
}

function ChangeCode({ group, onChanged }: { group: Group; onChanged: () => void }) {
  const [v, setV] = useState('')
  const { run, busy } = useAction()
  return (
    <div className="mt-2 flex gap-2">
      <Input dir="ltr" value={v} onChange={(e) => setV(e.target.value.toUpperCase())} placeholder="رمز جديد تختاره" />
      <Button variant="ghost" className="shrink-0 text-xs" disabled={busy || !v.trim()} onClick={() => run(async () => { await setInviteCode(group.id, v); setV(''); onChanged() }, 'تغيّر رمز الدعوة')}>تغيير</Button>
    </div>
  )
}

function GroupView({ group, me, onLeft }: { group: Group; me: string; onLeft: () => void }) {
  const [mem, setMem] = useState<Member[] | null>(null)
  const [chs, setChs] = useState<(Challenge & { rows: Checkin[] })[]>([])
  const [form, setForm] = useState({ title: '', metric: 'workouts' as Metric, target: '1', days: '14' })
  const { run, busy } = useAction()
  const load = useCallback(async () => {
    const [m, c] = await Promise.all([members(group.id), challenges(group.id)])
    setMem(m)
    setChs(await Promise.all(c.map(async (ch) => ({ ...ch, rows: await checkins(ch.id) }))))
  }, [group.id])
  useEffect(() => {
    void load().catch(() => setMem([]))
  }, [load])
  const link = inviteLink(group.invite_code)
  const share = () =>
    run(async () => {
      const text = `انضم إلى مجموعتي "${group.name}" في HUNTER SYSTEM: ${link}`
      if (navigator.share) await navigator.share({ title: 'HUNTER SYSTEM', text, url: link }).catch(() => {})
      else await navigator.clipboard.writeText(text)
    }, 'جاهز للمشاركة')
  const name = (id: string) => mem?.find((m) => m.user_id === id)?.display_name ?? '…'

  return (
    <>
      <Panel title={`${group.name} · الترتيب الأسبوعي`} action={<button className="text-xs text-volt-soft" onClick={() => void load()}>تحديث ↻</button>}>
        <ol className="space-y-1">
          {(mem ?? []).map((m, i) => (
            <li key={m.user_id} className={`anim-rise flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${m.user_id === me ? 'border-volt bg-volt/5' : 'border-edge'}`} style={{ animationDelay: `${i * 60}ms` }}>
              <span><b className={`hud-title me-2 ${i === 0 ? 'text-warn' : 'text-volt-soft'}`}>#{i + 1}</b>{m.display_name} <span className="text-[10px] text-slate-500">LV{m.level} · {m.rank} · 🔥{m.best_streak}</span></span>
              <span className="ltr text-xs text-white">{m.week_xp} XP</span>
            </li>
          ))}
        </ol>
        {mem === null && <p className="text-xs text-slate-500">جارٍ التحميل…</p>}
        <div className="mt-3 rounded-lg border border-edge p-2 text-xs">
          <div className="text-slate-400">رمز الدعوة</div>
          <div className="hud-title my-1 text-lg tracking-widest text-white ltr text-center">{group.invite_code}</div>
          <Button variant="ghost" className="w-full text-xs" onClick={share}>مشاركة رابط الدعوة</Button>
          {group.owner === me && <ChangeCode group={group} onChanged={onLeft} />}
        </div>
      </Panel>

      <Panel title="التحديات">
        {chs.length === 0 && <p className="mb-2 text-xs text-slate-400">لا تحديات بعد. أنشئ تحدياً يومياً للمجموعة.</p>}
        <div className="space-y-3">
          {chs.map((ch) => {
            const per = (mem ?? []).map((m) => ({ m, s: challengeStreak(ch, ch.rows.filter((r) => r.user_id === m.user_id)) })).sort((a, b) => b.s.current - a.s.current || b.s.daysMet - a.s.daysMet)
            return (
              <div key={ch.id} className="rounded-lg border border-edge p-3">
                <div className="font-bold text-white">{ch.title}</div>
                <div className="text-[11px] text-slate-400">{ch.target_per_day} {METRIC_LABEL[ch.metric]} يومياً · {fmtDate(ch.starts)} ← {fmtDate(ch.ends)}</div>
                <ul className="mt-2 space-y-1 text-xs">
                  {per.map(({ m, s }) => (
                    <li key={m.user_id} className="flex justify-between">
                      <span className={m.user_id === me ? 'text-volt-soft' : 'text-slate-300'}>{s.todayMet ? '✓ ' : '○ '}{name(m.user_id)}</span>
                      <span className="tabular-nums text-slate-300">🔥{s.current} · {s.daysMet} يوم</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-[10px] leading-5 text-slate-500">القيم تُحسب من سجلاتك في التطبيق تلقائياً. من يفوّت يوماً يخسر ستريكه في التحدي فقط، ولا يتأثر غيره.</p>
        <div className="mt-3 space-y-2 border-t border-edge pt-3">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="عنوان التحدي، مثلاً: 14 يوم تدريب" />
          <div className="grid grid-cols-3 gap-2">
            <Select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value as Metric })}>
              {(Object.keys(METRIC_LABEL) as Metric[]).map((k) => <option key={k} value={k}>{METRIC_LABEL[k]}</option>)}
            </Select>
            <Input inputMode="numeric" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} aria-label="الهدف اليومي" />
            <Input inputMode="numeric" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} aria-label="عدد الأيام" />
          </div>
          <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500"><span>المقياس</span><span>الهدف يومياً</span><span>المدة (أيام)</span></div>
          <Button className="w-full" disabled={busy || !form.title.trim()} onClick={() => run(async () => { await createChallenge(group.id, { title: form.title, metric: form.metric, target: Number(form.target), days: Number(form.days) }); setForm({ ...form, title: '' }); await load() }, 'أُطلق التحدي')}>إطلاق التحدي</Button>
        </div>
      </Panel>
      <button className="w-full text-center text-[11px] text-slate-500" onClick={() => run(async () => { if (!confirmAction(`مغادرة المجموعة "${group.name}"؟`)) return; await leaveGroup(group.id); onLeft() }, undefined)}>مغادرة المجموعة</button>
    </>
  )
}
