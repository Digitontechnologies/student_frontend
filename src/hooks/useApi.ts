import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { subscribeRealtime } from '../lib/realtime'

const REALTIME_EVENTS: Record<string, string[]> = {
  '/enquiries': ['enquiry_created', 'enquiry_updated'],
  '/students': ['student_created'],
  '/fees': ['fee_updated'],
}

/** Generic hook to fetch a list from the API and manage CRUD state. */
export function useApi<T extends { id: string }>(path: string) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const pathRef = useRef(path)
  pathRef.current = path

  const fetchData = useCallback(async () => {
    if (!pathRef.current) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const rows = await api.get<T[]>(pathRef.current)
      setData(rows)
    } catch (err: any) {
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // Real-time auto-refresh via SSE (+ 20s visible-tab fallback for enquiries)
  useEffect(() => {
    const events = REALTIME_EVENTS[path]
    if (!events) return
    const silentRefetch = () => {
      api.get<T[]>(pathRef.current).then(setData).catch(() => {})
    }
    const unsubs = events.map((evt) => subscribeRealtime(evt, silentRefetch))
    let poll: number | null = null
    if (path === '/enquiries') {
      poll = window.setInterval(() => {
        if (document.visibilityState === 'visible') silentRefetch()
      }, 20000)
    }
    return () => {
      unsubs.forEach((u) => u())
      if (poll) window.clearInterval(poll)
    }
  }, [path])

  const create = useCallback(async (body: Partial<T>): Promise<T> => {
    const result = await api.post<T>(pathRef.current, body)
    await fetchData()
    return result
  }, [fetchData])

  const update = useCallback(async (id: string, body: Partial<T>): Promise<void> => {
    await api.put(`${pathRef.current}/${encodeURIComponent(id)}`, body)
    await fetchData()
  }, [fetchData])

  const remove = useCallback(async (id: string): Promise<void> => {
    await api.del(`${pathRef.current}/${encodeURIComponent(id)}`)
    await fetchData()
  }, [fetchData])

  return { data, loading, error, refetch: fetchData, create, update, remove }
}
