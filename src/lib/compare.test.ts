import { describe, expect, it } from 'vitest'
import {
  MAX_COMPARE,
  buildCompareShareUrl,
  canAddToCompare,
  parseSharedCompare,
  parseStoredCompare,
  removeFromCompare,
  toggleCompare,
} from '@/lib/compare'
import { formatClassRange, formatFeeRange, toLakh } from '@/lib/format'

describe('toggleCompare', () => {
  it('adds and removes a school', () => {
    const added = toggleCompare([], 'a')
    expect(added).toEqual({ list: ['a'], rejected: null })
    const removed = toggleCompare(['a', 'b'], 'a')
    expect(removed).toEqual({ list: ['b'], rejected: null })
  })

  it('refuses a fourth school and keeps the list unchanged', () => {
    const full = ['a', 'b', 'c'].slice(0, MAX_COMPARE)
    const result = toggleCompare(full, 'd')
    expect(result.list).toHaveLength(MAX_COMPARE)
    expect(result.rejected).toBe('full')
  })

  it('still allows removing when the list is full', () => {
    const result = toggleCompare(['a', 'b', 'c'], 'b')
    expect(result).toEqual({ list: ['a', 'c'], rejected: null })
  })

  it('does not mutate the input', () => {
    const input = ['a']
    toggleCompare(input, 'b')
    expect(input).toEqual(['a'])
  })
})

describe('compare helpers', () => {
  it('reports whether a school can be added', () => {
    expect(canAddToCompare(['a', 'b', 'c'], 'd')).toBe(false)
    expect(canAddToCompare(['a', 'b', 'c'], 'a')).toBe(true)
    expect(canAddToCompare([], 'a')).toBe(true)
  })

  it('removes by slug and ignores unknown slugs', () => {
    expect(removeFromCompare(['a', 'b'], 'a')).toEqual(['b'])
    expect(removeFromCompare(['a'], 'zzz')).toEqual(['a'])
  })
})

describe('parseStoredCompare', () => {
  it('survives corrupt storage instead of crashing the app', () => {
    expect(parseStoredCompare(null)).toEqual([])
    expect(parseStoredCompare('{not json')).toEqual([])
    expect(parseStoredCompare('"a string"')).toEqual([])
    expect(parseStoredCompare('{"a":1}')).toEqual([])
  })

  it('drops non-strings, de-duplicates and caps the list', () => {
    expect(parseStoredCompare('["a","a","b",3,null]')).toEqual(['a', 'b'])
    expect(parseStoredCompare('["a","b","c","d"]')).toHaveLength(MAX_COMPARE)
  })
})

describe('formatters', () => {
  it('formats fees in lakh without floating point noise', () => {
    expect(toLakh(840_000)).toBe('8.4')
    expect(toLakh(500_000)).toBe('5')
    expect(formatFeeRange(840_000, 1_120_000)).toBe('₹8.4–11.2 lakh / year')
    expect(formatFeeRange(400_000, 400_000)).toBe('₹4 lakh / year')
  })

  it('formats class ranges', () => {
    expect(formatClassRange(6, 12)).toBe('Class 6 to 12')
  })
})

describe('share links', () => {
  const known = ['kaveri-valley', 'ratanbagh', 'northmoor']

  it('drops slugs that are not in the dataset', () => {
    expect(parseSharedCompare('kaveri-valley,closed-school', known)).toEqual(['kaveri-valley'])
  })

  it('removes duplicates and keeps the order the sender chose', () => {
    expect(parseSharedCompare('ratanbagh,kaveri-valley,ratanbagh', known)).toEqual([
      'ratanbagh',
      'kaveri-valley',
    ])
  })

  it('never honours more than three schools', () => {
    expect(parseSharedCompare('a,b,c,d', ['a', 'b', 'c', 'd'])).toHaveLength(3)
  })

  it('treats an empty or junk value as nothing', () => {
    expect(parseSharedCompare('', known)).toEqual([])
    expect(parseSharedCompare(null, known)).toEqual([])
    expect(parseSharedCompare(' , , ', known)).toEqual([])
  })

  it('builds a URL that round-trips through the parser', () => {
    const url = buildCompareShareUrl(['kaveri-valley', 'ratanbagh'], 'https://example.test')
    const query = url.split('?')[1] ?? ''
    const value = new URLSearchParams(query).get('schools')
    expect(parseSharedCompare(value, ['kaveri-valley', 'ratanbagh'])).toEqual([
      'kaveri-valley',
      'ratanbagh',
    ])
  })
})
