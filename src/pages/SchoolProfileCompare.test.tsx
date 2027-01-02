// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import { ComparePage } from '@/pages/ComparePage'
import { SchoolProfilePage } from '@/pages/SchoolProfilePage'
import { COMPARE_STORAGE_KEY } from '@/lib/compare'
import { renderPage } from '@/test/render'

const school = SCHOOLS[0]!

describe('SchoolProfilePage', () => {
  it('renders the school it was asked for, with the demo label', () => {
    renderPage(`/schools/${school.slug}`, <SchoolProfilePage />, '/schools/:slug')

    expect(screen.getByRole('heading', { level: 1, name: school.name })).toBeInTheDocument()
    expect(screen.getByText(/Demo data — fictional school/i)).toBeInTheDocument()
    expect(screen.getAllByText(school.summary).length).toBeGreaterThan(0)
    expect(screen.getByText(school.admissionNote)).toBeInTheDocument()
  })

  it('does not pretend a missing school exists', () => {
    renderPage('/schools/not-a-real-school', <SchoolProfilePage />, '/schools/:slug')
    expect(screen.getByRole('heading', { level: 1, name: /not in the demo set/i })).toBeInTheDocument()
  })

  it('gives the profile a working way into the enquiry form', () => {
    renderPage(`/schools/${school.slug}`, <SchoolProfilePage />, '/schools/:slug')

    const links = screen.getAllByRole('link', { name: /enquiry/i })
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(link).toHaveAttribute('href', `/enquiry/${school.slug}`)
    }
  })

  it('lets a visitor add the school to compare', async () => {
    const user = userEvent.setup()
    renderPage(`/schools/${school.slug}`, <SchoolProfilePage />, '/schools/:slug')

    const rail = screen.getByRole('complementary', { name: 'School summary' })
    await user.click(within(rail).getByRole('button', { name: /^Add .* to comparison$/ }))
    expect(within(rail).getByRole('button', { name: /^Remove .* from comparison$/ })).toBeInTheDocument()
  })
})

describe('ComparePage', () => {
  it('opens a shared link with that list already loaded', () => {
    renderPage(
      `/compare?schools=${SCHOOLS[0]!.slug},${SCHOOLS[1]!.slug},not-a-real-school`,
      <ComparePage />,
      '/compare',
    )

    const table = screen.getByRole('table')
    expect(within(table).getByRole('link', { name: SCHOOLS[0]!.name })).toBeInTheDocument()
    expect(within(table).getByRole('link', { name: SCHOOLS[1]!.name })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/Loaded 2 schools from a shared link/i)
  })

  it('ignores a link with no usable schools', () => {
    renderPage('/compare?schools=gone-one,gone-two', <ComparePage />, '/compare')
    expect(screen.getByText('Nothing to compare yet')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('explains the empty state instead of showing a blank table', () => {
    renderPage('/compare', <ComparePage />, '/compare')
    expect(screen.getByText('Nothing to compare yet')).toBeInTheDocument()
  })

  it('renders the schools already in the compare list', () => {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify([SCHOOLS[0]!.slug, SCHOOLS[1]!.slug]))
    renderPage('/compare', <ComparePage />, '/compare')

    const table = screen.getByRole('table')
    expect(table).toBeInTheDocument()
    expect(within(table).getByRole('link', { name: SCHOOLS[0]!.name })).toBeInTheDocument()
    expect(within(table).getByRole('link', { name: SCHOOLS[1]!.name })).toBeInTheDocument()
  })

  it('lays three schools out as one table with a column each, no sideways scroll', () => {
    const three = [SCHOOLS[0]!.slug, SCHOOLS[1]!.slug, SCHOOLS[2]!.slug]
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(three))
    renderPage('/compare', <ComparePage />, '/compare')

    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')
    // One sticky header row plus one row per attribute.
    expect(rows.length).toBe(15)

    const [, ...bodyRows] = rows
    for (const row of bodyRows) {
      expect(within(row).getAllByRole('cell').length).toBe(3)
    }
    expect(within(table).getAllByRole('columnheader').length).toBe(4)
    expect(within(table).getAllByRole('button', { name: /Remove .* from comparison/ })).toHaveLength(3)
    // The table must be laid out by the browser, never inside a scroller.
    expect(table.closest('[class*="overflow-x"]')).toBeNull()
  })

  it('drops a school that is no longer in the dataset', () => {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(['deleted-school']))
    renderPage('/compare', <ComparePage />, '/compare')
    expect(screen.getByText('Nothing to compare yet')).toBeInTheDocument()
  })

  it('removes a school from the comparison', async () => {
    const user = userEvent.setup()
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify([school.slug, SCHOOLS[1]!.slug]))
    renderPage('/compare', <ComparePage />, '/compare')

    const table = screen.getByRole('table')
    await user.click(within(table).getByRole('button', { name: new RegExp(`Remove ${school.name}`) }))
    expect(within(table).queryByRole('link', { name: school.name })).not.toBeInTheDocument()
  })
})
