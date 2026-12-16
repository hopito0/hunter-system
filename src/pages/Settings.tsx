import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, isDemo, DEMO_DB } from '../lib/db'
import { Button, PageHeader, Panel, useAction } from '../components/ui'
import { downloadBackup, importBackup, requestPersistence } from '../services/backup'
import Dexie from 'dexie'

export default function Settings() {
  const { run, busy } = useAction()
  const last = useLiveQuery(() => getSetting<string>('lastBackup', ''), [])
  const [persisted, setPersisted] = useState<boolean | null>(null)
  const [usage, setUsage] = useState('')
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null))
    navigator.storage?.estimate?.().then((e) => setUsage(`${((e.usage ?? 0) / 1024 / 1024).toFixed(1)} MB`)).catch(() => {})
  }, [])
  const restore = (file: File) => run(async () => {
    const json = JSON.parse(await file.text())
    if (!window.confirm('الاستعادة ستستبدل كل بياناتك الحالية بمحتوى الملف. هل حفظت نسخة من بياناتك الحالية أولاً؟')) return
    const counts = await importBackup(json)
    setTimeout(() => location.reload(), 800)
    return counts
  }, 'تمت الاستعادة')
  return (
    <div className="space-y-4">
      <PageHeader title="الإعدادات" en="SYSTEM" />
      {isDemo() && (
        <Panel>
          <p className="mb-2 text-sm text-warn">أنت في الوضع التجريبي. البيانات هنا وهمية ومنفصلة عن بياناتك الحقيقية.</p>
          <Button className="w-full" onClick={() => { localStorage.removeItem('hunter-mode'); sessionStorage.clear(); location.reload() }}>العودة إلى بياناتي الحقيقية</Button>
          <Button variant="danger" className="mt-2 w-full" onClick={() => run(async () => { db.close(); await Dexie.delete(DEMO_DB); localStorage.removeItem('hunter-mode'); location.reload() })}>حذف البيانات التجريبية والخروج</Button>
        </Panel>
      )}
      <Panel title="النسخ الاحتياطي">
        <p className="mb-2 text-xs text-slate-400">بياناتك محفوظة على هذا الجهاز فقط (IndexedDB). احفظ نسخة أسبوعياً في iCloud Drive أو Google Drive أو أرسلها لنفسك، خاصة قبل تغيير الهاتف أو مسح بيانات المتصفح.</p>
        <p className="mb-2 text-xs">آخر نسخة: <b className="text-white">{last ? last.slice(0, 16).replace('T', ' ') : 'لا يوجد'}</b></p>
        <Button className="w-full" disabled={busy} onClick={() => run(() => downloadBackup(), 'نُزّل ملف النسخة الاحتياطية')}>تنزيل نسخة احتياطية (JSON)</Button>
        <label className="mt-2 block cursor-pointer rounded-lg border border-dashed border-edge p-3 text-center text-sm text-volt-soft">
          استعادة من ملف…
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) restore(f) }} />
        </label>
      </Panel>
      <Panel title="التخزين">
        <p className="text-xs text-slate-300">التخزين الدائم: <b>{persisted === null ? 'غير معروف' : persisted ? 'مفعّل ✓' : 'غير مفعّل'}</b> · المستخدم: {usage || '-'}</p>
        {!persisted && <Button variant="ghost" className="mt-2 w-full text-xs" onClick={() => run(async () => { const ok = await requestPersistence(); setPersisted(ok); if (!ok) throw new Error('رفض المتصفح الطلب. ثبّت التطبيق على الشاشة الرئيسية لحماية أفضل، واحفظ نسخاً احتياطية.') }, 'تم التفعيل')}>طلب تخزين دائم</Button>}
        <p className="mt-2 text-[11px] text-slate-500">على iPhone: ثبّت التطبيق على الشاشة الرئيسية، فقد يحذف Safari بيانات المواقع غير المستخدمة بعد 7 أيام إذا بقي التطبيق كموقع عادي.</p>
      </Panel>
      <Panel title="التثبيت على الهاتف">
        <div className="space-y-2 text-xs leading-6 text-slate-300">
          <p><b className="text-white">iPhone (Safari):</b> زر المشاركة ⬆️ ← "إضافة إلى الشاشة الرئيسية" ← إضافة.</p>
          <p><b className="text-white">Android (Chrome):</b> القائمة ⋮ ← "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".</p>
          <p>بعد أول فتح يعمل التطبيق دون إنترنت بالكامل.</p>
        </div>
      </Panel>
      {!isDemo() && (
        <Panel title="الوضع التجريبي">
          <p className="mb-2 text-xs text-slate-400">استكشف التطبيق ببيانات وهمية في قاعدة بيانات منفصلة. بياناتك الحقيقية لا تتأثر.</p>
          <Button variant="ghost" className="w-full" onClick={() => { localStorage.setItem('hunter-mode', 'demo'); sessionStorage.clear(); location.reload() }}>فتح الوضع التجريبي</Button>
        </Panel>
      )}
      <Panel title="منطقة الخطر">
        <Button variant="danger" className="w-full" onClick={() => {
          if (!window.confirm('سيُحذف كل شيء من هذا الجهاز نهائياً. هل نزّلت نسخة احتياطية؟')) return
          if (window.prompt('اكتب DELETE للتأكيد') !== 'DELETE') return
          run(async () => { db.close(); await Dexie.delete(db.name); sessionStorage.clear(); location.reload() })
        }}>حذف كل البيانات</Button>
      </Panel>
      <p className="text-center text-[11px] text-slate-500">HUNTER SYSTEM v1.0 · Hussein Hamid · Local-first · بلا اشتراك ولا خوادم</p>
    </div>
  )
}
