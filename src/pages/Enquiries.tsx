import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, ExternalLink, Loader2, UserPlus, XCircle } from 'lucide-react'
import { CrudPage, Detail } from '../components/ui/CrudPage'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Field, Input, Select } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import type { Batch, Course, Enquiry } from '../data/mock'
import { fmtDate, money, today } from '../lib/utils'
import { api } from '../lib/api'

type FullEnquiry = Enquiry & {
  fatherName?: string
  altPhone?: string
  email?: string
  gender?: string
  address?: string
  qualification?: string
  department?: string
  institution?: string
  yearOfPassing?: string
  percentage?: string
  purpose?: string
  placementTargetRole?: string
  currentStatus?: string
  experienceYears?: string
  companyName?: string
  referralName?: string
  photo?: string
  convertedStudentId?: number | null
  approvedBy?: string | null
  convertedAt?: string | null
}

const sources = ['Website', 'Social Media', 'Friend', 'Referral', 'Walk-in', 'Instagram', 'Google Ads']
const statuses = ['New', 'Contacted', 'Follow-up', 'Interested', 'Approved', 'Converted', 'Rejected']

export default function Enquiries() {
  const toast = useToast()
  const [courses, setCourses] = useState<Course[]>([])
  const [batches, setBatches] = useState<Batch[]>([])

  // Approve & Admit modal state
  const [admitting, setAdmitting] = useState<FullEnquiry | null>(null)
  const [admitPurpose, setAdmitPurpose] = useState<'TRAINING' | 'PLACEMENT'>('TRAINING')
  const [refetchFn, setRefetchFn] = useState<(() => void) | null>(null)
  const [admitName, setAdmitName] = useState('')
  const [admitPhone, setAdmitPhone] = useState('')
  const [admitEmail, setAdmitEmail] = useState('')
  const [admitCourse, setAdmitCourse] = useState('')
  const [admitBatch, setAdmitBatch] = useState('')
  const [admitTrainer, setAdmitTrainer] = useState('')
  const [admitTrainerId, setAdmitTrainerId] = useState('')
  const [trainers, setTrainers] = useState<{ _dbId: number; name: string; specialization?: string; status?: string }[]>([])
  const [admitPlacementRole, setAdmitPlacementRole] = useState('')
  const [admitTotalFee, setAdmitTotalFee] = useState('')
  const [admitDiscount, setAdmitDiscount] = useState('0')
  const [admitPaid, setAdmitPaid] = useState('0')
  const [admitDate, setAdmitDate] = useState(today())
  const [admitMethod, setAdmitMethod] = useState('UPI')
  const [admitRefNo, setAdmitRefNo] = useState('')
  const [admitNotes, setAdmitNotes] = useState('')
  const [admitError, setAdmitError] = useState('')
  const [admittingBusy, setAdmittingBusy] = useState(false)

  useEffect(() => {
    api.get<Course[]>('/courses').then(setCourses).catch(() => {})
    api.get<Batch[]>('/batches').then(setBatches).catch(() => {})
    api.get<{ _dbId: number; name: string; specialization?: string; status?: string }[]>('/interviews/trainers').then(setTrainers).catch(() => {})
  }, [])

  const apiCourseNames = courses.map((c) => c.name)

  const openAdmitModal = (enq: FullEnquiry, refetch: () => void) => {
    const isPlacement = (enq.purpose || '').toUpperCase() === 'PLACEMENT'
    const matchedCourse = courses.find((c) => c.name.toLowerCase() === (enq.course || '').toLowerCase()) || courses[0]
    const courseName = matchedCourse?.name || enq.course || ''
    const matchingBatches = batches.filter((b) => b.course === courseName)
    const defaultBatch = matchingBatches[0]?.name || batches[0]?.name || ''

    setAdmitting(enq)
    setAdmitPurpose(isPlacement ? 'PLACEMENT' : 'TRAINING')
    setRefetchFn(() => refetch)
    setAdmitName(enq.name)
    setAdmitPhone(enq.phone)
    setAdmitEmail(enq.email || '')
    setAdmitCourse(courseName)
    setAdmitBatch(defaultBatch)
    setAdmitTrainer('')
    setAdmitTrainerId('')
    setAdmitPlacementRole(enq.placementTargetRole || enq.course || '')
    setAdmitTotalFee(isPlacement ? '' : matchedCourse?.fee ? String(matchedCourse.fee) : '')
    setAdmitDiscount('0')
    setAdmitPaid('0')
    setAdmitDate(today())
    setAdmitMethod('UPI')
    setAdmitRefNo('')
    setAdmitNotes('')
    setAdmitError('')
    setAdmittingBusy(false)
  }

  const rejectLead = async (enq: FullEnquiry, refetch: () => void) => {
    try {
      await api.put(`/enquiries/${encodeURIComponent(enq.id)}`, { status: 'Rejected' })
      toast(`Lead ${enq.id} marked as Rejected`)
      refetch()
    } catch (err: any) {
      toast(err.message || 'Could not reject lead')
    }
  }

  const handleCourseChange = (newCourse: string) => {
    setAdmitCourse(newCourse)
    const c = courses.find((x) => x.name === newCourse)
    if (c?.fee) setAdmitTotalFee(String(c.fee))
    const matching = batches.filter((b) => b.course === newCourse)
    if (matching.length > 0) setAdmitBatch(matching[0].name)
  }

  const submitAdmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!admitting) return
    setAdmitError('')
    const purpose = admitPurpose
    const totalFee = Number(admitTotalFee)
    const discount = Math.max(0, Number(admitDiscount || 0))
    const netFee = Math.max(0, totalFee - discount)
    const initialPaid = Number(admitPaid || 0)
    if (!admitEmail.trim()) {
      setAdmitError('Student email is required for admission.')
      return
    }
    if (purpose === 'PLACEMENT' && !admitPlacementRole.trim()) {
      setAdmitError('Placement Requirement / Target Job Role is required.')
      return
    }
    if (!Number.isFinite(totalFee) || totalFee <= 0) {
      setAdmitError('Total fee must be greater than 0.')
      return
    }
    if (!Number.isFinite(initialPaid) || initialPaid < 0 || initialPaid > netFee) {
      setAdmitError(`Amount received must be between 0 and ${money(netFee)}.`)
      return
    }

    setAdmittingBusy(true)
    const selectedTrainer = trainers.find((t) => String(t._dbId) === admitTrainerId)
    try {
      const res = await api.post<{ studentId: string; receiptNo?: string }>(
        `/enquiries/${encodeURIComponent(admitting.id)}/approve-admit`,
        {
          purpose,
          name: admitName.trim(),
          phone: admitPhone.trim(),
          email: admitEmail.trim(),
          course: purpose === 'TRAINING' ? admitCourse : undefined,
          batch: purpose === 'TRAINING' ? admitBatch : undefined,
          assignedTrainerId: purpose === 'PLACEMENT' ? (admitTrainerId ? Number(admitTrainerId) : undefined) : undefined,
          assignedTrainer: purpose === 'TRAINING' ? admitTrainer.trim() || undefined : selectedTrainer?.name || undefined,
          placementRole: purpose === 'PLACEMENT' ? admitPlacementRole.trim() : undefined,
          totalFee,
          discount,
          initialPaid,
          paymentDate: admitDate,
          paymentMethod: admitMethod,
          referenceNo: admitRefNo.trim() || undefined,
          adminNotes: admitNotes.trim() || undefined,
        },
      )
      toast(
        `Admitted ${admitName} to ${purpose === 'PLACEMENT' ? 'Placement Students' : 'Training Students'} (${res.studentId})${res.receiptNo ? ` · Receipt ${res.receiptNo}` : ''}`,
      )
      refetchFn?.()
      setAdmitting(null)
    } catch (err: any) {
      setAdmitError(err.message || 'Could not approve and admit student')
      setAdmittingBusy(false)
    }
  }

  const availableBatches = batches.filter((b) => !admitCourse || b.course === admitCourse)
  const batchOptions = (availableBatches.length > 0 ? availableBatches : batches).map((b) => b.name)
  const admitNetFee = Math.max(0, Number(admitTotalFee || 0) - Number(admitDiscount || 0))
  const pendingPreview = Math.max(0, admitNetFee - Number(admitPaid || 0))

  return (
    <>
      <CrudPage<FullEnquiry>
        title="Enquiries & Leads"
        subtitle="Track prospective students from public registration to admission"
        entity="Enquiry"
        idPrefix="ENQ"
        initial={[]}
        searchKeys={['name', 'id', 'phone', 'email', 'course']}
        defaults={{ date: today(), status: 'New', source: 'Website' }}
        apiPath="/enquiries"
        hideAdd
        headerExtra={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              icon={<Copy size={15} />}
              onClick={() => {
                navigator.clipboard?.writeText(`${window.location.origin}/register`)
                toast('Public registration link copied')
              }}
            >
              Copy /register link
            </Button>
            <a href="/register" target="_blank" rel="noreferrer">
              <Button variant="secondary" icon={<ExternalLink size={15} />}>Public Form</Button>
            </a>
          </div>
        }
        filters={[
          { key: 'status', label: 'Status', options: statuses },
          { key: 'source', label: 'Sources', options: sources },
        ]}
        columns={[
          {
            key: 'name',
            header: 'Lead',
            render: (r) => (
              <div>
                <p className="font-medium text-slate-800">{r.name}</p>
                <p className="text-xs text-slate-500">{r.id}</p>
              </div>
            ),
          },
          { key: 'phone', header: 'Mobile' },
          { key: 'email', header: 'Email', render: (r) => r.email || '—' },
          {
            key: 'purpose',
            header: 'Purpose',
            render: (r) => (
              <Badge tone={(r.purpose || '').toUpperCase() === 'PLACEMENT' ? 'purple' : 'green'}>
                {r.purpose || 'Training'}
              </Badge>
            ),
          },
          {
            key: 'course',
            header: 'Course / Placement Requirement',
            render: (r) =>
              (r.purpose || '').toUpperCase() === 'PLACEMENT'
                ? r.placementTargetRole || r.course || '—'
                : r.course || '—',
          },
          { key: 'date', header: 'Registration Date', render: (r) => fmtDate(r.date) },
          { key: 'status', header: 'Lead Status', render: (r) => <Badge>{r.status}</Badge> },
        ]}
        fields={[
          { name: 'name', label: 'Name', required: true },
          { name: 'phone', label: 'Phone', type: 'tel', required: true },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'course', label: 'Course', type: 'select', options: apiCourseNames },
          { name: 'source', label: 'Source', type: 'select', options: sources },
          { name: 'status', label: 'Status', type: 'select', options: statuses },
          { name: 'notes', label: 'Internal Notes', type: 'textarea', full: true },
        ]}
        rowActions={(r, { refetch }) =>
          r.status !== 'Approved' && r.status !== 'Converted' && r.status !== 'Rejected' && !r.convertedStudentId ? (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                icon={<UserPlus size={14} />}
                onClick={() => openAdmitModal(r, refetch)}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<XCircle size={14} className="text-rose-500" />}
                onClick={() => rejectLead(r, refetch)}
              >
                Reject
              </Button>
            </div>
          ) : r.status === 'Converted' || r.status === 'Approved' ? (
            <span className="inline-flex items-center gap-1 px-2 text-xs font-medium text-[#00A956]">
              <CheckCircle2 size={14} /> Converted
            </span>
          ) : null
        }
        viewRender={(r) => (
          <div className="space-y-4">
            {r.photo && (
              <div className="flex items-center gap-3">
                <img src={r.photo} alt={r.name} className="h-16 w-16 rounded-2xl border border-[#E7EAF0] object-cover" />
                <div>
                  <p className="text-sm font-semibold text-[#172033]">{r.name}</p>
                  <p className="text-xs text-[#667085]">{r.id}</p>
                </div>
              </div>
            )}
            <Detail
              items={[
                ['Enquiry ID', r.id],
                ['Status', <Badge>{r.status}</Badge>],
                ['Full Name', r.name],
                ['Father Name', r.fatherName || '—'],
                ['Mobile', r.phone],
                ['Alternative No.', r.altPhone || '—'],
                ['Email', r.email || '—'],
                ['Gender', r.gender || '—'],
                ['Address', r.address || '—'],
                ['Qualification', r.qualification || '—'],
                ['Department', r.department || '—'],
                ['Institution', r.institution || '—'],
                ['Year of Passing', r.yearOfPassing || '—'],
                ['Percentage', r.percentage || '—'],
                ['Purpose', r.purpose || '—'],
                ['Course Interest', r.course || '—'],
                ['Current Status', r.currentStatus || '—'],
                ['Experience', r.experienceYears || '—'],
                ['Company', r.companyName || '—'],
                ['Source', r.source],
                ['Referral Name', r.referralName || '—'],
                ['Submitted Date', fmtDate(r.date)],
                ['Internal Notes', r.notes || '—'],
              ]}
            />
          </div>
        )}
      />

      {/* Approve & Admit Modal (Training vs Placement) */}
      <Modal
        open={!!admitting}
        onClose={() => setAdmitting(null)}
        title={admitPurpose === 'PLACEMENT' ? 'Approve & Admit — Placement Student' : 'Approve & Admit — Training Student'}
        wide
      >
        {admitting && (
          <form onSubmit={submitAdmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E7EAF0] bg-[#F6F8FC] px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-[#172033]">Enquiry Track *</span>
              <div className="inline-flex rounded-lg border border-[#E7EAF0] bg-white p-0.5">
                {(['TRAINING', 'PLACEMENT'] as const).map((track) => {
                  const active = admitPurpose === track
                  return (
                    <button
                      key={track}
                      type="button"
                      onClick={() => {
                        setAdmitPurpose(track)
                        setAdmitError('')
                        if (track === 'TRAINING') {
                          const c = courses.find((x) => x.name === admitCourse) || courses[0]
                          if (c?.name && !admitCourse) setAdmitCourse(c.name)
                          if (c?.fee) setAdmitTotalFee(String(c.fee))
                        } else if (!admitPlacementRole.trim()) {
                          setAdmitPlacementRole(admitting.placementTargetRole || admitting.course || '')
                        }
                      }}
                      className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? track === 'PLACEMENT'
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'bg-[#00BF63] text-white shadow-xs'
                          : 'text-[#667085] hover:text-[#172033]'
                      }`}
                    >
                      {track === 'TRAINING' ? 'Training' : 'Placement'}
                    </button>
                  )
                })}
              </div>
            </div>

            {admitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {admitError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Student Name *">
                <Input required value={admitName} onChange={(e) => setAdmitName(e.target.value)} />
              </Field>
              <Field label="Mobile Number *">
                <Input required value={admitPhone} onChange={(e) => setAdmitPhone(e.target.value)} />
              </Field>
              <Field label="Email ID *">
                <Input type="email" required value={admitEmail} onChange={(e) => setAdmitEmail(e.target.value)} />
              </Field>
              <Field label="Payment Date *">
                <Input type="date" required value={admitDate} onChange={(e) => setAdmitDate(e.target.value)} />
              </Field>

              {admitPurpose === 'TRAINING' ? (
                <>
                  <Field label="Course *">
                    <Select options={apiCourseNames} required value={admitCourse} onChange={(e) => handleCourseChange(e.target.value)} />
                  </Field>
                  <Field label="Batch *">
                    <Select options={batchOptions} required value={admitBatch} onChange={(e) => setAdmitBatch(e.target.value)} />
                  </Field>
                  <Field label="Assigned Trainer (Optional)">
                    <Input placeholder="Trainer name" value={admitTrainer} onChange={(e) => setAdmitTrainer(e.target.value)} />
                  </Field>
                  <Field label="Total Course Fee (₹) *">
                    <Input type="number" min={1} required value={admitTotalFee} onChange={(e) => setAdmitTotalFee(e.target.value)} />
                  </Field>
                  <Field label="Discount (₹)">
                    <Input type="number" min={0} value={admitDiscount} onChange={(e) => setAdmitDiscount(e.target.value)} />
                  </Field>
                  <Field label="Amount Paid (₹)" hint={`Remaining amount: ${money(pendingPreview)}`}>
                    <Input type="number" min={0} value={admitPaid} onChange={(e) => setAdmitPaid(e.target.value)} />
                  </Field>
                </>
              ) : (
                <>
                  <div className="sm:col-span-2">
                    <Field label="Placement Requirement / Target Job Role *">
                      <Input required placeholder="e.g. Java Full Stack Developer / QA Engineer" value={admitPlacementRole} onChange={(e) => setAdmitPlacementRole(e.target.value)} />
                    </Field>
                  </div>
                  <Field label="Total Placement Fee (₹) *">
                    <Input type="number" min={1} required placeholder="Enter total placement fee" value={admitTotalFee} onChange={(e) => setAdmitTotalFee(e.target.value)} />
                  </Field>
                  <Field label="Discount (₹)">
                    <Input type="number" min={0} value={admitDiscount} onChange={(e) => setAdmitDiscount(e.target.value)} />
                  </Field>
                  <Field label="Initial Amount Received (₹)" hint={`Remaining amount: ${money(pendingPreview)}`}>
                    <Input type="number" min={0} value={admitPaid} onChange={(e) => setAdmitPaid(e.target.value)} />
                  </Field>
                  <Field label="Assigned Trainer">
                    <select
                      className="w-full rounded-lg border border-[#E7EAF0] bg-white px-3 py-2 text-sm text-[#172033] outline-none focus:border-[#00C853] focus:ring-2 focus:ring-[#00C853]/20"
                      value={admitTrainerId}
                      onChange={(e) => setAdmitTrainerId(e.target.value)}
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
                </>
              )}

              <Field label="Payment Mode">
                <Select options={['UPI', 'Cash', 'Bank Transfer', 'Card']} value={admitMethod} onChange={(e) => setAdmitMethod(e.target.value)} />
              </Field>
              <Field label="Transaction Reference ID">
                <Input placeholder="UPI / Bank Ref ID (optional)" value={admitRefNo} onChange={(e) => setAdmitRefNo(e.target.value)} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Admin Notes">
                  <Input placeholder="Optional admission or fee notes" value={admitNotes} onChange={(e) => setAdmitNotes(e.target.value)} />
                </Field>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-xl border border-[#E7EAF0] bg-[#F6F8FC] p-3 text-xs">
              <div>
                <p className="text-[#667085]">Final Fee</p>
                <p className="mt-0.5 text-sm font-bold text-[#172033]">{money(admitNetFee)}</p>
              </div>
              <div>
                <p className="text-[#667085]">Amount Paid</p>
                <p className="mt-0.5 text-sm font-bold text-[#00A956]">{money(Number(admitPaid || 0))}</p>
              </div>
              <div>
                <p className="text-[#667085]">Remaining Amount</p>
                <p className="mt-0.5 text-sm font-bold text-amber-600">{money(pendingPreview)}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setAdmitting(null)}>Cancel</Button>
              <Button type="submit" disabled={admittingBusy}>
                {admittingBusy ? <><Loader2 size={14} className="animate-spin mr-1" /> Creating…</> : 'Save & Create Student'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  )
}
