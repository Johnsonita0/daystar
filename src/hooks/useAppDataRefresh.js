import { useEffect, useState } from 'react'

export const APP_DATA_CHANGED_EVENT = 'daystar:data-changed'
export const FORCE_APP_REFRESH_EVENT = 'daystar:force-refresh'
let refreshTimer
let pendingTables = new Set()
let refreshAll = false

export function notifyAppDataChanged(detail) {
  if (detail?.table) pendingTables.add(detail.table)
  else refreshAll = true
  window.clearTimeout(refreshTimer)
  refreshTimer = window.setTimeout(() => {
    const tables = refreshAll ? null : [...pendingTables]
    refreshAll = false
    pendingTables = new Set()
    window.dispatchEvent(new CustomEvent(APP_DATA_CHANGED_EVENT, {
      detail: tables ? { tables } : undefined,
    }))
  }, 100)
}

export function forceAppDataRefresh() {
  window.dispatchEvent(new CustomEvent(FORCE_APP_REFRESH_EVENT))
  notifyAppDataChanged()
}

export default function useAppDataRefresh(tables = []) {
  const [revision, setRevision] = useState(0)
  const tablesKey = tables.join(',')

  useEffect(() => {
    const relevantTables = new Set(tablesKey ? tablesKey.split(',') : [])
    function refresh(event) {
      if (
        event.detail?.tables
        && relevantTables.size
        && !event.detail.tables.some((table) => relevantTables.has(table))
      ) return
      setRevision((value) => value + 1)
    }

    window.addEventListener(APP_DATA_CHANGED_EVENT, refresh)
    window.addEventListener(FORCE_APP_REFRESH_EVENT, refresh)
    return () => {
      window.removeEventListener(APP_DATA_CHANGED_EVENT, refresh)
      window.removeEventListener(FORCE_APP_REFRESH_EVENT, refresh)
    }
  }, [tablesKey])

  return revision
}
