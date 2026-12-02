import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Briefcase, Camera, CheckCircle2, CreditCard, Download, Eye, FileSpreadsheet, IndianRupee, Loader2, Pencil, Plus, Trash2, UserX, Wallet } from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { Field, Input, Select } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { StatCard } from '../components/ui/StatCard'
import { DataTable, type Column } from '../components/ui/DataTable'
import { DateRangeFilter, matchesDateRange, type DatePreset } from '../components/ui/DateRangeFilter'
import { useToast } from '../components/ui/Toast'
import { PaymentForm } from '../components/students/PaymentForm'
import { useStudents } from '../hooks/useStudents'
import { calcNet, calcPaid, calcPending, fileToAvatar } from '../lib/students'
import { api } from '../lib/api'
import { fmtDate, money, today } from '../lib/utils'
import type { StudentRow } from '../types/student'

export default function PlacementStudents() {
  const toast = useToast()
  const navigate = useNavigate()
  const { students, loading, refetch, updateStudent, deleteStudent, addPayment } = useStudents('PLACEMENT')

  const [adding, setAdding] = useState(false)
  const [addBusy, setAddBusy] = useState(false)
  const [addError, setAddError] = useState('')
  const [addPhotoError, setAddPhotoError] = useState('')
  const addPhotoRef = useRef<HTMLInputElement>(null)
  const [addForm, setAddForm] = useState({
    name: '',
    phone: '',
    email: '',
    gender: 'Male',
    address: '',
    qualification: '',
    experienceYears: '',
    companyName: '',
    placementTargetRole: '',
    placementStatus: 'In Progress',
    assignedTrainerId: '',
    admissionDate: today(),
    totalFees: '',
    discount: '0',
    initialPayment: '0',
    paymentMethod: 'UPI',
    referenceNo: '',
    adminNotes: '',
    photo: '',
  })

  const [editing, setEditing] = useState<StudentRow | null>(null)
  const [paying, setPaying] = useState<StudentRow | null>(null)
  const [deleting, setDeleting] = useState<StudentRow | null>(null)

  const [editRole, setEditRole] = useState('')
  const [editPlacementStatus, setEditPlacementStatus] = useState('Active')
  const [editTrainerId, setEditTrainerId] = useState('')
  const [trainers, setTrainers] = useState<{ _dbId: number; name: string; specialization?: string; status?: string }[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get<{ _dbId: number; name: string; specialization?: string; status?: string }[]>('/interviews/trainers').then(setTrainers).catch(() => {})
  }, [])
  const [datePreset, setDatePreset] = useState<DatePreset>('All Dates')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const rows: StudentRow[] = useMemo(
    () =>
      students
        .filter((s) => s.purpose === 'PLACEMENT')
        .filter((s) => matchesDateRange(s.admissionDate, datePreset, dateFrom, dateTo))
        .map((s) => ({ ...s, netFees: calcNet(s), paid: calcPaid(s), pending: calcPending(s) })),
    [students, datePreset, dateFrom, dateTo],
  )

  const openEdit = (r: StudentRow) => {
    setEditing(r)
    setEditRole(r.placementRole || r.course || '')
    setEditPlacementStatus(r.placementStatus || 'Active')
    setEditTrainerId(r.assignedTrainerId ? String(r.assignedTrainerId) : '')
  }

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setSaving(true)
    const selectedTrainer = trainers.find((t) => String(t._dbId) === editTrainerId)
    try {
      await updateStudent(editing.id, {
        ...editing,
        placementRole: editRole.trim(),
        placementStatus: editPlacementStatus,
        assignedTrainerId: editTrainerId ? Number(editTrainerId) : null,
        assignedTrainer: selectedTrainer ? selectedTrainer.name : '',
      })
      toast('Placement student updated')
      setEditing(null)
    } catch (err: any) {
      toast(err.message || 'Could not update placement student')
    } finally {
      setSaving(false)
    }
  }

  const columns: Column<StudentRow>[] = [
    {
      key: 'name',
      header: 'Candidate',
      render: (r) => (
        <button onClick={() => navigate(`/placement-students/${r.id}`)} className="flex items-center gap-3 text-left cursor-pointer">
          <Avatar name={r.name} src={r.photo} />
          <span className="font-medium text-slate-800 hover:text-brand-700">{r.name}</span>
        </button>
      ),
    },
    { key: 'placementRole', header: 'Target Job Role', render: (r) => r.placementRole || r.course || '—' },
    {
      key: 'assignedTrainer',
      header: 'Assigned Trainer',
      render: (r) => (
        <span className={r.assignedTrainer ? 'font-medium text-[#00A956]' : 'text-slate-400'}>
          {r.assignedTrainer || 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'experienceYears',
      header: 'Experience',
      render: (r) => (
        <span className="text-xs font-medium text-slate-600">
          {r.experienceYears ? `${r.experienceYears} exp` : 'Fresher'}
        </span>
      ),
    },
    { key: 'admissionDate', header: 'Joining Date', render: (r) => fmtDate(r.admissionDate) },
    { key: 'netFees', header: 'Total Fee', render: (r) => money(r.netFees) },
    { key: 'paid', header: 'Received', render: (r) => <span className="text-emerald-600">{money(r.paid)}</span> },
    { key: 'pending', header: 'Remaining', render: (r) => <span className={r.pending > 0 ? 'font-medium text-rose-600' : 'text-slate-500'}>{money(r.pending)}</span> },
    {
      key: 'paymentStatus',
      header: 'Payment',
      render: (r) => <Badge>{r.pending === 0 ? 'Paid' : r.paid > 0 ? 'Partially Paid' : 'Pending'}</Badge>,
    },
    {
      key: 'placementStatus',
      header: 'Placement',
      render: (r) => <Badge tone={r.placementStatus === 'Placed' ? 'green' : r.placementStatus === 'Not Placed' ? 'red' : 'blue'}>{r.placementStatus || 'Active'}</Badge>,
    },
  ]

  if (loading) {
    return (
      <>
        <PageHeader title="Placement Students" subtitle="Manage placement candidates, fees and interview progress" />
        <div className="flex items-center justify-center gap-3 py-24 text-slate-400">
          <Loader2 className="animate-spin" size={20} /> Loading placement students…
        </div>
      </>
    )
  }

  const totalPlacementFees = rows.reduce((a, r) => a + r.netFees, 0)
  const amountCollected = rows.reduce((a, r) => a + r.paid, 0)
  const pendingFees = rows.reduce((a, r) => a + r.pending, 0)
  const placedCount = rows.filter((r) => r.placementStatus === 'Placed').length
  const notPlacedCount = rows.filter((r) => r.placementStatus === 'Not Placed').length

  const exportCsv = () => {
    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csvRows = [
      ['ID', 'Candidate', 'Phone', 'Email', 'Target Job Role', 'Assigned Trainer', 'Joining Date', 'Total Fee', 'Amount Collected', 'Pending Fees', 'Placement Status'],
      ...rows.map((r) => [
        r.id,
        r.name,
        r.phone,
        r.email,
        r.placementTargetRole || r.placementRole || '',
        r.assignedTrainer || 'Unassigned',
        r.admissionDate,
        String(r.netFees),
        String(r.paid),
        String(r.pending),
        r.placementStatus || 'In Progress',
      ]),
    ]
    const blob = new Blob([csvRows.map((row) => row.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `placement-students-report-${today()}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const openAdd = () => {
    setAddForm({
      name: '',
      phone: '',
      email: '',
      gender: 'Male',
      address: '',
      qualification: '',
      experienceYears: '',
      companyName: '',
      placementTargetRole: '',
      placementStatus: 'In Progress',
      assignedTrainerId: '',
      admissionDate: today(),
      totalFees: '',
      discount: '0',
      initialPayment: '0',
      paymentMethod: 'UPI',
      referenceNo: '',
      adminNotes: '',
      photo: '',
    })
    setAddPhotoError('')
    setAddError('')
    setAddBusy(false)
    setAdding(true)
  }

  const onAddPhoto = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setAddPhotoError('Please choose an image file')
      return
    }
    try {
      const dataUrl = await fileToAvatar(f)
      setAddForm((p) => ({ ...p, photo: dataUrl }))
      setAddPhotoError('')
    } catch {
      setAddPhotoError('Could not process image')
    }
  }

  const submitAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddError('')
    const totalFees = Number(addForm.totalFees)
    const discount = Math.max(0, Number(addForm.discount || 0))
    const finalFee = Math.max(0, totalFees - discount)
    const initialPayment = Math.max(0, Number(addForm.initialPayment || 0))

    if (!addForm.name.trim() || !addForm.phone.trim() || !addForm.email.trim() || !addForm.placementTargetRole.trim()) {
      setAddError('Name, mobile, email, and Target Job Role are required.')
      return
    }
    if (!Number.isFinite(totalFees) || totalFees <= 0) {
      setAddError('Total placement fee must be greater than 0.')
      return
    }
    if (initialPayment > finalFee) {
      setAddError(`Initial payment cannot exceed final fee (${money(finalFee)}).`)
      return
    }

    setAddBusy(true)
    const selectedTrainer = trainers.find((t) => String(t._dbId) === addForm.assignedTrainerId)
    try {
      const res = await api.post<{ id: string }>('/students', {
        ...addForm,
        name: addForm.name.trim(),
        phone: addForm.phone.trim(),
        email: addForm.email.trim(),
        placementTargetRole: addForm.placementTargetRole.trim(),
        placementRole: addForm.placementTargetRole.trim(),
        assignedTrainerId: addForm.assignedTrainerId ? Number(addForm.assignedTrainerId) : undefined,
        assignedTrainer: selectedTrainer?.name || undefined,
        purpose: 'PLACEMENT',
        programType: 'PLACEMENT',
        status: 'Active',
        totalFees,
        discount,
        initialPayment,
      })
      toast(`Placement student ${addForm.name.trim()} (${res.id}) added`)
      setAdding(false)
      refetch()
    } catch (err: any) {
      setAddError(err.message || 'Could not add placement student')
    } finally {
      setAddBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Placement Students"
        subtitle="Manage placement candidates, fees and interview progress"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" icon={<Download size={16} />} onClick={exportCsv}>
              Export CSV
            </Button>
            <Button icon={<Plus size={16} />} onClick={openAdd}>
              Add Placement Student
            </Button>
          </div>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Students" value={rows.length} icon={Briefcase} tone="green" />
        <StatCard label="Total Fees" value={money(totalPlacementFees)} icon={IndianRupee} tone="green" />
        <StatCard label="Amount Collected" value={money(amountCollected)} icon={CheckCircle2} tone="green" />
        <StatCard label="Pending Fees" value={money(pendingFees)} icon={Wallet} tone="rose" />
        <StatCard label="Placed Students" value={placedCount} icon={CheckCircle2} tone="purple" />
        <StatCard label="Not Placed Students" value={notPlacedCount} icon={UserX} tone="amber" />
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        searchKeys={['name', 'id', 'phone', 'email', 'placementRole']}
        filters={[
          { key: 'placementStatus', label: 'Placement Status', options: ['In Progress', 'Placed', 'Not Placed', 'Hold', 'Return'] },
        ]}
        toolbar={
          <DateRangeFilter
            preset={datePreset}
            from={dateFrom}
            to={dateTo}
            onPresetChange={setDatePreset}
            onFromChange={setDateFrom}
            onToChange={setDateTo}
          />
        }
        actions={(r) => (
          <>
            <Button size="sm" variant="ghost" title="Interviews" onClick={() => navigate(`/interviews?studentId=${r.id}`)}>
              <FileSpreadsheet size={15} />
            </Button>
            {r.pending > 0 && (
              <Button size="sm" variant="ghost" title="Collect payment" onClick={() => setPaying(r)}>
                <CreditCard size={15} />
              </Button>
            )}
            <Button size="sm" variant="ghost" aria-label="View profile" onClick={() => navigate(`/placement-students/${r.id}`)}><Eye size={15} /></Button>
            <Button size="sm" variant="ghost" aria-label="Edit" onClick={() => openEdit(r)}><Pencil size={15} /></Button>
            <Button size="sm" variant="ghost" aria-label="Delete" className="text-rose-600 hover:bg-rose-50" onClick={() => setDeleting(r)}><Trash2 size={15} /></Button>
          </>
        )}
      />

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Update Placement Status — ${editing?.name}`}>
        {editing && (
          <form onSubmit={saveEdit} className="space-y-4">
            <Field label="Placement Requirement / Target Job Role *">
              <Input required value={editRole} onChange={(e) => setEditRole(e.target.value)} />
            </Field>
            <Field label="Placement Status *">
              <Select options={['In Progress', 'Placed', 'Not Placed', 'Hold', 'Return']} value={editPlacementStatus} onChange={(e) => setEditPlacementStatus(e.target.value)} />
            </Field>
            <Field label="Assigned Trainer">
              <select
                className="w-full rounded-lg border border-[#E7EAF0] bg-white px-3 py-2 text-sm text-[#172033] outline-none focus:border-[#00C853] focus:ring-2 focus:ring-[#00C853]/20"
                value={editTrainerId}
                onChange={(e) => setEditTrainerId(e.target.value)}
              >
                <option value="">-- Unassigned --</option>
                {trainers
                  .filter((t) => t.status !== 'Inactive' || String(t._dbId) === editTrainerId)
                  .map((t) => (
                    <option key={t._dbId} value={String(t._dbId)}>
                      {t.name}{t.specialization ? ` (${t.specialization})` : ''}
                    </option>
                  ))}
              </select>
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={!!paying} onClose={() => setPaying(null)} title={`Record Payment — ${paying?.name}`}>
        {paying && (
          <PaymentForm
            pending={paying.pending}
            onCancel={() => setPaying(null)}
            onSubmit={async (p) => {
              try {
                await addPayment(paying.id, p)
                toast(`Payment of ${money(p.amount)} recorded`)
                setPaying(null)
              } catch (err: any) {
                toast(err.message || 'Could not record payment')
              }
            }}
          />
        )}
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete placement student">
        <p className="text-sm text-slate-600">
          Delete <b>{deleting?.name}</b> ({deleting?.id})? Their payment and interview history will be removed.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => { deleteStudent(deleting!.id); toast('Student deleted'); setDeleting(null) }}>Delete</Button>
        </div>
      </Modal>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add Placement Student" wide>
        <form onSubmit={submitAdd} className="space-y-4">
          {addError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {addError}
            </div>
          )}
          <div className="flex items-center gap-4">
            <Avatar name={addForm.name || 'New Candidate'} size={64} src={addForm.photo || undefined} />
            <div>
              <input ref={addPhotoRef} type="file" accept="image/*" hidden onChange={(e) => onAddPhoto(e.target.files?.[0])} />
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="secondary" icon={<Camera size={14} />} onClick={() => addPhotoRef.current?.click()}>
                  Upload photo
                </Button>
                {addForm.photo && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => setAddForm((p) => ({ ...p, photo: '' }))}>
                    Remove
                  </Button>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-400">{addPhotoError || 'Optional. Initials are shown when no photo is set.'}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full Name *">
              <Input required placeholder="Candidate full name" value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} />
            </Field>
            <Field label="Mobile Number *">
              <Input required type="tel" placeholder="10-digit mobile" value={addForm.phone} onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })} />
            </Field>
            <Field label="Email *">
              <Input required type="email" placeholder="candidate@example.com" value={addForm.email} onChange={(e) => setAddForm({ ...addForm, email: e.target.value })} />
            </Field>
            <Field label="Gender">
              <Select options={['Male', 'Female', 'Other']} value={addForm.gender} onChange={(e) => setAddForm({ ...addForm, gender: e.target.value })} />
            </Field>
            <Field label="Qualification">
              <Input placeholder="e.g. B.E / B.Tech / MCA" value={addForm.qualification} onChange={(e) => setAddForm({ ...addForm, qualification: e.target.value })} />
            </Field>
            <Field label="Experience">
              <Input placeholder="e.g. Fresher or 2 years" value={addForm.experienceYears} onChange={(e) => setAddForm({ ...addForm, experienceYears: e.target.value })} />
            </Field>
            <Field label="Current Company (Optional)">
              <Input placeholder="Current employer if working" value={addForm.companyName} onChange={(e) => setAddForm({ ...addForm, companyName: e.target.value })} />
            </Field>
            <Field label="Joining Date *">
              <Input required type="date" value={addForm.admissionDate} onChange={(e) => setAddForm({ ...addForm, admissionDate: e.target.value })} />
            </Field>
            <Field label="Target Job Role *">
              <Input required placeholder="e.g. Gen AI / Java Developer" value={addForm.placementTargetRole} onChange={(e) => setAddForm({ ...addForm, placementTargetRole: e.target.value })} />
            </Field>
            <Field label="Placement Status">
              <Select options={['In Progress', 'Placed', 'Not Placed', 'Hold', 'Return']} value={addForm.placementStatus} onChange={(e) => setAddForm({ ...addForm, placementStatus: e.target.value })} />
            </Field>
            <Field label="Assigned Trainer">
              <select
                className="w-full rounded-lg border border-[#E7EAF0] bg-white px-3 py-2 text-sm text-[#172033] outline-none focus:border-[#00C853] focus:ring-2 focus:ring-[#00C853]/20"
                value={addForm.assignedTrainerId}
                onChange={(e) => setAddForm({ ...addForm, assignedTrainerId: e.target.value })}
              >
                <option value="">-- Unassigned --</option>
                {trainers
                  .filter((t) => t.status !== 'Inactive')
                  .map((t) => (
                    <option key={t._dbId} value={String(t._dbId)}>
                      {t.name}{t.specialization ? ` (${t.specialization})` : ''}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Total Placement Fee (₹) *">
              <Input required type="number" min={1} placeholder="e.g. 50000" value={addForm.totalFees} onChange={(e) => setAddForm({ ...addForm, totalFees: e.target.value })} />
            </Field>
            <Field label="Discount (₹)">
              <Input type="number" min={0} value={addForm.discount} onChange={(e) => setAddForm({ ...addForm, discount: e.target.value })} />
            </Field>
            <Field label="Initial Amount Received (₹)">
              <Input type="number" min={0} value={addForm.initialPayment} onChange={(e) => setAddForm({ ...addForm, initialPayment: e.target.value })} />
            </Field>
            <Field label="Payment Mode">
              <Select options={['UPI', 'Cash', 'Bank Transfer', 'Card']} value={addForm.paymentMethod} onChange={(e) => setAddForm({ ...addForm, paymentMethod: e.target.value })} />
            </Field>
            <Field label="Transaction Reference ID">
              <Input placeholder="UPI / Bank Ref ID (optional)" value={addForm.referenceNo} onChange={(e) => setAddForm({ ...addForm, referenceNo: e.target.value })} />
            </Field>
            <Field label="Admin Notes">
              <Input placeholder="Optional fee or candidate notes" value={addForm.adminNotes} onChange={(e) => setAddForm({ ...addForm, adminNotes: e.target.value })} />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E7EAF0] bg-[#F6F8FC] p-3 text-xs">
            <div>
              <p className="text-[#667085]">Final Fee</p>
              <p className="mt-0.5 text-sm font-bold text-[#172033]">
                {money(Math.max(0, Number(addForm.totalFees || 0) - Number(addForm.discount || 0)))}
              </p>
            </div>
            <div>
              <p className="text-[#667085]">Amount Paid</p>
              <p className="mt-0.5 text-sm font-bold text-[#00A956]">{money(Number(addForm.initialPayment || 0))}</p>
            </div>
            <div>
              <p className="text-[#667085]">Remaining Amount</p>
              <p className="mt-0.5 text-sm font-bold text-amber-600">
                {money(Math.max(0, Number(addForm.totalFees || 0) - Number(addForm.discount || 0) - Number(addForm.initialPayment || 0)))}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAdding(false)}>Cancel</Button>
            <Button type="submit" disabled={addBusy}>
              {addBusy ? <><Loader2 size={14} className="mr-1 animate-spin" /> Saving…</> : 'Save & Create Placement Student'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
