import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Briefcase, CheckCircle2, Download, IndianRupee, Loader2, UserX, Wallet } from 'lucide-react'
import { Card, CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { StatCard } from '../components/ui/StatCard'
import { useToast } from '../components/ui/Toast'
import { api } from '../lib/api'
import { money, today } from '../lib/utils'

type PlacementReport = {
  totalPlacementStudents: number
  placedStudents: number
  notPlacedStudents: number
  activeStudents: number
  totalPlacementFees: number
  amountCollected: number
  pendingFees: number
  totalInterviews: number
  selectedCount: number
  rejectedCount: number
  pendingInterviewCount: number
  requirementWise: { name: string; count: number }[]
}

export default function PlacementReports() {
  const toast = useToast()
  const [data, setData] = useState<PlacementReport | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<PlacementReport>('/dashboard/placement-reports')
      .then(setData)
      .catch((err: any) => toast(err.message || 'Could not load placement reports'))
      .finally(() => setLoading(false))
  }, [])

  const exportCsv = () => {
    if (!data) return
    const lines = [
      'Digiton Technologies - Placement Reports',
      `Generated,${today()}`,
      '',
      'Metric,Value',
      `Total Placement Students,${data.totalPlacementStudents}`,
      `Placed Students,${data.placedStudents}`,
      `Not Placed Students,${data.notPlacedStudents}`,
      `Total Placement Fees,${data.totalPlacementFees}`,
      `Amount Collected,${data.amountCollected}`,
      `Pending Fees,${data.pendingFees}`,
      `Total Interviews,${data.totalInterviews}`,
      `Selected,${data.selectedCount}`,
      `Rejected,${data.rejectedCount}`,
      '',
      'Placement Requirement,Candidates',
      ...data.requirementWise.map((r) => `"${r.name}",${r.count}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `digiton-placement-report-${today()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast('Placement report exported')
  }

  if (loading || !data) {
    return (
      <>
        <PageHeader title="Placement Reports" subtitle="Loading…" />
        <div className="flex justify-center py-24 text-slate-400"><Loader2 className="animate-spin" size={20} /></div>
      </>
    )
  }

  const interviewStats = [
    { name: 'Total Interviews', count: data.totalInterviews },
    { name: 'Selected', count: data.selectedCount },
    { name: 'Rejected', count: data.rejectedCount },
    { name: 'In Progress', count: data.pendingInterviewCount },
  ]

  return (
    <>
      <PageHeader
        title="Placement Reports"
        subtitle="Candidate requirements, fee collections, interviews and placement outcomes"
        actions={<Button variant="secondary" icon={<Download size={16} />} onClick={exportCsv}>Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Placement Students" value={data.totalPlacementStudents} icon={Briefcase} tone="blue" />
        <StatCard label="Total Placement Fees" value={money(data.totalPlacementFees)} icon={IndianRupee} tone="green" />
        <StatCard label="Amount Collected" value={money(data.amountCollected)} icon={CheckCircle2} tone="green" />
        <StatCard label="Pending Fees" value={money(data.pendingFees)} icon={Wallet} tone="rose" />
        <StatCard label="Placed Students" value={data.placedStudents} icon={CheckCircle2} tone="purple" />
        <StatCard label="Not Placed Students" value={data.notPlacedStudents} icon={UserX} tone="amber" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Placement Requirement-wise Candidates" subtitle="Candidates grouped by target job role" />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.requirementWise}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#00BF63" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Interview & Selection Statistics" subtitle={`${data.totalInterviews} total interviews recorded`} />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={interviewStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  )
}
