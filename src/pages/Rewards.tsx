import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import { now } from '../lib/dates'
import { useProfile, useStats } from '../lib/hooks'
import { Button, Empty, Field, Input, PageHeader, Panel, Select, Textarea, useAction } from '../components/ui'
import { monthlyRewardSpend, rewardReady } from '../services/progress'
import type { Reward } from '../types'

const COND: Record<Reward['condition']['type'], string> = { level: 'الوصول للمستوى', streak: 'ستريك (أيام)', xp: 'مجموع XP', boss: 'عدد Bosses المهزومة', books: 'عدد الكتب المكتملة' }

export default function Rewards() {
  const rewards = useLiveQuery(() => db.rewards.toArray(), [])
  const spent = useLiveQuery(() => monthlyRewardSpend(), [])
  const profile = useProfile()
  const stats = useStats()
  const { run, busy } = useAction()
  const [f, setF] = useState({ title: '', description: '', type: 'level' as Reward['condition']['type'], value: '', cost: '' })
  const budget = profile?.monthlyRewardBudget ?? 0
  return (
    <div className="space-y-4">
      <PageHeader title="المكافآت الواقعية" en="REWARDS" />
      <Panel title="مكافأة جديدة">
        <p className="mb-2 text-xs text-slate-400">حدد مكافأتك وشرطها. المكافآت تُفتح بإنجاز حقيقي فقط. اختر مكافآت لا تضر صحتك (مثل وجبة سريعة يومياً) ولا ترهق ميزانيتك.</p>
        <div className="space-y-2">
          <Input placeholder="مثال: شراء كتاب جديد" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <Textarea rows={2} placeholder="وصف (اختياري)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
          <div className="grid grid-cols-3 gap-2">
            <Field label="الشرط"><Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as Reward['condition']['type'] })}>{Object.entries(COND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label="القيمة"><Input inputMode="numeric" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></Field>
            <Field label="التكلفة (اختياري)"><Input inputMode="decimal" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /></Field>
          </div>
          <Button className="w-full" disabled={busy || !f.title.trim() || !(Number(f.value) > 0)} onClick={() => run(async () => {
            const cost = Number(f.cost) || 0
            if (budget && cost > budget) throw new Error(`التكلفة تتجاوز ميزانيتك الشهرية للمكافآت (${budget})`)
            await db.rewards.add({ title: f.title.trim(), description: f.description.trim() || undefined, condition: { type: f.type, value: Number(f.value) }, cost: cost || undefined, status: 'locked', createdAt: now().toISOString() })
            setF({ ...f, title: '', description: '', value: '', cost: '' })
          }, 'أُضيفت المكافأة')}>إضافة</Button>
        </div>
      </Panel>
      <Panel title="الميزانية الشهرية للمكافآت">
        <div className="flex items-end gap-2">
          <Field label="الحد الأقصى شهرياً (0 = بلا حد)"><Input inputMode="decimal" defaultValue={budget || ''} onBlur={(e) => run(() => db.profile.update('me', { monthlyRewardBudget: Number(e.target.value) || 0 }))} /></Field>
          <div className="pb-2 text-xs text-slate-400">صُرف هذا الشهر: <b className="text-white">{spent ?? 0}</b></div>
        </div>
      </Panel>
      {!rewards?.length ? <Empty>لا مكافآت بعد.</Empty> : (
        <ul className="space-y-2">
          {rewards.map((r) => {
            const ready = stats ? rewardReady(r, stats) : false
            return (
              <li key={r.id} className={`hud-panel p-3 ${r.status === 'available' ? 'ring-1 ring-warn' : ''}`}>
                <div className="flex justify-between gap-2"><b className="text-white">{r.status === 'claimed' ? '✓ ' : r.status === 'available' ? '🎁 ' : '🔒 '}{r.title}</b>{r.cost ? <span className="text-xs text-slate-400">{r.cost}</span> : null}</div>
                {r.description && <p className="text-xs text-slate-400">{r.description}</p>}
                <div className="text-[11px] text-slate-500">{COND[r.condition.type]}: {r.condition.value} {r.claimedAt ? `· استُلمت ${r.claimedAt.slice(0, 10)}` : ''}</div>
                <div className="mt-2 flex gap-2">
                  {r.status !== 'claimed' && (
                    <Button className="!min-h-8 !py-1 text-xs" disabled={busy || !ready} onClick={() => run(async () => {
                      const s = await monthlyRewardSpend()
                      if (budget && s + (r.cost ?? 0) > budget) throw new Error('هذه المكافأة تتجاوز ميزانية الشهر. أجّلها للشهر القادم.')
                      await db.rewards.update(r.id!, { status: 'claimed', claimedAt: now().toISOString() })
                    }, 'استمتع بمكافأتك! 🎉')}>{ready ? 'استلام' : 'لم تتحقق بعد'}</Button>
                  )}
                  <button className="text-xs text-red-300" onClick={() => window.confirm('حذف المكافأة؟') && run(() => db.rewards.delete(r.id!))}>حذف</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
