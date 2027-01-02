// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App'

/**
 * The registration form against a stand-in client: the local rules first, one
 * insert, and a confirmation that says what actually happened. No database is
 * touched, and the mock refuses to pretend an account was created.
 */
const USER_ID = '11111111-1111-4111-8111-111111111111'
const APPLICATION_ID = 'abc12345-6789-4abc-8def-0123456789ab'

const mocks = vi.hoisted(() => ({
  insert: vi.fn(),
  order: vi.fn(),
  unsubscribe: vi.fn(),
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
            user: { id: '11111111-1111-4111-8111-111111111111', email: 'demo.parent@example.com' },
          },
        },
        error: null,
      }),
      getUser: async () => ({
        data: {
          user: { id: '11111111-1111-4111-8111-111111111111', email: 'demo.parent@example.com' },
        },
        error: null,
      }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: mocks.unsubscribe } } }),
      signOut: async () => ({ revoked: true, localCleared: 1 }),
    },
    from: () => ({
      // The profile read (auth) and the request list both start with a select.
      select: () => ({
        eq: () => ({
          single: async () => ({
            data: { id: '11111111-1111-4111-8111-111111111111', role: 'parent', full_name: 'Demo Parent', phone: null, city: null },
            error: null,
          }),
        }),
        order: mocks.order,
      }),
      insert: mocks.insert,
    }),
  },
}))

function goTo(path: string) {
  window.history.pushState({}, '', path)
}

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Institute name'), 'Sahyadri Public School')
  await user.type(screen.getByLabelText('City'), 'Pune')
  await user.type(screen.getByLabelText('State'), 'Maharashtra')
  await user.type(screen.getByLabelText('Website'), 'https://sahyadri.example')
  await user.type(screen.getByLabelText('Your name'), 'Demo Principal')
  await user.selectOptions(screen.getByLabelText('Your role'), 'Principal')
  await user.type(screen.getByLabelText('Phone'), '020 2555 0100')
}

describe('institute registration page', () => {
  beforeEach(() => {
    goTo('/register-institute')
    mocks.insert.mockReset()
    mocks.order.mockReset()
    mocks.order.mockResolvedValue({ data: [], error: null })
    mocks.insert.mockReturnValue({
      select: () => ({ single: async () => ({ data: { id: APPLICATION_ID }, error: null }) }),
    })
  })

  it('offers the form to a signed-in visitor, with the signed-in email filled in', async () => {
    render(<App />)

    expect(await screen.findByRole('heading', { level: 1, name: /Register your institute/i }))
      .toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('demo.parent@example.com')
    expect(screen.getByRole('button', { name: /Send the request/i })).toBeInTheDocument()
    // The promise is a reviewed decision, not an instant account.
    expect(screen.getByText(/Listing is set up by hand/i)).toBeInTheDocument()
  })

  it('checks the required fields itself and sends nothing', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /Send the request/i }))

    expect(await screen.findByText('Enter the institute’s name.')).toBeInTheDocument()
    expect(screen.getByText('Say which role you are writing from.')).toBeInTheDocument()
    expect(mocks.insert).not.toHaveBeenCalled()
  })

  it('sends the request once, with the signed-in account as the submitter', async () => {
    const user = userEvent.setup()
    render(<App />)

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: /Send the request/i }))

    expect(await screen.findByRole('heading', { level: 2, name: /Request sent/i })).toBeInTheDocument()
    expect(mocks.insert).toHaveBeenCalledTimes(1)
    expect(mocks.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        institute_name: 'Sahyadri Public School',
        city: 'Pune',
        state: 'Maharashtra',
        website: 'https://sahyadri.example',
        contact_role: 'Principal',
        contact_email: 'demo.parent@example.com',
        listing_interest: 'new',
        claimed_slug: null,
        submitted_by: USER_ID,
      }),
    )
    // Nothing about an account being created is promised.
    expect(screen.getByText(/Approval does not create an account by itself/i)).toBeInTheDocument()
  })

  it('asks which listing is theirs when they claim one, and insists on an answer', async () => {
    const user = userEvent.setup()
    render(<App />)

    await fillForm(user)
    expect(screen.queryByLabelText(/Which listing is yours/i)).not.toBeInTheDocument()

    await user.click(await screen.findByLabelText(/One of the listings on this site is ours/i))
    expect(screen.getByLabelText(/Which listing is yours/i)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Send the request/i }))
    expect(await screen.findByText(/Which listing is yours\? A school name is enough\./i)).toBeInTheDocument()
    expect(mocks.insert).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText(/Which listing is yours/i), 'kaveri-valley')
    await user.click(screen.getByRole('button', { name: /Send the request/i }))

    await waitFor(() => expect(mocks.insert).toHaveBeenCalledTimes(1))
    expect(mocks.insert.mock.calls[0]?.[0]).toMatchObject({
      listing_interest: 'claim',
      claimed_slug: 'kaveri-valley',
    })
  })

  it('reports a refused insert instead of pretending it worked', async () => {
    mocks.insert.mockReturnValue({
      select: () => ({
        single: async () => ({
          data: null,
          error: { message: 'new row violates row-level security policy', code: '42501' },
        }),
      }),
    })

    const user = userEvent.setup()
    render(<App />)

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: /Send the request/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/do not have access|refused|permission/i)
    expect(screen.queryByRole('heading', { level: 2, name: /Request sent/i })).not.toBeInTheDocument()
  })
})
