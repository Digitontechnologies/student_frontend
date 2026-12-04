import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Camera, Loader2, Pencil, SearchX, Trash2 } from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { Card, CardHeader } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { Detail } from '../components/ui/CrudPage'
import { Field, Input, Select, Textarea } from '../components/ui/Field'
import { useToast } from '../components/ui/Toast'
import { api } from '../lib/api'
import { fileToAvatar } from '../lib/students'
import { fmtDate, money } from '../lib/utils'
import type { Staff as StaffType } from '../data/mock'
import { depts, DocumentPills, roles } from './Staff'

export default function StaffProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [staff, setStaff] = useState<StaffType | null>(null)
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'edit' | 'delete' | null>(null)
  const [form, setForm] = useState<Record<string, any>>({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await api.get<StaffType>(`/staff/${encodeURIComponent(id)}`)
      setStaff(data)
    } catch {
      setStaff(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [id])

  const matchOption = (options: string[], val?: string) => {
    const cur = String(val ?? '')
    return options.find((o) => o === cur) ?? options.find((o) => o.toLowerCase() === cur.toLowerCase()) ?? options[0]
  }

  const openEdit = () => {
    if (!staff) return
    setForm({
      ...staff,
      role: matchOption(roles, staff.role),
      department: matchOption(depts, staff.department),
      status: matchOption(['Active', 'On Leave', 'Inactive'], staff.status),
      gender: matchOption(['Male', 'Female', 'Other'], staff.gender),
      salary: staff.salary ?? 0,
    })
    setModal('edit')
  }

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!staff) return
    setSaving(true)
    try {
      const payload = {
        ...form,
        salary: Number(form.salary || 0),
      }
      await api.put(`/staff/${encodeURIComponent(staff.id)}`, payload)
      toast('Employee updated')
      setModal(null)
      await load()
    } catch (err: any) {
      toast(err.message || 'Could not update employee')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!staff) return
    setDeleting(true)
    try {
      await api.del(`/staff/${encodeURIComponent(staff.id)}`)
      toast('Employee deleted')
      navigate('/staff')
    } catch (err: any) {
      toast(err.message || 'Could not delete employee')
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-slate-400">
        <Loader2 className="animate-spin" size={20} /> Loading…
      </div>
    )
  }

  if (!staff) {
    return (
      <Card className="flex flex-col items-center gap-3 py-16 text-slate-500">
        <SearchX size={32} />
        <p>Employee <b>{id}</b> was not found.</p>
        <Link to="/staff">
          <Button variant="secondary" icon={<ArrowLeft size={16} />}>Back to employees</Button>
        </Link>
      </Card>
    )
  }

  const age = staff.dob ? Math.floor((Date.now() - new Date(staff.dob).getTime()) / 31557600000) : null

  return (
    <>
      <Link to="/staff" className="no-print mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand-700">
        <ArrowLeft size={15} /> Employees
      </Link>

      <PageHeader
        title="Employee Profile"
        subtitle={`${staff.id} · ${staff.role} · ${staff.department}`}
        actions={
          <>
            <Button variant="secondary" icon={<Pencil size={16} />} onClick={openEdit}>Edit</Button>
            <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => setModal('delete')}>Delete</Button>
          </>
        }
      />

      <Card className="mb-6 flex flex-col items-center gap-5 p-6 sm:flex-row">
        <Avatar name={staff.name} size={88} src={staff.photo || undefined} />
        <div className="text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h2 className="text-xl font-bold text-slate-900">{staff.name}</h2>
            <Badge tone={staff.status === 'Active' ? 'green' : staff.status === 'On Leave' ? 'amber' : undefined}>
              {staff.status}
            </Badge>
            <Badge tone="blue">{staff.role}</Badge>
            <Badge tone="purple">{staff.department}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">{staff.email} · {staff.phone}</p>
          <p className="text-sm text-slate-500">
            Monthly Salary: <span className="font-semibold text-slate-700">{money(staff.salary)}</span> · Joined {fmtDate(staff.joinDate)}
          </p>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Personal information" />
          <div className="p-5">
            <Detail items={[
              ['Full name', staff.name],
              ['Gender', staff.gender || '—'],
              ['Date of birth', staff.dob ? `${fmtDate(staff.dob)}${age !== null ? ` (${age} yrs)` : ''}` : '—'],
              ['Phone', staff.phone],
              ['Email', staff.email],
              ['Aadhaar number', staff.aadhaarNumber || '—'],
              ['PAN number', staff.panNumber || '—'],
              ['Emergency contact', [staff.emergencyContactName, staff.emergencyContactPhone].filter(Boolean).join(' · ') || '—'],
              ['Address', staff.address || '—'],
            ]} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Employment & banking details" />
          <div className="p-5">
            <Detail items={[
              ['Employee ID', staff.id],
              ['Role', staff.role],
              ['Department', staff.department],
              ['Monthly salary', money(staff.salary)],
              ['Join date', fmtDate(staff.joinDate)],
              ['Status', staff.status],
              ['Specialization / Skills', staff.specialization || '—'],
              ['Bank name', staff.bankName || '—'],
              ['Account number / IFSC', [staff.bankAccountNo, staff.bankIfsc].filter(Boolean).join(' · ') || '—'],
            ]} />
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="Education & experience" />
        <div className="p-5">
          <Detail items={[
            ['Qualification', staff.qualification || '—'],
            ['Institution / University', staff.institution || '—'],
            ['Year of passing', staff.yearOfPassing || '—'],
            ['Percentage / CGPA', staff.percentage || '—'],
            ['Previous company', staff.previousCompany || '—'],
            ['Previous role', staff.previousRole || '—'],
            ['Experience', staff.experienceYears || '—'],
          ]} />
        </div>
      </Card>

      {staff.experiences && staff.experiences.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="Work experience history" subtitle={`${staff.experiences.length} ${staff.experiences.length === 1 ? 'company' : 'companies'}`} />
          <div className="space-y-2 p-5">
            {staff.experiences.map((ex, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm">
                <div>
                  <p className="font-semibold text-slate-800">{ex.company}</p>
                  <p className="text-xs text-slate-500">{ex.role}</p>
                </div>
                <span className="text-xs font-medium text-slate-600">
                  {ex.joiningDate && ex.relievingDate
                    ? `${fmtDate(ex.joiningDate)} – ${fmtDate(ex.relievingDate)}`
                    : ex.years || '—'}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="mt-6">
        <CardHeader title="Uploaded documents" />
        <div className="p-5">
          <DocumentPills docs={staff.documents} />
        </div>
      </Card>

      <Modal open={modal === 'edit'} onClose={() => setModal(null)} title={`Edit Employee — ${staff.name}`} wide>
        <form onSubmit={saveEdit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Photo">
              <div className="flex items-center gap-4">
                <Avatar name={form.name || staff.name} size={56} src={form.photo || undefined} />
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    <Camera size={14} /> Upload photo
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        if (!file.type.startsWith('image/')) {
                          toast('Please choose an image file')
                          return
                        }
                        try {
                          const dataUrl = await fileToAvatar(file)
                          setForm((f) => ({ ...f, photo: dataUrl }))
                        } catch {
                          toast('Could not process image')
                        }
                      }}
                    />
                  </label>
                  {form.photo && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => setForm((f) => ({ ...f, photo: '' }))}>
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </Field>
          </div>
          <Field label="Full name *">
            <Input required value={form.name ?? ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email *">
            <Input type="email" required value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Phone *">
            <Input type="tel" required value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </Field>
          <Field label="Date of birth">
            <Input type="date" value={form.dob ?? ''} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
          </Field>
          <Field label="Gender">
            <Select options={['Male', 'Female', 'Other']} value={form.gender ?? 'Male'} onChange={(e) => setForm({ ...form, gender: e.target.value })} />
          </Field>
          <Field label="Qualification">
            <Input value={form.qualification ?? ''} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
          </Field>
          <Field label="Institution / University">
            <Input value={form.institution ?? ''} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
          </Field>
          <Field label="Year of passing">
            <Input value={form.yearOfPassing ?? ''} onChange={(e) => setForm({ ...form, yearOfPassing: e.target.value })} />
          </Field>
          <Field label="Percentage / CGPA">
            <Input value={form.percentage ?? ''} onChange={(e) => setForm({ ...form, percentage: e.target.value })} />
          </Field>
          <Field label="Previous company">
            <Input value={form.previousCompany ?? ''} onChange={(e) => setForm({ ...form, previousCompany: e.target.value })} />
          </Field>
          <Field label="Previous role">
            <Input value={form.previousRole ?? ''} onChange={(e) => setForm({ ...form, previousRole: e.target.value })} />
          </Field>
          <Field label="Experience (years)">
            <Input value={form.experienceYears ?? ''} onChange={(e) => setForm({ ...form, experienceYears: e.target.value })} />
          </Field>
          <Field label="Specialization / Skills">
            <Input value={form.specialization ?? ''} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </Field>
          <Field label="Aadhaar number">
            <Input value={form.aadhaarNumber ?? ''} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} />
          </Field>
          <Field label="PAN number">
            <Input value={form.panNumber ?? ''} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} />
          </Field>
          <Field label="Emergency contact name">
            <Input value={form.emergencyContactName ?? ''} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} />
          </Field>
          <Field label="Emergency contact phone">
            <Input type="tel" value={form.emergencyContactPhone ?? ''} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} />
          </Field>
          <Field label="Bank name">
            <Input value={form.bankName ?? ''} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
          </Field>
          <Field label="Bank account number">
            <Input value={form.bankAccountNo ?? ''} onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })} />
          </Field>
          <Field label="IFSC code">
            <Input value={form.bankIfsc ?? ''} onChange={(e) => setForm({ ...form, bankIfsc: e.target.value })} />
          </Field>
          <Field label="Role *">
            <Select options={roles} value={form.role ?? roles[0]} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          </Field>
          <Field label="Department *">
            <Select options={depts} value={form.department ?? depts[0]} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </Field>
          <Field label="Monthly salary (₹) *">
            <Input type="number" required value={form.salary ?? 0} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
          </Field>
          <Field label="Join date">
            <Input type="date" value={form.joinDate ?? ''} onChange={(e) => setForm({ ...form, joinDate: e.target.value })} />
          </Field>
          <Field label="Status">
            <Select options={['Active', 'On Leave', 'Inactive']} value={form.status ?? 'Active'} onChange={(e) => setForm({ ...form, status: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Address">
              <Textarea value={form.address ?? ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <Button type="button" variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving ? <><Loader2 size={14} className="mr-1 animate-spin" /> Saving…</> : 'Save changes'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === 'delete'} onClose={() => setModal(null)} title="Delete Employee">
        <p className="text-sm text-slate-600">
          Are you sure you want to delete <b>{staff.name}</b> ({staff.id})? This cannot be undone.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
          <Button variant="danger" disabled={deleting} onClick={handleDelete}>
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </Modal>
    </>
  )
}
