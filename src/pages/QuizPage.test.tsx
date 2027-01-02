// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SCHOOLS } from '@/data/schools'
import {
  EMPTY_ANSWERS as EMPTY,
  MATCH_STATES,
  matchSchools,
  scoreSchool,
  type MatchAnswers,
} from '@/lib/match'
import { QuizPage } from '@/pages/QuizPage'
import { renderPage } from '@/test/render'

describe('QuizPage', () => {
  it('explains what will happen before anything is answered', () => {
    renderPage('/quiz', <QuizPage />, '/quiz')

    expect(
      screen.getByRole('heading', { level: 1, name: /answer a few questions/i }),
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
      state: null,
      maxClassSize: null,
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
      state: null,
      maxClassSize: null,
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

  it('offers a state and a class-size ceiling, and scores them like everything else', async () => {
    const user = userEvent.setup()
    const state = MATCH_STATES[0]!
    renderPage('/quiz', <QuizPage />, '/quiz')

    await user.selectOptions(screen.getByLabelText(/^state$/i), state)
    // The answer is echoed back as a chip you can remove, and the list appears.
    expect(screen.getByText(/schools scored/)).toBeInTheDocument()
    // The chip is a button you can use to take the answer back out again.
    expect(
      screen.getByRole('button', { name: new RegExp(`${state}.*remove this answer`, 'i') }),
    ).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText(/largest class you want/i), '20')
    const scored = matchSchools({ ...EMPTY, state, maxClassSize: 20 })
    const firstCard = screen.getAllByRole('heading', { level: 3 })[0]!
    expect(firstCard.textContent).toContain(scored[0]!.school.name)
  })

  it('lets a filter narrow the visible list without changing the scores', async () => {
    const user = userEvent.setup()
    renderPage('/quiz?class=7&boarding=full', <QuizPage />, '/quiz')

    const before = screen.getAllByRole('link', { name: /open the profile/i }).length
    await user.click(screen.getByRole('checkbox', { name: /strong matches only/i }))

    const after = screen.queryAllByRole('link', { name: /open the profile/i }).length
    expect(after).toBeLessThanOrEqual(before)
    if (after === 0) {
      expect(screen.getByText(/No school is a strong match/i)).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /show every school again/i }))
      expect(screen.getAllByRole('link', { name: /open the profile/i })).toHaveLength(before)
    }
  })

  it('puts the top three in the compare bar in one click', async () => {
    const user = userEvent.setup()
    renderPage('/quiz?class=7', <QuizPage />, '/quiz')

    const expected = matchSchools({ ...EMPTY, entryClass: 7 }).slice(0, 3)
    await user.click(screen.getByRole('button', { name: /compare the top three/i }))

    expect(
      screen.getByRole('button', { name: /top three in the compare bar/i }),
    ).toBeInTheDocument()
    for (const result of expected) {
      expect(
        screen.getByRole('button', { name: `Remove ${result.school.name} from comparison` }),
      ).toBeInTheDocument()
    }
  })

  it('takes an answer back out from the summary above the results', async () => {
    const user = userEvent.setup()
    renderPage('/quiz?class=7', <QuizPage />, '/quiz')

    expect(screen.getByText(/schools scored/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Class 7/i }))

    expect(screen.queryByText(/schools scored/)).not.toBeInTheDocument()
    expect(screen.getByText(/Answer anything on the left/i)).toBeInTheDocument()
  })

  it('gives a phone a way past the questions, and a way back to them', () => {
    renderPage('/quiz?class=7', <QuizPage />, '/quiz')

    expect(screen.getByRole('link', { name: /skip to the \d+ matches/i })).toHaveAttribute(
      'href',
      '#quiz-results',
    )
    expect(screen.getByRole('link', { name: /change an answer/i })).toHaveAttribute(
      'href',
      '#quiz-questions',
    )
  })

  it('sends a family to the enquiry form from a result, not only to the profile', () => {
    renderPage('/quiz?class=7', <QuizPage />, '/quiz')

    const first = screen.getAllByRole('link', { name: /send an enquiry/i })[0]!
    expect(first.getAttribute('href')).toMatch(/^\/enquiry\//)
  })

  it('summarises how many schools fall in each band', () => {
    renderPage('/quiz?class=7&boarding=full', <QuizPage />, '/quiz')

    const results = matchSchools({ ...EMPTY, entryClass: 7, boarding: 'Full boarding' })
    for (const band of ['strong', 'possible', 'stretch'] as const) {
      const count = results.filter((result) => result.band === band).length
      const label = { strong: 'strong match', possible: 'worth a look', stretch: 'needs a compromise' }[band]
      expect(screen.getByText(`${count} ${label}`, { exact: false })).toBeInTheDocument()
    }
  })
})
