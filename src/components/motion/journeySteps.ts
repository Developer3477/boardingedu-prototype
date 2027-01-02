import { ClipboardCheck, Compass, ListChecks, Send, Sparkles } from 'lucide-react'

/**
 * The admission journey, in one place, because it is rendered two ways: as a
 * vertical list (phones, reduced motion, the prerendered HTML) and as a pinned
 * horizontal rail on a wide screen. Two copies of this copy would drift.
 */
export const JOURNEY_STEPS = [
  {
    icon: Compass,
    title: 'Search on things you can check',
    body: 'Board, boarding type, gender, grades offered, annual fee band and scholarships. The filters live in the URL, so the list you are looking at is the list you can send someone.',
    note: 'Fictional demo schools only',
  },
  {
    icon: ListChecks,
    title: 'Put three side by side',
    body: 'Comparison shows the facts that decide a boarding choice — fees, boards, class size, languages, distance from an airport — and nothing invented alongside them.',
    note: 'No ratings, no sponsored placement',
  },
  {
    icon: Sparkles,
    title: 'Score it against your own answers',
    body: 'Answer a few questions and every school is scored on the same rules. Each result lists the facts that earned it points and the ones that cost it, so you can disagree with the arithmetic.',
    note: 'The answers stay in the link, not an account',
  },
  {
    icon: Send,
    title: 'Send one enquiry',
    body: 'No account needed. The enquiry is saved to Postgres with a status trail, and only the school, the referring agent and the site administrator can read it.',
    note: 'Enforced by row-level security',
  },
  {
    icon: ClipboardCheck,
    title: 'Watch it move',
    body: 'A parent sees the status trail of their own enquiry, never a staff note. Staff move a lead forward, agents add a note, and every change is recorded.',
    note: 'Four dashboards, one record',
  },
] as const

export type JourneyStep = (typeof JOURNEY_STEPS)[number]
