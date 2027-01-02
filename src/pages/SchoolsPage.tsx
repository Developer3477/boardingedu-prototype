import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FilterPanel } from '@/components/FilterPanel'
import { SchoolCard } from '@/components/SchoolCard'
import { useFlipGrid } from '@/lib/motion/useFlip'
import { EmptyState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { SCHOOLS } from '@/data/schools'
import {
  EMPTY_FILTERS,
  SORT_OPTIONS,
  activeFilterGroups,
  countActiveFilters,
  filterSchools,
  getFeeBand,
  filtersToParams,
  joinLabels,
  parseFilters,
  parseSort,
  sortSchools,
  suggestRelaxation,
  type SchoolFilters,
  type SortId,
} from '@/lib/filters'
import { classLabel, formatFeeRange, pluralise } from '@/lib/format'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

interface ActiveChip {
  key: string
  label: string
  remove: (filters: SchoolFilters) => SchoolFilters
}

function buildChips(filters: SchoolFilters): ActiveChip[] {
  const chips: ActiveChip[] = []
  if (filters.q.trim() !== '') {
    chips.push({
      key: 'q',
      label: `“${filters.q.trim()}”`,
      remove: (current) => ({ ...current, q: '' }),
    })
  }
  for (const board of filters.boards) {
    chips.push({
      key: `board-${board}`,
      label: board,
      remove: (current) => ({ ...current, boards: current.boards.filter((item) => item !== board) }),
    })
  }
  for (const type of filters.boardingTypes) {
    chips.push({
      key: `boarding-${type}`,
      label: type,
      remove: (current) => ({
        ...current,
        boardingTypes: current.boardingTypes.filter((item) => item !== type),
      }),
    })
  }
  for (const gender of filters.genders) {
    chips.push({
      key: `gender-${gender}`,
      label: gender === "Girls' school" ? 'Girls only' : gender === "Boys' school" ? 'Boys only' : 'Co-educational',
      remove: (current) => ({
        ...current,
        genders: current.genders.filter((item) => item !== gender),
      }),
    })
  }
  if (filters.state !== '') {
    chips.push({
      key: 'state',
      label: filters.state,
      remove: (current) => ({ ...current, state: '' }),
    })
  }
  if (filters.feeBand !== '') {
    const label = getFeeBand(filters.feeBand)?.label ?? filters.feeBand
    chips.push({
      key: 'fee',
      label: `Fees: ${label}`,
      remove: (current) => ({ ...current, feeBand: '' }),
    })
  }
  if (filters.grade !== null) {
    chips.push({
      key: 'grade',
      label: `Teaches ${classLabel(filters.grade)}`,
      remove: (current) => ({ ...current, grade: null }),
    })
  }
  if (filters.scholarshipsOnly) {
    chips.push({
      key: 'scholarship',
      label: 'Scholarships',
      remove: (current) => ({ ...current, scholarshipsOnly: false }),
    })
  }
  return chips
}

export function SchoolsPage() {
  useDocumentTitle('Find a boarding school')
  const [searchParams, setSearchParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const filters = useMemo(() => parseFilters(searchParams), [searchParams])
  const sort = useMemo(() => parseSort(searchParams.get('sort')), [searchParams])

  const results = useMemo(
    () => sortSchools(filterSchools(SCHOOLS, filters), sort),
    [filters, sort],
  )
  // Filters rewrite the URL and the list with it. FLIP keeps the surviving cards
  // connected to where they were, so a filter change reads as movement rather
  // than a page that blinked.
  const resultsRef = useFlipGrid(results.map((school) => school.slug))
  const activeCount = countActiveFilters(filters)
  const chips = buildChips(filters)
  const activeGroups = useMemo(() => activeFilterGroups(filters), [filters])
  const relaxation = useMemo(() => suggestRelaxation(SCHOOLS, filters), [filters])

  // Only name the filters that are actually on. Naming them is the whole point:
  // "no results" alone leaves the visitor guessing which of eight controls did it.
  const emptyDescription = useMemo(() => {
    if (activeGroups.length === 0) {
      return 'Nothing in the demo set matches this view.'
    }
    const lead = `Filter${activeGroups.length === 1 ? '' : 's'} on: ${joinLabels(activeGroups.map((group) => group.label))}.`
    if (relaxation) {
      return `${lead} Removing ${relaxation.label} would show ${pluralise(relaxation.remaining, 'school')}.`
    }
    return `${lead} Removing any single one still leaves nothing, so relax two of them or start again.`
  }, [activeGroups, relaxation])

  const feeRange = useMemo(() => {
    if (results.length === 0) return null
    const mins = results.map((school) => school.annualFeeMin)
    const maxs = results.map((school) => school.annualFeeMax)
    return formatFeeRange(Math.min(...mins), Math.max(...maxs))
  }, [results])

  function updateFilters(next: SchoolFilters, nextSort: SortId = sort, replace = false) {
    setSearchParams(filtersToParams(next, nextSort), { replace })
  }

  function clearAll() {
    setSearchParams(filtersToParams(EMPTY_FILTERS, 'default'))
  }

  const panel = (idPrefix: string) => (
    <FilterPanel
      filters={filters}
      onChange={(next) => updateFilters(next)}
      onClear={clearAll}
      idPrefix={idPrefix}
    />
  )

  return (
    <>
      <section className="border-b border-sand bg-white">
        <div className="wrap py-10 sm:py-14">
          <p className="eyebrow text-gold-deep">Directory</p>
          <h1 className="display-1 mt-3 max-w-3xl">Find a boarding school that fits</h1>
          <p className="lede mt-4 max-w-2xl text-muted">
            {pluralise(SCHOOLS.length, 'fictional school')} across four regions, each with a fee band,
            boarding type and the classes it teaches. Filters update the address bar, so any view here
            can be shared.
          </p>
        </div>
      </section>

      <div className="wrap py-8 sm:py-10">
        <div className="lg:grid lg:grid-cols-[18rem_1fr] lg:gap-12">
          {/* Desktop filters */}
          <aside aria-label="Filters" className="hidden lg:block">
            <div className="sticky top-24 pb-10">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-navy">Filters</h2>
                {activeCount > 0 ? (
                  <Badge variant="soft">{activeCount} active</Badge>
                ) : null}
              </div>
              {panel('desktop')}
            </div>
          </aside>

          <div>
            {/* Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="sm:flex-1">
                <label htmlFor="school-search" className="mb-1.5 block text-sm font-medium text-navy">
                  Search by name, city, board or region
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="school-search"
                    value={filters.q}
                    onChange={(event) => updateFilters({ ...filters, q: event.target.value }, sort, true)}
                    placeholder="e.g. girls, IB, Panchgani"
                    className="pl-9"
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="sm:w-56">
                <label htmlFor="sort" className="mb-1.5 block text-sm font-medium text-navy">
                  Sort by
                </label>
                <Select
                  id="sort"
                  value={sort}
                  onChange={(event) => updateFilters(filters, parseSort(event.target.value))}
                  options={SORT_OPTIONS.map((option) => ({ value: option.id, label: option.label }))}
                />
              </div>

              <div className="lg:hidden">
                <Dialog open={filtersOpen} onOpenChange={setFiltersOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full sm:w-auto">
                      <SlidersHorizontal aria-hidden="true" />
                      Filters
                      {activeCount > 0 ? (
                        <Badge variant="navy" className="ml-1 px-1.5 py-0 text-[0.6875rem]">
                          {activeCount}
                        </Badge>
                      ) : null}
                    </Button>
                  </DialogTrigger>
                  <DialogContent title="Filters" description="Narrow the list. Results update as you choose." side="right">
                    {panel('mobile')}
                    <div className="mt-6 border-t border-sand pt-4">
                      <Button className="w-full" onClick={() => setFiltersOpen(false)}>
                        Show {results.length} {results.length === 1 ? 'school' : 'schools'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Result summary */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
              <p className="text-sm text-muted" aria-live="polite">
                <span className="font-semibold text-navy" data-testid="result-count">
                  {results.length} of {SCHOOLS.length} schools
                </span>
                {feeRange ? <span className="ml-2">· fees {feeRange}</span> : null}
              </p>
              {chips.length > 0 ? (
                <Button variant="ghost" size="sm" onClick={clearAll}>
                  <X aria-hidden="true" />
                  Clear all
                </Button>
              ) : null}
            </div>

            {chips.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Active filters">
                {chips.map((chip) => (
                  <li key={chip.key}>
                    <button
                      type="button"
                      onClick={() => updateFilters(chip.remove(filters))}
                      aria-label={`Remove filter: ${chip.label}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-sand-deep bg-white px-2.5 text-[0.8125rem] text-navy transition-colors hover:border-navy"
                    >
                      <span aria-hidden="true">{chip.label}</span>
                      <X className="size-3.5 text-muted" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {/* Results */}
            {results.length === 0 ? (
              <EmptyState
                className="mt-6"
                title="No schools match those filters"
                description={emptyDescription}
                action={
                  <div className="flex flex-wrap gap-3">
                    {relaxation ? (
                      <Button onClick={() => updateFilters(relaxation.without)}>
                        Remove {relaxation.label}
                      </Button>
                    ) : null}
                    <Button variant="outline" onClick={clearAll}>
                      Show all schools
                    </Button>
                  </div>
                }
              />
            ) : (
              <ul
                ref={resultsRef as unknown as React.RefObject<HTMLUListElement>}
                className="mt-6 grid list-none gap-5 sm:grid-cols-2"
              >
                {results.map((school) => (
                  <li key={school.slug} data-flip-key={school.slug} className="h-full">
                    <SchoolCard school={school} className="h-full" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
