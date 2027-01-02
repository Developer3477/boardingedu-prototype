import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/App'
import { initMotion } from '@/lib/motion'
import '@/index.css'

const container = document.getElementById('root')

if (!container) {
  throw new Error('Root element #root is missing from index.html')
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// After the first render, so nothing waits on it: this decides only whether the
// decoration may move. `VITE_MOTION=off` leaves the site exactly as it renders.
initMotion()
