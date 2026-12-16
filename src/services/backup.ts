import { db, setSetting, TABLES, type TableName } from '../lib/db'
import { now } from '../lib/dates'

export interface BackupFile {
  app: 'hunter-system'
  schema: 1
  exportedAt: string
  data: Partial<Record<TableName, unknown[]>>
}

export async function exportAll(): Promise<BackupFile> {
  const data: BackupFile['data'] = {}
  for (const t of TABLES) data[t] = await db.table(t).toArray()
  return { app: 'hunter-system', schema: 1, exportedAt: now().toISOString(), data }
}

export async function downloadBackup() {
  const file = await exportAll()
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `hunter-backup-${file.exportedAt.slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  await setSetting('lastBackup', file.exportedAt)
  return file
}

export function validateBackup(raw: unknown): BackupFile {
  const f = raw as BackupFile
  if (!f || typeof f !== 'object' || f.app !== 'hunter-system') throw new Error('هذا ليس ملف نسخة احتياطية من HUNTER SYSTEM')
  if (f.schema !== 1) throw new Error(`إصدار الملف (${String(f.schema)}) غير مدعوم`)
  if (!f.data || typeof f.data !== 'object') throw new Error('الملف تالف: لا توجد بيانات')
  for (const [k, v] of Object.entries(f.data)) {
    if (!(TABLES as readonly string[]).includes(k)) throw new Error(`جدول غير معروف: ${k}`)
    if (!Array.isArray(v)) throw new Error(`الجدول ${k} تالف`)
  }
  const profile = f.data.profile as { id?: string }[] | undefined
  if (profile && profile.length && profile[0].id !== 'me') throw new Error('الملف تالف: الملف الشخصي غير صالح')
  return f
}

/**
 * Replaces all data with the backup, atomically: if anything fails nothing changes.
 * Callers must confirm with the user first (it overwrites current data).
 */
export async function importBackup(raw: unknown) {
  const f = validateBackup(raw)
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) await db.table(t).clear()
    for (const t of TABLES) {
      const rows = f.data[t]
      if (rows?.length) await db.table(t).bulkAdd(rows)
    }
  })
  return Object.fromEntries(TABLES.map((t) => [t, f.data[t]?.length ?? 0]))
}

/** Ask the browser not to evict our storage (important on iOS). */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) return await navigator.storage.persist()
  } catch {
    /* unsupported */
  }
  return false
}
