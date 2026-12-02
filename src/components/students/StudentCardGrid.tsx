import { useMemo, useState } from 'react'
import { Award, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Select } from '../ui/Field'
import type { StudentRow } from '../../types/student'

type FilterDef = {
  key: keyof StudentRow
  label: string
  options: string[]
}

/** Minimal iOS-style profile card grid with large avatar (4 per row). */
export function StudentCardGrid({
  rows,
  variant,
  searchKeys,
  filters,
  onViewProfile,
  renderActions,
}: {
  rows: StudentRow[]
  variant: 'TRAINING' | 'PLACEMENT'
  searchKeys: (keyof StudentRow)[]
  filters: FilterDef[]
  onViewProfile: (r: StudentRow) => void
  renderActions?: (r: StudentRow) => React.ReactNode
}) {
  const [q, setQ] = useState('')
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const [page, setPage] = useState(1)
  const pageSize = 12

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    const list = rows.filter((r) => {
      if (term) {
        const hit = searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(term))
        if (!hit) return false
      }
      for (const f of filters) {
        const val = filterValues[String(f.key)] || ''
        if (val && String(r[f.key] ?? '') !== val) return false
      }
      return true
    })
    if (variant === 'PLACEMENT') {
      list.sort((a, b) => {
        const ap = (a.placementStatus || '') === 'Placed' ? 0 : 1
        const bp = (b.placementStatus || '') === 'Placed' ? 0 : 1
        return ap - bp
      })
    }
    return list
  }, [rows, q, filterValues, searchKeys, filters, variant])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  return (
    <div className="space-y-5">
      {/* Search & Filter Toolbar */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1) }}
              placeholder="Search by name, ID, phone, email…"
              className="h-10 w-full rounded-xl border border-[#E7EAF0] bg-white pl-10 pr-3.5 text-sm text-[#172033] outline-none transition focus:border-[#00BF63] focus:ring-4 focus:ring-[#E8F8F0]"
            />
          </div>
          {filters.map((f) => (
            <div key={String(f.key)} className="w-48">
              <Select
                options={[`All ${f.label}`, ...f.options]}
                value={filterValues[String(f.key)] || `All ${f.label}`}
                onChange={(e) => {
                  const val = e.target.value
                  setFilterValues((prev) => ({
                    ...prev,
                    [String(f.key)]: val === `All ${f.label}` ? '' : val,
                  }))
                  setPage(1)
                }}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Minimal iOS Cards (4 per row) */}
      {paged.length === 0 ? (
        <Card className="p-12 text-center text-sm text-slate-400">
          No {variant === 'PLACEMENT' ? 'placement' : 'training'} students found
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {paged.map((r) => {
            const primaryRole = variant === 'PLACEMENT'
              ? (r.placementTargetRole || r.placementRole || '—')
              : (r.course || '—')
            const statusText = variant === 'PLACEMENT' ? (r.placementStatus || 'In Progress') : r.status
            const isPlaced = variant === 'PLACEMENT' && statusText === 'Placed'
            const statusDot =
              statusText === 'Active' || statusText === 'Placed'
                ? 'bg-emerald-500'
                : statusText === 'Not Placed' || statusText === 'Inactive'
                  ? 'bg-rose-500'
                  : 'bg-amber-500'

            return (
              <div
                key={r.id}
                className={`group flex flex-col items-center rounded-[28px] p-5 text-center transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] ${
                  isPlaced
                    ? 'border-2 border-emerald-400 bg-gradient-to-b from-emerald-50/90 via-white to-amber-50/40 shadow-[0_10px_28px_rgba(0,191,99,0.18)] hover:shadow-[0_16px_36px_rgba(0,191,99,0.24)]'
                    : 'border border-black/[0.06] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.05)] hover:shadow-[0_14px_32px_rgba(0,0,0,0.09)]'
                }`}
              >
                {/* Top Row: ID + Status */}
                <div className="flex w-full items-center justify-between">
                  <span className="font-mono text-[11px] font-medium text-slate-400">{r.id}</span>
                  {isPlaced ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                      <Award size={12} />
                      Placed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                      <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
                      {statusText}
                    </span>
                  )}
                </div>

                {/* Big Profile Image */}
                <div
                  className={`mt-4 rounded-full p-1 shadow-[0_8px_20px_rgba(0,0,0,0.08)] transition-transform duration-200 group-hover:scale-[1.03] ${
                    isPlaced ? 'ring-4 ring-emerald-400/75' : 'ring-2 ring-[#F5F5F7]'
                  }`}
                >
                  <Avatar name={r.name} size={112} src={r.photo} />
                </div>

                {/* Name + Course / Target Role */}
                <h3 className="mt-4 w-full truncate text-base font-semibold tracking-tight text-slate-900">
                  {r.name}
                </h3>
                <p className="mt-1 inline-block max-w-full truncate rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-medium text-[#00A956]">
                  {primaryRole}
                </p>

                {/* iOS Pill Action */}
                <div className="mt-auto flex w-full items-center gap-1.5 pt-5">
                  <button
                    type="button"
                    onClick={() => onViewProfile(r)}
                    className={`flex-1 cursor-pointer rounded-2xl py-2.5 text-xs font-semibold transition-colors ${
                      isPlaced
                        ? 'bg-[#00BF63] text-white hover:bg-[#00A956]'
                        : 'bg-[#E8F8F0] text-[#00A956] hover:bg-[#00BF63] hover:text-white'
                    }`}
                  >
                    View Profile
                  </button>
                  {renderActions && <div className="flex items-center gap-0.5">{renderActions(r)}</div>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-slate-500">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              icon={<ChevronLeft size={14} />}
            >
              Prev
            </Button>
            <span className="px-2 font-medium text-slate-700">
              Page {safePage} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              icon={<ChevronRight size={14} />}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
