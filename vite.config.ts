import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Two hosts, one codebase:
//   * Vercel serves the site from the domain root, so it builds with VITE_BASE_PATH=/
//     (set as an environment variable in the Vercel project).
//   * GitHub Pages serves this repo from https://<user>.github.io/boardingedu-prototype/
//     so every asset URL must be prefixed with the repo name. That is the default
//     here, which means a plain `npm run build` stays safe for Pages.
// The app reads the same value back through `import.meta.env.BASE_URL`
// (see BASE_PATH in src/lib/constants.ts), so there is one source of truth.
const base = (() => {
  const value = process.env.VITE_BASE_PATH?.trim() || '/boardingedu-prototype/'
  const withLeading = value.startsWith('/') ? value : `/${value}`
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`
})()

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  // The dev server is also used through a proxied preview URL, so it must bind
  // to all interfaces and not reject an unfamiliar Host header.
  server: {
    host: true,
    allowedHosts: true,
  },
  preview: {
    host: true,
    allowedHosts: true,
  },
})
