import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages serves this repo from https://<user>.github.io/boardingedu-prototype/
// so every asset URL must be prefixed with the repo name.
// Must stay in sync with `BASE_PATH` in src/lib/constants.ts.
export default defineConfig({
  base: '/boardingedu-prototype/',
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
