// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import { SchoolsPage } from '@/pages/SchoolsPage'
import { renderPage } from '@/test/render'

const render = (path = '/schools') => renderPage(path, <SchoolsPage />, '/schools')

describe('SchoolsPage', () => {
  it('lists every demo school by default', () => {
    render()
    expect(screen.getByText(`${SCHOOLS.length} of ${SCHOOLS.length} schools`)).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(SCHOOLS.length)
  })

  it('reads filters from the URL', () => {
    render('/schools?board=IB')
    const ibCount = SCHOOLS.filter((school) => school.boards.includes('IB')).length
    expect(screen.getByText(`${ibCount} of ${SCHOOLS.length} schools`)).toBeInTheDocument()
  })

  it('filters when a board checkbox is ticked, and shows a removable chip', async () => {
    const user = userEvent.setup()
    render()

    await user.click(screen.getByRole('checkbox', { name: 'IB' }))

    const ibCount = SCHOOLS.filter((school) => school.boards.includes('IB')).length
    expect(screen.getByText(`${ibCount} of ${SCHOOLS.length} schools`)).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Active filters' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove filter: IB' })).toBeInTheDocument()
  })

  it('narrows results by searching, and recovers when cleared', async () => {
    const user = userEvent.setup()
    render()

    await user.type(screen.getByLabelText(/Search by name, city, board or region/i), 'panchgani')
    expect(screen.getByText(`1 of ${SCHOOLS.length} schools`)).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/Search by name, city, board or region/i))
    expect(screen.getByText(`${SCHOOLS.length} of ${SCHOOLS.length} schools`)).toBeInTheDocument()
  })

  it('shows an empty state with a way out when nothing matches', async () => {
    const user = userEvent.setup()
    render('/schools?q=nothing-matches-this')

    expect(screen.getByText('No schools match those filters')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show all schools' }))
    expect(screen.getByText(`${SCHOOLS.length} of ${SCHOOLS.length} schools`)).toBeInTheDocument()
  })

  it('adds a school to the compare list and keeps it in the summary bar', async () => {
    const user = userEvent.setup()
    render()

    const firstCard = screen.getAllByRole('article')[0]!
    await user.click(within(firstCard).getByRole('button', { name: /^Add .* to comparison$/ }))

    expect(within(firstCard).getByRole('button', { name: /^Remove .* from comparison$/ })).toBeInTheDocument()
    expect(screen.getByText('1 school selected')).toBeInTheDocument()
  })
})
