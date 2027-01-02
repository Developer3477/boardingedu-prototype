// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import { matchSchools, scoreSchool, type MatchAnswers } from '@/lib/match'
import { QuizPage } from '@/pages/QuizPage'
import { renderPage } from '@/test/render'

describe('QuizPage', () => {
  it('explains what will happen before anything is answered', () => {
    renderPage('/quiz', <QuizPage />, '/quiz')

    expect(
      screen.getByRole('heading', { level: 1, name: /answer five questions/i }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Answer anything on the left/i)).toBeInTheDocument()
    expect(screen.queryAllByRole('listitem').length).toBeGreaterThan(0) // illustration only
    expect(screen.queryByText(/schools scored/)).not.toBeInTheDocument()
  })

  it('scores every school as soon as one answer arrives', () => {
    renderPage('/quiz?class=7', <QuizPage />, '/quiz')

    const expected = matchSchools({
      entryClass: 7,
      boarding: 'either',
      feeCeiling: null,
      board: 'any',
      gender: 'either',
      priorities: [],
    })

    expect(screen.getByText(`${expected.length} schools scored`, { exact: false })).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: /open the profile/i })
    expect(links).toHaveLength(expected.length)
    // The first result on screen really is the highest scorer from the rules.
    const firstSchool = screen.getAllByRole('heading', { level: 3 })[0]!
    expect(firstSchool.textContent).toContain(expected[0]!.school.name)
  })

  it('shows why a school earned its points and what cost it', () => {
    renderPage('/quiz?class=7&boarding=weekly&fee=500000', <QuizPage />, '/quiz')

    expect(screen.getAllByText('Points for').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Against').length).toBeGreaterThan(0)
    expect(screen.getByText(/arithmetic, not advice/i)).toBeInTheDocument()
  })

  it('keeps the answers in the URL so the page can be refreshed or shared', async () => {
    const user = userEvent.setup()
    renderPage('/quiz', <QuizPage />, '/quiz')

    await user.selectOptions(screen.getByLabelText(/class you are asking about/i), '7')
    expect(screen.getByText(/schools scored/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /clear answers/i }))
    expect(screen.queryByText(/schools scored/)).not.toBeInTheDocument()
    expect(screen.getByText(/Answer anything on the left/i)).toBeInTheDocument()
  })

  it('ignores a junk link instead of inventing answers', () => {
    renderPage('/quiz?class=99&boarding=spaceship&fee=free', <QuizPage />, '/quiz')
    expect(screen.getByText(/Answer anything on the left/i)).toBeInTheDocument()
  })

  it('puts a priority the school cannot meet under "Against", not "Points for"', () => {
    const answers: MatchAnswers = {
      entryClass: null,
      boarding: 'either',
      feeCeiling: null,
      board: 'any',
      gender: 'either',
      priorities: ['airport'],
    }
    const results = SCHOOLS.map((school) => scoreSchool(school, answers))
    const miss = results.find((result) => result.misses.some((factor) => factor.id === 'priority:airport'))
    const hit = results.find((result) => result.factors.some((factor) => factor.id === 'priority:airport' && factor.met))
    expect(miss).toBeDefined()
    expect(hit).toBeDefined()

    renderPage('/quiz?priorities=airport', <QuizPage />, '/quiz')

    const missCard = screen
      .getByRole('heading', { level: 3, name: miss!.school.name })
      .closest('li') as HTMLElement
    expect(within(missCard).getByText(/Airport within 30 km/)).toBeInTheDocument()
    expect(within(missCard).getAllByText('Against').length).toBe(1)

    const hitCard = screen
      .getByRole('heading', { level: 3, name: hit!.school.name })
      .closest('li') as HTMLElement
    expect(within(hitCard).getByText(/Points for/)).toBeInTheDocument()
    expect(within(hitCard).getByText(/Airport within 30 km/)).toBeInTheDocument()
  })
})
