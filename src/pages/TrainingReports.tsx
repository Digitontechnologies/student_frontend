import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CheckCircle2, Download, GraduationCap, IndianRupee, Loader2, Wallet } from 'lucide-react'
import { Card, CardHeader } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { StatCard } from '../components/ui/StatCard'
import { useToast } from '../components/ui/Toast'
import { api } from '../lib/api'
import { money, today } from '../lib/utils'

type TrainingReport = {
  totalTrainingStudents: number
  completedStudents: number
  ongoingStudents: number
  totalTrainingFees: number
  collectedFees: number
  pendingFees: number
  courseWise: { name: string; count: number }[]
  trainerWise: { name: string; count: number }[]
}

export default function TrainingReports() {
  const toast = useToast()
  const [data, setData] = useState<TrainingReport | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<TrainingReport>('/dashboard/training-reports')
      .then(setData)
      .catch((err: any) => toast(err.message || 'Could not load training reports'))
      .finally(() => setLoading(false))
  }, [])

  const exportCsv = () => {
    if (!data) return
    const lines = [
      'Digiton Technologies - Training Reports',
      `Generated,${today()}`,
      '',
      'Metric,Value',
      `Total Training Students,${data.totalTrainingStudents}`,
      `Completed Students,${data.completedStudents}`,
      `Ongoing Students,${data.ongoingStudents}`,
      `Total Training Fees,${data.totalTrainingFees}`,
      `Collected Fees,${data.collectedFees}`,
      `Pending Fees,${data.pendingFees}`,
      '',
      'Course,Students',
      ...data.courseWise.map((c) => `"${c.name}",${c.count}`),
      '',
      'Trainer,Students',
      ...data.trainerWise.map((t) => `"${t.name}",${t.count}`),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `digiton-training-report-${today()}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast('Training report exported')
  }

  if (loading || !data) {
    return (
      <>
        <PageHeader title="Training Reports" subtitle="Loading…" />
        <div className="flex justify-center py-24 text-slate-400"><Loader2 className="animate-spin" size={20} /></div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Training Reports"
        subtitle="Course-wise, trainer-wise, and fee analytics for Training Students"
        actions={<Button variant="secondary" icon={<Download size={16} />} onClick={exportCsv}>Export CSV</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Training Students" value={data.totalTrainingStudents} icon={GraduationCap} tone="blue" />
        <StatCard label="Training Fees" value={money(data.totalTrainingFees)} icon={IndianRupee} tone="green" />
        <StatCard label="Pending Fees" value={money(data.pendingFees)} icon={Wallet} tone="rose" />
        <StatCard label="Completed Students" value={data.completedStudents} icon={CheckCircle2} tone="purple" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Course-wise Students" subtitle="Training enrollments by course" />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.courseWise}>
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
          <CardHeader title="Trainer-wise Students" subtitle="Training students by assigned trainer" />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.trainerWise}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#5B5CE2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  )
}
