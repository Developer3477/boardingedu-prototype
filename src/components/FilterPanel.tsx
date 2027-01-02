import type { ReactNode } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { ALL_STATES, GRADE_RANGE } from '@/data/schools'
import { FEE_BANDS, hasActiveFilters, toggleValue, type SchoolFilters } from '@/lib/filters'
import { classLabel } from '@/lib/format'
import { BOARDS, BOARDING_TYPES, GENDERS } from '@/types/school'

interface FilterPanelProps {
  filters: SchoolFilters
  onChange: (next: SchoolFilters) => void
  onClear: () => void
  idPrefix: string
}

function Group({
  legend,
  children,
}: {
  legend: string
  children: ReactNode
}) {
  return (
    <fieldset className="border-t border-sand pt-5 first:border-t-0 first:pt-0">
      <legend className="mb-3 font-heading text-sm font-bold text-navy">{legend}</legend>
      <div className="space-y-2.5">{children}</div>
    </fieldset>
  )
}

function CheckRow({
  id,
  label,
  checked,
  onChange,
  hint,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  hint?: string
}) {
  return (
    // `min-h-11`: the row is the tap target, not the 18px box inside it.
    <div className="flex min-h-11 items-start gap-2.5 py-1">
      <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      <div className="-mt-0.5">
        <Label htmlFor={id} className="cursor-pointer font-normal leading-6 text-ink">
          {label}
        </Label>
        {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      </div>
    </div>
  )
}

export function FilterPanel({ filters, onChange, onClear, idPrefix }: FilterPanelProps) {
  const gradeOptions = Array.from(
    { length: GRADE_RANGE.max - GRADE_RANGE.min + 1 },
    (_, index) => {
      const value = GRADE_RANGE.min + index
      return { value: String(value), label: classLabel(value) }
    },
  )

  return (
    <div className="space-y-5">
      <Group legend="Board">
        {BOARDS.map((board) => {
          const id = `${idPrefix}-board-${board.replace(/\s+/g, '-')}`
          return (
            <CheckRow
              key={board}
              id={id}
              label={board}
              checked={filters.boards.includes(board)}
              onChange={() => onChange({ ...filters, boards: toggleValue(filters.boards, board) })}
            />
          )
        })}
      </Group>

      <Group legend="Boarding type">
        {BOARDING_TYPES.map((type) => {
          const id = `${idPrefix}-boarding-${type.replace(/\s+|&/g, '-')}`
          return (
            <CheckRow
              key={type}
              id={id}
              label={type}
              checked={filters.boardingTypes.includes(type)}
              onChange={() =>
                onChange({ ...filters, boardingTypes: toggleValue(filters.boardingTypes, type) })
              }
            />
          )
        })}
      </Group>

      <Group legend="Gender">
        {GENDERS.map((gender) => {
          const id = `${idPrefix}-gender-${gender.replace(/\s+|'/g, '-')}`
          return (
            <CheckRow
              key={gender}
              id={id}
              label={gender === 'Co-educational' ? 'Co-educational' : gender === "Girls' school" ? 'Girls only' : 'Boys only'}
              checked={filters.genders.includes(gender)}
              onChange={() => onChange({ ...filters, genders: toggleValue(filters.genders, gender) })}
            />
          )
        })}
      </Group>

      <Group legend="State">
        <Select
          id={`${idPrefix}-state`}
          aria-label="Filter by state"
          value={filters.state}
          onChange={(event) => onChange({ ...filters, state: event.target.value })}
          options={ALL_STATES.map((state) => ({ value: state, label: state }))}
          placeholder="Any state"
        />
      </Group>

      <Group legend="Annual fees">
        <div className="space-y-2.5" role="radiogroup" aria-label="Annual fee band">
          {[{ id: '', label: 'Any fee band' }, ...FEE_BANDS].map((band) => {
            const id = `${idPrefix}-fee-${band.id === '' ? 'any' : band.id}`
            return (
              <div key={id} className="flex items-start gap-2.5">
                <input
                  type="radio"
                  id={id}
                  name={`${idPrefix}-fee`}
                  checked={filters.feeBand === band.id}
                  onChange={() =>
                    onChange({ ...filters, feeBand: band.id as SchoolFilters['feeBand'] })
                  }
                  className="mt-1 size-[1.125rem] shrink-0 accent-forest"
                />
                <Label htmlFor={id} className="cursor-pointer font-normal leading-6 text-ink">
                  {band.label}
                </Label>
              </div>
            )
          })}
          <p className="text-xs leading-relaxed text-muted">
            A school appears if any of its annual fees fall inside the band. Fees are per year and
            exclude one-off admission charges.
          </p>
        </div>
      </Group>

      <Group legend="Class">
        <Select
          id={`${idPrefix}-grade`}
          aria-label="Filter by class"
          value={filters.grade === null ? '' : String(filters.grade)}
          onChange={(event) =>
            onChange({
              ...filters,
              grade: event.target.value === '' ? null : Number(event.target.value),
            })
          }
          options={gradeOptions}
          placeholder="Any class"
        />
        <p className="text-xs leading-relaxed text-muted">
          Shows schools that teach the class you pick.
        </p>
      </Group>

      <Group legend="Scholarships">
        <CheckRow
          id={`${idPrefix}-scholarship`}
          label="Only schools offering fee remissions"
          checked={filters.scholarshipsOnly}
          onChange={(checked) => onChange({ ...filters, scholarshipsOnly: checked })}
        />
      </Group>

      <div className="border-t border-sand pt-5">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={onClear}
          disabled={!hasActiveFilters(filters)}
        >
          Clear all filters
        </Button>
      </div>
    </div>
  )
}
