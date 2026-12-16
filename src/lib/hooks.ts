import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { today } from './dates'
import { computeStats } from '../services/stats'
import { targets } from '../engine/nutrition'

export const useProfile = () => useLiveQuery(() => db.profile.get('me').then((p) => p ?? null), [])
export const useStats = () => useLiveQuery(() => computeStats(), [])

/** Current date key; re-renders after midnight and when the app returns to the foreground. */
export function useToday() {
  const [t, setT] = useState(today())
  useEffect(() => {
    const tick = () => setT(today())
    const id = setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return t
}

export function useTargets() {
  const p = useProfile()
  return p ? targets(p) : undefined
}
