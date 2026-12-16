import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'

const ITEMS = [
  { to: '/nutrition', icon: '🍽', label: 'التغذية', en: 'Nutrition' },
  { to: '/training', icon: '🏋', label: 'التدريب', en: 'Training' },
  { to: '/english', icon: '🇬🇧', label: 'الإنجليزية', en: 'English' },
  { to: '/library', icon: '📚', label: 'المكتبة', en: 'Library' },
  { to: '/skills', icon: '🛠', label: 'مهارة الأسبوع', en: 'Skills' },
  { to: '/notes', icon: '🧠', label: 'الملاحظات', en: 'Knowledge' },
  { to: '/bosses', icon: '⚔️', label: 'الزعماء', en: 'Boss Battles' },
  { to: '/rewards', icon: '🎁', label: 'المكافآت', en: 'Rewards' },
  { to: '/friends', icon: '🤝', label: 'الأصدقاء', en: 'Guild' },
  { to: '/settings', icon: '⚙️', label: 'الإعدادات والنسخ', en: 'System' },
]

export default function More() {
  return (
    <div>
      <PageHeader title="الأنظمة" en="MODULES" />
      <div className="grid grid-cols-2 gap-3">
        {ITEMS.map((i) => (
          <Link key={i.to} to={i.to} className="hud-panel anim-rise flex flex-col items-start gap-1 p-4">
            <span className="text-2xl">{i.icon}</span>
            <span className="font-bold text-white">{i.label}</span>
            <span className="hud-title text-[9px] text-slate-500">{i.en}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
