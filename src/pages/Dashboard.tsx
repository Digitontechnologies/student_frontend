import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  Award, Briefcase, BriefcaseBusiness, CalendarCheck, CheckCircle2,
  GraduationCap, IndianRupee, Loader2, UserCheck, UserPlus, UserX, Wallet,
} from 'lucide-react'
import { Card, CardHeader } from '../components/ui/Card'
import { StatCard } from '../components/ui/StatCard'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { fmtDate, money } from '../lib/utils'
import { api } from '../lib/api'

type DashMode = 'TRAINING' | 'PLACEMENT'

const COLORS = ['#00BF63', '#5B5CE2', '#8B5CF6', '#14b8a6', '#f59e0b', '#00A956']

type TrainingStats = {
  totalTrainingStudents: number
  activeStudents: number
  completedStudents: number
  totalTrainingFees: number
  feesCollected: number
  pendingFees: number
  todaysAttendance: string
  newAdmissions: number
  revenueMonthly: { month: string; revenue: number; expenses: number }[]
  courseDistribution: { name: string; value: number }[]
  admissionsMonthly: { month: string; admissions: number }[]
  recentStudents: { id: string; name: string; course: string; admissionDate: string; status: string }[]
}

type PlacementStats = {
  totalPlacementStudents: number
  activeStudents: number
  placedStudents: number
  notPlacedStudents: number
  totalPlacementFees: number
  feesCollected: number
  pendingFees: number
  newAdmissions: number
  revenueMonthly: { month: string; revenue: number; expenses: number }[]
  roleDistribution: { name: string; value: number }[]
  admissionsMonthly: { month: string; admissions: number }[]
  recentStudents: { id: string; name: string; role: string; admissionDate: string; status: string }[]
}

const EMPTY_TRAINING: TrainingStats = {
  totalTrainingStudents: 0,
  activeStudents: 0,
  completedStudents: 0,
  totalTrainingFees: 0,
  feesCollected: 0,
  pendingFees: 0,
  todaysAttendance: '—',
  newAdmissions: 0,
  revenueMonthly: [],
  courseDistribution: [],
  admissionsMonthly: [],
  recentStudents: [],
}

const EMPTY_PLACEMENT: PlacementStats = {
  totalPlacementStudents: 0,
  activeStudents: 0,
  placedStudents: 0,
  notPlacedStudents: 0,
  totalPlacementFees: 0,
  feesCollected: 0,
  pendingFees: 0,
  newAdmissions: 0,
  revenueMonthly: [],
  roleDistribution: [],
  admissionsMonthly: [],
  recentStudents: [],
}

export default function Dashboard() {
  const [mode, setMode] = useState<DashMode>('TRAINING')
  const [training, setTraining] = useState<TrainingStats | null>(null)
  const [placement, setPlacement] = useState<PlacementStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    if (mode === 'TRAINING') {
      api.get<TrainingStats>(`/dashboard/training-stats?_=${Date.now()}`)
        .then((d) => { if (active) setTraining(d) })
        .catch(() => { if (active) setTraining(EMPTY_TRAINING) })
        .finally(() => { if (active) setLoading(false) })
    } else {
      api.get<PlacementStats>(`/dashboard/placement-stats?_=${Date.now()}`)
        .then((d) => { if (active) setPlacement(d) })
        .catch(() => { if (active) setPlacement(EMPTY_PLACEMENT) })
        .finally(() => { if (active) setLoading(false) })
    }
    return () => { active = false }
  }, [mode])

  const isTraining = mode === 'TRAINING'
  const activeData = isTraining ? training : placement

  return (
    <>
      {/* Dashboard Header + Training / Placement Segmented Switcher */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome back! Here&apos;s what&apos;s happening at your institute today.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Dashboard view mode"
          className="inline-flex w-fit items-center gap-1 rounded-2xl border border-[#E7EAF0] bg-white p-1 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isTraining}
            onClick={() => setMode('TRAINING')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              isTraining
                ? 'bg-[#00BF63] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <GraduationCap size={15} />
            Training
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isTraining}
            onClick={() => setMode('PLACEMENT')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
              !isTraining
                ? 'bg-[#5B5CE2] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <BriefcaseBusiness size={15} />
            Placement
          </button>
        </div>
      </div>

      {loading && !activeData ? (
        <div className="flex justify-center py-24 text-slate-400">
          <Loader2 className="animate-spin" size={22} />
        </div>
      ) : isTraining && training ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Training Students" value={training.totalTrainingStudents} icon={GraduationCap} tone="green" />
            <StatCard label="Active Students" value={training.activeStudents} icon={UserCheck} tone="green" />
            <StatCard label="Completed Students" value={training.completedStudents} icon={Award} tone="purple" />
            <StatCard label="Total Training Fees" value={money(training.totalTrainingFees)} icon={IndianRupee} tone="blue" />
            <StatCard label="Fees Collected" value={money(training.feesCollected)} icon={CheckCircle2} tone="green" />
            <StatCard label="Pending Fees" value={money(training.pendingFees)} icon={Wallet} tone="rose" />
            <StatCard label="Today's Attendance" value={training.todaysAttendance} icon={CalendarCheck} tone="green" />
            <StatCard label="New Admissions" value={training.newAdmissions} icon={UserPlus} tone="purple" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title="Revenue vs Expenses" subtitle="Training revenue & institute expenses (Last 6 months)" />
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={training.revenueMonthly}>
                    <defs>
                      <linearGradient id="tRev" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#00BF63" stopOpacity={0.3} /><stop offset="95%" stopColor="#00BF63" stopOpacity={0} /></linearGradient>
                      <linearGradient id="tExp" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} /><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                    <Tooltip formatter={(v) => money(Number(v))} />
                    <Legend />
                    <Area type="monotone" dataKey="revenue" stroke="#00BF63" strokeWidth={2.5} fill="url(#tRev)" />
                    <Area type="monotone" dataKey="expenses" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#tExp)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader title="Students by Course" subtitle="Training enrollment distribution" />
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={training.courseDistribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                      {training.courseDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Monthly Admissions" subtitle="Training enrollments" />
              <div className="h-64 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={training.admissionsMonthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="admissions" fill="#00BF63" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader title="Fees Collection Trends" subtitle="Training collections (Last 6 months)" />
              <div className="h-64 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={training.revenueMonthly}>
                    <defs>
                      <linearGradient id="tFee" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#5B5CE2" stopOpacity={0.3} /><stop offset="95%" stopColor="#5B5CE2" stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                    <Tooltip formatter={(v) => money(Number(v))} />
                    <Area type="monotone" dataKey="revenue" name="Fees Collected" stroke="#5B5CE2" strokeWidth={2.5} fill="url(#tFee)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Recent Training Admissions"
              action={<Link to="/students" className="text-sm font-medium text-brand-600 hover:text-brand-700 hover:underline">View all</Link>}
            />
            <ul className="divide-y divide-slate-100 p-2">
              {training.recentStudents.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-3 py-3">
                  <Avatar name={s.name} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/students/${s.id}`} className="truncate text-sm font-medium text-slate-800 hover:text-[#00A956]">{s.name}</Link>
                    <p className="truncate text-xs text-slate-500">{s.course} · {fmtDate(s.admissionDate)}</p>
                  </div>
                  <Badge>{s.status}</Badge>
                </li>
              ))}
              {training.recentStudents.length === 0 && (
                <li className="p-8 text-center text-sm text-slate-400">No training admissions yet</li>
              )}
            </ul>
          </Card>
        </div>
      ) : placement ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Placement Students" value={placement.totalPlacementStudents} icon={Briefcase} tone="purple" />
            <StatCard label="Active Candidates" value={placement.activeStudents} icon={UserCheck} tone="blue" />
            <StatCard label="Placed Students" value={placement.placedStudents} icon={Award} tone="green" />
            <StatCard label="Total Placement Fees" value={money(placement.totalPlacementFees)} icon={IndianRupee} tone="blue" />
            <StatCard label="Fees Collected" value={money(placement.feesCollected)} icon={CheckCircle2} tone="green" />
            <StatCard label="Pending Fees" value={money(placement.pendingFees)} icon={Wallet} tone="rose" />
            <StatCard label="Not Placed Students" value={placement.notPlacedStudents} icon={UserX} tone="amber" />
            <StatCard label="New Admissions" value={placement.newAdmissions} icon={UserPlus} tone="purple" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title="Revenue vs Expenses" subtitle="Placement revenue & institute expenses (Last 6 months)" />
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={placement.revenueMonthly}>
                    <defs>
                      <linearGradient id="pRev" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#5B5CE2" stopOpacity={0.3} /><stop offset="95%" stopColor="#5B5CE2" stopOpacity={0} /></linearGradient>
                      <linearGradient id="pExp" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} /><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                    <Tooltip formatter={(v) => money(Number(v))} />
                    <Legend />
                    <Area type="monotone" dataKey="revenue" stroke="#5B5CE2" strokeWidth={2.5} fill="url(#pRev)" />
                    <Area type="monotone" dataKey="expenses" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#pExp)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader title="Candidates by Target Role" subtitle="Placement role distribution" />
              <div className="h-72 p-4">
                {placement.roleDistribution.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">No placement candidates yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={placement.roleDistribution} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                        {placement.roleDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Monthly Admissions" subtitle="Placement enrollments" />
              <div className="h-64 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={placement.admissionsMonthly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="admissions" fill="#5B5CE2" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader title="Fees Collection Trends" subtitle="Placement collections (Last 6 months)" />
              <div className="h-64 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={placement.revenueMonthly}>
                    <defs>
                      <linearGradient id="pFee" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.3} /><stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v / 1000}k`} />
                    <Tooltip formatter={(v) => money(Number(v))} />
                    <Area type="monotone" dataKey="revenue" name="Fees Collected" stroke="#8B5CF6" strokeWidth={2.5} fill="url(#pFee)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Recent Placement Admissions"
              action={<Link to="/placement-students" className="text-sm font-medium text-[#5B5CE2] hover:underline">View all</Link>}
            />
            <ul className="divide-y divide-slate-100 p-2">
              {placement.recentStudents.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-3 py-3">
                  <Avatar name={s.name} />
                  <div className="min-w-0 flex-1">
                    <Link to={`/placement-students/${s.id}`} className="truncate text-sm font-medium text-slate-800 hover:text-[#5B5CE2]">{s.name}</Link>
                    <p className="truncate text-xs text-slate-500">{s.role} · {fmtDate(s.admissionDate)}</p>
                  </div>
                  <Badge tone="purple">{s.status}</Badge>
                </li>
              ))}
              {placement.recentStudents.length === 0 && (
                <li className="p-8 text-center text-sm text-slate-400">No placement admissions yet</li>
              )}
            </ul>
          </Card>
        </div>
      ) : null}
    </>
  )
}
