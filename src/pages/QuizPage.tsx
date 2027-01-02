import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDown, Check, Minus, Sparkles, Star, X } from 'lucide-react'
import { CompareToggle } from '@/components/CompareToggle'
import { SchoolPlate } from '@/components/SchoolPlate'
import { CopyLinkButton } from '@/components/CopyLinkButton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { SCHOOLS } from '@/data/schools'
import {
  CLASS_SIZE_CEILINGS,
  MATCH_STATES,
  PRIORITIES,
  PRIORITY_LABELS,
  hasAnswers,
  matchSchools,
  type MatchAnswers,
  type Priority,
} from '@/lib/match'
import { answersFromParams, answersToParams, buildQuizShareUrl } from '@/lib/matchUrl'
import { formatClassRange, formatFeeRange } from '@/lib/format'
import { useCompare } from '@/lib/useCompare'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { BOARDS, BOARDING_TYPES, GENDERS, type Board, type BoardingType, type Gender } from '@/types/school'
import { cn } from '@/lib/utils'

const BAND_COPY = {
  strong: 'Strong match',
  possible: 'Worth a look',
  stretch: 'Needs a compromise',
} as const

/** The fee ceilings offered, in rupees. Every one is a round lakh figure. */
const FEE_CEILINGS = [500_000, 800_000, 1_200_000] as const

function ScoreBar({ score, band }: { score: number; band: keyof typeof BAND_COPY }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="h-2 w-24 overflow-hidden rounded-full bg-ivory-deep"
        role="img"
        aria-label={`${BAND_COPY[band]}: ${score} out of 100`}
      >
        <span
          className={cn(
            'block h-full rounded-full',
            band === 'strong' ? 'bg-forest' : band === 'possible' ? 'bg-navy' : 'bg-gold-deep',
          )}
          style={{ width: `${Math.max(score, 4)}%` }}
        />
      </div>
      <span className="font-heading text-sm font-semibold tabular-nums text-navy">{score}</span>
    </div>
  )
}

/**
 * One line per answer, with a way to take it back out. Reading your own answers
 * back is the difference between "a list appeared" and "I can see why".
 */
function AnswerChips({
  answers,
  onClear,
}: {
  answers: MatchAnswers
  onClear: (patch: Partial<MatchAnswers>) => void
}) {
  const chips: { key: string; label: string; clear: Partial<MatchAnswers> }[] = []

  if (answers.entryClass !== null) {
    chips.push({
      key: 'class',
      label: `Class ${answers.entryClass}`,
      clear: { entryClass: null },
    })
  }
  if (answers.boarding !== 'either') {
    chips.push({ key: 'boarding', label: answers.boarding, clear: { boarding: 'either' } })
  }
  if (answers.feeCeiling !== null) {
    chips.push({
      key: 'fee',
      label: `Up to ₹${answers.feeCeiling / 100_000} lakh`,
      clear: { feeCeiling: null },
    })
  }
  if (answers.board !== 'any') {
    chips.push({ key: 'board', label: answers.board, clear: { board: 'any' } })
  }
  if (answers.gender !== 'either') {
    chips.push({ key: 'gender', label: answers.gender, clear: { gender: 'either' } })
  }
  if (answers.state !== null) {
    chips.push({ key: 'state', label: answers.state, clear: { state: null } })
  }
  if (answers.maxClassSize !== null) {
    chips.push({
      key: 'classSize',
      label: `Max ${answers.maxClassSize} per class`,
      clear: { maxClassSize: null },
    })
  }
  for (const priority of answers.priorities) {
    chips.push({
      key: `priority:${priority}`,
      label: PRIORITY_LABELS[priority],
      clear: { priorities: answers.priorities.filter((item) => item !== priority) },
    })
  }

  if (chips.length === 0) return null

  return (
    <ul className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li key={chip.key}>
          <button
            type="button"
            onClick={() => onClear(chip.clear)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-sand-deep bg-white px-3 py-1 text-sm text-ink transition-colors hover:border-line-strong sm:min-h-8"
          >
            <span>{chip.label}</span>
            <X className="size-3.5 text-muted" aria-hidden="true" />
            <span className="sr-only">Remove this answer</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function QuizPage() {
  useDocumentTitle('Find my school')
  const [searchParams, setSearchParams] = useSearchParams()
  const answers = useMemo(() => answersFromParams(searchParams), [searchParams])
  const started = hasAnswers(answers)

  const results = useMemo(() => (started ? matchSchools(answers) : []), [answers, started])
  const quizUrl = buildQuizShareUrl(answers)

  // A view filter, not an answer: it must not travel in the URL or change a score.
  const [strongOnly, setStrongOnly] = useState(false)
  const visible = strongOnly ? results.filter((result) => result.band === 'strong') : results

  const { replaceAll, slugs } = useCompare()
  const topThree = results.slice(0, 3).map((result) => result.school.slug)
  const alreadyCompared =
    topThree.length > 0 && topThree.every((slug) => slugs.includes(slug))

  function update(patch: Partial<MatchAnswers>) {
    const next = { ...answers, ...patch }
    setSearchParams(answersToParams(next), { replace: true })
  }

  function togglePriority(priority: Priority) {
    const has = answers.priorities.includes(priority)
    update({
      priorities: has
        ? answers.priorities.filter((item) => item !== priority)
        : [...answers.priorities, priority],
    })
  }

  return (
    <div className="wrap py-10 sm:py-14">
      <p className="eyebrow">Find my school</p>
      <h1 className="display-1 mt-2 max-w-3xl">Answer a few questions, see the arithmetic</h1>
      <p className="lede mt-3 max-w-2xl">
        Every school is scored against the same few facts — the class it takes, its boarding type, its
        fee band, its boards, where it is and how big its classes are. The result shows its working,
        so you can argue with it. Nothing here is a rating.
      </p>

      {/* On a phone the questions are several screens tall; this is the way past them. */}
      {started ? (
        <a
          href="#quiz-results"
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-sand-deep bg-white px-4 text-sm font-medium text-navy lg:hidden"
        >
          <ArrowDown className="size-4 text-forest" aria-hidden="true" />
          Skip to the {results.length} matches
        </a>
      ) : null}

      <div className="mt-8 grid gap-10 lg:mt-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <section aria-labelledby="quiz-questions-heading" id="quiz-questions" className="min-w-0 scroll-mt-24">
          <h2 id="quiz-questions-heading" className="display-3">
            Your answers
          </h2>
          <p className="mt-1 text-sm text-muted">
            Every answer is optional. Add one and the whole directory is re-scored.
          </p>

          <div className="mt-5 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="quiz-class">Class you are asking about</Label>
              <select
                id="quiz-class"
                value={answers.entryClass ?? ''}
                onChange={(event) =>
                  update({ entryClass: event.target.value ? Number(event.target.value) : null })
                }
                className="h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <option value="">Any class</option>
                {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={value}>
                    Class {value}
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-navy">Boarding</legend>
              <div className="flex flex-wrap gap-2">
                {(['either', ...BOARDING_TYPES] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={answers.boarding === option}
                    onClick={() => update({ boarding: option === 'either' ? 'either' : (option as BoardingType) })}
                    className={cn(
                      'rounded-xl border px-3 py-1.5 text-sm transition-transform duration-150 ease-out active:scale-[0.96]',
                      answers.boarding === option
                        ? 'border-navy bg-navy text-ivory'
                        : 'clay-surface border-sand text-navy hover:-translate-y-0.5',
                    )}
                  >
                    {option === 'either' ? 'Either' : option}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="space-y-2">
              <Label htmlFor="quiz-fee">Most a year, all in</Label>
              <select
                id="quiz-fee"
                value={answers.feeCeiling ?? ''}
                onChange={(event) =>
                  update({ feeCeiling: event.target.value ? Number(event.target.value) : null })
                }
                className="h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <option value="">No ceiling</option>
                {FEE_CEILINGS.map((amount) => (
                  <option key={amount} value={amount}>
                    ₹{amount / 100_000} lakh
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quiz-board">Board</Label>
              <select
                id="quiz-board"
                value={answers.board}
                onChange={(event) => update({ board: event.target.value as Board | 'any' })}
                className="h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <option value="any">Any board</option>
                {BOARDS.map((board) => (
                  <option key={board} value={board}>
                    {board}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quiz-gender">School type</Label>
              <select
                id="quiz-gender"
                value={answers.gender}
                onChange={(event) => update({ gender: event.target.value as Gender | 'either' })}
                className="h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <option value="either">Either</option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>
                    {gender}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quiz-state">State</Label>
              <select
                id="quiz-state"
                value={answers.state ?? ''}
                onChange={(event) => update({ state: event.target.value || null })}
                className="h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <option value="">Anywhere in India</option>
                {MATCH_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="quiz-class-size">Largest class you want</Label>
              <select
                id="quiz-class-size"
                value={answers.maxClassSize ?? ''}
                onChange={(event) =>
                  update({ maxClassSize: event.target.value ? Number(event.target.value) : null })
                }
                className="h-11 w-full rounded-sm border border-sand-deep bg-white px-3 text-[0.9375rem] text-ink focus:border-forest focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <option value="">No preference</option>
                {CLASS_SIZE_CEILINGS.map((size) => (
                  <option key={size} value={size}>
                    {size} students or fewer
                  </option>
                ))}
              </select>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-navy">Anything else that matters</legend>
              <div className="space-y-2">
                {PRIORITIES.map((priority) => (
                  <label
                    key={priority}
                    // `min-h-11` + padding: the tap target is the whole row, and a
                    // 20px line of text is a 20px target on a phone.
                    className="flex min-h-11 cursor-pointer items-start gap-2.5 py-1.5 text-sm text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={answers.priorities.includes(priority)}
                      onChange={() => togglePriority(priority)}
                      className="mt-0.5 size-4 rounded-sm border-sand-deep text-forest focus:outline-2 focus:outline-offset-2 focus:outline-forest"
                    />
                    <span>{PRIORITY_LABELS[priority]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3 border-t border-sand pt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
                disabled={!started}
              >
                Clear answers
              </Button>
              {started ? <CopyLinkButton url={quizUrl} label="Copy these answers" /> : null}
            </div>
          </div>
        </section>

        <section aria-labelledby="quiz-results-heading" id="quiz-results" className="min-w-0 scroll-mt-24">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="quiz-results-heading" className="display-3">
              {started ? 'Your matches' : 'What you will see'}
            </h2>
            {started ? (
              <p className="text-xs text-muted" aria-live="polite">
                {results.length} schools scored · nothing is hidden, the order just changes
              </p>
            ) : null}
          </div>

          {!started ? (
            <div className="mt-4">
              <div className="border border-dashed border-sand-deep bg-white/60 px-6 py-8">
                <p className="text-[0.9375rem] leading-relaxed text-muted">
                  Answer anything on the left and the whole directory is scored instantly. Each result
                  lists the facts that earned it points and the ones that cost it points.
                </p>
              </div>
              {/* eslint-disable-next-line jsx-a11y/no-redundant-roles -- Tailwind's preflight removes list-style, and Safari then drops list semantics; this role restores them for VoiceOver. */}
              <ul role="list" className="mt-6 grid gap-3 sm:grid-cols-2">
                {SCHOOLS.slice(0, 2).map((school) => (
                  <li key={school.slug} className="overflow-hidden border border-sand bg-white">
                    <div className="relative aspect-[3/2] w-full overflow-hidden bg-ivory-deep">
                      <SchoolPlate school={school} sizes="(min-width: 640px) 22rem, 92vw" eager />
                    </div>
                    <div className="p-4">
                      <p className="font-heading text-sm font-semibold text-ink">{school.name}</p>
                      <p className="mt-1 text-xs text-muted">
                        {school.city}, {school.state} ·{' '}
                        {formatClassRange(school.gradesFrom, school.gradesTo)} ·{' '}
                        {formatFeeRange(school.annualFeeMin, school.annualFeeMax)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">
                Shown to illustrate the layout — these two are not recommendations, and no school is
                ranked until you answer something.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4 space-y-3 border border-sand bg-ivory-deep px-4 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted">
                    Your answers
                  </p>
                  <a
                    href="#quiz-questions"
                    className="inline-flex min-h-8 items-center text-xs font-medium text-forest-deep underline underline-offset-4"
                  >
                    Change an answer
                  </a>
                </div>
                <AnswerChips answers={answers} onClear={update} />
              </div>

              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                {(['strong', 'possible', 'stretch'] as const).map((band) => {
                  const count = results.filter((result) => result.band === band).length
                  return (
                    <span key={band} className="inline-flex items-center gap-1.5">
                      <span
                        className={cn(
                          'size-2 rounded-full',
                          band === 'strong' ? 'bg-forest' : band === 'possible' ? 'bg-navy' : 'bg-gold-deep',
                        )}
                        aria-hidden="true"
                      />
                      {count} {BAND_COPY[band].toLowerCase()}
                    </span>
                  )
                })}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={strongOnly}
                    onChange={(event) => setStrongOnly(event.target.checked)}
                    className="size-4 rounded-sm border-sand-deep text-forest focus:outline-2 focus:outline-offset-2 focus:outline-forest"
                  />
                  Strong matches only
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={alreadyCompared ? 'subtle' : 'outline'}
                    size="sm"
                    onClick={() => replaceAll(topThree)}
                    disabled={topThree.length < 2}
                  >
                    <Sparkles aria-hidden="true" />
                    {alreadyCompared ? 'Top three in the compare bar' : 'Compare the top three'}
                  </Button>
                </div>
              </div>

              {visible.length === 0 ? (
                <div className="mt-4 border border-dashed border-sand-deep bg-white/60 px-6 py-8">
                  <p className="text-[0.9375rem] leading-relaxed text-muted">
                    No school is a strong match on these answers. Clear the filter to see the whole
                    scored list, or loosen one answer — the arithmetic above says which one costs you
                    most.
                  </p>
                  <Button className="mt-4" variant="outline" size="sm" onClick={() => setStrongOnly(false)}>
                    Show every school again
                  </Button>
                </div>
              ) : (
                // eslint-disable-next-line jsx-a11y/no-redundant-roles -- Tailwind's preflight removes list-style, and Safari then drops list semantics, so this role restores them for VoiceOver
                <ol role="list" className="mt-4 space-y-4">
                  {visible.map((result, index) => (
                    <li key={result.school.slug} className="overflow-hidden border border-sand bg-white">
                      <div className="grid sm:grid-cols-[10rem_minmax(0,1fr)]">
                        <div className="relative h-36 w-full overflow-hidden border-b border-sand bg-ivory-deep sm:h-full sm:border-b-0 sm:border-r">
                          <SchoolPlate
                            school={result.school}
                            sizes="(min-width: 640px) 10rem, 92vw"
                          />
                          <Badge variant="demo" className="absolute left-2 top-2 bg-chip">
                            Demo data
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-4 sm:px-5">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-1.5 text-xs uppercase tracking-wide text-muted">
                              {result.band === 'strong' ? (
                                <Star className="size-3.5 text-gold-deep" aria-hidden="true" />
                              ) : null}
                              {index + 1}. {BAND_COPY[result.band]}
                            </p>
                            <h3 className="mt-1 font-heading text-lg font-semibold text-ink">
                              <Link
                                to={`/schools/${result.school.slug}`}
                                className="rounded-sm underline decoration-sand-deep decoration-1 underline-offset-4 hover:decoration-forest"
                              >
                                {result.school.name}
                              </Link>
                            </h3>
                            <p className="mt-1 text-sm text-muted">
                              {result.school.city}, {result.school.state} ·{' '}
                              {result.school.boardingType}
                            </p>
                            <p className="mt-1 text-sm text-muted">
                              {formatFeeRange(result.school.annualFeeMin, result.school.annualFeeMax)} ·{' '}
                              {formatClassRange(result.school.gradesFrom, result.school.gradesTo)} ·
                              max {result.school.maxClassSize} per class
                            </p>
                          </div>
                          <ScoreBar score={result.score} band={result.band} />
                        </div>
                      </div>

                      <div className="grid gap-4 border-t border-sand px-4 py-4 sm:grid-cols-2 sm:px-5">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-forest-deep">
                            Points for
                          </p>
                          <ul className="mt-2 space-y-1.5">
                            {result.factors.filter((factor) => factor.met).length === 0 ? (
                              <li className="text-sm text-muted">Nothing matched yet.</li>
                            ) : (
                              result.factors
                                .filter((factor) => factor.met)
                                .map((factor) => (
                                  <li key={factor.id} className="flex items-start gap-1.5 text-sm text-ink">
                                    <Check className="mt-0.5 size-3.5 shrink-0 text-forest" aria-hidden="true" />
                                    <span>
                                      {factor.label}
                                      <span className="text-muted"> — {factor.detail}</span>
                                    </span>
                                  </li>
                                ))
                            )}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-gold-deep">
                            Against
                          </p>
                          <ul className="mt-2 space-y-1.5">
                            {result.misses.length === 0 ? (
                              <li className="text-sm text-muted">Nothing, on the answers you gave.</li>
                            ) : (
                              result.misses.slice(0, 3).map((factor) => (
                                <li key={factor.id} className="flex items-start gap-1.5 text-sm text-muted">
                                  <Minus className="mt-0.5 size-3.5 shrink-0 text-gold-deep" aria-hidden="true" />
                                  <span>
                                    {factor.label}
                                    <span className="text-muted"> — {factor.detail}</span>
                                  </span>
                                </li>
                              ))
                            )}
                          </ul>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 border-t border-sand px-4 py-3 sm:px-5">
                        <CompareToggle slug={result.school.slug} schoolName={result.school.name} />
                        <Button asChild variant="ghost" size="sm">
                          <Link to={`/schools/${result.school.slug}`}>Open the profile</Link>
                        </Button>
                        <Button asChild variant="ghost" size="sm">
                          <Link to={`/enquiry/${result.school.slug}`}>Send an enquiry</Link>
                        </Button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              <p className="mt-6 text-xs leading-relaxed text-muted">
                Scores come from {SCHOOLS.length} fictional demo schools and the answers in this page's
                URL. They are arithmetic, not advice — no school's quality is measured here.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
