import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CreaturePortrait } from './CreaturePortrait'
import type { CreaturePortraitImage } from './CreaturePortrait.types'

const PORTRAIT: CreaturePortraitImage = {
  kind: 'image',
  source: '/assets/pikeman.png',
  alt: 'Pikeman',
  fallback: {
    kind: 'canvas',
    creatureId: '4',
    creatureKey: '',
    label: 'Pikeman',
  },
}

it('gives the fallback canvas to the native painter when an image fails', () => {
  const paintCanvas = vi.fn()

  render(<CreaturePortrait portrait={PORTRAIT} paintCanvas={paintCanvas} />)

  const image = screen.getByRole('img', { name: PORTRAIT.alt })

  expect(image).toHaveAttribute('src', PORTRAIT.source)

  fireEvent.error(image)

  const canvas = screen.getByRole('img', { name: PORTRAIT.fallback.label })

  expect(canvas).toHaveAttribute('data-creature-portrait', '4')
  expect(paintCanvas).toHaveBeenCalledWith(canvas)
})
