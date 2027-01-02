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
    // The tick has to follow the URL, not just the results: this is the assertion
    // Playwright's locator.check() makes, and it is the one that caught the
    // difference between "the filter applied" and "the box looks applied".
    expect(screen.getByRole('checkbox', { name: 'IB' })).toBeChecked()
  })

  it('narrows results by searching, and recovers when cleared', async () => {
    const user = userEvent.setup()
    render()

    await user.type(screen.getByLabelText(/Search by name, city, board or region/i), 'panchgani')
    expect(screen.getByText(`1 of ${SCHOOLS.length} schools`)).toBeInTheDocument()

    await user.clear(screen.getByLabelText(/Search by name, city, board or region/i))
    expect(screen.getByText(`${SCHOOLS.length} of ${SCHOOLS.length} schools`)).toBeInTheDocument()
  })

  it('names only the filters that are on when nothing matches', async () => {
    render('/schools?q=shillong&board=IB')

    expect(screen.getByText('No schools match those filters')).toBeInTheDocument()

    // The explanation names the search term and the board filter — and nothing else.
    const explanation = screen.getByText(/^Filters on:/)
    expect(explanation).toHaveTextContent('the search “shillong”')
    expect(explanation).toHaveTextContent('the board filter (IB)')
    expect(explanation).not.toHaveTextContent('fee filter')
    expect(explanation).not.toHaveTextContent('class filter')
    expect(explanation).not.toHaveTextContent('state filter')
  })

  it('offers to remove the filter that is actually costing results', async () => {
    const user = userEvent.setup()
    render('/schools?q=shillong&board=IB')

    const ibCount = SCHOOLS.filter((school) => school.boards.includes('IB')).length
    await user.click(screen.getByRole('button', { name: /Remove the search/ }))

    expect(screen.getByText(`${ibCount} of ${SCHOOLS.length} schools`)).toBeInTheDocument()
  })

  it('says so when removing one filter would not be enough', () => {
    render('/schools?q=shillong&state=Goa')
    expect(screen.getByText(/Removing any single one still leaves nothing/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Remove the/ })).not.toBeInTheDocument()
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
