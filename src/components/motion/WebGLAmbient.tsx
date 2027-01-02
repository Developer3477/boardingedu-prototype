import { useEffect, useRef } from 'react'
import { useMotionEnabled } from '@/lib/motion'
import { cn } from '@/lib/utils'

/**
 * Ambient motion, done on the GPU: a slow field of points drifting through a
 * wide frustum, plus a camera that leans toward the pointer.
 *
 * Three deliberate choices, all about cost:
 *
 * 1. **Three is imported inside the effect**, so `three` lives in its own chunk
 *    and never blocks first paint. A visitor who never scrolls past the hero, or
 *    who has asked for less motion, never downloads it.
 * 2. **The renderer stops** when the tab is hidden or the canvas leaves the
 *    viewport. A 60fps loop on a phone with the site in the background is just
 *    battery arson.
 * 3. **Failure is silent.** No WebGL, no `three`, a context loss, a sandboxed
 *    iframe — the component renders nothing and the static gradient behind it
 *    stays. The hero never depends on this.
 */
export function WebGLAmbient({
  className,
  pointCount = 520,
}: {
  className?: string
  pointCount?: number
}) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const motionEnabled = useMotionEnabled()

  useEffect(() => {
    const host = hostRef.current
    if (!host || !motionEnabled) return

    /*
      Two more reasons not to download 170 KB of three.js:
      a phone on a metered connection, and a visitor who turned on data saver.
      Below `sm` the hero keeps its CSS gradient, dot lattice and aurora — three
      of the four ambient layers — and the point field returns on a wider screen.
    */
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (saveData) return
    if (!window.matchMedia('(min-width: 640px)').matches) return

    let disposed = false
    let frame = 0
    let cleanup: (() => void) | undefined

    const start = async () => {
      try {
        const THREE = await import('three')
        if (disposed || !host.isConnected) return

        let renderer: import('three').WebGLRenderer
        try {
          renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' })
        } catch {
          return // no WebGL: the gradient underneath is the whole fallback
        }

        const width = host.clientWidth || 640
        const height = host.clientHeight || 420
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)

        renderer.setPixelRatio(pixelRatio)
        renderer.setSize(width, height, false)
        renderer.domElement.style.width = '100%'
        renderer.domElement.style.height = '100%'
        renderer.domElement.style.display = 'block'
        host.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100)
        camera.position.set(0, 0, 9)

        const positions = new Float32Array(pointCount * 3)
        for (let index = 0; index < pointCount; index += 1) {
          const radius = 2.4 + Math.random() * 5.2
          const angle = Math.random() * Math.PI * 2
          positions[index * 3] = Math.cos(angle) * radius
          positions[index * 3 + 1] = (Math.random() - 0.5) * 7
          positions[index * 3 + 2] = Math.sin(angle) * radius - 2
        }

        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

        const material = new THREE.PointsMaterial({
          color: 0xc49b58,
          size: 0.045,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })

        const points = new THREE.Points(geometry, material)
        scene.add(points)

        const pointer = { x: 0, y: 0 }
        const onPointerMove = (event: PointerEvent) => {
          pointer.x = (event.clientX / window.innerWidth - 0.5) * 2
          pointer.y = (event.clientY / window.innerHeight - 0.5) * 2
        }

        let running = true
        const onVisibility = () => {
          running = !document.hidden
        }

        const render = () => {
          frame = window.requestAnimationFrame(render)
          if (!running) return

          points.rotation.y += 0.0009
          points.rotation.x += 0.0004

          camera.position.x += (pointer.x * 0.9 - camera.position.x) * 0.02
          camera.position.y += (-pointer.y * 0.6 - camera.position.y) * 0.02
          camera.lookAt(0, 0, 0)

          renderer.render(scene, camera)
        }

        const resize = () => {
          const nextWidth = host.clientWidth
          const nextHeight = host.clientHeight
          if (!nextWidth || !nextHeight) return
          renderer.setSize(nextWidth, nextHeight, false)
          camera.aspect = nextWidth / nextHeight
          camera.updateProjectionMatrix()
        }

        const resizeObserver = new ResizeObserver(resize)
        resizeObserver.observe(host)

        const viewObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) running = entry.isIntersecting && !document.hidden
        })

        viewObserver.observe(host)

        window.addEventListener('pointermove', onPointerMove, { passive: true })
        document.addEventListener('visibilitychange', onVisibility)
        frame = window.requestAnimationFrame(render)

        cleanup = () => {
          window.cancelAnimationFrame(frame)
          window.removeEventListener('pointermove', onPointerMove)
          document.removeEventListener('visibilitychange', onVisibility)
          resizeObserver.disconnect()
          viewObserver.disconnect()
          geometry.dispose()
          material.dispose()
          renderer.dispose()
          renderer.domElement.remove()
        }
      } catch {
        // A failed decoration must never surface as a broken hero.
      }
    }

    void start()

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [motionEnabled, pointCount])

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      data-testid="webgl-ambient"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    />
  )
}
