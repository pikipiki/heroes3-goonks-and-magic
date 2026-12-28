import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { showCreatureUpgrades } from '../../src/pages/CreatureUpgrades/mountCreatureUpgrades'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'

const menu = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(menu)
})

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('mounts the creature upgrade choices through the shared runtime', () => {
  showCreatureUpgrades(menu, {
    heading: 'Upgrade this stack',
    totalCost: 'Total cost',
    options: [],
    paintCanvas: vi.fn(),
  })

  expect(
    screen.getByRole('heading', { name: 'Upgrade this stack' }),
  ).toBeTruthy()
})
