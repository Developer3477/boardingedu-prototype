// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Timeline } from '@/components/enquiry/Timeline'
import type { EnquiryEvent } from '@/types/enquiry'

const base = {
  actorRole: 'school' as string | null,
  assigneeId: null as string | null,
  fromStatus: null as EnquiryEvent['fromStatus'],
  toStatus: null as EnquiryEvent['toStatus'],
  createdAt: '2027-01-01T10:00:00.000Z',
}

const events: EnquiryEvent[] = [
  { ...base, id: '1', kind: 'status', fromStatus: 'new', toStatus: 'contacted', note: null },
  {
    ...base,
    id: '2',
    kind: 'assigned',
    note: 'Assigned to Demo Agent (Demo Admissions Desk)',
  },
  { ...base, id: '3', kind: 'note', note: 'Called the family; visit on 14 March.' },
]

describe('Timeline', () => {
  it('says so plainly when nothing has happened yet', () => {
    render(<Timeline events={[]} />)
    expect(screen.getByText(/Nothing has happened on this enquiry yet/i)).toBeInTheDocument()
  })

  it('renders every event, in the order it was given', () => {
    render(<Timeline events={events} />)
    const items = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(items).toHaveLength(3)

    expect(within(items[0] as HTMLElement).getByText('Moved to Contacted')).toBeInTheDocument()
    expect(
      within(items[1] as HTMLElement).getByText('Assigned to an education agent'),
    ).toBeInTheDocument()
    expect(within(items[2] as HTMLElement).getByText('Note')).toBeInTheDocument()
  })

  it('shows the status move as from → to chips', () => {
    render(<Timeline events={[events[0] as EnquiryEvent]} />)
    const item = screen.getByRole('listitem')
    expect(within(item).getByText('New')).toBeInTheDocument()
    expect(within(item).getByText('Contacted')).toBeInTheDocument()
  })

  it('keeps the body of a note, and labels who wrote it', () => {
    render(<Timeline events={[events[2] as EnquiryEvent]} />)
    expect(screen.getByText(/Called the family/)).toBeInTheDocument()
    expect(screen.getByText('School office')).toBeInTheDocument()
  })

  it('puts a real time element on every event, for screen readers and for copying', () => {
    render(<Timeline events={events} />)
    for (const item of within(screen.getByRole('list')).getAllByRole('listitem')) {
      const time = item.querySelector('time')
      expect(time).not.toBeNull()
      expect(time?.getAttribute('datetime')).toBe('2027-01-01T10:00:00.000Z')
    }
  })
})
