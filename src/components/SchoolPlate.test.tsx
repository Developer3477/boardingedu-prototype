// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SchoolPlate } from '@/components/SchoolPlate'
import { SCHOOLS } from '@/data/schools'
import { photoSrcSet, photoUrl } from '@/lib/media'

/**
 * A listing must never show a broken image. Two cases used to fail that:
 * a school with no photograph rendered nothing, and a photograph that 404s
 * (a moved file, a bad deploy, a blocked CDN) fell through to the browser's
 * broken-image icon. Both now fall back to the drawn plate.
 */
const withPhoto = SCHOOLS.find((school) => school.photo)!
const withoutPhoto = SCHOOLS.find((school) => !school.photo)!

describe('SchoolPlate', () => {
  it('renders the photograph with a real size, a srcset and honest alt text', () => {
    render(<SchoolPlate school={withPhoto} />)

    const image = screen.getByRole('img', { name: withPhoto.photo!.alt })
    expect(image).toHaveAttribute('src', photoUrl(withPhoto.photo!.stem, 640))
    expect(image).toHaveAttribute('srcset', photoSrcSet(withPhoto.photo!.stem))
    // Declared dimensions come from the real files, so nothing reflows.
    expect(image).toHaveAttribute('width', '640')
    expect(image).toHaveAttribute('height', '423')
    expect(image).toHaveAttribute('loading', 'lazy')
    expect(image.getAttribute('alt')).toMatch(/^Illustrative photograph/)
  })

  it('falls back to the drawn plate when the file will not load', () => {
    const { container } = render(<SchoolPlate school={withPhoto} />)

    fireEvent.error(screen.getByRole('img', { name: withPhoto.photo!.alt }))

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeNull()
    // The decorative plate stays out of the accessibility tree.
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('draws the plate for a listing that has no photograph at all', () => {
    const { container } = render(<SchoolPlate school={withoutPhoto} />)

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('loads eagerly only when the caller says it is above the fold', () => {
    render(<SchoolPlate school={withPhoto} eager />)
    expect(screen.getByRole('img')).toHaveAttribute('loading', 'eager')
  })
})
