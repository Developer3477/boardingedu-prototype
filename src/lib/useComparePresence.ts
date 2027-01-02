import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'

export interface Watcher {
  /** A random per-tab id. Never the visitor's account, email or IP. */
  id: string
  /** The schools this tab currently has on the comparison table. */
  schools: string[]
}

const ROOM = 'compare-presence'

/**
 * Real-time collaborative presence (effect 5), for the one page where "someone
 * else is looking at this too" is genuinely useful: the comparison table.
 *
 * What leaves the browser: a random id minted per tab, and the school slugs
 * already sitting in the page's URL. No email, no account id, no cursor
 * position, nothing that survives the tab closing. The page copy says so,
 * because a live counter that quietly phones home would contradict it.
 *
 * With no Supabase configured — the test environment, the static mirror, a local
 * clone — this is inert and the page behaves exactly as before.
 */
export function useComparePresence(slugs: string[]) {
  const [watchers, setWatchers] = useState<Watcher[]>([])
  const [connected, setConnected] = useState(false)
  const [clientId] = useState(() =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : '',
  )
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null)
  const slugsKey = slugs.join(',')

  useEffect(() => {
    const client = supabase
    if (!client || !clientId) return

    const channel = client.channel(ROOM, { config: { presence: { key: clientId } } })
    channelRef.current = channel

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState() as Record<string, { schools?: string[] }[]>
      const others: Watcher[] = []

      for (const [key, entries] of Object.entries(state)) {
        if (key === clientId) continue
        for (const entry of entries) {
          others.push({ id: key, schools: Array.isArray(entry.schools) ? entry.schools : [] })
        }
      }

      setWatchers(others)
    })

    channel.subscribe((status) => {
      setConnected(status === 'SUBSCRIBED')
    })

    return () => {
      channelRef.current = null
      void client.removeChannel(channel)
    }
  }, [clientId])

  // Re-announce whenever the table changes, so the dots follow the columns.
  useEffect(() => {
    const channel = channelRef.current
    if (!connected || !channel) return
    void channel.track({ schools: slugsKey ? slugsKey.split(',') : [] })
  }, [connected, slugsKey])

  return { watchers, connected }
}
