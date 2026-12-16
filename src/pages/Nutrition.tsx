import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, setSetting } from '../lib/db'
import { addDays, fmtDate, now } from '../lib/dates'
import { useProfile, useTargets, useToday } from '../lib/hooks'
import { Bar, Button, Empty, Field, Input, Modal, PageHeader, Panel, Select, Stat, Tabs, useAction } from '../components/ui'
import { BarChart, LineChart } from '../components/charts'
import { scaleFood, sumItems, adherence, ACTIVITY_LABEL, GOAL_LABEL } from '../engine/nutrition'
import { kcalSeries } from '../services/metrics'
import type { MealItem, MealType } from '../types'

const MEAL_LABEL: Record<MealType, string> = { breakfast: 'فطور', lunch: 'غداء', dinner: 'عشاء', snack: 'وجبة خفيفة' }
type Tab = 'today' | 'foods' | 'weight' | 'history'

export default function Nutrition() {
  const [tab, setTab] = useState<Tab>('today')
  return (
    <div>
      <PageHeader title="التغذية" en="NUTRITION" />
      <Tabs value={tab} onChange={setTab} items={[{ id: 'today', label: 'اليوم' }, { id: 'foods', label: 'مكتبة الأطعمة' }, { id: 'weight', label: 'الوزن' }, { id: 'history', label: 'السجل' }]} />
      {tab === 'today' && <Today />}
      {tab === 'foods' && <Foods />}
      {tab === 'weight' && <Weight />}
      {tab === 'history' && <History />}
    </div>
  )
}

function Today() {
  const t = useToday()
  const [date, setDate] = useState(t)
  const tg = useTargets()
  const p = useProfile()
  const meals = useLiveQuery(() => db.meals.where('date').equals(date).toArray(), [date])
  const templates = useLiveQuery(() => db.mealTemplates.toArray(), [])
  const closed = useLiveQuery(() => getSetting<string[]>('nutritionClosed', []), [])
  const { run, busy } = useAction()
  const [adding, setAdding] = useState<MealType | null>(null)
  const all = meals?.flatMap((m) => m.items) ?? []
  const sum = sumItems(all)
  const isClosed = closed?.includes(date) || date < t
  if (!tg || !p) return null
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" className="!px-3" onClick={() => setDate(addDays(date, -1))} aria-label="اليوم السابق">→</Button>
        <div className="flex-1 text-center text-sm font-bold">{date === t ? 'اليوم' : fmtDate(date)}</div>
        <Button variant="ghost" className="!px-3" disabled={date >= t} onClick={() => setDate(addDays(date, 1))} aria-label="اليوم التالي">←</Button>
      </div>
      <Panel>
        <div className="text-center">
          <div className="text-[11px] text-slate-400">متبقٍ</div>
          <div className={`ltr text-4xl font-extrabold ${tg.kcal - sum.kcal < 0 ? 'text-bad' : 'text-white'}`}>{Math.round(tg.kcal - sum.kcal)}</div>
          <div className="text-[11px] text-slate-500"><span className="ltr">{Math.round(sum.kcal)} / {tg.kcal}</span> kcal</div>
        </div>
        <Bar value={sum.kcal} max={tg.kcal} className="mt-3 h-3" />
        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
          {([['بروتين', sum.protein, tg.protein, '#22c55e'], ['كربوهيدرات', sum.carbs, tg.carbs, '#2f8cff'], ['دهون', sum.fat, tg.fat, '#f59e0b']] as const).map(([l, v, m, c]) => (
            <div key={l}><div className="text-slate-400">{l}</div><div className="ltr font-bold">{Math.round(v)}/{m}g</div><Bar value={v} max={m} color={c} /></div>
          ))}
        </div>
        <details className="mt-3 text-[11px] text-slate-400">
          <summary className="cursor-pointer">كيف حُسبت أهدافك؟</summary>
          <div className="mt-1 space-y-0.5">
            <div>BMR (Mifflin–St Jeor) = <b className="ltr">{tg.bmr}</b> kcal</div>
            <div>TDEE = BMR × عامل النشاط ({ACTIVITY_LABEL[p.activity]}) = <b className="ltr">{tg.tdee}</b></div>
            <div>الهدف ({GOAL_LABEL[p.goal]}): {p.goal === 'lose' ? 'TDEE − 500' : p.goal === 'gain' ? 'TDEE + 300' : 'TDEE'} = <b className="ltr">{tg.kcal}</b></div>
            <div>بروتين {p.goal === 'lose' ? '2.0' : p.goal === 'gain' ? '1.8' : '1.6'} غ/كغ · دهون 25% · الباقي كربوهيدرات</div>
            {tg.notes.map((n) => <div key={n} className="text-warn">{n}</div>)}
            <div className="text-slate-500">تقديرات عامة وليست وصفة طبية.</div>
          </div>
        </details>
      </Panel>

      {(Object.keys(MEAL_LABEL) as MealType[]).map((type) => {
        const ms = meals?.filter((m) => m.type === type) ?? []
        const items = ms.flatMap((m) => m.items.map((it, idx) => ({ it, m, idx })))
        return (
          <Panel key={type} title={`${MEAL_LABEL[type]} · ${Math.round(sumItems(ms.flatMap((m) => m.items)).kcal)} kcal`} action={<Button variant="ghost" className="!min-h-8 !py-1 text-xs" onClick={() => setAdding(type)}>+ إضافة</Button>}>
            {!items.length ? <p className="text-xs text-slate-500">لا شيء بعد.</p> : (
              <ul className="space-y-1 text-sm">
                {items.map(({ it, m, idx }) => (
                  <li key={`${m.id}-${idx}`} className="flex items-center justify-between gap-2">
                    <span className="truncate">{it.name} {it.grams ? <span className="text-xs text-slate-500">· {it.grams}غ</span> : null}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="ltr text-xs text-slate-300">{Math.round(it.kcal)} kcal</span>
                      <button aria-label="حذف" className="text-xs text-red-300" onClick={() => run(async () => {
                        const rest = m.items.filter((_, i) => i !== idx)
                        if (rest.length) await db.meals.update(m.id!, { items: rest })
                        else await db.meals.delete(m.id!)
                      })}>✕</button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {items.length > 0 && (
              <button className="mt-2 text-[11px] text-volt-soft" onClick={() => {
                const name = window.prompt('اسم الوجبة المحفوظة؟', MEAL_LABEL[type])
                if (name) run(() => db.mealTemplates.add({ name, items: ms.flatMap((m) => m.items) }), 'حُفظت الوجبة')
              }}>حفظ كوجبة متكررة</button>
            )}
          </Panel>
        )
      })}

      <Panel>
        {isClosed ? (
          <p className="text-center text-xs text-slate-400">اليوم مُغلق للتحقق. الالتزام: {adherence(sum.kcal, tg.kcal) ? <b className="text-ok">ضمن الهدف ✓</b> : <b className="text-warn">خارج نطاق ±10%</b>}</p>
        ) : (
          <>
            <p className="mb-2 text-xs text-slate-400">عند انتهاء وجباتك اليوم، أغلق اليوم ليتحقق النظام من التزامك (±10% من الهدف). يُغلق تلقائياً عند منتصف الليل.</p>
            <Button className="w-full" disabled={busy || !all.length} onClick={() => run(async () => {
              const c = await getSetting<string[]>('nutritionClosed', [])
              await setSetting('nutritionClosed', [...c.filter((d) => d >= addDays(t, -60)), date])
            }, 'تم إغلاق يوم التغذية')}>إنهاء يوم التغذية</Button>
          </>
        )}
      </Panel>

      <AddFood open={!!adding} type={adding ?? 'snack'} date={date} templates={templates ?? []} onClose={() => setAdding(null)} />
    </div>
  )
}

function AddFood({ open, type, date, templates, onClose }: { open: boolean; type: MealType; date: string; templates: { id?: number; name: string; items: MealItem[] }[]; onClose: () => void }) {
  const foods = useLiveQuery(() => db.foods.orderBy('name').toArray(), [])
  const { run, busy } = useAction()
  const [mode, setMode] = useState<'library' | 'manual' | 'saved'>('library')
  const [q, setQ] = useState('')
  const [foodId, setFoodId] = useState<number | null>(null)
  const [grams, setGrams] = useState('100')
  const [man, setMan] = useState({ name: '', kcal: '', protein: '', carbs: '', fat: '' })
  const food = foods?.find((f) => f.id === foodId)
  const add = (items: MealItem[]) => run(async () => {
    await db.meals.add({ date, type, items, createdAt: now().toISOString() })
    onClose()
    setFoodId(null)
    setMan({ name: '', kcal: '', protein: '', carbs: '', fat: '' })
  }, 'أُضيفت')
  const list = foods?.filter((f) => f.name.toLowerCase().includes(q.toLowerCase())) ?? []
  return (
    <Modal open={open} onClose={onClose} title={`إضافة إلى ${MEAL_LABEL[type]}`}>
      <Tabs value={mode} onChange={setMode} items={[{ id: 'library', label: 'من المكتبة' }, { id: 'manual', label: 'إدخال يدوي' }, { id: 'saved', label: 'وجبات محفوظة' }]} />
      {mode === 'library' && (
        <div className="space-y-2">
          <Input placeholder="ابحث…" value={q} onChange={(e) => setQ(e.target.value)} />
          {!foods?.length && <Empty>المكتبة فارغة. أضف أطعمتك من تبويب "مكتبة الأطعمة" بالقيم المكتوبة على الملصق.</Empty>}
          <ul className="max-h-48 space-y-1 overflow-y-auto">
            {list.map((f) => (
              <li key={f.id}>
                <button onClick={() => setFoodId(f.id!)} className={`w-full rounded border px-3 py-2 text-start text-sm ${foodId === f.id ? 'border-volt bg-volt/10' : 'border-edge'}`}>
                  {f.name} <span className="ltr text-[11px] text-slate-500">· {f.kcal100} kcal/100g</span>
                </button>
              </li>
            ))}
          </ul>
          {food && (
            <>
              <Field label="الكمية (غرام)"><Input inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} /></Field>
              {Number(grams) > 0 && <p className="ltr text-end text-xs text-slate-300">{JSON.stringify(scaleFood(food, Number(grams))).replace(/[{}"]/g, '').replace(/,/g, ' · ')}</p>}
              <Button className="w-full" disabled={busy || !(Number(grams) > 0)} onClick={() => add([{ foodId: food.id, name: food.name, grams: Number(grams), ...scaleFood(food, Number(grams)) }])}>إضافة</Button>
            </>
          )}
        </div>
      )}
      {mode === 'manual' && (
        <div className="space-y-2">
          <Input placeholder="الوصف (مثال: وجبة مطعم)" value={man.name} onChange={(e) => setMan({ ...man, name: e.target.value })} />
          <div className="grid grid-cols-4 gap-2">
            {(['kcal', 'protein', 'carbs', 'fat'] as const).map((k) => (
              <Field key={k} label={{ kcal: 'سعرات', protein: 'بروتين', carbs: 'كارب', fat: 'دهون' }[k]}><Input inputMode="decimal" value={man[k]} onChange={(e) => setMan({ ...man, [k]: e.target.value })} /></Field>
            ))}
          </div>
          <Button className="w-full" disabled={busy || !man.name || !(Number(man.kcal) > 0)} onClick={() => add([{ name: man.name, kcal: Number(man.kcal), protein: Number(man.protein) || 0, carbs: Number(man.carbs) || 0, fat: Number(man.fat) || 0 }])}>إضافة</Button>
        </div>
      )}
      {mode === 'saved' && (
        !templates.length ? <Empty>احفظ وجبة متكررة من قائمة اليوم لتظهر هنا.</Empty> : (
          <ul className="space-y-2">
            {templates.map((t) => (
              <li key={t.id} className="flex items-center justify-between rounded border border-edge p-2 text-sm">
                <span>{t.name} <span className="ltr text-xs text-slate-500">{Math.round(sumItems(t.items).kcal)} kcal</span></span>
                <span className="flex gap-2">
                  <Button variant="ghost" className="!min-h-8 !py-1 text-xs" onClick={() => add(t.items)}>إضافة</Button>
                  <button className="text-xs text-red-300" onClick={() => window.confirm('حذف الوجبة المحفوظة؟') && run(() => db.mealTemplates.delete(t.id!))}>حذف</button>
                </span>
              </li>
            ))}
          </ul>
        )
      )}
    </Modal>
  )
}

function Foods() {
  const foods = useLiveQuery(() => db.foods.orderBy('name').toArray(), [])
  const { run, busy } = useAction()
  const empty = { name: '', kcal100: '', protein100: '', carbs100: '', fat100: '', source: '' }
  const [f, setF] = useState(empty)
  return (
    <div className="space-y-4">
      <Panel title="إضافة طعام (لكل 100 غرام)">
        <p className="mb-2 text-xs text-slate-400">لا يخترع التطبيق القيم الغذائية. انقلها من ملصق المنتج أو مصدر موثوق (مثل قاعدة USDA FoodData Central) واذكر المصدر.</p>
        <div className="space-y-2">
          <Input placeholder="اسم الطعام" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <div className="grid grid-cols-4 gap-2">
            {(['kcal100', 'protein100', 'carbs100', 'fat100'] as const).map((k) => (
              <Field key={k} label={{ kcal100: 'سعرات', protein100: 'بروتين', carbs100: 'كارب', fat100: 'دهون' }[k]}><Input inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
            ))}
          </div>
          <Input placeholder="المصدر (ملصق المنتج، USDA…)" value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} />
          <Button className="w-full" disabled={busy || !f.name.trim()} onClick={() => run(async () => {
            const n = { kcal100: Number(f.kcal100), protein100: Number(f.protein100) || 0, carbs100: Number(f.carbs100) || 0, fat100: Number(f.fat100) || 0 }
            if (!(n.kcal100 >= 0 && n.kcal100 <= 950)) throw new Error('السعرات لكل 100غ يجب أن تكون بين 0 و 950')
            if (n.protein100 + n.carbs100 + n.fat100 > 100) throw new Error('مجموع المغذيات لا يمكن أن يتجاوز 100غ لكل 100غ')
            if (!f.source.trim()) throw new Error('اذكر مصدر القيم')
            await db.foods.add({ name: f.name.trim(), ...n, source: f.source.trim(), createdAt: now().toISOString() })
            setF(empty)
          }, 'أُضيف الطعام')}>حفظ</Button>
        </div>
      </Panel>
      <Panel title={`مكتبتي (${foods?.length ?? 0})`}>
        {!foods?.length ? <Empty>لا أطعمة بعد.</Empty> : (
          <ul className="divide-y divide-edge/50 text-sm">
            {foods.map((x) => (
              <li key={x.id} className="flex items-center justify-between py-2">
                <span>{x.name}<span className="block text-[11px] text-slate-500 ltr text-start">{x.kcal100} kcal · P{x.protein100} C{x.carbs100} F{x.fat100} · {x.source}</span></span>
                <button className="text-xs text-red-300" onClick={() => window.confirm('حذف هذا الطعام من المكتبة؟ (الوجبات المسجلة لا تتأثر)') && run(() => db.foods.delete(x.id!))}>حذف</button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

function Weight() {
  const t = useToday()
  const w = useLiveQuery(() => db.weights.orderBy('date').toArray(), [])
  const { run, busy } = useAction()
  const [kg, setKg] = useState('')
  return (
    <div className="space-y-4">
      <Panel title="تسجيل الوزن">
        <div className="flex gap-2">
          <Input inputMode="decimal" placeholder="كغ" value={kg} onChange={(e) => setKg(e.target.value)} />
          <Button disabled={busy || !(Number(kg) >= 30 && Number(kg) <= 300)} onClick={() => run(async () => {
            await db.weights.put({ date: t, kg: Number(kg) })
            await db.profile.update('me', { weightKg: Number(kg) })
            setKg('')
          }, 'تم التسجيل وتحديث أهدافك')}>حفظ</Button>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">تحديث الوزن يعيد حساب سعراتك المستهدفة تلقائياً.</p>
      </Panel>
      <Panel title="تطور الوزن">
        <LineChart data={(w ?? []).map((x) => ({ x: x.date, y: x.kg }))} unit=" كغ" />
        {w && w.length >= 2 && <p className="mt-2 text-center text-xs text-slate-400">التغير منذ البداية: <b className="ltr">{(w[w.length - 1].kg - w[0].kg).toFixed(1)}</b> كغ</p>}
      </Panel>
    </div>
  )
}

function History() {
  const t = useToday()
  const tg = useTargets()
  const [days, setDays] = useState(7)
  const series = useLiveQuery(() => kcalSeries(addDays(t, -(days - 1)), t), [t, days])
  const logged = series?.filter((s) => s.kcal > 0) ?? []
  const avg = logged.length ? Math.round(logged.reduce((a, b) => a + b.kcal, 0) / logged.length) : 0
  const ok = tg ? logged.filter((s) => adherence(s.kcal, tg.kcal) > 0).length : 0
  return (
    <div className="space-y-4">
      <Select value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={7}>آخر 7 أيام</option><option value={30}>آخر 30 يوماً</option></Select>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="متوسط السعرات" value={avg} sub="للأيام المسجلة" />
        <Stat label="أيام مسجلة" value={`${logged.length}/${days}`} />
        <Stat label="ضمن الهدف" value={`${ok}`} sub="±10%" />
      </div>
      <Panel title="السعرات اليومية">
        <BarChart data={(series ?? []).map((s) => ({ x: s.date, y: s.kcal }))} target={tg?.kcal} />
      </Panel>
    </div>
  )
}
