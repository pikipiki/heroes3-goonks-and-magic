import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  disposeMaterialRoot,
  showCommanderDockArt,
  showCommanderSummaryFacts,
  showCommanderSummaryName,
} from '../../src/main.tsx'

const summary = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(summary)
})

afterEach(() => {
  disposeMaterialRoot(summary, false)
})

it('mounts the commander name and the spoken speed in the same host', () => {
  showCommanderSummaryName(summary, {
    name: 'Hiérophante',
    speedText: '➟ 7',
    speedLabel: 'Vitesse: 7',
  })

  expect(screen.getByText('Hiérophante', { exact: false })).toBeVisible()
  expect(screen.getByLabelText('Vitesse: 7')).toHaveTextContent('➟ 7')
})

it('renders the commander facts and their accessible statistic labels', () => {
  showCommanderSummaryFacts(summary, [
    { field: 'attack', label: 'Attack', shortLabel: 'ATK', value: '9' },
    { field: 'health', label: 'Health', shortLabel: null, value: '15' },
  ])

  const attack = screen.getByText('Attack')
  const health = screen.getByText('Health')

  expect(attack).toBeVisible()
  expect(screen.getByTitle('Attack')).toHaveTextContent('ATK')
  expect(health).toBeVisible()
  expect(screen.getByText('15')).toBeVisible()
})

it('mounts the decorative commander fallback in the existing equipment host', () => {
  const fallback = '/commander.svg'

  showCommanderDockArt(summary, { kind: 'fallback', source: fallback })

  expect(screen.getByAltText('')).toHaveAttribute('src', fallback)
})
