// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFlipGrid } from '@/lib/motion/useFlip'

type Item = { key: string; x: number; y: number }

function Grid({ items }: { items: Item[] }) {
  const ref = useFlipGrid(items.map((item) => item.key))
  return (
    <div ref={ref as React.RefObject<HTMLDivElement>}>
      {items.map((item) => (
        <div
          key={item.key}
          data-flip-key={item.key}
          style={{ position: 'absolute', left: item.x, top: item.y }}
        >
          {item.key}
        </div>
      ))}
    </div>
  )
}

/** jsdom does no layout, so give each node the rect its `style` implies. */
function fakeRects() {
  return vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      const left = Number.parseFloat(this.style.left || '0')
      const top = Number.parseFloat(this.style.top || '0')
      return { left, top, x: left, y: top, width: 100, height: 100, right: left + 100, bottom: top + 100, toJSON: () => ({}) } as DOMRect
    })
}

describe('useFlipGrid', () => {
  let animate: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fakeRects()
    animate = vi.fn(
      () => ({ cancel() {}, finished: Promise.resolve() }) as unknown as Animation,
    )
    // jsdom has no Web Animations API at all, so the method itself is stubbed.
    Object.defineProperty(HTMLElement.prototype, 'animate', {
      configurable: true,
      writable: true,
      value: animate,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    // @ts-expect-error the stub is deliberately not part of the real DOM type
    delete HTMLElement.prototype.animate
  })

  it('says nothing on the first paint', () => {
    render(<Grid items={[{ key: 'a', x: 0, y: 0 }]} />)
    expect(animate).not.toHaveBeenCalled()
  })

  it('inverts a card that moved, and only translates it', () => {
    const { rerender } = render(
      <Grid
        items={[
          { key: 'a', x: 0, y: 0 },
          { key: 'b', x: 0, y: 100 },
        ]}
      />,
    )

    // 'b' takes 'a' place: 'a' filtered out above it.
    act(() => {
      rerender(<Grid items={[{ key: 'b', x: 0, y: 0 }]} />)
    })

    expect(animate).toHaveBeenCalledTimes(1)
    const [frames, options] = animate.mock.calls[0] as [Keyframe[], KeyframeAnimationOptions]
    expect(frames[0]).toEqual({ transform: 'translate(0px, 100px)' })
    expect(frames[1]).toEqual({ transform: 'translate(0, 0)' })
    // Transform only: nothing here can trigger layout.
    expect(Object.keys(frames[0] ?? {})).toEqual(['transform'])
    expect(options.duration).toBeGreaterThan(0)
  })

  it('leaves a card that did not move alone', () => {
    const items = [{ key: 'a', x: 0, y: 0 }]
    const { rerender } = render(<Grid items={items} />)
    act(() => {
      rerender(<Grid items={[...items]} />)
    })
    expect(animate).not.toHaveBeenCalled()
  })
})
