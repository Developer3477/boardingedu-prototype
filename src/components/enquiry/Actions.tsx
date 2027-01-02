import { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { nextStatuses, statusMeta, type AgentOption, type EnquiryStatus } from '@/types/enquiry'
import { cn } from '@/lib/utils'

/**
 * Buttons for the statuses this enquiry can legally move to. Forward only:
 * `nextStatuses()` mirrors the database rule, and the database still has the
 * final say — a stale board that offers a backward move gets a clear refusal
 * instead of a silent no-op.
 */
export function StatusActions({
  status,
  busy,
  onMove,
}: {
  status: EnquiryStatus
  busy: boolean
  onMove: (next: EnquiryStatus) => void
}) {
  const options = nextStatuses(status)

  if (options.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted">
        This enquiry is closed. A closed enquiry cannot be reopened — a family can start a new one.
      </p>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((next) => (
        <Button
          key={next}
          variant={next === 'closed' ? 'outline' : 'primary'}
          size="sm"
          disabled={busy}
          onClick={() => onMove(next)}
        >
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {next === 'closed' ? 'Close enquiry' : `Move to ${statusMeta(next).label.toLowerCase()}`}
        </Button>
      ))}
    </div>
  )
}

/** Assign or clear the education agent on an enquiry. */
export function AgentPicker({
  agents,
  currentAgentId,
  busy,
  onAssign,
  error,
}: {
  agents: AgentOption[]
  currentAgentId: string | null
  busy: boolean
  onAssign: (agentId: string | null) => void
  error?: string | null
}) {
  const [selected, setSelected] = useState(currentAgentId ?? '')
  const [saved, setSaved] = useState(false)

  const value = agents.some((agent) => agent.userId === selected) ? selected : ''

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        setSaved(false)
        onAssign(value || null)
        setSaved(true)
      }}
    >
      <Label htmlFor="agent-picker">Education agent</Label>
      <div className="flex flex-wrap gap-2">
        <select
          id="agent-picker"
          className="h-11 min-w-0 flex-1 rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          value={value}
          onChange={(event) => {
            setSelected(event.target.value)
            setSaved(false)
          }}
          disabled={busy || agents.length === 0}
        >
          <option value="">No agent</option>
          {agents.map((agent) => (
            <option key={agent.userId} value={agent.userId}>
              {agent.fullName || 'Agent'} — {agent.agencyName}
              {agent.baseCity ? ` (${agent.baseCity})` : ''}
            </option>
          ))}
        </select>
        <Button type="submit" size="md" variant="outline" disabled={busy}>
          {busy ? 'Saving…' : 'Assign'}
        </Button>
      </div>
      {agents.length === 0 ? (
        <p className="text-xs leading-relaxed text-muted">
          No active agents yet. An administrator creates agent accounts and their agency profiles.
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-muted">
          Only active agents appear here. Assigning writes to the enquiry's timeline.
        </p>
      )}
      {error ? (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
      {saved && !error && !busy ? (
        <p className="flex items-center gap-1.5 text-xs text-forest-deep">
          <Check className="size-3.5" aria-hidden="true" />
          Assignment saved.
        </p>
      ) : null}
    </form>
  )
}

/** Add an internal note. Parents never see these — the policy decides, not this form. */
export function NoteForm({
  busy,
  onAdd,
  error,
  participant,
}: {
  busy: boolean
  onAdd: (note: string) => void
  error?: string | null
  participant: 'school' | 'agent' | 'admin'
}) {
  const [note, setNote] = useState('')
  const [empty, setEmpty] = useState(false)

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!note.trim()) {
          setEmpty(true)
          return
        }
        setEmpty(false)
        onAdd(note.trim())
        setNote('')
      }}
    >
      <Label htmlFor="note-body">Add a note</Label>
      <textarea
        id="note-body"
        rows={3}
        value={note}
        onChange={(event) => {
          setNote(event.target.value)
          setEmpty(false)
        }}
        aria-describedby="note-help"
        aria-invalid={empty ? true : undefined}
        className={cn(
          'w-full rounded-sm border border-sand-deep bg-white px-3 py-2 text-[0.9375rem] text-ink',
          'placeholder:text-muted/80 focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest',
          empty && 'border-red-600',
        )}
        placeholder="What was discussed, and what happens next?"
        maxLength={2000}
      />
      <p id="note-help" className="text-xs leading-relaxed text-muted">
        Notes are internal. The family sees status changes, never notes. Signed as{' '}
        {participant === 'school'
          ? 'school office'
          : participant === 'agent'
            ? 'education agent'
            : 'administrator'}
        .
      </p>
      {empty ? (
        <p role="alert" className="text-xs font-medium text-red-700">
          Write something first.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="sm" variant="forest" disabled={busy}>
        {busy ? 'Saving…' : 'Save note'}
      </Button>
    </form>
  )
}

/** Search box used by the dashboards. */
export function SearchField({
  value,
  onChange,
  label = 'Search',
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
}) {
  return (
    <div className="w-full sm:max-w-xs">
      <Label htmlFor="dashboard-search" className="sr-only">
        {label}
      </Label>
      <Input
        id="dashboard-search"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
