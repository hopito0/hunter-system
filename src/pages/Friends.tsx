import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { Button, Empty, PageHeader, Panel, Textarea, useAction } from '../components/ui'
import { importCode, myCard, myCode } from '../services/friends'

export default function Friends() {
  const me = useLiveQuery(() => myCard(), [])
  const friends = useLiveQuery(() => db.friends.toArray(), [])
  const { run, busy } = useAction()
  const [code, setCode] = useState('')
  const [mine, setMine] = useState('')
  const board = [...(me ? [{ ...me, importedAt: '', me: true }] : []), ...(friends ?? []).map((f) => ({ ...f, me: false }))].sort((a, b) => b.weekXp - a.weekXp)
  return (
    <div className="space-y-4">
      <PageHeader title="الأصدقاء والمنافسة" en="GUILD" />
      <Panel title="الترتيب الأسبوعي (آخر 7 أيام)">
        {board.length <= 1 && <p className="mb-2 text-xs text-slate-400">أضف أصدقاء عبر "بطاقة الصياد" لمقارنة الإنجازات دون أي حساب أو خادم.</p>}
        <ol className="space-y-1">
          {board.map((f, i) => (
            <li key={f.id} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${f.me ? 'border-volt' : 'border-edge'}`}>
              <span><b className="hud-title me-2 text-volt-soft">#{i + 1}</b>{f.name} <span className="text-[10px] text-slate-500">LV{f.level} · {f.rank} · 🔥{f.bestStreak}</span></span>
              <span className="ltr text-xs text-white">{f.weekXp} XP</span>
            </li>
          ))}
        </ol>
        {friends && friends.length > 0 && <p className="mt-2 text-[10px] text-slate-500">بيانات الأصدقاء لقطة من وقت مشاركة الرمز؛ اطلب رمزاً جديداً للتحديث.</p>}
      </Panel>
      <Panel title="بطاقة الصياد (مشاركة دون إنترنت)">
        <p className="mb-2 text-xs text-slate-400">تحتوي اسمك ومستواك ورتبتك وXP والستريك فقط. لا بيانات صحية ولا ملاحظات.</p>
        <Button variant="ghost" className="w-full" onClick={() => run(async () => {
          const c = await myCode()
          setMine(c)
          try { await navigator.clipboard.writeText(c) } catch { /* clipboard blocked */ }
        }, 'نُسخ الرمز')}>إنشاء رمزي ونسخه</Button>
        {mine && <Textarea dir="ltr" readOnly rows={3} className="mt-2 text-[11px]" value={mine} onFocus={(e) => e.target.select()} />}
        <Textarea dir="ltr" rows={3} className="mt-3 text-[11px]" placeholder="الصق رمز صديقك هنا: HUNTER1:..." value={code} onChange={(e) => setCode(e.target.value)} />
        <Button className="mt-2 w-full" disabled={busy || !code.trim()} onClick={() => run(async () => { const n = await importCode(code); setCode(''); return n }, (n) => `أُضيف ${n}`)}>إضافة صديق</Button>
      </Panel>
      {!!friends?.length && (
        <Panel title="إدارة الأصدقاء">
          <ul className="space-y-1 text-sm">{friends.map((f) => <li key={f.id} className="flex justify-between"><span>{f.name}</span><button className="text-xs text-red-300" onClick={() => run(() => db.friends.delete(f.id))}>إزالة</button></li>)}</ul>
        </Panel>
      )}
      <Panel title="المرحلة الثانية: حسابات ومجموعات وتحديات مباشرة">
        {!friends && <Empty>…</Empty>}
        <p className="text-xs leading-6 text-slate-300">التحديات الجماعية المباشرة (دعوات، مجموعات، ستريك جماعي، ترتيب حي) تحتاج خادماً. التصميم جاهز في وثيقة البنية التقنية باستخدام Supabase (طبقة مجانية)، وسيُفعّل بعد موافقتك على إنشاء المشروع. قاعدة العدالة: من يفشل في مهمة التحدي يخسر ستريكه في ذلك التحدي فقط، ولا يتأثر تقدم الآخرين ولا XP أحد. التطبيق يبقى يعمل كاملاً دون هذه الميزة.</p>
      </Panel>
    </div>
  )
}
