import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeftRight, BellRing, Calendar, Clock, Copy, ExternalLink,
  Loader2, Pencil, Plus, Search, Trash2, UserCheck, UserPlus, Users,
} from 'lucide-react'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Field, Input, Select, Textarea } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { api } from '../lib/api'
import { subscribeRealtime } from '../lib/realtime'
import { fmtDate, today } from '../lib/utils'
import type { Student } from '../types/student'

type InterviewRecord = {
  id: string
  studentId: string
  trainerId: number | null
  trainerName: string
  slotId: number | null
  date: string
  time: string
  name: string
  phone: string
  companyName: string
  domain: string
  round: string
  feedback: string
  hrName?: string
  hrPhone?: string
  hrEmail?: string
  bookingStatus: 'Booked' | 'Rescheduled' | 'Cancelled' | 'Completed'
  roundPriority?: number
  hasTimeClash?: boolean
  clashPriorityRank?: number | null
}

type Trainer = {
  id: string
  _dbId: number
  name: string
  email: string
  phone: string
  specialization: string
  status: 'Active' | 'On Leave' | 'Inactive'
  assignedCandidates: number
  totalInterviews: number
}

type TrainerSlot = {
  id: number
  trainerId: number
  trainerName: string
  slotDate: string
  startTime: string
  endTime: string
  label: string
  slotDurationMins: number
  maxCapacity: number
  bookedCount: number
  availableCount: number
  isActive: boolean
}

type TrainerDash = {
  trainerId: number
  staffNo: string
  trainerName: string
  specialization: string
  status: string
  totalInterviews: number
  todaysInterviews: number
  upcomingInterviews: number
  availableSlots: number
  bookedSlots: number
  cancelledInterviews: number
}

type TabKey = 'register' | 'dashboard' | 'trainers' | 'slots'

export default function Interviews() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const filterStudentId = searchParams.get('studentId') || ''

  const [tab, setTab] = useState<TabKey>('register')
  const [rows, setRows] = useState<InterviewRecord[]>([])
  const [placementStudents, setPlacementStudents] = useState<Student[]>([])
  const [trainers, setTrainers] = useState<Trainer[]>([])
  const [slots, setSlots] = useState<TrainerSlot[]>([])
  const [dash, setDash] = useState<TrainerDash[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [q, setQ] = useState('')
  const [trainerFilter, setTrainerFilter] = useState('All Trainers')
  const [dateFilter, setDateFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')

  // Add/Edit Interview modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<InterviewRecord | null>(null)
  const [deleting, setDeleting] = useState<InterviewRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    studentId: '',
    date: today(),
    time: '10:00 AM',
    name: '',
    companyName: '',
    domain: '',
    round: 'Round 1',
    feedback: '',
  })

  // Reassign modal
  const [reassigning, setReassigning] = useState<InterviewRecord | null>(null)
  const [reassignTrainerId, setReassignTrainerId] = useState('')
  const [reassignSlotId, setReassignSlotId] = useState('')
  const [reassignBusy, setReassignBusy] = useState(false)

  // Trainer modal
  const [trainerModal, setTrainerModal] = useState(false)
  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null)
  const [trainerForm, setTrainerForm] = useState({ name: '', email: '', phone: '', specialization: '', status: 'Active' })

  // Assign candidate modal
  const [assignModal, setAssignModal] = useState(false)
  const [assignStudentId, setAssignStudentId] = useState('')
  const [assignTrainerId, setAssignTrainerId] = useState('')

  // Slot creation form
  const [slotForm, setSlotForm] = useState({
    trainerId: '',
    slotDate: today(),
    startTime: '10:00',
    endTime: '13:00',
    slotDurationMins: '30',
    maxCapacity: '1',
  })

  const load = async () => {
    setLoading(true)
    try {
      const qs = filterStudentId ? `?studentId=${encodeURIComponent(filterStudentId)}` : ''
      const [list, studs, trs, sls, dsh] = await Promise.all([
        api.get<InterviewRecord[]>(`/interviews${qs}`),
        api.get<Student[]>('/students?programType=PLACEMENT'),
        api.get<Trainer[]>('/interviews/trainers'),
        api.get<TrainerSlot[]>('/interviews/slots'),
        api.get<TrainerDash[]>('/interviews/dashboard'),
      ])
      setRows(list)
      setPlacementStudents(studs)
      setTrainers(trs)
      setSlots(sls)
      setDash(dsh)
      if (!slotForm.trainerId && trs.length > 0) {
        setSlotForm((f) => ({ ...f, trainerId: String(trs[0]._dbId) }))
      }
    } catch (err: any) {
      toast(err.message || 'Could not load interviews')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    return subscribeRealtime('interview_created', () => { load() })
  }, [filterStudentId])

  const openNew = () => {
    const preStudent = placementStudents.find((s) => s.id === filterStudentId) || placementStudents[0]
    setEditing(null)
    setForm({
      studentId: preStudent?.id || '',
      date: today(),
      time: '10:00 AM',
      name: preStudent?.name || '',
      companyName: '',
      domain: preStudent?.placementRole || '',
      round: 'Round 1',
      feedback: '',
    })
    setModalOpen(true)
  }

  const openEdit = (r: InterviewRecord) => {
    setEditing(r)
    setForm({
      studentId: r.studentId,
      date: r.date,
      time: r.time,
      name: r.name,
      companyName: r.companyName,
      domain: r.domain,
      round: r.round,
      feedback: r.feedback,
    })
    setModalOpen(true)
  }

  const handleStudentPick = (studentId: string) => {
    const s = placementStudents.find((x) => x.id === studentId)
    setForm((f) => ({
      ...f,
      studentId,
      name: s?.name || f.name,
      domain: s?.placementRole || f.domain,
    }))
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/interviews/${encodeURIComponent(editing.id)}`, form)
        toast('Interview record updated')
      } else {
        await api.post('/interviews', form)
        toast('Interview record added')
      }
      setModalOpen(false)
      await load()
    } catch (err: any) {
      toast(err.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!deleting) return
    try {
      await api.del(`/interviews/${encodeURIComponent(deleting.id)}`)
      toast('Interview deleted')
      setDeleting(null)
      await load()
    } catch (err: any) {
      toast(err.message || 'Delete failed')
    }
  }

  const openReassign = (r: InterviewRecord) => {
    setReassigning(r)
    const firstActive = trainers.find((t) => t.status === 'Active' && t._dbId !== r.trainerId) || trainers[0]
    setReassignTrainerId(firstActive ? String(firstActive._dbId) : '')
    setReassignSlotId('')
  }

  const submitReassign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reassigning || !reassignTrainerId) return
    setReassignBusy(true)
    try {
      await api.put(`/interviews/${encodeURIComponent(reassigning.id)}/reassign`, {
        trainerId: Number(reassignTrainerId),
        slotId: reassignSlotId ? Number(reassignSlotId) : undefined,
      })
      toast('Trainer reassigned & notifications sent')
      setReassigning(null)
      await load()
    } catch (err: any) {
      toast(err.message || 'Reassignment failed')
    } finally {
      setReassignBusy(false)
    }
  }

  const updateBookingStatus = async (r: InterviewRecord, bookingStatus: string) => {
    try {
      await api.put(`/interviews/${encodeURIComponent(r.id)}/status`, { bookingStatus })
      toast(`Interview marked as ${bookingStatus}`)
      await load()
    } catch (err: any) {
      toast(err.message || 'Status update failed')
    }
  }

  const saveTrainer = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingTrainer) {
        await api.put(`/interviews/trainers/${encodeURIComponent(editingTrainer.id)}`, trainerForm)
        toast('Trainer updated')
      } else {
        await api.post('/interviews/trainers', trainerForm)
        toast('Trainer added')
      }
      setTrainerModal(false)
      await load()
    } catch (err: any) {
      toast(err.message || 'Could not save trainer')
    }
  }

  const toggleTrainerStatus = async (t: Trainer) => {
    const nextStatus = t.status === 'Active' ? 'Inactive' : 'Active'
    try {
      await api.put(`/interviews/trainers/${encodeURIComponent(t.id)}`, { status: nextStatus })
      toast(`Trainer ${t.name} is now ${nextStatus}`)
      await load()
    } catch (err: any) {
      toast(err.message || 'Could not update trainer status')
    }
  }

  const saveCandidateAssignment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignStudentId || !assignTrainerId) return
    try {
      await api.post('/interviews/assign-candidate', {
        studentId: assignStudentId,
        trainerId: Number(assignTrainerId),
      })
      toast('Candidate assigned to trainer')
      setAssignModal(false)
      await load()
    } catch (err: any) {
      toast(err.message || 'Could not assign trainer')
    }
  }

  const createSlots = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await api.post<{ createdCount: number }>('/interviews/slots', {
        trainerId: Number(slotForm.trainerId),
        slotDate: slotForm.slotDate,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
        slotDurationMins: Number(slotForm.slotDurationMins),
        maxCapacity: Number(slotForm.maxCapacity),
      })
      toast(`Created ${res.createdCount} trainer slot(s)`)
      await load()
    } catch (err: any) {
      toast(err.message || 'Could not create slots')
    }
  }

  const toggleSlot = async (sl: TrainerSlot) => {
    try {
      await api.put(`/interviews/slots/${sl.id}`, { isActive: !sl.isActive })
      toast(`Slot ${sl.isActive ? 'deactivated' : 'activated'}`)
      await load()
    } catch (err: any) {
      toast(err.message || 'Could not update slot')
    }
  }

  const deleteSlot = async (sl: TrainerSlot) => {
    try {
      await api.del(`/interviews/slots/${sl.id}`)
      toast('Slot removed')
      await load()
    } catch (err: any) {
      toast(err.message || 'Could not remove slot')
    }
  }

  const runReminders = async () => {
    try {
      const res = await api.post<{ checked: number; sent: number }>('/interviews/reminders/run', {})
      toast(`Checked ${res.checked} upcoming interview(s), sent ${res.sent} reminder(s)`)
    } catch (err: any) {
      toast(err.message || 'Could not run reminders')
    }
  }

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return rows.filter((r) => {
      if (term) {
        const hit = [r.name, r.companyName, r.domain, r.round, r.trainerName, r.hrName].some((v) =>
          v?.toLowerCase().includes(term),
        )
        if (!hit) return false
      }
      if (trainerFilter !== 'All Trainers' && r.trainerName !== trainerFilter) return false
      if (dateFilter && r.date !== dateFilter) return false
      if (statusFilter !== 'All Status' && (r.bookingStatus || 'Booked') !== statusFilter) return false
      return true
    })
  }, [rows, q, trainerFilter, dateFilter, statusFilter])

  const reassignSlots = slots.filter(
    (sl) => sl.trainerId === Number(reassignTrainerId) && sl.isActive && sl.availableCount > 0,
  )

  return (
    <>
      <PageHeader
        title="Interview Management"
        subtitle="Multi-trainer interview schedules, slot availability & candidate register"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {filterStudentId && (
              <Button variant="secondary" onClick={() => setSearchParams({})}>Show All Candidates</Button>
            )}
            <Button
              variant="secondary"
              icon={<Copy size={15} />}
              onClick={() => {
                navigator.clipboard?.writeText(`${window.location.origin}/interview-form`)
                toast('Public interview form link copied')
              }}
            >
              Copy /interview-form link
            </Button>
            <a href="/interview-form" target="_blank" rel="noreferrer">
              <Button variant="secondary" icon={<ExternalLink size={15} />}>Public Form</Button>
            </a>
            <Button icon={<Plus size={16} />} onClick={openNew}>Add Interview</Button>
          </div>
        }
      />

      {/* Section Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { key: 'register', label: 'Interview Register', icon: Calendar },
          { key: 'dashboard', label: 'Trainer-wise Dashboard', icon: Users },
          { key: 'trainers', label: 'Trainer Management', icon: UserCheck },
          { key: 'slots', label: 'Slot Availability', icon: Clock },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as TabKey)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
              tab === key
                ? 'border-[#00BF63] bg-[#00BF63] text-white shadow-xs'
                : 'border-[#E7EAF0] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: INTERVIEW REGISTER */}
      {tab === 'register' && (
        <Card>
          <div className="flex flex-col gap-3 border-b border-[#E7EAF0] p-4 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search candidate, trainer, company, domain…"
                className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-50"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:shrink-0 lg:items-center">
              <div className="lg:w-44">
                <Select
                  options={['All Trainers', ...trainers.map((t) => t.name)]}
                  value={trainerFilter}
                  onChange={(e) => setTrainerFilter(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="lg:w-40">
                <Input
                  type="date"
                  aria-label="Filter by interview date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="lg:w-36">
                <Select
                  options={['All Status', 'Booked', 'Rescheduled', 'Cancelled', 'Completed']}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16 text-slate-400"><Loader2 className="animate-spin" size={20} /></div>
          ) : (
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E7EAF0] bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">S.No</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Date</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Time</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Candidate Name</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Assigned Trainer</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Company_Name</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Domain</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Round</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">HR Details</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Status</th>
                    <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r, idx) => (
                    <tr key={r.id} className={r.hasTimeClash ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-slate-50/70'}>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-600">{idx + 1}</td>
                      <td className="whitespace-nowrap px-4 py-3">{fmtDate(r.date)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{r.time}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{r.name}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#00A956]">{r.trainerName || '—'}</td>
                      <td className="whitespace-nowrap px-4 py-3">{r.companyName}</td>
                      <td className="whitespace-nowrap px-4 py-3">{r.domain}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span>{r.round}</span>
                          {r.hasTimeClash && (
                            <span
                              className={`inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                r.clashPriorityRank === 1
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {r.clashPriorityRank === 1
                                ? 'Priority #1 (Same-Time)'
                                : `Priority #${r.clashPriorityRank} · Reassign`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {r.hrName || r.hrPhone || r.hrEmail ? (
                          <div>
                            <p className="font-medium text-slate-800">{r.hrName || '—'}</p>
                            <p className="text-slate-500">{[r.hrPhone, r.hrEmail].filter(Boolean).join(' · ') || '—'}</p>
                          </div>
                        ) : '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge tone={r.bookingStatus === 'Cancelled' ? 'rose' : r.bookingStatus === 'Rescheduled' ? 'amber' : 'green'}>
                          {r.bookingStatus || 'Booked'}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button size="sm" variant="ghost" title="Reassign Trainer" onClick={() => openReassign(r)}>
                          <ArrowLeftRight size={14} />
                        </Button>
                        {r.bookingStatus !== 'Cancelled' && (
                          <Button size="sm" variant="ghost" title="Cancel Booking" className="text-amber-600" onClick={() => updateBookingStatus(r, 'Cancelled')}>
                            Cancel
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => openEdit(r)}><Pencil size={15} /></Button>
                        <Button size="sm" variant="ghost" aria-label="Delete" className="text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(r)}><Trash2 size={15} /></Button>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={11} className="p-10 text-center text-sm text-slate-400">No interview records found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* TAB 2: TRAINER-WISE DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="secondary" icon={<BellRing size={15} />} onClick={runReminders}>
              Send 24-Hour Reminders Now
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dash.map((d) => (
              <Card key={d.trainerId} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#172033]">{d.trainerName}</h3>
                    <p className="text-xs text-[#00A956]">{d.staffNo} · {d.specialization}</p>
                  </div>
                  <Badge tone={d.status === 'Active' ? 'green' : 'rose'}>{d.status}</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2.5 text-center text-xs">
                  <div className="rounded-xl bg-[#F8FAFC] p-2.5">
                    <p className="text-lg font-bold text-[#172033]">{d.totalInterviews}</p>
                    <p className="text-slate-500">Total</p>
                  </div>
                  <div className="rounded-xl bg-[#E8F8F0] p-2.5">
                    <p className="text-lg font-bold text-[#00A956]">{d.todaysInterviews}</p>
                    <p className="text-slate-500">Today</p>
                  </div>
                  <div className="rounded-xl bg-indigo-50 p-2.5">
                    <p className="text-lg font-bold text-indigo-600">{d.upcomingInterviews}</p>
                    <p className="text-slate-500">Upcoming</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] p-2.5">
                    <p className="text-lg font-bold text-emerald-600">{d.availableSlots}</p>
                    <p className="text-slate-500">Open Slots</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] p-2.5">
                    <p className="text-lg font-bold text-slate-700">{d.bookedSlots}</p>
                    <p className="text-slate-500">Booked</p>
                  </div>
                  <div className="rounded-xl bg-rose-50 p-2.5">
                    <p className="text-lg font-bold text-rose-600">{d.cancelledInterviews}</p>
                    <p className="text-slate-500">Cancelled</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TRAINER MANAGEMENT */}
      {tab === 'trainers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              icon={<UserPlus size={15} />}
              onClick={() => {
                setAssignStudentId(placementStudents[0]?.id || '')
                setAssignTrainerId(trainers[0] ? String(trainers[0]._dbId) : '')
                setAssignModal(true)
              }}
            >
              Assign Candidate to Trainer
            </Button>
            <Button
              icon={<Plus size={15} />}
              onClick={() => {
                setEditingTrainer(null)
                setTrainerForm({ name: '', email: '', phone: '', specialization: '', status: 'Active' })
                setTrainerModal(true)
              }}
            >
              Add Trainer
            </Button>
          </div>
          <Card>
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E7EAF0] bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Trainer ID</th>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Mobile</th>
                    <th className="px-4 py-3 font-medium">Specialization</th>
                    <th className="px-4 py-3 font-medium">Assigned</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trainers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{t.id}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{t.name}</td>
                      <td className="px-4 py-3 text-slate-600">{t.email}</td>
                      <td className="px-4 py-3 text-slate-600">{t.phone}</td>
                      <td className="px-4 py-3">{t.specialization}</td>
                      <td className="px-4 py-3 text-xs">{t.assignedCandidates} candidates · {t.totalInterviews} interviews</td>
                      <td className="px-4 py-3"><Badge tone={t.status === 'Active' ? 'green' : 'rose'}>{t.status}</Badge></td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setTrainerFilter(t.name)
                            setTab('register')
                          }}
                        >
                          Schedule
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingTrainer(t)
                            setTrainerForm({
                              name: t.name,
                              email: t.email,
                              phone: t.phone,
                              specialization: t.specialization,
                              status: t.status,
                            })
                            setTrainerModal(true)
                          }}
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleTrainerStatus(t)}>
                          {t.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 4: SLOT AVAILABILITY */}
      {tab === 'slots' && (
        <div className="space-y-5">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-[#172033]">Create Trainer Availability Slots</h3>
            <form onSubmit={createSlots} className="grid gap-3 sm:grid-cols-6">
              <Field label="Trainer *">
                <select
                  required
                  value={slotForm.trainerId}
                  onChange={(e) => setSlotForm({ ...slotForm, trainerId: e.target.value })}
                  className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-white px-3 text-sm outline-none focus:border-[#00BF63]"
                >
                  <option value="">Select trainer</option>
                  {trainers.filter((t) => t.status === 'Active').map((t) => (
                    <option key={t._dbId} value={t._dbId}>{t.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Date *">
                <Input type="date" required value={slotForm.slotDate} onChange={(e) => setSlotForm({ ...slotForm, slotDate: e.target.value })} />
              </Field>
              <Field label="Start Time *">
                <Input type="time" required value={slotForm.startTime} onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })} />
              </Field>
              <Field label="End Time *">
                <Input type="time" required value={slotForm.endTime} onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })} />
              </Field>
              <Field label="Duration (mins)">
                <Select options={['15', '30', '45', '60']} value={slotForm.slotDurationMins} onChange={(e) => setSlotForm({ ...slotForm, slotDurationMins: e.target.value })} />
              </Field>
              <Field label="Max Capacity">
                <div className="flex gap-2">
                  <Input type="number" min={1} max={50} required value={slotForm.maxCapacity} onChange={(e) => setSlotForm({ ...slotForm, maxCapacity: e.target.value })} />
                  <Button type="submit">Add</Button>
                </div>
              </Field>
            </form>
          </Card>

          <Card>
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E7EAF0] bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Trainer</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Time Slot</th>
                    <th className="px-4 py-3 font-medium">Booked / Capacity</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {slots.map((sl) => (
                    <tr key={sl.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-800">{sl.trainerName}</td>
                      <td className="px-4 py-3">{fmtDate(sl.slotDate)}</td>
                      <td className="px-4 py-3 font-medium text-[#00A956]">{sl.label}</td>
                      <td className="px-4 py-3">{sl.bookedCount} / {sl.maxCapacity} ({sl.availableCount} left)</td>
                      <td className="px-4 py-3"><Badge tone={sl.isActive ? 'green' : 'rose'}>{sl.isActive ? 'Active' : 'Inactive'}</Badge></td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button size="sm" variant="ghost" onClick={() => toggleSlot(sl)}>
                          {sl.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => deleteSlot(sl)}>
                          <Trash2 size={14} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {slots.length === 0 && (
                    <tr><td colSpan={6} className="p-8 text-center text-sm text-slate-400">No trainer slots configured yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* MODALS */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Interview Record' : 'Add Interview Record'} wide>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          {!editing && placementStudents.length > 0 && (
            <div className="sm:col-span-2">
              <Field label="Placement Student">
                <Select
                  options={placementStudents.map((s) => `${s.id} · ${s.name}`)}
                  placeholder="Select placement candidate (optional)"
                  value={form.studentId ? (() => { const s = placementStudents.find((x) => x.id === form.studentId); return s ? `${s.id} · ${s.name}` : '' })() : ''}
                  onChange={(e) => handleStudentPick(e.target.value ? e.target.value.split(' · ')[0] : '')}
                />
              </Field>
            </div>
          )}
          <Field label="Date *"><Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Time *"><Input required placeholder="e.g. 10:30 AM" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
          <Field label="Name *"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Company_Name *"><Input required placeholder="Enter company name manually" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></Field>
          <Field label="Domain *"><Input required placeholder="e.g. Java / QA / Cloud" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} /></Field>
          <Field label="Round *">
            <Select
              options={['Round 1', 'Round 2', 'Round 3', 'Round 4', 'Round 5', 'Client Round']}
              value={form.round}
              onChange={(e) => setForm({ ...form, round: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Feedback"><Textarea value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add Interview'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!reassigning} onClose={() => setReassigning(null)} title={`Reassign Trainer — ${reassigning?.name}`}>
        {reassigning && (
          <form onSubmit={submitReassign} className="space-y-4">
            <Field label="New Trainer *">
              <select
                required
                value={reassignTrainerId}
                onChange={(e) => { setReassignTrainerId(e.target.value); setReassignSlotId('') }}
                className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-white px-3 text-sm outline-none focus:border-[#00BF63]"
              >
                <option value="">Select trainer</option>
                {trainers.filter((t) => t.status === 'Active').map((t) => (
                  <option key={t._dbId} value={t._dbId}>{t.name} ({t.specialization})</option>
                ))}
              </select>
            </Field>
            <Field label="Target Trainer Slot (Optional)">
              <select
                value={reassignSlotId}
                onChange={(e) => setReassignSlotId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-white px-3 text-sm outline-none focus:border-[#00BF63]"
              >
                <option value="">Keep current date &amp; time</option>
                {reassignSlots.map((sl) => (
                  <option key={sl.id} value={sl.id}>
                    {fmtDate(sl.slotDate)} · {sl.label} ({sl.availableCount} left)
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setReassigning(null)}>Cancel</Button>
              <Button type="submit" disabled={reassignBusy}>{reassignBusy ? 'Reassigning…' : 'Confirm Reassign'}</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={trainerModal} onClose={() => setTrainerModal(false)} title={editingTrainer ? `Edit Trainer — ${editingTrainer.name}` : 'Add Trainer'}>
        <form onSubmit={saveTrainer} className="space-y-4">
          <Field label="Trainer Name *"><Input required value={trainerForm.name} onChange={(e) => setTrainerForm({ ...trainerForm, name: e.target.value })} /></Field>
          <Field label="Email *"><Input type="email" required value={trainerForm.email} onChange={(e) => setTrainerForm({ ...trainerForm, email: e.target.value })} /></Field>
          <Field label="Mobile Number *"><Input required value={trainerForm.phone} onChange={(e) => setTrainerForm({ ...trainerForm, phone: e.target.value })} /></Field>
          <Field label="Specialization / Domain"><Input placeholder="e.g. Java / Gen AI / QA" value={trainerForm.specialization} onChange={(e) => setTrainerForm({ ...trainerForm, specialization: e.target.value })} /></Field>
          <Field label="Status"><Select options={['Active', 'Inactive']} value={trainerForm.status} onChange={(e) => setTrainerForm({ ...trainerForm, status: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setTrainerModal(false)}>Cancel</Button>
            <Button type="submit">Save Trainer</Button>
          </div>
        </form>
      </Modal>

      <Modal open={assignModal} onClose={() => setAssignModal(false)} title="Assign Candidate to Trainer">
        <form onSubmit={saveCandidateAssignment} className="space-y-4">
          <Field label="Placement Candidate *">
            <select
              required
              value={assignStudentId}
              onChange={(e) => setAssignStudentId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-white px-3 text-sm outline-none focus:border-[#00BF63]"
            >
              <option value="">Select candidate</option>
              {placementStudents.map((s) => (
                <option key={s.id} value={s.id}>{s.id} · {s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Assigned Trainer *">
            <select
              required
              value={assignTrainerId}
              onChange={(e) => setAssignTrainerId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-white px-3 text-sm outline-none focus:border-[#00BF63]"
            >
              <option value="">Select trainer</option>
              {trainers.filter((t) => t.status === 'Active').map((t) => (
                <option key={t._dbId} value={t._dbId}>{t.name} ({t.specialization})</option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAssignModal(false)}>Cancel</Button>
            <Button type="submit">Assign Trainer</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete Interview Record">
        <p className="text-sm text-slate-600">Delete interview record for <b>{deleting?.name}</b> at <b>{deleting?.companyName}</b>?</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="danger" onClick={remove}>Delete</Button>
        </div>
      </Modal>
    </>
  )
}
