import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

/**
 * The browser only ever holds the project URL and the publishable ("anon") key.
 * The service-role key is never used in this project, not even in scripts.
 *
 * `supabase` is deliberately nullable. When the two variables are missing — a
 * local clone, a fork, or a deployment where the build had no configuration —
 * the public site still works from `src/data/schools.ts`, and the account pages
 * explain that accounts are switched off instead of showing a dead form.
 */
export const isSupabaseConfigured = Boolean(url && anonKey)

/**
 * The two public values, exported so a plain `fetch` to the same project (the
 * auth settings endpoint, which supabase-js does not wrap) can present the same
 * apikey the client does. Both are already in the bundle by design.
 */
export const supabaseEndpoint = url ?? ''
export const supabasePublicKey = anonKey ?? ''

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          // PKCE is required here. GitHub Pages serves static files, so the app
          // uses HashRouter, and the router owns the URL fragment. PKCE puts its
          // callback in the query string (`?code=...`), which leaves the
          // fragment — and therefore the current route — alone.
          flowType: 'pkce',
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null
