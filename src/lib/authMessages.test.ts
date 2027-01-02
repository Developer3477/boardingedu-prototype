import { describe, expect, it } from 'vitest'
import {
  authRedirectUrl,
  describeAuthError,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from '@/lib/authMessages'

describe('validateEmail', () => {
  it('asks for an address when the field is empty', () => {
    expect(validateEmail('')).toBe('Enter your email address.')
    expect(validateEmail('   ')).toBe('Enter your email address.')
  })

  it('rejects something that cannot be an address', () => {
    expect(validateEmail('demo.parent')).toMatch(/missing an @ or a domain/)
    expect(validateEmail('demo@example')).toMatch(/missing an @ or a domain/)
  })

  it('accepts a normal address', () => {
    expect(validateEmail('demo.parent@example.com')).toBeNull()
    expect(validateEmail('  spaced@example.co.uk  ')).toBeNull()
  })
})

describe('validatePassword', () => {
  it('rejects a short password with the actual requirement', () => {
    expect(validatePassword('short')).toBe('Use at least 8 characters.')
  })

  it('accepts eight characters or more', () => {
    expect(validatePassword('12345678')).toBeNull()
  })
})

describe('validatePasswordConfirmation', () => {
  it('notices the two fields differ', () => {
    expect(validatePasswordConfirmation('password1', 'password2')).toBe(
      'The two passwords are not the same.',
    )
  })

  it('accepts a match', () => {
    expect(validatePasswordConfirmation('password1', 'password1')).toBeNull()
  })
})

describe('describeAuthError', () => {
  it('uses the error code when Supabase sends one', () => {
    expect(describeAuthError({ code: 'invalid_credentials' })).toBe(
      'That email address and password do not match an account.',
    )
    expect(describeAuthError({ code: 'over_email_send_rate_limit' })).toMatch(/Too many emails/)
    expect(describeAuthError({ code: 'session_not_found' })).toMatch(/expired or was already used/)
  })

  it('recognises a network failure as "project unreachable", not as a wrong password', () => {
    expect(describeAuthError(new Error('Failed to fetch'))).toMatch(/could not reach the account service/)
  })

  it('falls back to something readable, and never to an empty string', () => {
    const message = describeAuthError({ code: 'unheard_of', message: 'boom' })
    expect(message).toBe('Something went wrong: boom')
    expect(describeAuthError(null)).not.toBe('')
  })
})

describe('authRedirectUrl', () => {
  it('returns a real path, because PKCE keeps the code in the query string', () => {
    // No window in the node environment: origin is empty, the path stays.
    expect(authRedirectUrl('/reset-password', '/boardingedu-prototype/')).toBe(
      '/boardingedu-prototype/reset-password',
    )
    expect(authRedirectUrl('app', '/boardingedu-prototype/')).toBe('/boardingedu-prototype/app')
  })

  it('works at a domain root too, which is how Vercel serves it', () => {
    expect(authRedirectUrl('/reset-password', '/')).toBe('/reset-password')
    expect(authRedirectUrl('/app', '/')).toBe('/app')
  })

  it('adds the leading slash a caller forgets', () => {
    expect(authRedirectUrl('reset-password', '/')).toBe('/reset-password')
  })

  it('never leaves a double slash where the base meets the route', () => {
    expect(authRedirectUrl('/app', '/base/')).toBe('/base/app')
  })
})
