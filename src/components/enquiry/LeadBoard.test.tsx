// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { LeadBoard } from '@/components/enquiry/LeadBoard'
import type { EnquirySummary } from '@/types/enquiry'

function makeEnquiry(overrides: Partial<EnquirySummary>): EnquirySummary {
  return {
    id: 'e1',
    schoolId: 's1',
    schoolName: 'Kaveri Valley International School',
    schoolSlug: 'kaveri-valley',
    studentName: 'Aarav',
    studentGrade: 7,
    status: 'new',
    assignedAgentId: null,
    assignedAgentName: null,
    parentName: 'Parent A',
    contactEmail: 'parent@example.test',
    createdAt: '2027-01-01T09:00:00.000Z',
    updatedAt: '2027-01-01T09:30:00.000Z',
    ...overrides,
  }
}

const enquiries: EnquirySummary[] = [
  makeEnquiry({ id: 'e1', studentName: 'Aarav', status: 'new' }),
  makeEnquiry({
    id: 'e2',
    studentName: 'Meera',
    status: 'contacted',
    assignedAgentName: 'Demo Agent',
    assignedAgentId: 'agent-1',
  }),
]

function renderBoard(props: Partial<Parameters<typeof LeadBoard>[0]> = {}) {
  return render(
    <MemoryRouter>
      <LeadBoard
        enquiries={enquiries}
        detailHref={(id) => `/app/leads/${id}`}
        busyId={null}
        onAdvance={() => {}}
        {...props}
      />
    </MemoryRouter>,
  )
}

describe('LeadBoard', () => {
  it('has one column per status, in workflow order', () => {
    renderBoard()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)
    expect(headings).toEqual(['New', 'Contacted', 'Visit booked', 'Offer', 'Closed'])
  })

  it('puts each lead in the column for its status and says when one is empty', () => {
    renderBoard()
    const newColumn = screen.getByRole('region', { name: 'New' })
    const contactedColumn = screen.getByRole('region', { name: 'Contacted' })

    expect(within(newColumn).getByText('Aarav')).toBeInTheDocument()
    expect(within(contactedColumn).getByText('Meera')).toBeInTheDocument()
    expect(within(contactedColumn).queryByText('Aarav')).not.toBeInTheDocument()

    // Offer and Closed are empty here.
    expect(within(screen.getByRole('region', { name: 'Offer' })).getByText('Nothing here')).toBeInTheDocument()
  })

  it('shows who a lead is assigned to, or says nobody is', () => {
    renderBoard()
    expect(screen.getByText('Agent: Demo Agent')).toBeInTheDocument()
    expect(screen.getByText('No agent assigned')).toBeInTheDocument()
  })

  it('offers exactly the next step on each card, and calls back with it', async () => {
    const onAdvance = vi.fn()
    const user = userEvent.setup()
    renderBoard({ onAdvance })

    const newColumn = screen.getByRole('region', { name: 'New' })
    await user.click(within(newColumn).getByRole('button', { name: /Contacted/ }))

    expect(onAdvance).toHaveBeenCalledWith('e1', 'contacted')
  })

  it('disables the card action while that card is saving', () => {
    renderBoard({ busyId: 'e1' })
    const newColumn = screen.getByRole('region', { name: 'New' })
    const button = within(newColumn).getByRole('button', { name: /Saving/ })
    expect(button).toBeDisabled()
  })

  it('links each card to its detail page without nesting links', () => {
    renderBoard()
    const link = screen.getByRole('link', { name: 'Aarav' })
    expect(link).toHaveAttribute('href', '/app/leads/e1')
    expect(link.querySelector('button')).toBeNull()
  })
})
