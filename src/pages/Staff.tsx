import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Copy, Download, ExternalLink, Eye, FileText, Loader2, Pencil, XCircle } from 'lucide-react'
import { CrudPage, Detail } from '../components/ui/CrudPage'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Field, Input, Select } from '../components/ui/Field'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { api } from '../lib/api'
import { subscribeRealtime } from '../lib/realtime'
import type { Staff as S } from '../data/mock'
import { fmtDate, money, today } from '../lib/utils'

export const roles = [
  'Trainer',
  'Senior Trainer',
  'Placement Officer',
  'HR Executive',
  'Academic Coordinator',
  'Counsellor',
  'Career Advisor',
  'Business Development Executive',
  'Digital Marketing Executive',
  'Lab Assistant',
  'System Administrator',
  'Accountant',
  'Receptionist',
  'Admin',
]
export const depts = ['Training', 'Placement', 'Technology', 'Design', 'Marketing', 'Administration', 'Accounts', 'HR']

const DOC_LABELS: Record<string, string> = {
  resume: 'Resume / CV',
  aadhaarDoc: 'Aadhaar Card',
  panDoc: 'PAN Card',
  schoolCert: 'Schooling Certificate',
  collegeCert: 'College Certificate',
  educationCert: 'Educational Certificate',
  experienceLetter: 'Experience / Relieving Letter',
  bankPassbook: 'Bank Passbook / Cheque',
}

type StaffDocMap = Record<string, { name: string; dataUrl: string }>

export function DocumentPills({ docs }: { docs?: StaffDocMap }) {
  const entries = Object.entries(docs || {}).filter(([, v]) => v?.dataUrl)
  if (entries.length === 0) return <span className="text-xs text-slate-400">No documents uploaded</span>
  return (
    <div className="flex flex-wrap gap-2">
      {entries.map(([k, v]) => (
        <a
          key={k}
          href={v.dataUrl}
          download={v.name || `${k}.pdf`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
        >
          <FileText size={13} />
          <span>{DOC_LABELS[k] || k}</span>
          <Download size={12} />
        </a>
      ))}
    </div>
  )
}

type StaffApplication = {
  id: string
  name: string
  email: string
  phone: string
  dob: string
  gender: string
  address: string
  photo: string
  qualification: string
  institution: string
  yearOfPassing: string
  percentage: string
  hasExperience: boolean
  experienceYears: string
  previousCompany: string
  previousRole: string
  specialization: string
  emergencyContactName?: string
  emergencyContactPhone?: string
  bankName?: string
  bankAccountNo?: string
  bankIfsc?: string
  panNumber?: string
  aadhaarNumber?: string
  documents?: StaffDocMap
  experiences?: { company: string; role: string; joiningDate?: string; relievingDate?: string; years?: string }[]
  status: string
  createdAt: string
}

export default function Staff() {
  const navigate = useNavigate()
  const toast = useToast()
  const [applications, setApplications] = useState<StaffApplication[]>([])
  const [appsLoading, setAppsLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [viewingApp, setViewingApp] = useState<StaffApplication | null>(null)
  const [approving, setApproving] = useState<StaffApplication | null>(null)
  const [approveRole, setApproveRole] = useState(roles[0])
  const [approveDept, setApproveDept] = useState(depts[0])
  const [approveSalary, setApproveSalary] = useState('')
  const [approveJoinDate, setApproveJoinDate] = useState(today())
  const [approveSpec, setApproveSpec] = useState('')
  const [approveStatus, setApproveStatus] = useState('Active')
  const [approveBusy, setApproveBusy] = useState(false)
  const [approveError, setApproveError] = useState('')

  const loadApps = (silent = false) => {
    if (!silent) setAppsLoading(true)
    api.get<StaffApplication[]>('/staff/applications')
      .then((rows) => setApplications(rows.filter((r) => r.status.toLowerCase() === 'pending')))
      .catch(() => setApplications([]))
      .finally(() => { if (!silent) setAppsLoading(false) })
  }

  useEffect(() => {
    loadApps(false)
    const onRefresh = () => loadApps(true)
    const unsubApp = subscribeRealtime('staff_application_created', onRefresh)
    const unsubNotif = subscribeRealtime('notification_created', onRefresh)
    window.addEventListener('focus', onRefresh)
    return () => {
      unsubApp()
      unsubNotif()
      window.removeEventListener('focus', onRefresh)
    }
  }, [])

  const openApprove = (app: StaffApplication) => {
    setApproving(app)
    setApproveRole(roles[0])
    setApproveDept(depts[0])
    setApproveSalary('')
    setApproveJoinDate(today())
    setApproveSpec(app.specialization || '')
    setApproveStatus('Active')
    setApproveError('')
    setApproveBusy(false)
  }

  const submitApprove = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!approving) return
    const salaryNum = Number(approveSalary)
    if (!Number.isFinite(salaryNum) || salaryNum <= 0) {
      setApproveError('Monthly salary must be greater than 0.')
      return
    }
    setApproveBusy(true)
    setApproveError('')
    try {
      const res = await api.post<{ id: string }>(`/staff/applications/${encodeURIComponent(approving.id)}/approve`, {
        role: approveRole,
        department: approveDept,
        salary: salaryNum,
        joinDate: approveJoinDate,
        specialization: approveSpec.trim(),
        status: approveStatus,
      })
      toast(`Approved ${approving.name} as ${approveRole} (${res.id})`)
      setApproving(null)
      loadApps()
      setRefreshKey((k) => k + 1)
    } catch (err: any) {
      setApproveError(err.message || 'Could not approve staff application')
    } finally {
      setApproveBusy(false)
    }
  }

  const rejectApp = async (app: StaffApplication) => {
    try {
      await api.put(`/staff/applications/${encodeURIComponent(app.id)}/reject`, {})
      toast(`Rejected application ${app.id}`)
      loadApps()
    } catch (err: any) {
      toast(err.message || 'Could not reject application')
    }
  }

  return (
    <div className="space-y-6">
      {!appsLoading && applications.length > 0 && (
        <Card className="overflow-hidden border-emerald-200">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 bg-emerald-50/70 px-5 py-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Pending Employee Applications ({applications.length})
              </h3>
              <p className="text-xs text-slate-600">
                External submissions awaiting role, department &amp; salary assignment
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Applicant</th>
                  <th className="px-4 py-2.5 font-medium">Contact</th>
                  <th className="px-4 py-2.5 font-medium">Education</th>
                  <th className="px-4 py-2.5 font-medium">Experience</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={a.name} src={a.photo || undefined} />
                        <div>
                          <p className="font-semibold text-slate-800">{a.name}</p>
                          <p className="text-xs text-slate-500">{a.id} · {a.gender || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p>{a.email}</p>
                      <p className="text-slate-500">{a.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{a.qualification || '—'}</p>
                      <p className="text-slate-500">{[a.institution, a.yearOfPassing].filter(Boolean).join(' · ') || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {a.hasExperience ? (
                        a.experiences && a.experiences.length > 0 ? (
                          <div className="space-y-1">
                            {a.experiences.map((ex, i) => (
                              <p key={i}>
                                <span className="font-medium text-slate-800">{ex.company}</span>
                                <span className="text-slate-500">
                                  {' '}· {ex.role} ({ex.joiningDate && ex.relievingDate ? `${fmtDate(ex.joiningDate)} – ${fmtDate(ex.relievingDate)}` : ex.years || '—'})
                                </span>
                              </p>
                            ))}
                          </div>
                        ) : (
                          <>
                            <p className="font-medium text-slate-800">{a.previousCompany || '—'}</p>
                            <p className="text-slate-500">{[a.previousRole, a.experienceYears].filter(Boolean).join(' · ')}</p>
                          </>
                        )
                      ) : (
                        <Badge tone="blue">Fresher</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="ghost" title="View Application Details" onClick={() => setViewingApp(a)}>
                          <Eye size={15} />
                        </Button>
                        <Button size="sm" icon={<CheckCircle2 size={14} />} onClick={() => openApprove(a)}>
                          Approve &amp; Set Role
                        </Button>
                        <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => rejectApp(a)}>
                          <XCircle size={15} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <CrudPage<S>
        key={refreshKey}
        title="Employees" subtitle="Manage instructors and administrative employees" entity="Employee" idPrefix="STF"
        initial={[]} searchKeys={['name', 'id', 'email', 'role']}
        defaults={{ joinDate: today(), status: 'Active', gender: 'Male' }}
        apiPath="/staff"
        headerExtra={
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              icon={<Copy size={15} />}
              onClick={() => {
                navigator.clipboard?.writeText(`${window.location.origin}/staff-register`)
                toast('External employee registration link copied')
              }}
            >
              Copy /staff-register link
            </Button>
            <Button
              variant="secondary"
              icon={<ExternalLink size={15} />}
              onClick={() => window.open('/staff-register', '_blank', 'noopener')}
            >
              Public Form
            </Button>
          </div>
        }
        filters={[
          { key: 'role', label: 'Roles', options: roles },
          { key: 'department', label: 'Departments', options: depts },
        ]}
        columns={() => [
          {
            key: 'name',
            header: 'Name',
            render: (r) => (
              <button
                type="button"
                onClick={() => navigate(`/staff/${encodeURIComponent(r.id)}`)}
                className="group flex cursor-pointer items-center gap-3 text-left focus:outline-none"
                title="Open employee profile"
              >
                <span className="rounded-full transition-transform group-hover:scale-105">
                  <Avatar name={r.name} src={r.photo || undefined} />
                </span>
                <div>
                  <p className="font-medium text-slate-800 transition-colors group-hover:text-emerald-600">{r.name}</p>
                  <p className="text-xs text-slate-500">{r.email}</p>
                </div>
              </button>
            ),
          },
          { key: 'role', header: 'Role' }, { key: 'department', header: 'Department' },
          { key: 'salary', header: 'Salary', render: (r) => money(r.salary) },
          { key: 'joinDate', header: 'Joined', render: (r) => fmtDate(r.joinDate) },
          { key: 'status', header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
        ]}
        fields={[
          { name: 'photo', label: 'Photo', type: 'photo', full: true },
          { name: 'name', label: 'Full name', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          { name: 'phone', label: 'Phone', type: 'tel', required: true },
          { name: 'dob', label: 'Date of birth', type: 'date' },
          { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'] },
          { name: 'qualification', label: 'Qualification' },
          { name: 'institution', label: 'Institution / University' },
          { name: 'yearOfPassing', label: 'Year of passing' },
          { name: 'percentage', label: 'Percentage / CGPA' },
          { name: 'previousCompany', label: 'Previous company' },
          { name: 'previousRole', label: 'Previous role' },
          { name: 'experienceYears', label: 'Experience (years)' },
          { name: 'specialization', label: 'Specialization / Skills' },
          { name: 'aadhaarNumber', label: 'Aadhaar number' },
          { name: 'panNumber', label: 'PAN number' },
          { name: 'emergencyContactName', label: 'Emergency contact name' },
          { name: 'emergencyContactPhone', label: 'Emergency contact phone', type: 'tel' },
          { name: 'bankName', label: 'Bank name' },
          { name: 'bankAccountNo', label: 'Bank account number' },
          { name: 'bankIfsc', label: 'IFSC code' },
          { name: 'role', label: 'Role', type: 'select', options: roles },
          { name: 'department', label: 'Department', type: 'select', options: depts },
          { name: 'salary', label: 'Monthly salary (₹)', type: 'number', required: true },
          { name: 'joinDate', label: 'Join date', type: 'date' },
          { name: 'status', label: 'Status', type: 'select', options: ['Active', 'On Leave', 'Inactive'] },
          { name: 'address', label: 'Address', type: 'textarea', full: true },
        ]}
        viewRender={(r, helpers) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar name={r.name} size={64} src={r.photo || undefined} />
                <div>
                  <h3 className="text-base font-bold text-slate-900">{r.name}</h3>
                  <p className="text-xs text-slate-500">{r.role} · {r.department}</p>
                </div>
              </div>
              {helpers && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Pencil size={14} />}
                  onClick={() => helpers.edit(r)}
                >
                  Edit Employee
                </Button>
              )}
            </div>
            <Detail items={[
              ['ID', r.id],
              ['Email', r.email],
              ['Phone', r.phone],
              ['Date of birth', r.dob ? fmtDate(r.dob) : '—'],
              ['Gender', r.gender || '—'],
              ['Qualification', r.qualification || '—'],
              ['Institution', r.institution || '—'],
              ['Year / %', [r.yearOfPassing, r.percentage].filter(Boolean).join(' · ') || '—'],
              ['Previous Company', r.previousCompany || '—'],
              ['Previous Role / Exp', [r.previousRole, r.experienceYears].filter(Boolean).join(' · ') || '—'],
              ['Specialization', r.specialization || '—'],
              ['Aadhaar / PAN', [r.aadhaarNumber, r.panNumber].filter(Boolean).join(' · ') || '—'],
              ['Emergency Contact', [r.emergencyContactName, r.emergencyContactPhone].filter(Boolean).join(' · ') || '—'],
              ['Bank Account', [r.bankName, r.bankAccountNo, r.bankIfsc].filter(Boolean).join(' · ') || '—'],
              ['Salary', money(r.salary)],
              ['Joined', fmtDate(r.joinDate)],
              ['Status', r.status],
              ['Address', r.address || '—'],
            ]} />
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-semibold text-slate-600">Uploaded Documents</p>
              <DocumentPills docs={r.documents} />
            </div>
            {r.experiences && r.experiences.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-semibold text-slate-600">Work Experience History</p>
                <div className="space-y-1.5 text-xs">
                  {r.experiences.map((ex, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 border border-slate-100">
                      <span className="font-semibold text-slate-800">{ex.company}</span>
                      <span className="text-slate-600">
                        {ex.role} · {ex.joiningDate && ex.relievingDate ? `${fmtDate(ex.joiningDate)} – ${fmtDate(ex.relievingDate)}` : ex.years || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      />

      <Modal
        open={!!approving}
        onClose={() => setApproving(null)}
        title={`Approve & Onboard — ${approving?.name}`}
        wide
      >
        {approving && (
          <form onSubmit={submitApprove} className="space-y-4">
            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <Avatar name={approving.name} size={52} src={approving.photo || undefined} />
              <div className="grid flex-1 gap-1 sm:grid-cols-2">
                <p><span className="text-slate-500">Email:</span> <b>{approving.email}</b></p>
                <p><span className="text-slate-500">Phone:</span> <b>{approving.phone}</b></p>
                <p><span className="text-slate-500">Qualification:</span> <b>{approving.qualification || '—'}</b></p>
                <p><span className="text-slate-500">Experience:</span> <b>{approving.hasExperience ? `${approving.previousCompany} (${approving.experienceYears})` : 'Fresher'}</b></p>
                <p><span className="text-slate-500">Aadhaar / PAN:</span> <b>{[approving.aadhaarNumber, approving.panNumber].filter(Boolean).join(' · ') || '—'}</b></p>
                <p><span className="text-slate-500">Bank:</span> <b>{[approving.bankName, approving.bankAccountNo, approving.bankIfsc].filter(Boolean).join(' · ') || '—'}</b></p>
              </div>
            </div>

            {approving.documents && Object.keys(approving.documents).length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-semibold text-slate-600">Submitted Documents</p>
                <DocumentPills docs={approving.documents} />
              </div>
            )}

            {approveError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {approveError}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Role *">
                <Select options={roles} value={approveRole} onChange={(e) => setApproveRole(e.target.value)} />
              </Field>
              <Field label="Department *">
                <Select options={depts} value={approveDept} onChange={(e) => setApproveDept(e.target.value)} />
              </Field>
              <Field label="Monthly Salary (₹) *">
                <Input type="number" min={1} required placeholder="e.g. 35000" value={approveSalary} onChange={(e) => setApproveSalary(e.target.value)} />
              </Field>
              <Field label="Join Date *">
                <Input type="date" required value={approveJoinDate} onChange={(e) => setApproveJoinDate(e.target.value)} />
              </Field>
              <Field label="Specialization / Skills">
                <Input placeholder="e.g. Gen AI / Java" value={approveSpec} onChange={(e) => setApproveSpec(e.target.value)} />
              </Field>
              <Field label="Status">
                <Select options={['Active', 'On Leave', 'Inactive']} value={approveStatus} onChange={(e) => setApproveStatus(e.target.value)} />
              </Field>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setApproving(null)}>Cancel</Button>
              <Button type="submit" disabled={approveBusy}>
                {approveBusy ? <><Loader2 size={14} className="animate-spin mr-1" /> Onboarding…</> : 'Approve & Add Employee'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={!!viewingApp}
        onClose={() => setViewingApp(null)}
        title={`Application Details — ${viewingApp?.name}`}
        wide
      >
        {viewingApp && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar name={viewingApp.name} size={64} src={viewingApp.photo || undefined} />
              <div>
                <h3 className="text-base font-bold text-slate-900">{viewingApp.name}</h3>
                <p className="text-xs text-slate-500">{viewingApp.id} · Submitted {fmtDate(viewingApp.createdAt)}</p>
              </div>
            </div>
            <Detail items={[
              ['Email', viewingApp.email],
              ['Phone', viewingApp.phone],
              ['Date of birth', viewingApp.dob ? fmtDate(viewingApp.dob) : '—'],
              ['Gender', viewingApp.gender || '—'],
              ['Qualification', viewingApp.qualification || '—'],
              ['Institution', viewingApp.institution || '—'],
              ['Year / %', [viewingApp.yearOfPassing, viewingApp.percentage].filter(Boolean).join(' · ') || '—'],
              ['Specialization', viewingApp.specialization || '—'],
              ['Aadhaar / PAN', [viewingApp.aadhaarNumber, viewingApp.panNumber].filter(Boolean).join(' · ') || '—'],
              ['Emergency Contact', [viewingApp.emergencyContactName, viewingApp.emergencyContactPhone].filter(Boolean).join(' · ') || '—'],
              ['Bank Account', [viewingApp.bankName, viewingApp.bankAccountNo, viewingApp.bankIfsc].filter(Boolean).join(' · ') || '—'],
              ['Address', viewingApp.address || '—'],
            ]} />
            {viewingApp.experiences && viewingApp.experiences.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-semibold text-slate-600">Work Experience History</p>
                <div className="space-y-1.5 text-xs">
                  {viewingApp.experiences.map((ex, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-slate-100 bg-white px-3 py-1.5">
                      <span className="font-semibold text-slate-800">{ex.company}</span>
                      <span className="text-slate-600">
                        {ex.role} · {ex.joiningDate && ex.relievingDate ? `${fmtDate(ex.joiningDate)} – ${fmtDate(ex.relievingDate)}` : ex.years || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-semibold text-slate-600">Submitted Documents</p>
              <DocumentPills docs={viewingApp.documents} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setViewingApp(null)}>Close</Button>
              <Button onClick={() => { const app = viewingApp; setViewingApp(null); openApprove(app) }}>
                Approve &amp; Set Role
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
