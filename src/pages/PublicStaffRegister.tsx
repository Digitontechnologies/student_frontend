import { useRef, useState } from 'react'
import {
  BookOpen, Briefcase, Building2, Calendar, Camera, CheckCircle2,
  FileText, GraduationCap, Landmark, Loader2, Mail, MapPin, Phone, Plus, ShieldCheck, Trash2, Upload, User, X,
} from 'lucide-react'
import { Avatar } from '../components/ui/Avatar'
import { fileToAvatar } from '../lib/students'

const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api'

export default function PublicStaffRegister() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({
    photo: '',
    name: '',
    email: '',
    phone: '',
    dob: '',
    gender: 'Male',
    address: '',
    qualification: '',
    institution: '',
    yearOfPassing: '',
    percentage: '',
    specialization: '',
    hasExperience: false,
    emergencyContactName: '',
    emergencyContactPhone: '',
    aadhaarNumber: '',
    panNumber: '',
    bankName: '',
    bankAccountNo: '',
    bankIfsc: '',
  })
  const [experiences, setExperiences] = useState<{ company: string; role: string; joiningDate: string; relievingDate: string }[]>([
    { company: '', role: '', joiningDate: '', relievingDate: '' },
  ])
  const [documents, setDocuments] = useState<Record<string, { name: string; dataUrl: string }>>({})
  const [photoError, setPhotoError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submittedId, setSubmittedId] = useState('')

  const onPhoto = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) {
      setPhotoError('Please choose an image file')
      return
    }
    try {
      const dataUrl = await fileToAvatar(f)
      setForm((p) => ({ ...p, photo: dataUrl }))
      setPhotoError('')
    } catch {
      setPhotoError('Could not process image')
    }
  }

  const onDocFile = (key: string, f?: File) => {
    if (!f) return
    const okType = f.type.startsWith('image/') || f.type === 'application/pdf'
    if (!okType) {
      setError('Documents must be PDF or Image (JPG/PNG) files.')
      return
    }
    if (f.size > 2 * 1024 * 1024) {
      setError('Each document file must be 2 MB or smaller.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setError('')
        setDocuments((prev) => ({ ...prev, [key]: { name: f.name, dataUrl: reader.result as string } }))
      }
    }
    reader.readAsDataURL(f)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.dob || !form.address.trim() || !form.qualification.trim()) {
      setError('Please fill in all required personal and educational details.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (form.hasExperience && (experiences.length === 0 || experiences.some((ex) => !ex.company.trim() || !ex.role.trim() || !ex.joiningDate || !ex.relievingDate))) {
      setError('Please enter company name, role, joining date, and relieving date for each work experience entry.')
      return
    }
    if (form.hasExperience && experiences.some((ex) => ex.relievingDate < ex.joiningDate)) {
      setError('Relieving date cannot be earlier than joining date.')
      return
    }
    if (!documents.resume || !documents.aadhaarDoc || !documents.panDoc || !documents.schoolCert || !documents.collegeCert) {
      setError('Please upload all mandatory documents: Resume, Aadhaar Card, PAN Card, Schooling Certificate, and College Certificate.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${API_BASE}/public/staff-applications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, experiences: form.hasExperience ? experiences : [], documents }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Could not submit staff details')
      setSubmittedId(data.id || 'Submitted')
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F8FC] text-[#172033]">
      <header className="sticky top-0 z-20 border-b border-[#E7EAF0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[900px] items-center justify-between px-4 sm:px-6">
          <img src="/digiton-logo.png" alt="Digiton Technologies" className="h-8 w-auto object-contain sm:h-9" />
          <span className="inline-flex items-center rounded-full border border-[#00BF63]/20 bg-[#E8F8F0] px-3 py-1 text-xs font-semibold text-[#00A956]">
            Employee Onboarding Portal
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-[780px] px-4 py-8 sm:px-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#172033] sm:text-3xl">
            Employee Registration Form
          </h1>
          <p className="mt-2 text-sm text-[#667085]">
            Submit your personal, educational, and previous work experience details for admin review.
          </p>
        </div>

        {submittedId ? (
          <div className="mt-8 rounded-2xl border border-[#E7EAF0] bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F8F0] text-[#00A956]">
              <CheckCircle2 size={30} />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#172033]">Application Submitted!</h2>
            <p className="mt-2 text-sm text-[#667085]">
              Reference ID: <span className="font-semibold text-[#00A956]">{submittedId}</span>
            </p>
            <p className="mt-1 text-sm text-[#667085]">
              Our admin team will review your profile and assign your role, department, and salary.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-6 rounded-2xl border border-[#E7EAF0] bg-white p-6 shadow-xs sm:p-8">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {error}
              </div>
            )}

            {/* 1. Personal Details */}
            <div>
              <h2 className="text-sm font-bold text-[#172033]">1. Personal Details</h2>
              <div className="mt-3 flex items-center gap-4">
                <Avatar name={form.name || 'Employee'} size={64} src={form.photo || undefined} />
                <div>
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E7EAF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] hover:bg-slate-50"
                    >
                      <Camera size={14} /> Upload Photo
                    </button>
                    {form.photo && (
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, photo: '' }))}
                        className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{photoError || 'Optional profile photo'}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Full Name <span className="text-rose-500">*</span></span>
                  <div className="relative">
                    <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      required
                      placeholder="Enter full name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Email ID <span className="text-rose-500">*</span></span>
                  <div className="relative">
                    <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Mobile Number <span className="text-rose-500">*</span></span>
                  <div className="relative">
                    <Phone size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Date of Birth <span className="text-rose-500">*</span></span>
                  <div className="relative">
                    <Calendar size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="date"
                      required
                      max={new Date().toISOString().slice(0, 10)}
                      value={form.dob}
                      onChange={(e) => setForm({ ...form, dob: e.target.value })}
                      className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Gender <span className="text-rose-500">*</span></span>
                  <select
                    required
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Address <span className="text-rose-500">*</span></span>
                  <div className="relative">
                    <MapPin size={16} className="pointer-events-none absolute left-3.5 top-3.5 text-[#667085]" />
                    <textarea
                      required
                      rows={2}
                      placeholder="Full residential address"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className="w-full rounded-xl border border-[#E7EAF0] bg-white py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                    />
                  </div>
                </label>
              </div>
            </div>

            {/* 2. Educational Details */}
            <div className="border-t border-[#E7EAF0] pt-5">
              <h2 className="text-sm font-bold text-[#172033]">2. Educational Details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Highest Qualification <span className="text-rose-500">*</span></span>
                  <div className="relative">
                    <GraduationCap size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. B.E / B.Tech / MCA / M.Sc"
                      value={form.qualification}
                      onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                      className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Institution / University</span>
                  <div className="relative">
                    <BookOpen size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                    <input
                      type="text"
                      placeholder="College or university name"
                      value={form.institution}
                      onChange={(e) => setForm({ ...form, institution: e.target.value })}
                      className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Year of Passing</span>
                  <input
                    type="text"
                    placeholder="e.g. 2022"
                    value={form.yearOfPassing}
                    onChange={(e) => setForm({ ...form, yearOfPassing: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Percentage / CGPA</span>
                  <input
                    type="text"
                    placeholder="e.g. 82% or 8.4 CGPA"
                    value={form.percentage}
                    onChange={(e) => setForm({ ...form, percentage: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Specialization / Skills</span>
                  <input
                    type="text"
                    placeholder="e.g. Gen AI, Java Full Stack, Python, Testing"
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>
              </div>
            </div>

            {/* 3. Previous Working Experience */}
            <div className="border-t border-[#E7EAF0] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#172033]">3. Previous Working Experience</h2>
                <div className="inline-flex rounded-xl border border-[#E7EAF0] bg-[#F6F8FC] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, hasExperience: false }))}
                    className={`cursor-pointer rounded-lg px-3 py-1 font-semibold transition ${
                      !form.hasExperience ? 'bg-white text-[#00A956] shadow-xs' : 'text-[#667085]'
                    }`}
                  >
                    Fresher
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, hasExperience: true }))}
                    className={`cursor-pointer rounded-lg px-3 py-1 font-semibold transition ${
                      form.hasExperience ? 'bg-white text-[#00A956] shadow-xs' : 'text-[#667085]'
                    }`}
                  >
                    Experienced
                  </button>
                </div>
              </div>

              {form.hasExperience && (
                <div className="mt-4 space-y-3">
                  {experiences.map((exp, idx) => (
                    <div key={idx} className="rounded-xl border border-[#E7EAF0] bg-[#F8FAFC] p-3.5">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#172033]">Company #{idx + 1}</span>
                        {experiences.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setExperiences((prev) => prev.filter((_, i) => i !== idx))}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        )}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Company Name <span className="text-rose-500">*</span></span>
                          <div className="relative">
                            <Building2 size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                            <input
                              type="text"
                              required={form.hasExperience}
                              placeholder="Company name"
                              value={exp.company}
                              onChange={(e) => setExperiences((prev) => prev.map((it, i) => (i === idx ? { ...it, company: e.target.value } : it)))}
                              className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                            />
                          </div>
                        </label>

                        <label className="block">
                          <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Role / Designation <span className="text-rose-500">*</span></span>
                          <div className="relative">
                            <Briefcase size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#667085]" />
                            <input
                              type="text"
                              required={form.hasExperience}
                              placeholder="e.g. Trainer / Developer"
                              value={exp.role}
                              onChange={(e) => setExperiences((prev) => prev.map((it, i) => (i === idx ? { ...it, role: e.target.value } : it)))}
                              className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                            />
                          </div>
                        </label>

                        <label className="block">
                          <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Joining Date <span className="text-rose-500">*</span></span>
                          <input
                            type="date"
                            required={form.hasExperience}
                            max={new Date().toISOString().slice(0, 10)}
                            value={exp.joiningDate}
                            onChange={(e) => setExperiences((prev) => prev.map((it, i) => (i === idx ? { ...it, joiningDate: e.target.value } : it)))}
                            className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                          />
                        </label>

                        <label className="block">
                          <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Relieving Date <span className="text-rose-500">*</span></span>
                          <input
                            type="date"
                            required={form.hasExperience}
                            min={exp.joiningDate || undefined}
                            max={new Date().toISOString().slice(0, 10)}
                            value={exp.relievingDate}
                            onChange={(e) => setExperiences((prev) => prev.map((it, i) => (i === idx ? { ...it, relievingDate: e.target.value } : it)))}
                            className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setExperiences((prev) => [...prev, { company: '', role: '', joiningDate: '', relievingDate: '' }])}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#00BF63]/40 bg-[#E8F8F0] px-3.5 py-2 text-xs font-semibold text-[#00A956] transition hover:bg-[#00BF63] hover:text-white"
                  >
                    <Plus size={14} /> Add Another Company
                  </button>
                </div>
              )}
            </div>

            {/* 4. Emergency Contact & Bank / ID Details */}
            <div className="border-t border-[#E7EAF0] pt-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#172033]">
                <Landmark size={16} className="text-[#00A956]" />
                4. Identity, Emergency Contact &amp; Bank Details
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Aadhaar Number</span>
                  <input
                    type="text"
                    placeholder="12-digit Aadhaar number"
                    value={form.aadhaarNumber}
                    onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">PAN Number</span>
                  <input
                    type="text"
                    placeholder="e.g. ABCDE1234F"
                    value={form.panNumber}
                    onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm uppercase outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Emergency Contact Name</span>
                  <input
                    type="text"
                    placeholder="Parent / spouse / guardian name"
                    value={form.emergencyContactName}
                    onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Emergency Contact Mobile</span>
                  <input
                    type="tel"
                    placeholder="10-digit emergency number"
                    value={form.emergencyContactPhone}
                    onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Bank Name</span>
                  <input
                    type="text"
                    placeholder="e.g. HDFC / SBI / ICICI"
                    value={form.bankName}
                    onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">Bank Account Number</span>
                  <input
                    type="text"
                    placeholder="Account number"
                    value={form.bankAccountNo}
                    onChange={(e) => setForm({ ...form, bankAccountNo: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-xs font-semibold text-[#172033]">IFSC Code</span>
                  <input
                    type="text"
                    placeholder="e.g. HDFC0001234"
                    value={form.bankIfsc}
                    onChange={(e) => setForm({ ...form, bankIfsc: e.target.value.toUpperCase() })}
                    className="h-11 w-full rounded-xl border border-[#E7EAF0] bg-white px-3.5 text-sm uppercase outline-none focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
                  />
                </label>
              </div>
            </div>

            {/* 5. Document Uploads */}
            <div className="border-t border-[#E7EAF0] pt-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#172033]">
                  <ShieldCheck size={16} className="text-[#00A956]" />
                  5. Supporting Documents (PDF / Image, max 2 MB each)
                </h2>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { key: 'resume', label: 'Resume / CV', required: true },
                  { key: 'aadhaarDoc', label: 'Aadhaar Card', required: true },
                  { key: 'panDoc', label: 'PAN Card', required: true },
                  { key: 'schoolCert', label: 'Schooling Certificate (10th / 12th)', required: true },
                  { key: 'collegeCert', label: 'College Certificate (Degree / Marksheet)', required: true },
                  { key: 'experienceLetter', label: 'Experience / Relieving Letter', required: false },
                  { key: 'bankPassbook', label: 'Bank Passbook / Cancelled Cheque', required: false },
                ].map((doc) => {
                  const uploaded = documents[doc.key]
                  return (
                    <div key={doc.key} className="rounded-xl border border-[#E7EAF0] bg-[#F8FAFC] p-3">
                      <p className="text-xs font-semibold text-[#172033]">
                        {doc.label} {doc.required && <span className="text-rose-500">*</span>}
                      </p>
                      {uploaded ? (
                        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800">
                          <span className="flex items-center gap-1.5 truncate">
                            <FileText size={13} className="shrink-0" />
                            <span className="truncate">{uploaded.name}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setDocuments((prev) => {
                              const copy = { ...prev }
                              delete copy[doc.key]
                              return copy
                            })}
                            className="shrink-0 cursor-pointer text-rose-600 hover:text-rose-700"
                            aria-label={`Remove ${doc.label}`}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <label className="mt-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-[#00BF63] hover:text-[#00A956]">
                          <Upload size={13} />
                          <span>Choose PDF / Image</span>
                          <input
                            type="file"
                            accept="application/pdf,image/*"
                            hidden
                            onChange={(e) => onDocFile(doc.key, e.target.files?.[0])}
                          />
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex justify-end border-t border-[#E7EAF0] pt-4">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#00BF63] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#00A956] disabled:opacity-50"
              >
                {submitting && <Loader2 size={16} className="animate-spin" />}
                {submitting ? 'Submitting…' : 'Submit Employee Details'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
