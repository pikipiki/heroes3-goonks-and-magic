import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showHostedLibraryEmpty,
  showHostedLibraryStructure,
} from '../../src/main.tsx'

const library = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(library)
})

afterEach(() => {
  disposeMaterialRoot(library, false)
})

it('mounts the hosted library heading for the existing focus command', () => {
  showHostedLibraryStructure(library, 'My games')

  const heading = screen.getByRole('heading', { name: 'My games', level: 3 })

  expect(heading).toHaveAttribute('tabindex', '-1')
})

it('shows the empty message through the shared entry point', () => {
  showHostedLibraryEmpty(library, 'No saved games')

  expect(screen.getByText('No saved games')).toBeVisible()
})
