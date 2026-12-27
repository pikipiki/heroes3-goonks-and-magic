import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showHostedCastleCard,
  showHostedCastleChoice,
} from '../../src/main.tsx'

const castle = document.createElement('main')
const backdrop = '/backdrop.webp'
const crest = '/crest.webp'

beforeEach(() => {
  document.body.replaceChildren(castle)
})

afterEach(() => {
  disposeMaterialRoot(castle, false)
})

it('mounts the castle card texts through the shared entry point', () => {
  showHostedCastleCard(castle, [backdrop, crest], {
    caption: 'Starting faction',
    factionName: 'Rampart',
    actionLabel: 'Choose castle',
  })

  expect(screen.getByText('Starting faction')).toBeVisible()
  expect(screen.getByText('Rampart')).toBeVisible()
  expect(screen.getByText('Choose castle')).toBeVisible()
})

it('mounts the selected castle choice through the shared entry point', () => {
  showHostedCastleChoice(castle, [backdrop, crest], {
    name: 'Rampart',
    selectedMark: '✓',
  })

  expect(screen.getByText('Rampart')).toBeVisible()
  expect(screen.getByText('✓')).toHaveAttribute('aria-hidden', 'true')
})
