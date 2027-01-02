import { describe, expect, it } from 'vitest'
import { ENQUIRY_STATUSES, isEnquiryStatus, nextStatuses, statusMeta } from '@/types/enquiry'

describe('nextStatuses', () => {
  it('moves forward one step at a time, and can always close', () => {
    expect(nextStatuses('new')).toEqual(['contacted', 'visit_scheduled', 'offer', 'closed'])
    expect(nextStatuses('contacted')).toEqual(['visit_scheduled', 'offer', 'closed'])
    expect(nextStatuses('visit_scheduled')).toEqual(['offer', 'closed'])
    expect(nextStatuses('offer')).toEqual(['closed'])
  })

  it('never reopens a closed enquiry', () => {
    expect(nextStatuses('closed')).toEqual([])
  })

  it('never offers the current status as a next step', () => {
    for (const status of ENQUIRY_STATUSES) {
      expect(nextStatuses(status)).not.toContain(status)
    }
  })
})

describe('statusMeta', () => {
  it('gives every status a label, a short label and something a parent can read', () => {
    for (const status of ENQUIRY_STATUSES) {
      const meta = statusMeta(status)
      expect(meta.label.length).toBeGreaterThan(0)
      expect(meta.short.length).toBeGreaterThan(0)
      expect(meta.parentCopy.length).toBeGreaterThan(10)
    }
  })

  it('falls back safely if the database ever sends an unknown status', () => {
    expect(statusMeta('archived').label).toBe('New')
  })
})

describe('isEnquiryStatus', () => {
  it('accepts only the five real statuses', () => {
    expect(isEnquiryStatus('offer')).toBe(true)
    expect(isEnquiryStatus('admitted')).toBe(false)
    expect(isEnquiryStatus(null)).toBe(false)
  })
})
