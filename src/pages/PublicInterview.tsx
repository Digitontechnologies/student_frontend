import { useEffect, useState } from 'react'
import {
  AlertCircle, Building2, Calendar, CheckCircle2, Clock, Code2,
  Layers, Loader2, Mail, PartyPopper, Phone, User, UserCheck, X,
} from 'lucide-react'
import { Avatar } from '../components/ui/Avatar'
import { fmtDate, today } from '../lib/utils'
import { IosTimePicker } from '../components/ui/IosTimePicker'

function toMinutes24(hhmm: string) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/)
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

function parseRangeMinutes(rangeStr: string) {
  const parts = String(rangeStr || '').split(/\s*-\s*/)
  if (parts.length !== 2) return null
  const parseOne = (t: string) => {
    const m12 = t.trim().toUpperCase().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/)
    if (m12) {
      let h = Number(m12[1]) % 12
      if (m12[3] === 'PM') h += 12
      return h * 60 + Number(m12[2])
    }
    return toMinutes24(t.trim())
  }
  const start = parseOne(parts[0])
  const end = parseOne(parts[1])
  if (start === null || end === null || end <= start) return null
  return { start, end }
}

const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api'

type AssignedTrainer = {
  id: number
  staffNo: string
  name: string
  specialization: string
}

type AvailableSlot = {
  id: number
  slotDate: string
  startTime: string
  endTime: string
  label: string
  availableCount: number
}

type BookedInterviewInfo = {
  id: string
  candidateName: string
  companyName: string
  domain: string
  round: string
  time: string
}

type DefaultTiming = {
  label: string
  isBooked: boolean
}

export default function PublicInterview() {
  const [form, setForm] = useState({
    phone: '',
    name: '',
    date: today(),
    slotId: '' as string | number,
    fromTime: '10:00',
    toTime: '11:00',
    time: '',
    companyName: '',
    domain: '',
    round: 'Round 1',
    hrName: '',
    hrPhone: '',
    hrEmail: '',
  })
  const [lookupBusy, setLookupBusy] = useState(false)
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'found' | 'not_found'>('idle')
  const [isPlaced, setIsPlaced] = useState(false)
  const [candidatePhoto, setCandidatePhoto] = useState('')
  const [placedPopupOpen, setPlacedPopupOpen] = useState(false)
  const [assignedTrainer, setAssignedTrainer] = useState<AssignedTrainer | null>(null)
  const [bookedInterviews, setBookedInterviews] = useState<BookedInterviewInfo[]>([])
  const [configuredSlots, setConfiguredSlots] = useState<AvailableSlot[]>([])
  const [dayScheduleBusy, setDayScheduleBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successInfo, setSuccessInfo] = useState<{ id: string; time: string; date: string; trainerName: string } | null>(null)

  useEffect(() => {
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setLookupStatus('idle')
      setIsPlaced(false)
      setCandidatePhoto('')
      setPlacedPopupOpen(false)
      setAssignedTrainer(null)
      setBookedInterviews([])
      setConfiguredSlots([])
      setForm((p) => ({ ...p, slotId: '', time: '' }))
      return
    }
    let active = true
    const timer = window.setTimeout(async () => {
      setLookupBusy(true)
      try {
        const res = await fetch(`${API_BASE}/public/candidate-lookup?phone=${encodeURIComponent(digits)}`)
        const data = await res.json().catch(() => ({}))
        if (!active) return
        if (data.found) {
          setLookupStatus('found')
          const placed = Boolean(data.isPlaced)
          setIsPlaced(placed)
          setCandidatePhoto(data.photo || '')
          setPlacedPopupOpen(placed)
          setAssignedTrainer(data.assignedTrainer || null)
          setForm((prev) => ({
            ...prev,
            name: data.name || prev.name,
            domain: prev.domain || data.domain || '',
            slotId: '',
            time: '',
          }))
        } else {
          setLookupStatus('not_found')
          setIsPlaced(false)
          setCandidatePhoto('')
          setPlacedPopupOpen(false)
          setAssignedTrainer(null)
          setBookedInterviews([])
          setConfiguredSlots([])
        }
      } catch {
        if (active) setLookupStatus('idle')
      } finally {
        if (active) setLookupBusy(false)
      }
    }, 300)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [form.phone])

  useEffect(() => {
    if (!assignedTrainer?.id || !form.date) {
      setBookedInterviews([])
      setConfiguredSlots([])
      return
    }
    let active = true
    setDayScheduleBusy(true)
    fetch(`${API_BASE}/public/trainer-day-schedule?trainerId=${encodeURIComponent(assignedTrainer.id)}&date=${encodeURIComponent(form.date)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return
        setBookedInterviews(Array.isArray(data.bookedInterviews) ? data.bookedInterviews : [])
        setConfiguredSlots(Array.isArray(data.configuredSlots) ? data.configuredSlots : [])
      })
      .catch(() => {
        if (!active) return
        setBookedInterviews([])
        setConfiguredSlots([])
      })
      .finally(() => {
        if (active) setDayScheduleBusy(false)
      })
    return () => { active = false }
  }, [assignedTrainer?.id, form.date])

  const timeValidationError = (() => {
    if (!assignedTrainer || configuredSlots.length > 0) return ''
    const sMin = toMinutes24(form.fromTime)
    const eMin = toMinutes24(form.toTime)
    if (sMin === null || eMin === null) return 'Please enter From Time and To Time.'
    if (eMin <= sMin) return 'To Time must be after From Time.'
    return ''
  })()

  const overlapNotice = (() => {
    if (!assignedTrainer || configuredSlots.length > 0 || timeValidationError) return ''
    const sMin = toMinutes24(form.fromTime)
    const eMin = toMinutes24(form.toTime)
    if (sMin === null || eMin === null) return ''
    for (const b of bookedInterviews) {
      const r = parseRangeMinutes(b.time)
      if (r && sMin < r.end && eMin > r.start) {
        return `Note: ${b.candidateName} already has an interview at ${b.time} (${b.round}). You can still submit — Admin will prioritize by Round and reassign a trainer if needed.`
      }
    }
    return ''
  })()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const digits = form.phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (!assignedTrainer) {
      setError('No trainer is assigned to your profile. Please contact the institute.')
      return
    }
    if (isPlaced) {
      setError('Your placement status is already marked as Placed, so you cannot book another interview slot.')
      return
    }
    if (!form.date) {
      setError('Please select an interview date.')
      return
    }
    if (configuredSlots.length > 0 && !form.slotId) {
      setError('Please select an available time slot from your assigned trainer.')
      return
    }
    if (configuredSlots.length === 0 && timeValidationError) {
      setError(timeValidationError)
      return
    }
    if (!form.name.trim() || !form.companyName.trim() || !form.domain.trim() || !form.round.trim() || !form.hrName.trim() || !form.hrPhone.trim() || !form.hrEmail.trim()) {
      setError('Please fill in all required fields.')
      return
    }
    if (form.hrPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit HR mobile number.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.hrEmail.trim())) {
      setError('Please enter a valid HR email address.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${API_BASE}/public/interviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          slotId: form.slotId ? Number(form.slotId) : undefined,
          date: form.date,
          fromTime: configuredSlots.length === 0 ? form.fromTime : undefined,
          toTime: configuredSlots.length === 0 ? form.toTime : undefined,
          time: form.slotId ? form.time : undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Could not submit interview details')
      setSuccessInfo({
        id: data.id || 'Submitted',
        time: data.time || '',
        date: data.date || '',
        trainerName: data.trainerName || assignedTrainer.name,
      })
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const profileReady = lookupStatus === 'found' && Boolean(assignedTrainer) && !isPlaced
  const canBook =
    profileReady &&
    Boolean(form.date) &&
    (configuredSlots.length > 0 ? Boolean(form.slotId) : !timeValidationError)

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F8FC] text-[#172033]">
      <header className="sticky top-0 z-20 border-b border-[#E7EAF0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[900px] items-center justify-between px-4 sm:px-6">
          <img src="/digiton-logo.png" alt="Digiton Technologies" className="h-8 w-auto object-contain sm:h-9" />
          <span className="inline-flex items-center rounded-full border border-[#00BF63]/20 bg-[#E8F8F0] px-3 py-1 text-xs font-semibold text-[#00A956]">
            Candidate Interview Portal
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-[780px] px-4 py-8 sm:px-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-3xl">
            Interview Slot &amp; Update Form
          </h1>
          <p className="mt-2 text-sm text-[#667085]">
            Enter your registered mobile number to load your assigned trainer and available interview slots.
          </p>
        </div>

        {successInfo ? (
          <div className="mt-8 rounded-2xl border border-[#E7EAF0] bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F8F0] text-[#00A956]">
              <CheckCircle2 size={30} />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#172033]">Interview Slot Confirmed!</h2>
            <p className="mt-2 text-sm text-[#667085]">
              Reference ID: <span className="font-semibold text-[#00A956]">{successInfo.id}</span> · Trainer:{' '}
              <span className="font-semibold text-[#172033]">{successInfo.trainerName}</span>
            </p>
            <p className="mt-1 text-sm text-[#667085]">
              Date: <span className="font-semibold text-[#172033]">{fmtDate(successInfo.date)}</span> · Slot:{' '}
              <span className="font-semibold text-[#172033]">{successInfo.time}</span>
            </p>
            <button
              type="button"
              onClick={() => {
                setSuccessInfo(null)
                setLookupStatus('idle')
                setIsPlaced(false)
                setAssignedTrainer(null)
                setBookedInterviews([])
                setConfiguredSlots([])
                setForm({
                  phone: '',
                  name: '',
                  date: today(),
                  slotId: '',
                  fromTime: '10:00',
                  toTime: '11:00',
                  time: '',
                  companyName: '',
                  domain: '',
                  round: 'Round 1',
                  hrName: '',
                  hrPhone: '',
                  hrEmail: '',
                })
              }}
              className="mt-6 inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#00BF63] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#00A956]"
            >
              Book Another Slot
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5 rounded-2xl border border-[#E7EAF0] bg-white p-6 shadow-xs sm:p-8">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-[#172033]">
                  <span>Mobile Number <span className="text-rose-500">*</span></span>
                  {lookupBusy && <span className="inline-flex items-center gap-1 text-[11px] font-normal text-slate-400"><Loader2 size={11} className="animate-spin" /> Checking…</span>}
                  {!lookupBusy && lookupStatus === 'found' && <span className="text-[11px] font-semibold text-[#00A956]">Profile loaded</span>}
                  {!lookupBusy && lookupStatus === 'not_found' && <span className="text-[11px] font-normal text-rose-500">Profile not found</span>}
                </span>
                <div className="relative">
                  <Phone size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="tel"
                    required
                    placeholder="Enter 10-digit mobile number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Candidate Name <span className="text-rose-500">*</span></span>
                <div className="relative">
                  <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="text"
                    required
                    readOnly
                    placeholder="Auto-loads from mobile number"
                    value={form.name}
                    className="h-11 w-full cursor-default rounded-xl border border-[#E7EAF0] bg-slate-50 pl-10 pr-3.5 text-sm text-slate-700 outline-none"
                  />
                </div>
              </label>

              {/* Assigned Trainer (Read-only) */}
              <div className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Assigned Trainer</span>
                {lookupStatus === 'idle' ? (
                  <div className="rounded-xl border border-dashed border-[#E7EAF0] bg-[#F8FAFC] px-4 py-3 text-xs text-slate-500">
                    Enter your registered 10-digit mobile number above to load your assigned trainer and available interview slots.
                  </div>
                ) : isPlaced ? (
                  <div className="flex items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
                    <div className="flex items-center gap-2.5">
                      <PartyPopper size={16} className="shrink-0 text-emerald-600" />
                      <span>
                        <b>Congratulations!</b> You are already Placed. Slot booking is closed — contact the institute for help.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPlacedPopupOpen(true)}
                      className="shrink-0 cursor-pointer rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      View
                    </button>
                  </div>
                ) : assignedTrainer ? (
                  <div className="flex items-center justify-between rounded-xl border border-[#00BF63]/30 bg-[#E8F8F0] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#00A956] shadow-xs">
                        <UserCheck size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#172033]">{assignedTrainer.name}</p>
                        <p className="text-xs text-[#00A956]">
                          {assignedTrainer.staffNo}{assignedTrainer.specialization ? ` · ${assignedTrainer.specialization}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#00A956]">
                      Assigned
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                    <span>
                      No trainer is currently assigned to your profile. Please contact the institute to assign a trainer before booking an interview slot.
                    </span>
                  </div>
                )}
              </div>

              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Round <span className="text-rose-500">*</span></span>
                <div className="relative">
                  <Layers size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <select
                    required
                    disabled={!profileReady}
                    value={form.round}
                    onChange={(e) => setForm({ ...form, round: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="Round 1">Round 1</option>
                    <option value="Round 2">Round 2</option>
                    <option value="Round 3">Round 3</option>
                    <option value="Round 4">Round 4</option>
                    <option value="Round 5">Round 5</option>
                    <option value="Client Round">Client Round</option>
                  </select>
                </div>
              </label>

              {/* Interview Date & Assigned Trainer's Day Schedule */}
              {profileReady && assignedTrainer && (
                <>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-xs font-semibold text-[#172033]">
                      Interview Date <span className="text-rose-500">*</span>
                    </span>
                    <div className="relative">
                      <Calendar size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                      <input
                        type="date"
                        required
                        min={today()}
                        value={form.date}
                        onChange={(e) => setForm({ ...form, date: e.target.value, slotId: '', time: '' })}
                        className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                      />
                    </div>
                  </label>

                  {bookedInterviews.length > 0 && (
                    <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                      <p className="text-xs font-bold text-amber-900">
                        Already Scheduled Interviews on {fmtDate(form.date)} ({assignedTrainer.name})
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {bookedInterviews.map((b) => (
                          <div
                            key={b.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/80 bg-white px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2 font-semibold text-[#172033]">
                              <Clock size={13} className="text-amber-600" />
                              <span>{b.time}</span>
                              <span className="text-slate-400">·</span>
                              <span>{b.candidateName}</span>
                            </div>
                            <div className="text-slate-600">
                              {b.companyName} · {b.domain} · {b.round}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <span className="mb-2 flex items-center justify-between text-xs font-semibold text-[#172033]">
                      <span>
                        Select Available Time Slot on {fmtDate(form.date)} ({assignedTrainer.name}) <span className="text-rose-500">*</span>
                      </span>
                      {dayScheduleBusy && <Loader2 size={13} className="animate-spin text-slate-400" />}
                    </span>

                    {configuredSlots.length > 0 ? (
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {configuredSlots.map((sl) => {
                          const isFull = sl.availableCount <= 0
                          const selected = Number(form.slotId) === sl.id
                          return (
                            <button
                              key={sl.id}
                              type="button"
                              disabled={isFull}
                              onClick={() => setForm({ ...form, slotId: sl.id, time: sl.label })}
                              className={`rounded-xl border p-3 text-left transition ${
                                isFull
                                  ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60'
                                  : selected
                                  ? 'cursor-pointer border-[#00BF63] bg-[#E8F8F0] ring-2 ring-[#00BF63]/20'
                                  : 'cursor-pointer border-[#E7EAF0] bg-white hover:border-[#00BF63]/50'
                              }`}
                            >
                              <div className="flex items-center justify-between text-xs font-semibold text-[#172033]">
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock size={13} className={isFull ? 'text-slate-400' : 'text-[#00A956]'} />
                                  {sl.label}
                                </span>
                                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${isFull ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                                  {isFull ? 'Booked' : `${sl.availableCount} left`}
                                </span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <span className="mb-1.5 block text-xs font-semibold text-[#172033]">
                              From Time <span className="text-rose-500">*</span>
                            </span>
                            <IosTimePicker
                              value={form.fromTime}
                              onChange={(val) => setForm({ ...form, slotId: '', fromTime: val })}
                            />
                          </div>
                          <div>
                            <span className="mb-1.5 block text-xs font-semibold text-[#172033]">
                              To Time <span className="text-rose-500">*</span>
                            </span>
                            <IosTimePicker
                              value={form.toTime}
                              onChange={(val) => setForm({ ...form, slotId: '', toTime: val })}
                            />
                          </div>
                        </div>
                        {timeValidationError && (
                          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                            <AlertCircle size={14} className="mt-0.5 shrink-0" />
                            <span>{timeValidationError}</span>
                          </div>
                        )}
                        {!timeValidationError && overlapNotice && (
                          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                            <AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                            <span>{overlapNotice}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Company Name <span className="text-rose-500">*</span></span>
                <div className="relative">
                  <Building2 size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="text"
                    required
                    disabled={!profileReady}
                    placeholder="Enter company name manually"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Domain <span className="text-rose-500">*</span></span>
                <div className="relative">
                  <Code2 size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                  <input
                    type="text"
                    required
                    disabled={!profileReady}
                    placeholder="e.g. Java / QA / Gen AI"
                    value={form.domain}
                    onChange={(e) => setForm({ ...form, domain: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                  />
                </div>
              </label>

              <div className="sm:col-span-2 border-t border-[#E7EAF0] pt-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">HR Details</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-[#172033]">HR Name <span className="text-rose-500">*</span></span>
                    <div className="relative">
                      <UserCheck size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                      <input
                        type="text"
                        required
                        disabled={!profileReady}
                        placeholder="HR contact name"
                        value={form.hrName}
                        onChange={(e) => setForm({ ...form, hrName: e.target.value })}
                        className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-[#172033]">HR Mobile Number <span className="text-rose-500">*</span></span>
                    <div className="relative">
                      <Phone size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                      <input
                        type="tel"
                        required
                        disabled={!profileReady}
                        placeholder="HR mobile number"
                        value={form.hrPhone}
                        onChange={(e) => setForm({ ...form, hrPhone: e.target.value })}
                        className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-[#172033]">HR Email ID <span className="text-rose-500">*</span></span>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                      <input
                        type="email"
                        required
                        disabled={!profileReady}
                        placeholder="hr@company.com"
                        value={form.hrEmail}
                        onChange={(e) => setForm({ ...form, hrEmail: e.target.value })}
                        className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0] disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
                      />
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting || !canBook}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#00BF63] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#00A956] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {submitting ? 'Booking…' : 'Book Interview Slot'}
              </button>
            </div>
          </form>
        )}
      </div>

      {placedPopupOpen && isPlaced && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-slate-900/55 p-4 backdrop-blur-xs"
          onClick={() => setPlacedPopupOpen(false)}
        >
          <style>{`
            @keyframes placedPopIn {
              0% { opacity: 0; transform: scale(0.8) translateY(16px); }
              70% { opacity: 1; transform: scale(1.03) translateY(-2px); }
              100% { opacity: 1; transform: scale(1) translateY(0); }
            }
            @keyframes ribbonFall {
              0% { transform: translateY(-12vh) rotate(0deg) scale(0.9); opacity: 0; }
              12% { opacity: 1; }
              100% { transform: translateY(105vh) rotate(540deg) scale(1); opacity: 0; }
            }
            @keyframes bubbleFloat {
              0% { transform: translateY(20vh) scale(0.6); opacity: 0; }
              20% { opacity: 0.7; }
              100% { transform: translateY(-95vh) scale(1.25); opacity: 0; }
            }
          `}</style>

          {/* Animated floating bubbles */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            {[
              { left: '8%', size: 22, delay: '0s', dur: '4.2s', color: 'bg-emerald-300/40' },
              { left: '18%', size: 14, delay: '0.4s', dur: '3.6s', color: 'bg-amber-300/45' },
              { left: '28%', size: 28, delay: '0.2s', dur: '4.8s', color: 'bg-sky-300/35' },
              { left: '42%', size: 16, delay: '0.7s', dur: '3.9s', color: 'bg-pink-300/40' },
              { left: '58%', size: 24, delay: '0.1s', dur: '4.5s', color: 'bg-emerald-400/35' },
              { left: '72%', size: 18, delay: '0.5s', dur: '3.8s', color: 'bg-violet-300/40' },
              { left: '84%', size: 26, delay: '0.3s', dur: '4.6s', color: 'bg-amber-300/40' },
              { left: '92%', size: 15, delay: '0.6s', dur: '3.7s', color: 'bg-teal-300/45' },
            ].map((b, i) => (
              <span
                key={`b-${i}`}
                className={`absolute bottom-0 rounded-full border border-white/40 ${b.color}`}
                style={{
                  left: b.left,
                  width: `${b.size}px`,
                  height: `${b.size}px`,
                  animation: `bubbleFloat ${b.dur} ease-in ${b.delay} infinite`,
                }}
              />
            ))}

            {/* Animated falling ribbons */}
            {[
              { left: '10%', delay: '0s', dur: '3.1s', color: 'bg-[#00BF63]', w: 8, h: 20 },
              { left: '17%', delay: '0.3s', dur: '3.4s', color: 'bg-amber-400', w: 6, h: 16 },
              { left: '24%', delay: '0.1s', dur: '2.9s', color: 'bg-pink-500', w: 7, h: 18 },
              { left: '33%', delay: '0.5s', dur: '3.3s', color: 'bg-sky-500', w: 8, h: 22 },
              { left: '41%', delay: '0.2s', dur: '3.0s', color: 'bg-violet-500', w: 6, h: 16 },
              { left: '49%', delay: '0.4s', dur: '3.5s', color: 'bg-[#00BF63]', w: 9, h: 22 },
              { left: '57%', delay: '0.15s', dur: '2.8s', color: 'bg-amber-400', w: 7, h: 18 },
              { left: '65%', delay: '0.6s', dur: '3.2s', color: 'bg-rose-500', w: 8, h: 20 },
              { left: '74%', delay: '0.25s', dur: '3.1s', color: 'bg-sky-500', w: 6, h: 16 },
              { left: '82%', delay: '0.45s', dur: '3.4s', color: 'bg-violet-500', w: 8, h: 20 },
              { left: '90%', delay: '0.1s', dur: '3.0s', color: 'bg-[#00BF63]', w: 7, h: 18 },
            ].map((r, i) => (
              <span
                key={`r-${i}`}
                className={`absolute top-0 rounded-sm ${r.color}`}
                style={{
                  left: r.left,
                  width: `${r.w}px`,
                  height: `${r.h}px`,
                  animation: `ribbonFall ${r.dur} linear ${r.delay} infinite`,
                }}
              />
            ))}
          </div>

          <div
            className="relative w-full max-w-sm rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-2xl"
            style={{ animation: 'placedPopIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPlacedPopupOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-3 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X size={16} />
            </button>

            <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <PartyPopper size={14} className="animate-bounce" /> Congratulations!
            </div>

            <div className="mx-auto flex justify-center">
              <div className="rounded-full p-1 ring-4 ring-emerald-200/80">
                <Avatar name={form.name || 'Candidate'} size={84} src={candidatePhoto || undefined} />
              </div>
            </div>

            <h2 className="mt-3 text-lg font-bold text-[#172033]">
              {form.name || 'Candidate'}
            </h2>
            <p className="mt-2 text-sm text-[#667085]">
              You are already <span className="font-semibold text-emerald-700">Placed</span>! New slot booking is closed. Contact the institute for any assistance.
            </p>

            <button
              type="button"
              onClick={() => setPlacedPopupOpen(false)}
              className="mt-5 w-full cursor-pointer rounded-xl bg-[#00BF63] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#00A956]"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
