import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * Copy a link, and be honest when the browser refuses. Clipboard access is
 * blocked in some browsers and in every non-HTTPS context, so the fallback
 * shows the URL in a readonly field that can still be selected by hand.
 */
export function CopyLinkButton({
  url,
  label = 'Copy link',
  copiedLabel = 'Link copied',
}: {
  url: string
  label?: string
  copiedLabel?: string
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('no clipboard')
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  if (state === 'failed') {
    return (
      <div className="w-full">
        <label htmlFor="copy-fallback" className="text-xs text-muted">
          Your browser blocked the clipboard. Select and copy this link:
        </label>
        <input
          id="copy-fallback"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-1.5 h-10 w-full rounded-sm border border-sand-deep bg-white px-3 text-xs text-ink"
        />
      </div>
    )
  }

  return (
    <Button variant="outline" size="sm" onClick={() => void copy()}>
      {state === 'copied' ? (
        <Check aria-hidden="true" />
      ) : (
        <Copy aria-hidden="true" />
      )}
      {state === 'copied' ? copiedLabel : label}
    </Button>
  )
}
