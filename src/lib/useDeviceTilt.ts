import { useEffect, useRef, useState } from 'react'

export interface Tilt {
  /** −1 … 1, left to right. */
  x: number
  /** −1 … 1, top to bottom. */
  y: number
}

const FLAT: Tilt = { x: 0, y: 0 }

/**
 * The sensor half of effect 3 ("AR/VR motion graphics"): read the device's
 * orientation and turn it into a small, bounded tilt the scene can lean with.
 *
 * Deliberate limits:
 *
 * - **No permission prompt.** iOS gates `deviceorientation` behind
 *   `DeviceOrientationEvent.requestPermission()`, which must be called from a
 *   user gesture. Nagging a parent for a sensor permission on page load to
 *   decorate a hero is not a trade worth making, so the hook simply stays flat
 *   when the event never arrives. Android and desktop pointer input work now.
 * - **Bounded and smoothed.** Raw gamma/beta swing wildly at the edges; the
 *   value is clamped to ±1 and eased, so a device being turned over does not
 *   fling the scene.
 * - **Off by default on the ground.** Flat is the resting state, so a device
 *   without sensors gets exactly the same layout.
 */
export function useDeviceTilt(enabled: boolean): Tilt {
  const [tilt, setTilt] = useState<Tilt>(FLAT)
  const target = useRef<Tilt>(FLAT)

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return

    const clamp = (value: number) => Math.max(-1, Math.min(1, value))

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma == null && event.beta == null) return
      target.current = {
        x: clamp((event.gamma ?? 0) / 35),
        y: clamp(((event.beta ?? 0) - 45) / 35),
      }
    }

    if ('DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', onOrientation, { passive: true })
    }

    // Ease toward the target on the frame clock rather than setting state per
    // sensor tick: a phone emits orientation at 60Hz and React state at 60Hz is
    // a re-render per frame for a decorative value.
    let frame = 0
    const tick = () => {
      frame = window.requestAnimationFrame(tick)
      setTilt((current) => {
        const next = {
          x: current.x + (target.current.x - current.x) * 0.12,
          y: current.y + (target.current.y - current.y) * 0.12,
        }
        return Math.abs(next.x - current.x) < 0.001 && Math.abs(next.y - current.y) < 0.001
          ? current
          : next
      })
    }
    frame = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('deviceorientation', onOrientation)
      setTilt(FLAT)
    }
  }, [enabled])

  return tilt
}
