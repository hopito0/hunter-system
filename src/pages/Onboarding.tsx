import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Login } from './Online'
import { currentUser, getConfig } from '../services/online'
import { Button, Field, Input, Select, useAction } from '../components/ui'
import { createProfile } from '../services/boot'
import { importBackup } from '../services/backup'
import { ACTIVITY_LABEL, GOAL_LABEL, targets } from '../engine/nutrition'
import { dayName } from '../lib/dates'
import type { Activity, Cefr, Goal, Sex } from '../types'

/** First visit: create an account (or sign in), then fill in your own player profile. */
export default function Onboarding() {
  const [sp] = useSearchParams()
  const joinCode = sp.get('join') ?? ''
  const [step, setStep] = useState<'checking' | 'account' | 'profile'>(getConfig() ? 'checking' : 'profile')
  useEffect(() => {
    if (step !== 'checking') return
    currentUser().then((u) => setStep(u ? 'profile' : 'account')).catch(() => setStep('account'))
  }, [step])
  if (step === 'checking') return <div className="min-h-screen" />
  if (step === 'account')
    return (
      <div className="mx-auto max-w-md px-4 py-8">
        <div className="mb-6 text-center">
          <div className="hud-title text-[11px] text-arcane-soft">[NEW HUNTER DETECTED]</div>
          <h1 className="hud-title glow-text mt-2 text-2xl font-extrabold text-volt-soft">HUNTER SYSTEM</h1>
          <p className="mt-2 text-sm text-slate-400">أنشئ حسابك أولاً لتنضم إلى أصدقائك وتظهر في الترتيب. بعدها تُدخل بياناتك الخاصة.</p>
        </div>
        <Login title="إنشاء حساب · SIGN UP" initialMode="up" joinCode={joinCode} onDone={() => setStep('profile')} onSkip={() => setStep('profile')} />
      </div>
    )
  return <ProfileForm />
}

function ProfileForm() {
  const { run, busy } = useAction()
  const [f, setF] = useState({ name: '', age: '', heightCm: '', weightKg: '', sex: 'male' as Sex, activity: 'moderate' as Activity, goal: 'maintain' as Goal, englishLevel: 'A2' as Cefr, englishTarget: 'B2' as Cefr, restWeekdays: [5] as number[] })
  const set = (k: keyof typeof f, v: unknown) => setF((x) => ({ ...x, [k]: v }))
  const nums = { age: Number(f.age), heightCm: Number(f.heightCm), weightKg: Number(f.weightKg) }
  const valid = f.name.trim() && nums.age >= 13 && nums.age <= 100 && nums.heightCm >= 120 && nums.heightCm <= 230 && nums.weightKg >= 30 && nums.weightKg <= 300
  const preview = valid ? targets({ ...f, ...nums }) : null

  const submit = () =>
    run(async () => {
      if (!valid) throw new Error('تحقق من القيم: العمر 13–100، الطول 120–230 سم، الوزن 30–300 كغ')
      await createProfile({ ...f, ...nums, name: f.name.trim() })
    })

  const restore = (file: File) =>
    run(async () => {
      const json = JSON.parse(await file.text())
      await importBackup(json)
      location.reload()
    }, 'تمت الاستعادة')

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="mb-6 text-center">
        <div className="hud-title text-[11px] text-arcane-soft">[PLAYER REGISTRATION]</div>
        <h1 className="hud-title glow-text mt-2 text-2xl font-extrabold text-volt-soft">HUNTER SYSTEM</h1>
        <p className="mt-2 text-sm text-slate-400">أدخل بياناتك مرة واحدة. تُحفظ على جهازك فقط ولا تُرسل لأي خادم.</p>
      </div>
      <div className="hud-panel space-y-3 p-4">
        <Field label="الاسم">
          <Input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="اسمك كما سيظهر لأصدقائك" />
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="العمر">
            <Input inputMode="numeric" value={f.age} onChange={(e) => set('age', e.target.value)} placeholder="25" />
          </Field>
          <Field label="الطول (سم)">
            <Input inputMode="decimal" value={f.heightCm} onChange={(e) => set('heightCm', e.target.value)} placeholder="175" />
          </Field>
          <Field label="الوزن (كغ)">
            <Input inputMode="decimal" value={f.weightKg} onChange={(e) => set('weightKg', e.target.value)} placeholder="75" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="الجنس">
            <Select value={f.sex} onChange={(e) => set('sex', e.target.value)}>
              <option value="male">ذكر</option>
              <option value="female">أنثى</option>
            </Select>
          </Field>
          <Field label="الهدف الرياضي">
            <Select value={f.goal} onChange={(e) => set('goal', e.target.value)}>
              {Object.entries(GOAL_LABEL).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="مستوى النشاط">
          <Select value={f.activity} onChange={(e) => set('activity', e.target.value)}>
            {Object.entries(ACTIVITY_LABEL).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="مستوى الإنجليزية الحالي">
            <Select value={f.englishLevel} onChange={(e) => set('englishLevel', e.target.value)}>
              {['A1', 'A2', 'B1', 'B2', 'C1'].map((l) => <option key={l}>{l}</option>)}
            </Select>
          </Field>
          <Field label="الهدف">
            <Select value={f.englishTarget} onChange={(e) => set('englishTarget', e.target.value)}>
              {['B1', 'B2', 'C1', 'C2'].map((l) => <option key={l}>{l}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="أيام الراحة من التدريب">
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6].map((d) => {
              const on = f.restWeekdays.includes(d)
              return (
                <button key={d} type="button" onClick={() => set('restWeekdays', on ? f.restWeekdays.filter((x) => x !== d) : [...f.restWeekdays, d])} className={`rounded-full px-3 py-1 text-xs ${on ? 'bg-arcane/30 text-white ring-1 ring-arcane' : 'text-slate-400 ring-1 ring-edge'}`}>
                  {dayName(d)}
                </button>
              )
            })}
          </div>
        </Field>
        {preview && (
          <div className="rounded-lg border border-edge p-3 text-xs text-slate-300">
            BMR <b className="ltr">{preview.bmr}</b> · TDEE <b className="ltr">{preview.tdee}</b> · الهدف اليومي <b className="ltr text-volt-soft">{preview.kcal}</b> kcal
          </div>
        )}
        <Button className="w-full" disabled={busy || !valid} onClick={submit}>
          تفعيل النظام
        </Button>
      </div>
      <div className="mt-4 space-y-2 text-center text-xs text-slate-400">
        <label className="block cursor-pointer rounded-lg border border-dashed border-edge p-3">
          لديك نسخة احتياطية؟ استعدها من ملف
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        </label>
        <button
          className="underline"
          onClick={() => {
            localStorage.setItem('hunter-mode', 'demo')
            location.reload()
          }}
        >
          جرّب الوضع التجريبي ببيانات وهمية (منفصلة تماماً عن بياناتك)
        </button>
      </div>
    </div>
  )
}
