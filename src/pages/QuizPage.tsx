import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, Minus } from 'lucide-react'
import { CompareToggle } from '@/components/CompareToggle'
import { Motif } from '@/components/Motif'
import { CopyLinkButton } from '@/components/CopyLinkButton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { SCHOOLS } from '@/data/schools'
import {
  PRIORITIES,
  PRIORITY_LABELS,
  hasAnswers,
  matchSchools,
  type MatchAnswers,
  type Priority,
} from '@/lib/match'
import { answersFromParams, answersToParams, buildQuizShareUrl } from '@/lib/matchUrl'
import { formatClassRange, formatFeeRange } from '@/lib/format'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { BOARDS, BOARDING_TYPES, GENDERS, type Board, type BoardingType, type Gender } from '@/types/school'
import { cn } from '@/lib/utils'

const BAND_COPY = {
  strong: 'Strong match',
  possible: 'Worth a look',
  stretch: 'Needs a compromise',
} as const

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

export function QuizPage() {
  useDocumentTitle('Find my school')
  const [searchParams, setSearchParams] = useSearchParams()
  const answers = useMemo(() => answersFromParams(searchParams), [searchParams])
  const started = hasAnswers(answers)

  const results = useMemo(() => (started ? matchSchools(answers) : []), [answers, started])
  const quizUrl = buildQuizShareUrl(answers)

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
      <h1 className="display-1 mt-2 max-w-3xl">Answer five questions, see the arithmetic</h1>
      <p className="lede mt-3 max-w-2xl">
        Every school is scored against the same few facts — the class it takes, its boarding type, its
        fee band, its boards, and a couple of extras. The result shows its working, so you can argue
        with it. Nothing here is a rating.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <section aria-labelledby="quiz-questions" className="min-w-0">
          <h2 id="quiz-questions" className="display-3">
            Your answers
          </h2>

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
                <option value="500000">₹5 lakh</option>
                <option value="800000">₹8 lakh</option>
                <option value="1200000">₹12 lakh</option>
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

        <section aria-labelledby="quiz-results" className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="quiz-results" className="display-3">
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
                  <li key={school.slug} className="border border-sand bg-white p-4">
                    <Motif index={school.motif} className="h-16 w-full" />
                    <p className="mt-3 font-heading text-sm font-semibold text-ink">{school.name}</p>
                    <p className="mt-1 text-xs text-muted">
                      {formatClassRange(school.gradesFrom, school.gradesTo)} ·{' '}
                      {formatFeeRange(school.annualFeeMin, school.annualFeeMax)}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-muted">
                Shown to illustrate the layout — these two are not recommendations.
              </p>
            </div>
          ) : (
            // eslint-disable-next-line jsx-a11y/no-redundant-roles -- Tailwind's preflight removes list-style, and Safari then drops list semantics, so this role restores them for VoiceOver
            <ol role="list" className="mt-4 space-y-4">
              {results.map((result, index) => (
                <li key={result.school.slug} className="border border-sand bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-wide text-muted">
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
                        {result.school.city}, {result.school.state} · {result.school.boardingType}
                      </p>
                    </div>
                    <ScoreBar score={result.score} band={result.band} />
                  </div>

                  <div className="grid gap-4 px-5 py-4 sm:grid-cols-2">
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

                  <div className="flex flex-wrap items-center gap-3 border-t border-sand px-5 py-3">
                    <Badge variant="demo">Demo data</Badge>
                    <CompareToggle slug={result.school.slug} schoolName={result.school.name} />
                    <Button asChild variant="ghost" size="sm">
                      <Link to={`/schools/${result.school.slug}`}>Open the profile</Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {started ? (
            <p className="mt-6 text-xs leading-relaxed text-muted">
              Scores come from {SCHOOLS.length} fictional demo schools and the answers in this page's
              URL. They are arithmetic, not advice — no school's quality is measured here.
            </p>
          ) : null}
        </section>
      </div>
    </div>
  )
}
