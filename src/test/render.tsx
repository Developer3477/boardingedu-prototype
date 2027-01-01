import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { CompareBar } from '@/components/CompareBar'
import { CompareProvider } from '@/lib/useCompare'

/**
 * Renders a page inside the providers it needs at runtime, but with a memory
 * router so each test controls the URL directly.
 */
export function renderPage(path: string, element: ReactElement, routePath: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <CompareProvider>
        <Routes>
          <Route path={routePath} element={element} />
          <Route path="*" element={<div>other route</div>} />
        </Routes>
        <CompareBar />
      </CompareProvider>
    </MemoryRouter>,
  )
}
