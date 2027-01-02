// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App'

/**
 * The administrator's queue. A decision is written to the request row and
 * nothing else — no school, no account. The mock keeps that promise too.
 */
const ADMIN_ID = '66666666-6666-4666-8666-666666666666'

const ROW = {
  id: 'abc12345-6789-4abc-8def-0123456789ab',
  institute_name: 'Sahyadri Public School',
  city: 'Pune',
  state: 'Maharashtra',
  website: 'https://sahyadri.example',
  contact_name: 'Demo Principal',
  contact_role: 'Principal',
  contact_email: 'office@sahyadri.example',
  contact_phone: '020 2555 0100',
  listing_interest: 'claim',
  claimed_slug: 'kaveri-valley-international-school',
  message: 'Please list our school.',
  status: 'new',
  review_note: '',
  created_at: '2027-01-01T09:00:00.000Z',
}

const mocks = vi.hoisted(() => ({
  order: vi.fn(),
  update: vi.fn(),
  // The signed-in role, so the role gate can be exercised without a second file.
  role: 'admin' as 'admin' | 'parent',
}))

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabaseEndpoint: '',
  supabasePublicKey: '',
  supabase: {
    auth: {
      getSession: async () => ({
        data: {
          session: {
            user: { id: '66666666-6666-4666-8666-666666666666', email: 'demo.admin@example.com' },
          },
        },
        error: null,
      }),
      getUser: async () => ({
        data: {
          user: { id: '66666666-6666-4666-8666-666666666666', email: 'demo.admin@example.com' },
        },
        error: null,
      }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signOut: async () => ({ revoked: true, localCleared: 1 }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: {
              id: '66666666-6666-4666-8666-666666666666',
              role: mocks.role,
              full_name: 'Demo Admin',
              phone: null,
              city: null,
            },
            error: null,
          }),
        }),
        order: mocks.order,
      }),
      update: mocks.update,
    }),
  },
}))

describe('administrator institute queue', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/app/admin/institutes')
    mocks.order.mockReset()
    mocks.update.mockReset()
    mocks.role = 'admin'
    mocks.order.mockResolvedValue({ data: [ROW], error: null })
    mocks.update.mockReturnValue({ eq: async () => ({ data: null, error: null }) })
  })

  it('shows the request with the contact details an administrator needs', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: /Institute requests/i })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 2, name: 'Sahyadri Public School' })).toBeInTheDocument()
    expect(screen.getByText(/Claims an existing listing/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'office@sahyadri.example' })).toHaveAttribute(
      'href',
      'mailto:office@sahyadri.example',
    )
    expect(screen.getByText(/points at “kaveri-valley-international-school”/)).toBeInTheDocument()
    // The page says plainly that a decision is not an account.
    expect(screen.getByText(/does not make a listing public and does not give anybody a login/i))
      .toBeInTheDocument()
  })

  it('records a decision and the note that goes with it', async () => {
    const user = userEvent.setup()
    render(<App />)

    const decision = await screen.findByLabelText('Decision')
    // Nothing to save until something changes.
    expect(screen.getByRole('button', { name: /Save decision/i })).toBeDisabled()

    await user.selectOptions(decision, 'approved')
    await user.type(screen.getByLabelText('Note for the school'), 'We will email your sign-in details.')
    await user.click(screen.getByRole('button', { name: /Save decision/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/Decision saved/i)
    expect(mocks.update).toHaveBeenCalledTimes(1)
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'approved',
        review_note: 'We will email your sign-in details.',
        reviewed_by: ADMIN_ID,
      }),
    )
  })

  it('keeps a non-admin out of the queue', async () => {
    mocks.role = 'parent'
    render(<App />)

    // The role gate is a convenience; the message is honest about the database.
    expect(await screen.findByRole('heading', { level: 1, name: /This area is for Administrator/i }))
      .toBeInTheDocument()
  })
})
