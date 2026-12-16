import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from './components/ui'
import Layout from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import BootScreen from './components/BootScreen'
import { useProfile } from './lib/hooks'
import { isDemo } from './lib/db'
import { refresh, seedDemo } from './services/boot'
import { requestPersistence } from './services/backup'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Quests from './pages/Quests'
import Status from './pages/Status'
import Nutrition from './pages/Nutrition'
import Training from './pages/Training'
import English from './pages/English'
import Library from './pages/Library'
import Skills from './pages/Skills'
import Notes from './pages/Notes'
import Bosses from './pages/Bosses'
import Rewards from './pages/Rewards'
import Reports from './pages/Reports'
import Friends from './pages/Friends'
import Settings from './pages/Settings'
import More from './pages/More'

function Root() {
  const profile = useProfile()
  const [booted, setBooted] = useState(() => sessionStorage.getItem('booted') === '1')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    ;(async () => {
      if (isDemo()) await seedDemo()
      await refresh(true)
      requestPersistence()
      setReady(true)
    })()
    const onVisible = () => document.visibilityState === 'visible' && refresh(true)
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  if (profile === undefined || !ready) return <div className="min-h-screen" />
  if (!profile?.onboarded) return <Onboarding />
  if (!booted)
    return (
      <BootScreen
        onDone={() => {
          sessionStorage.setItem('booted', '1')
          setBooted(true)
        }}
      />
    )
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="quests" element={<Quests />} />
        <Route path="status" element={<Status />} />
        <Route path="nutrition" element={<Nutrition />} />
        <Route path="training" element={<Training />} />
        <Route path="english" element={<English />} />
        <Route path="library" element={<Library />} />
        <Route path="skills" element={<Skills />} />
        <Route path="notes" element={<Notes />} />
        <Route path="bosses" element={<Bosses />} />
        <Route path="rewards" element={<Rewards />} />
        <Route path="reports" element={<Reports />} />
        <Route path="friends" element={<Friends />} />
        <Route path="settings" element={<Settings />} />
        <Route path="more" element={<More />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <HashRouter>
          <Root />
        </HashRouter>
      </ToastProvider>
    </ErrorBoundary>
  )
}
