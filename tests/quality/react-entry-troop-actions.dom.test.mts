import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { disposeMaterialRoot, paintTroopActions } from '../../src/main.tsx'

import type { TroopActionsDisplay } from '../../src/pages/TroopActionsPresentation/mountTroopActions.types'

const host = document.createElement('main')
const view: TroopActionsDisplay = {
  title: 'Manage troop',
  unitLabel: 'Pikeman × 5',
  armyName: 'Sylvia',
  confirmation: null,
  leaveChoice: { title: 'Leave', description: 'Choose a tile', disabled: true },
  dismissChoice: {
    title: 'Dismiss',
    description: 'Permanent',
    disabled: false,
  },
  lastStackNote: null,
  leaveNote: null,
  statusMessage: '',
  confirmLabel: 'Dismiss permanently',
  confirmDisabled: false,
  backLabel: 'Back',
  pending: false,
}

beforeEach(() => {
  document.body.replaceChildren(host)
})

afterEach(() => {
  disposeMaterialRoot(host)
})

it('mounts troop choices and their restrictions through the production entry', () => {
  paintTroopActions(host, view)
  paintTroopActions(host, {
    ...view,
    lastStackNote: 'Keep one creature',
    leaveNote: 'No free tile',
  })

  expect(screen.getByRole('heading', { name: 'Pikeman × 5' })).toBeVisible()
  expect(screen.getByRole('button', { name: /^Leave/u })).toBeDisabled()
  expect(screen.getByRole('button', { name: /^Dismiss/u })).toBeEnabled()
  expect(screen.getByText('Keep one creature')).toBeVisible()
  expect(screen.getByText('No free tile')).toBeVisible()
})

it('retains the native disabled actions during a confirmation receipt', () => {
  paintTroopActions(host, {
    ...view,
    confirmation: { title: 'Dismiss this troop?', body: 'The troop leaves' },
    confirmDisabled: true,
    pending: true,
    statusMessage: 'Waiting for the game',
  })

  expect(
    screen.getByRole('heading', { name: 'Dismiss this troop?' }),
  ).toBeVisible()
  expect(
    screen.getByRole('button', { name: 'Dismiss permanently' }),
  ).toBeDisabled()
  expect(screen.getByRole('status')).toHaveTextContent('Waiting for the game')
})
