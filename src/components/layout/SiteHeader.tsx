import { Menu, X } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogClose, DialogTrigger } from '@/components/ui/dialog'
import { SignOutButton } from '@/components/auth/SignOutButton'
import { useAuth } from '@/lib/auth'
import { roleHome } from '@/lib/roleRoutes'
import { useCompare } from '@/lib/useCompare'
import { cn } from '@/lib/utils'
import { HomeWordmarkLink } from '@/components/layout/Wordmark'

const NAV_LINKS = [
  { to: '/schools', label: 'Find schools' },
  { to: '/quiz', label: 'Find my school' },
  { to: '/compare', label: 'Compare' },
  { to: '/about', label: 'About' },
] as const

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { slugs } = useCompare()
  // 'loading' renders nothing so the header does not flicker between states.
  const { status, profile } = useAuth()
  const dashboardHref = roleHome(profile?.role)

  return (
    <header
      className="sticky top-0 z-40 border-b border-sand bg-ivory"
      // The header is the element that meets the notch, so it takes the inset.
      style={{ paddingTop: 'var(--safe-top)' }}
    >
      <div className="wrap flex h-16 items-center justify-between gap-4 sm:h-[4.5rem]">
        <HomeWordmarkLink />

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'link-sweep inline-flex h-10 items-center gap-2 rounded-sm px-3 font-heading text-[0.9375rem] font-semibold transition-colors',
                  isActive ? 'text-navy' : 'text-muted hover:text-navy',
                )
              }
            >
              {link.label}
              {link.to === '/compare' && slugs.length > 0 ? (
                <Badge variant="soft" className="px-1.5 py-0 text-[0.6875rem]">
                  {slugs.length}
                </Badge>
              ) : null}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {status === 'signed-in' ? (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <Link to={dashboardHref}>Dashboard</Link>
              </Button>
              {/* The way out belongs next to the way in, not three clicks deep. */}
              <SignOutButton variant="ghost" className="hidden sm:inline-flex" />
            </>
          ) : status === 'signed-out' ? (
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/signin">Sign in</Link>
            </Button>
          ) : null}

          <Button asChild variant="outline" size="sm" className="hidden sm:inline-flex">
            <Link to="/schools">Search all schools</Link>
          </Button>

          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                // 44px on touch, 40px from lg where a pointer is likely. WCAG 2.5.8
                // asks for 24px; the number that matters for a thumb is 44.
                className="size-11 active:bg-navy/10 lg:size-10"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={menuOpen}
              >
                {/* One icon slot, two glyphs: the menu rotates into a close,
                    which tells the thumb what the next tap does without moving
                    the target. Under `data-motion='off'` the global kill switch
                    makes both transitions instant, so this is still a swap. */}
                <span className="relative block size-[1.125rem]" aria-hidden="true">
                  <Menu
                    className={
                      menuOpen
                        ? 'absolute inset-0 rotate-90 opacity-0 transition-[transform,opacity] duration-200'
                        : 'absolute inset-0 rotate-0 opacity-100 transition-[transform,opacity] duration-200'
                    }
                  />
                  <X
                    className={
                      menuOpen
                        ? 'absolute inset-0 rotate-0 opacity-100 transition-[transform,opacity] duration-200'
                        : 'absolute inset-0 -rotate-90 opacity-0 transition-[transform,opacity] duration-200'
                    }
                  />
                </span>
              </Button>
            </DialogTrigger>
            <DialogContent title="Menu" side="right" hideTitle>
              <nav aria-label="Main" className="flex flex-col">
                {NAV_LINKS.map((link, index) => (
                  <DialogClose asChild key={link.to}>
                    <NavLink
                      to={link.to}
                      // `min-h-12` keeps every row a comfortable thumb target even
                      // with a two-word label.
                      className={({ isActive }) =>
                        cn(
                          'anim-menu-item flex min-h-12 items-center border-b border-sand py-4 font-heading text-lg font-semibold',
                          isActive ? 'text-navy' : 'text-muted',
                        )
                      }
                      style={{ '--menu-index': index } as CSSProperties}
                    >
                      {link.label}
                    </NavLink>
                  </DialogClose>
                ))}
              </nav>
              <div className="mt-6 space-y-3">
                <Button asChild variant="primary" className="w-full">
                  <DialogClose asChild>
                    <Link to="/schools">Search all schools</Link>
                  </DialogClose>
                </Button>
                {status === 'signed-in' ? (
                  <>
                    <Button asChild variant="outline" className="w-full">
                      <DialogClose asChild>
                        <Link to={dashboardHref}>Dashboard</Link>
                      </DialogClose>
                    </Button>
                    <Button asChild variant="ghost" className="w-full">
                      <DialogClose asChild>
                        <Link to="/app">Account details</Link>
                      </DialogClose>
                    </Button>
                    <DialogClose asChild>
                      <SignOutButton variant="ghost" label="Sign out" className="w-full justify-start" />
                    </DialogClose>
                  </>
                ) : status === 'signed-out' ? (
                  <>
                    <Button asChild variant="outline" className="w-full">
                      <DialogClose asChild>
                        <Link to="/signin">Sign in</Link>
                      </DialogClose>
                    </Button>
                    <Button asChild variant="ghost" className="w-full">
                      <DialogClose asChild>
                        <Link to="/signup">Create an account</Link>
                      </DialogClose>
                    </Button>
                  </>
                ) : null}
                <p className="text-xs leading-relaxed text-muted">
                  Listings marked demo are fictional sample data.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  )
}
