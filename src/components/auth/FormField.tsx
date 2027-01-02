import type * as React from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/**
 * One labelled field with its hint and its error.
 *
 * The error is wired to the input with `aria-describedby` and `aria-invalid`,
 * so a screen reader announces the problem when focus reaches the field rather
 * than only when the alert at the top of the form is read.
 */
export function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  autoComplete,
  hint,
  error,
  disabled,
  required = true,
  inputMode,
}: {
  id: string
  label: string
  type?: 'text' | 'email' | 'password' | 'tel'
  value: string
  onChange: (value: string) => void
  autoComplete?: string
  hint?: string
  error?: string | null
  disabled?: boolean
  required?: boolean
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
}) {
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        disabled={disabled}
        required={required}
        inputMode={inputMode}
        className={cn(error && 'border-red-600 focus:border-red-700')}
      />
      {hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium leading-relaxed text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  )
}
