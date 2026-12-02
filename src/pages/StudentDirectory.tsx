import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { StudentCardGrid } from '../components/students/StudentCardGrid'
import { useStudents } from '../hooks/useStudents'
import { useApiList } from '../hooks/useOptions'
import { calcNet, calcPaid, calcPending } from '../lib/students'
import type { Course } from '../data/mock'
import type { StudentRow } from '../types/student'

/** Independent student card directory filtered strictly by program_type (TRAINING or PLACEMENT). */
export default function StudentDirectory({ variant }: { variant: 'TRAINING' | 'PLACEMENT' }) {
  const navigate = useNavigate()
  const { students, loading } = useStudents(variant)
  const courses = useApiList<Course>('/courses')

  const isPlacement = variant === 'PLACEMENT'
  const title = isPlacement ? 'All Placement Students' : 'All Training Students'
  const subtitle = isPlacement
    ? 'Browse all Placement candidates'
    : 'Browse all Training students'

  const rows: StudentRow[] = useMemo(
    () =>
      students
        .filter((s) => (s.programType || s.purpose || 'TRAINING') === variant)
        .map((s) => ({ ...s, netFees: calcNet(s), paid: calcPaid(s), pending: calcPending(s) })),
    [students, variant],
  )

  if (loading) {
    return (
      <>
        <PageHeader title={title} subtitle={subtitle} />
        <div className="flex items-center justify-center gap-3 py-24 text-slate-400">
          <Loader2 className="animate-spin" size={20} /> Loading students…
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <StudentCardGrid
        rows={rows}
        variant={variant}
        searchKeys={
          isPlacement
            ? ['name', 'id', 'phone', 'email', 'placementRole', 'placementTargetRole']
            : ['name', 'id', 'phone', 'email', 'course', 'batch']
        }
        filters={
          isPlacement
            ? [{ key: 'placementStatus', label: 'Placement Status', options: ['In Progress', 'Placed', 'Not Placed', 'Hold', 'Return'] }]
            : [
                { key: 'course', label: 'Courses', options: courses.map((c) => c.name) },
                { key: 'status', label: 'Status', options: ['Active', 'Inactive'] },
              ]
        }
        onViewProfile={(r) => navigate(isPlacement ? `/placement-students/${r.id}` : `/students/${r.id}`)}
      />
    </>
  )
}
