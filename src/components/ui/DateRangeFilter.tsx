import { useState } from 'react'
import { Calendar } from 'lucide-react'
import { Button } from './Button'
import { Field, Input, Select } from './Field'
import { Modal } from './Modal'

export type DatePreset = 'All Dates' | 'Current Month' | 'Last 3 Months' | 'Custom Date'

/** Returns true if `dateStr` (YYYY-MM-DD) falls within the selected preset or custom range. */
export function matchesDateRange(dateStr: string, preset: DatePreset, from: string, to: string): boolean {
  if (preset === 'All Dates') return true
  if (!dateStr) return false
  const d = dateStr.slice(0, 10)
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const todayStr = `${yyyy}-${mm}-${dd}`

  if (preset === 'Current Month') {
    const start = `${yyyy}-${mm}-01`
    return d >= start && d <= todayStr
  }
  if (preset === 'Last 3 Months') {
    const past = new Date(now.getFullYear(), now.getMonth() - 2, 1)
    const start = `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}-01`
    return d >= start && d <= todayStr
  }
  // Custom Date
  if (from && d < from) return false
  if (to && d > to) return false
  return true
}

/** Compact date preset dropdown that opens a calendar modal for Custom Date Start/End selection. */
export function DateRangeFilter({
  preset,
  from,
  to,
  onPresetChange,
  onFromChange,
  onToChange,
}: {
  preset: DatePreset
  from: string
  to: string
  onPresetChange: (v: DatePreset) => void
  onFromChange: (v: string) => void
  onToChange: (v: string) => void
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [draftFrom, setDraftFrom] = useState(from)
  const [draftTo, setDraftTo] = useState(to)

  const handleSelect = (val: string) => {
    const next = val as DatePreset
    if (next === 'Custom Date') {
      setDraftFrom(from)
      setDraftTo(to)
      setModalOpen(true)
    } else {
      onPresetChange(next)
    }
  }

  const applyCustom = (e: React.FormEvent) => {
    e.preventDefault()
    onFromChange(draftFrom)
    onToChange(draftTo)
    onPresetChange('Custom Date')
    setModalOpen(false)
  }

  const clearCustom = () => {
    onFromChange('')
    onToChange('')
    onPresetChange('All Dates')
    setModalOpen(false)
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <Select
          aria-label="Date Filter"
          options={['All Dates', 'Current Month', 'Last 3 Months', 'Custom Date']}
          value={preset}
          onChange={(e) => handleSelect(e.target.value)}
          className="sm:w-40"
        />
        {preset === 'Custom Date' && (from || to) && (
          <button
            type="button"
            onClick={() => { setDraftFrom(from); setDraftTo(to); setModalOpen(true) }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#00BF63]/30 bg-[#E8F8F0] px-2.5 py-2 text-xs font-medium text-[#00A956] hover:bg-[#d5f4e4]"
            title="Change custom date range"
          >
            <Calendar size={13} />
            <span>{from || '…'} → {to || '…'}</span>
          </button>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Select Custom Date Range">
        <form onSubmit={applyCustom} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start Date">
              <Input
                type="date"
                required
                value={draftFrom}
                onChange={(e) => setDraftFrom(e.target.value)}
              />
            </Field>
            <Field label="End Date">
              <Input
                type="date"
                required
                min={draftFrom || undefined}
                value={draftTo}
                onChange={(e) => setDraftTo(e.target.value)}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={clearCustom}>Clear</Button>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Apply</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
