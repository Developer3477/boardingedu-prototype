import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

/** Last line of defence: a blank page is never an acceptable failure state. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // No telemetry in this prototype; the console is the honest option.
    console.error('Unhandled UI error', error, info.componentStack)
  }

  override render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-dvh items-center justify-center bg-ivory px-5 py-16">
        <div className="w-full max-w-lg border border-sand bg-white p-8">
          <p className="eyebrow text-gold-deep">Unexpected error</p>
          <h1 className="display-2 mt-3">This page could not be shown</h1>
          <p className="mt-3 text-[0.9375rem] text-muted">
            Something in the interface broke. Reloading usually fixes it. If it keeps happening, the
            rest of the site is still usable from the home page.
          </p>
          <pre className="mt-5 max-h-32 overflow-auto rounded-sm bg-ivory-deep p-3 text-xs text-muted">
            {this.state.error.message}
          </pre>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => window.location.reload()}>Reload the page</Button>
            <Button
              variant="outline"
              onClick={() => {
                window.location.hash = '#/'
                window.location.reload()
              }}
            >
              Go to the home page
            </Button>
          </div>
        </div>
      </div>
    )
  }
}
