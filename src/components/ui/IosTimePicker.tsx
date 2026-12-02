import { useEffect, useRef, useState } from 'react'
import { Clock } from 'lucide-react'

const HOURS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']
const PERIODS = ['AM', 'PM'] as const

function parse24(hhmm: string) {
  const [hStr = '10', mStr = '00'] = (hhmm || '10:00').split(':')
  const h24 = Number(hStr)
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM'
  const h12 = String(h24 % 12 || 12).padStart(2, '0')
  const mNum = Math.round(Number(mStr) / 5) * 5
  const min = String(mNum >= 60 ? 55 : mNum).padStart(2, '0')
  return { hour: h12, minute: min, period }
}

function to24(hour: string, minute: string, period: 'AM' | 'PM') {
  let h = Number(hour) % 12
  if (period === 'PM') h += 12
  return `${String(h).padStart(2, '0')}:${minute}`
}

function format12(hhmm: string) {
  const { hour, minute, period } = parse24(hhmm)
  return `${Number(hour)}:${minute} ${period}`
}

/** iOS-style 3-column wheel time picker outputting 24h "HH:mm" strings. */
export function IosTimePicker({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (val: string) => void
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const { hour, minute, period } = parse24(value)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const update = (nextH: string, nextM: string, nextP: 'AM' | 'PM') => {
    onChange(to24(nextH, nextM, nextP))
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label={label || 'Select time'}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-11 w-full cursor-pointer items-center justify-between rounded-xl border bg-white px-3.5 text-sm text-[#172033] outline-none transition ${
          open
            ? 'border-[#00BF63] ring-4 ring-[#E8F8F0]'
            : 'border-[#E7EAF0] hover:border-slate-300'
        }`}
      >
        <span className="flex items-center gap-2.5">
          <Clock size={15} className="text-[#667085]" />
          <span className="font-medium">{format12(value)}</span>
        </span>
        <span className="rounded-md bg-[#F2F2F7] px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
          {period}
        </span>
      </button>

      {open && (
        <div className="absolute left-0 top-13 z-40 w-64 rounded-3xl border border-black/[0.07] bg-white/95 p-3.5 shadow-[0_20px_48px_rgba(15,23,42,0.16)] backdrop-blur-xl">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {label || 'Select Time'}
            </span>
            <span className="text-xs font-semibold text-[#00A956]">{format12(value)}</span>
          </div>

          {/* 3-Column iOS Drum Wheel */}
          <div className="relative grid grid-cols-3 gap-1 rounded-2xl bg-[#F5F5F7] p-1.5">
            {/* Hours */}
            <div className="scroll-thin h-40 snap-y snap-mandatory overflow-y-auto px-0.5 py-1">
              {HOURS.map((h) => {
                const active = h === hour
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => update(h, minute, period)}
                    className={`flex h-8 w-full snap-center cursor-pointer items-center justify-center rounded-xl text-sm transition ${
                      active
                        ? 'bg-white font-bold text-[#172033] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {Number(h)}
                  </button>
                )
              })}
            </div>

            {/* Minutes */}
            <div className="scroll-thin h-40 snap-y snap-mandatory overflow-y-auto px-0.5 py-1">
              {MINUTES.map((m) => {
                const active = m === minute
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => update(hour, m, period)}
                    className={`flex h-8 w-full snap-center cursor-pointer items-center justify-center rounded-xl text-sm transition ${
                      active
                        ? 'bg-white font-bold text-[#172033] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {m}
                  </button>
                )
              })}
            </div>

            {/* AM / PM */}
            <div className="flex h-40 flex-col justify-center gap-1.5 px-0.5">
              {PERIODS.map((p) => {
                const active = p === period
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => update(hour, minute, p)}
                    className={`flex h-10 w-full cursor-pointer items-center justify-center rounded-xl text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-[#00A956] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {p}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer rounded-xl bg-[#00BF63] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#00A956]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
