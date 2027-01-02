// @vitest-environment jsdom
// userEvent installs its own clipboard stub, which would hide the behaviour
// under test, so these cases click with fireEvent and stub navigator.clipboard.
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CopyLinkButton } from '@/components/CopyLinkButton'

const URL_TO_COPY = 'https://example.test/compare?schools=a,b'

function stubClipboard(writeText: () => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('CopyLinkButton', () => {
  it('copies the link and says so', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    stubClipboard(writeText)
    render(<CopyLinkButton url={URL_TO_COPY} />)

    fireEvent.click(screen.getByRole('button', { name: /copy link/i }))

    expect(writeText).toHaveBeenCalledWith(URL_TO_COPY)
    expect(await screen.findByRole('button', { name: /link copied/i })).toBeInTheDocument()
  })

  it('falls back to a selectable field when the browser blocks the clipboard', async () => {
    stubClipboard(() => Promise.reject(new Error('blocked')))
    render(<CopyLinkButton url={URL_TO_COPY} />)

    fireEvent.click(screen.getByRole('button', { name: /copy link/i }))

    const field = await screen.findByLabelText(/select and copy this link/i)
    expect(field).toHaveValue(URL_TO_COPY)
    expect(field).toHaveAttribute('readonly')
  })

  it('treats a missing clipboard API as blocked rather than silent', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    render(<CopyLinkButton url={URL_TO_COPY} />)

    fireEvent.click(screen.getByRole('button', { name: /copy link/i }))
    expect(await screen.findByLabelText(/select and copy this link/i)).toBeInTheDocument()
  })
})
