import '@testing-library/jest-dom/vitest'
import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  disposeMaterialRoot,
  showBattleInspectionSheet,
} from '../../src/main.tsx'

import type { BattleInspectionView } from '../../src/browser/battle-inspection.types.mjs'

const host = document.createElement('main')
const view: BattleInspectionView = {
  helpText: 'Choose a creature to open its details.',
  inspectLabel: 'View details',
  canInspect: true,
  groups: [
    {
      title: 'Allies',
      entries: [
        {
          stackId: 1,
          name: 'Ally',
          summary: '× 12 · 10/10 HP',
          artwork: {
            kind: 'canvas',
            creatureId: '0',
            creatureKey: '',
            label: 'Ally',
          },
        },
      ],
    },
    {
      title: 'Enemies',
      entries: [
        {
          stackId: 2,
          name: 'Enemy <tag>',
          summary: '× 3 · 4/4 HP',
          artwork: {
            kind: 'canvas',
            creatureId: '0',
            creatureKey: '',
            label: 'Enemy',
          },
        },
      ],
    },
  ],
}

beforeEach(() => {
  document.body.replaceChildren(host)
})

afterEach(() => {
  disposeMaterialRoot(host, false)
})

it('mounts the two stacks as inspection buttons and displays names as literal text', () => {
  const paintCanvas = vi.fn()

  showBattleInspectionSheet(host, view, paintCanvas)

  const button = screen.getByRole('button', { name: /Enemy <tag>/u })

  expect(screen.getAllByRole('button')).toHaveLength(2)
  expect(within(button).getByText('Enemy <tag>')).toBeVisible()
  expect(button).toHaveAttribute('data-inspect-stack', '2')
  expect(button).not.toHaveAttribute('data-action')
  expect(button).not.toHaveAttribute('data-battle-target')
  expect(button).toBeEnabled()
  expect(paintCanvas).toHaveBeenCalledTimes(2)
})
