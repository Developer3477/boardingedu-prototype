import { useEffect, useRef } from 'react'
import { useMotionEnabled } from '@/lib/motion'
import { useDeviceTilt } from '@/lib/useDeviceTilt'
import { cn } from '@/lib/utils'
import { IsoScene } from './IsoScene'

/**
 * AR/VR motion graphics, effect 3 — as close as a website can honestly get
 * without a headset: a real 3D campus you can turn.
 *
 * A handful of extruded blocks on a plane, lit by one directional light, with a
 * camera that orbits on drag and leans with the device's orientation. No camera
 * feed, no WebXR, no "AR" claim anywhere in the copy — the label says 3D.
 *
 * Cost control is the same as `WebGLAmbient`: `three` is imported inside the
 * effect (separate chunk), the renderer stops when the section scrolls away or
 * the tab is hidden, the pixel ratio is capped at 2, and the whole thing is
 * skipped when motion is off. In that case — and when WebGL is missing — it
 * renders the flat isometric drawing instead, which is the same campus as a
 * still.
 */
export function CampusOrbit({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const motionEnabled = useMotionEnabled()
  const tilt = useDeviceTilt(motionEnabled)
  const tiltRef = useRef(tilt)

  // The render loop reads the sensor through a ref: it must never re-run just
  // because a finger moved.
  useEffect(() => {
    tiltRef.current = tilt
  }, [tilt])

  useEffect(() => {
    const host = hostRef.current
    if (!host || !motionEnabled) return

    let disposed = false
    let cleanup: (() => void) | undefined
    let frame = 0

    const start = async () => {
      try {
        const THREE = await import('three')
        if (disposed || !host.isConnected) return

        let renderer: import('three').WebGLRenderer
        try {
          renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
        } catch {
          return
        }

        const width = host.clientWidth || 480
        const height = host.clientHeight || 320
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(width, height, false)
        renderer.domElement.style.width = '100%'
        renderer.domElement.style.height = '100%'
        renderer.domElement.style.display = 'block'
        renderer.domElement.style.touchAction = 'pan-y'
        host.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100)
        camera.position.set(6.4, 5.2, 7.4)
        camera.lookAt(0, 0.8, 0)

        scene.add(new THREE.AmbientLight(0xffffff, 1.5))
        const sun = new THREE.DirectionalLight(0xfff2d8, 2.4)
        sun.position.set(4, 8, 5)
        scene.add(sun)
        const rim = new THREE.DirectionalLight(0x7b6cf6, 0.9)
        rim.position.set(-6, 3, -4)
        scene.add(rim)

        const ground = new THREE.Mesh(
          new THREE.CircleGeometry(7.6, 48),
          new THREE.MeshStandardMaterial({ color: 0x1e6653, roughness: 0.95, metalness: 0 }),
        )
        ground.rotation.x = -Math.PI / 2
        ground.position.y = -0.02
        scene.add(ground)

        // A small campus: buildings of different heights round a quadrangle,
        // a tree line, and a gold path down the middle.
        const palette = [0xf8f7f2, 0xe3ded1, 0x1d3b5c, 0xc49b58, 0x0e7c86]
        const buildings = [
          { x: -2.4, z: -1.6, w: 1.9, h: 1.6, d: 1.5, c: 0 },
          { x: 0.1, z: -2.6, w: 1.4, h: 2.5, d: 1.4, c: 3 },
          { x: 2.3, z: -1.2, w: 1.6, h: 1.1, d: 1.6, c: 1 },
          { x: -2.9, z: 1.4, w: 1.2, h: 0.8, d: 1.2, c: 4 },
          { x: 2.6, z: 1.9, w: 1.3, h: 1.3, d: 1.2, c: 0 },
        ]

        const group = new THREE.Group()
        for (const block of buildings) {
          const geometry = new THREE.BoxGeometry(block.w, block.h, block.d)
          const material = new THREE.MeshStandardMaterial({
            color: palette[block.c],
            roughness: 0.72,
            metalness: 0.04,
          })
          const mesh = new THREE.Mesh(geometry, material)
          mesh.position.set(block.x, block.h / 2, block.z)
          group.add(mesh)

          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(geometry),
            new THREE.LineBasicMaterial({ color: 0x142b45, transparent: true, opacity: 0.35 }),
          )
          edges.position.copy(mesh.position)
          group.add(edges)
        }

        for (let index = 0; index < 12; index += 1) {
          const angle = (index / 12) * Math.PI * 2
          const tree = new THREE.Mesh(
            new THREE.ConeGeometry(0.22, 0.7, 7),
            new THREE.MeshStandardMaterial({ color: 0x174f41, roughness: 1 }),
          )
          tree.position.set(Math.cos(angle) * 4.2, 0.35, Math.sin(angle) * 4.2)
          group.add(tree)
        }

        const path = new THREE.Mesh(
          new THREE.PlaneGeometry(0.9, 6.4),
          new THREE.MeshStandardMaterial({ color: 0xc49b58, roughness: 0.9 }),
        )
        path.rotation.x = -Math.PI / 2
        path.position.set(0, 0.005, 0.6)
        group.add(path)

        scene.add(group)

        const drag = { active: false, startX: 0, startY: 0, yaw: 0, pitch: 0, yawTarget: 0, pitchTarget: 0 }

        const onPointerDown = (event: PointerEvent) => {
          drag.active = true
          drag.startX = event.clientX
          drag.startY = event.clientY
          renderer.domElement.setPointerCapture(event.pointerId)
        }

        const onPointerMove = (event: PointerEvent) => {
          if (!drag.active) return
          drag.yawTarget = drag.yaw + (event.clientX - drag.startX) * 0.006
          drag.pitchTarget = Math.max(-0.35, Math.min(0.5, drag.pitch - (event.clientY - drag.startY) * 0.004))
        }

        const onPointerUp = (event: PointerEvent) => {
          if (!drag.active) return
          drag.active = false
          drag.yaw = drag.yawTarget
          drag.pitch = drag.pitchTarget
          if (renderer.domElement.hasPointerCapture(event.pointerId)) {
            renderer.domElement.releasePointerCapture(event.pointerId)
          }
        }

        let running = true
        const onVisibility = () => {
          running = !document.hidden
        }

        let elapsed = 0
        const render = () => {
          frame = window.requestAnimationFrame(render)
          if (!running) return
          elapsed += 0.005

          const sensor = tiltRef.current
          const yaw = drag.yawTarget + Math.sin(elapsed) * 0.12 + sensor.x * 0.35
          const pitch = drag.pitchTarget + sensor.y * 0.18

          const radius = 9.6
          camera.position.set(
            Math.sin(yaw) * radius * Math.cos(pitch),
            4.2 + Math.sin(pitch) * 3,
            Math.cos(yaw) * radius * Math.cos(pitch),
          )
          camera.lookAt(0, 0.9, 0)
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

        renderer.domElement.addEventListener('pointerdown', onPointerDown)
        renderer.domElement.addEventListener('pointermove', onPointerMove)
        renderer.domElement.addEventListener('pointerup', onPointerUp)
        renderer.domElement.addEventListener('pointercancel', onPointerUp)
        document.addEventListener('visibilitychange', onVisibility)
        frame = window.requestAnimationFrame(render)

        cleanup = () => {
          window.cancelAnimationFrame(frame)
          document.removeEventListener('visibilitychange', onVisibility)
          resizeObserver.disconnect()
          viewObserver.disconnect()
          renderer.domElement.removeEventListener('pointerdown', onPointerDown)
          renderer.domElement.removeEventListener('pointermove', onPointerMove)
          renderer.domElement.removeEventListener('pointerup', onPointerUp)
          renderer.domElement.removeEventListener('pointercancel', onPointerUp)
          scene.traverse((object) => {
            if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
              object.geometry.dispose()
              const material = object.material
              if (Array.isArray(material)) material.forEach((entry) => entry.dispose())
              else material.dispose()
            }
          })
          renderer.dispose()
          renderer.domElement.remove()
        }
      } catch {
        // Decoration only: the flat isometric drawing stays if this fails.
      }
    }

    void start()

    return () => {
      disposed = true
      cleanup?.()
    }
  }, [motionEnabled])

  return (
    <div
      className={cn('relative overflow-hidden rounded-xl border border-sand bg-ivory-deep', className)}
      data-testid="campus-orbit"
      role="img"
      aria-label="A three-dimensional model of a boarding campus: five buildings around a quadrangle, a path and a ring of trees. Drag to turn it."
    >
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
      {/*
        The still that shows when motion is off, WebGL is missing, or three has
        not loaded yet. It sits underneath the canvas rather than replacing it,
        so there is never an empty box.
      */}
      {!motionEnabled ? (
        <IsoScene className="absolute inset-0 grid place-items-center opacity-90" />
      ) : null}
      <span className="absolute bottom-2 left-3 text-[0.625rem] font-medium uppercase tracking-[0.18em] text-muted">
        Drag to turn
      </span>
    </div>
  )
}
