/** Small formatting helpers. Indian numbering, no locale surprises. */

const LAKH = 100_000

/** 840000 -> "8.4" ; 1120000 -> "11.2" ; 500000 -> "5" */
export function toLakh(rupees: number): string {
  const value = rupees / LAKH
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

/** "₹8.4–11.2 lakh / year" — en dash, no spaces around it inside a number range. */
export function formatFeeRange(min: number, max: number): string {
  if (min === max) return `₹${toLakh(min)} lakh / year`
  return `₹${toLakh(min)}–${toLakh(max)} lakh / year`
}

/** Compact fee band for narrow columns: "₹8.4–11.2L". */
export function formatFeeCompact(min: number, max: number): string {
  if (min === max) return `₹${toLakh(min)}L`
  return `₹${toLakh(min)}–${toLakh(max)}L`
}

export function formatClassRange(from: number, to: number): string {
  return `Class ${from} to ${to}`
}

export function classLabel(value: number): string {
  return `Class ${value}`
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}
