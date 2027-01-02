import { describe, expect, it } from 'vitest'
import {
  APPLICATION_STATUSES,
  CONTACT_ROLES,
  EMPTY_DRAFT,
  LISTING_INTERESTS,
  MAX_MESSAGE_LENGTH,
  STATUS_META,
  hasErrors,
  isApplicationStatus,
  validateInstituteApplication,
  type InstituteApplicationDraft,
} from '@/lib/instituteApplications'

/** A complete, valid request; each test changes exactly one thing. */
const VALID: InstituteApplicationDraft = {
  instituteName: 'Sahyadri Public School',
  city: 'Pune',
  state: 'Maharashtra',
  website: 'https://sahyadri.example',
  contactName: 'Demo Principal',
  contactRole: 'Principal',
  contactEmail: 'office@sahyadri.example',
  contactPhone: '020 2555 0100',
  interest: 'new',
  claimedSlug: '',
  message: 'We take classes IV to XII and follow the CBSE curriculum.',
}

describe('institute registration validation', () => {
  it('accepts a complete request', () => {
    const errors = validateInstituteApplication(VALID)
    expect(hasErrors(errors)).toBe(false)
    expect(errors).toMatchObject({
      instituteName: null,
      city: null,
      state: null,
      website: null,
      contactName: null,
      contactRole: null,
      contactEmail: null,
      contactPhone: null,
      interest: null,
      claimedSlug: null,
      message: null,
    })
  })

  it('names every missing required field on an empty form', () => {
    const errors = validateInstituteApplication(EMPTY_DRAFT)
    for (const field of [
      'instituteName',
      'city',
      'state',
      'contactName',
      'contactRole',
      'contactEmail',
    ]) {
      expect(errors[field], field).toBeTruthy()
    }
    // Optional fields stay quiet.
    expect(errors.website).toBeNull()
    expect(errors.contactPhone).toBeNull()
    expect(errors.message).toBeNull()
  })

  it('wants a full http(s) address for the website, and only if one is given', () => {
    expect(validateInstituteApplication({ ...VALID, website: '' }).website).toBeNull()
    expect(validateInstituteApplication({ ...VALID, website: '   ' }).website).toBeNull()
    expect(validateInstituteApplication({ ...VALID, website: 'sahyadri.example' }).website).toMatch(
      /https:\/\//,
    )
    expect(validateInstituteApplication({ ...VALID, website: 'http://sahyadri.example' }).website).toBeNull()
    expect(
      validateInstituteApplication({ ...VALID, website: 'javascript:alert(1)' }).website,
    ).toMatch(/https:\/\//)
  })

  it('accepts a phone number in the shapes people write them, and nothing shorter', () => {
    for (const phone of ['', '+91 20 2555 0100', '020-2555-0100', '9876543210']) {
      expect(validateInstituteApplication({ ...VALID, contactPhone: phone }).contactPhone, phone).toBeNull()
    }
    expect(validateInstituteApplication({ ...VALID, contactPhone: '12345' }).contactPhone).toBeTruthy()
    expect(
      validateInstituteApplication({ ...VALID, contactPhone: '1234567890123456789' }).contactPhone,
    ).toBeTruthy()
  })

  it('checks the contact email with the same rule the sign-in form uses', () => {
    expect(validateInstituteApplication({ ...VALID, contactEmail: 'not-an-email' }).contactEmail).toBeTruthy()
    expect(validateInstituteApplication({ ...VALID, contactEmail: '' }).contactEmail).toBeTruthy()
  })

  it('asks which listing is theirs only when the request claims one', () => {
    const claim = { ...VALID, interest: 'claim' as const }
    expect(validateInstituteApplication(claim).claimedSlug).toMatch(/which listing/i)
    expect(validateInstituteApplication({ ...claim, claimedSlug: 'kaveri-valley' }).claimedSlug).toBeNull()
    // A stray slug on a "new listing" request is simply ignored.
    expect(validateInstituteApplication({ ...VALID, claimedSlug: 'x' }).claimedSlug).toBeNull()
  })

  it('keeps the message under the column limit', () => {
    const long = 'a'.repeat(MAX_MESSAGE_LENGTH + 1)
    expect(validateInstituteApplication({ ...VALID, message: long }).message).toBeTruthy()
    expect(
      validateInstituteApplication({ ...VALID, message: 'a'.repeat(MAX_MESSAGE_LENGTH) }).message,
    ).toBeNull()
  })

  it('treats whitespace as empty rather than as a value', () => {
    const errors = validateInstituteApplication({ ...VALID, instituteName: '   ', city: '  ' })
    expect(errors.instituteName).toBeTruthy()
    expect(errors.city).toBeTruthy()
  })
})

describe('institute registration vocabulary', () => {
  it('offers exactly two kinds of request', () => {
    expect(LISTING_INTERESTS.map((option) => option.value)).toEqual(['claim', 'new'])
  })

  it('offers roles that a school office actually answers from', () => {
    expect(CONTACT_ROLES.map((role) => role.value)).toContain('Principal')
    expect(CONTACT_ROLES.every((role) => role.label.trim().length > 0)).toBe(true)
  })

  it('describes every status the database can hold', () => {
    for (const status of APPLICATION_STATUSES) {
      expect(STATUS_META[status].label.trim()).not.toBe('')
      expect(STATUS_META[status].help.trim()).not.toBe('')
    }
    expect(Object.keys(STATUS_META).sort()).toEqual([...APPLICATION_STATUSES].sort())
  })

  it('recognises a status and rejects anything else', () => {
    expect(isApplicationStatus('approved')).toBe(true)
    expect(isApplicationStatus('APPROVED')).toBe(false)
    expect(isApplicationStatus(null)).toBe(false)
    expect(isApplicationStatus(3)).toBe(false)
  })
})
