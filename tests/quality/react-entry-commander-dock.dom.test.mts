import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { disposeMaterialRoot, showCommanderDockArt } from '../../src/main.tsx'

const summary = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(summary)
})

afterEach(() => {
  disposeMaterialRoot(summary, false)
})

it('mounts the decorative commander fallback in the existing equipment host', () => {
  const fallback = '/commander.svg'

  showCommanderDockArt(summary, { kind: 'fallback', source: fallback })

  expect(screen.getByAltText('')).toHaveAttribute('src', fallback)
})
