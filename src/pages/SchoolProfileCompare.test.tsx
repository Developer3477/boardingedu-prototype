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

  it('lets a visitor add the school to compare', async () => {
    const user = userEvent.setup()
    renderPage(`/schools/${school.slug}`, <SchoolProfilePage />, '/schools/:slug')

    const rail = screen.getByRole('complementary', { name: 'School summary' })
    await user.click(within(rail).getByRole('button', { name: /^Add .* to comparison$/ }))
    expect(within(rail).getByRole('button', { name: /^Remove .* from comparison$/ })).toBeInTheDocument()
  })
})

describe('ComparePage', () => {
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
