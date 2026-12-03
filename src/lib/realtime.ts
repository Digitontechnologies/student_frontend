import { getToken } from './api'

const API =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api'

type Listener = (payload: any) => void
const listeners = new Map<string, Set<Listener>>()
let source: EventSource | null = null
let activeToken: string | null = null
let reconnectTimer: number | null = null

function ensureConnection() {
  const token = getToken()
  if (!token) {
    closeRealtime()
    return
  }
  if (source && activeToken === token && source.readyState !== EventSource.CLOSED) return

  closeRealtime()
  activeToken = token
  const url = `${API}/notifications/stream?token=${encodeURIComponent(token)}`
  const es = new EventSource(url)
  source = es

  const events = [
    'enquiry_created',
    'enquiry_updated',
    'student_created',
    'fee_updated',
    'interview_created',
    'staff_application_created',
    'notification_created',
    'notification_read',
    'notification_deleted',
  ]
  for (const evt of events) {
    es.addEventListener(evt, (e: MessageEvent) => {
      let data: any = {}
      try { data = JSON.parse(e.data) } catch { /* empty */ }
      const set = listeners.get(evt)
      if (set) set.forEach((fn) => fn(data))
    })
  }

  es.onerror = () => {
    es.close()
    if (source === es) source = null
    if (reconnectTimer) window.clearTimeout(reconnectTimer)
    reconnectTimer = window.setTimeout(() => {
      if (listeners.size > 0 && getToken()) ensureConnection()
    }, 5000)
  }
}

export function closeRealtime() {
  if (reconnectTimer) {
    window.clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (source) {
    source.close()
    source = null
  }
  activeToken = null
}

/** Subscribes to a named backend SSE event. Returns an unsubscribe function. */
export function subscribeRealtime(eventName: string, fn: Listener): () => void {
  let set = listeners.get(eventName)
  if (!set) {
    set = new Set()
    listeners.set(eventName, set)
  }
  set.add(fn)
  ensureConnection()

  return () => {
    set?.delete(fn)
    if (set?.size === 0) listeners.delete(eventName)
    if (listeners.size === 0) closeRealtime()
  }
}
