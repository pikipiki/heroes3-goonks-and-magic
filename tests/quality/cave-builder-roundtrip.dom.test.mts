import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { createCaveBuilder } from '../../generated/web/cave-builder.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const WAITING_MESSAGE = 'Wait longer'
const GRAIL_OFFER = 'Recover the Grail (1000 gold, no materials)'
const INTACT_TOWN = {
  mode: 'town',
  caveBuilder: {
    available: true,
    canAct: true,
    remaining: 2,
    hero: 7,
    town: 3,
    ruined: false,
    buildings: [
      {
        building: 10,
        name: 'Hall',
        gold: 500,
        enabled: true,
        recoverGrailAvailable: true,
        recoverGrailGold: 1000,
      },
    ],
  },
}
const RUIN_WAITING = {
  mode: 'town',
  caveBuilder: {
    available: true,
    canAct: false,
    hero: 7,
    town: 3,
    remaining: 0,
    ruined: true,
    rebuildReady: false,
    rebuildReason: WAITING_MESSAGE,
    rebuildGold: 2000,
  },
}

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

it('remounts the ruined town controls in the same open Builder dialog', async () => {
  const root = document.createElement('main')
  const command = vi.fn()
  const user = userEvent.setup()
  document.body.append(root)
  const builder = createCaveBuilder({ root, command })

  builder.update(INTACT_TOWN)
  await user.click(screen.getByRole('button', { name: 'Builder' }))
  const dialog = screen.getByRole('dialog', { name: 'Builder' })
  await user.click(screen.getByRole('button', { name: GRAIL_OFFER }))
  await user.click(screen.getByRole('button', { name: 'Confirm' }))
  builder.update(RUIN_WAITING)

  expect(screen.getByRole('dialog', { name: 'Builder' })).toBe(dialog)
  expect(screen.getByText(WAITING_MESSAGE)).toBeTruthy()
  expect(screen.queryByRole('button', { name: GRAIL_OFFER })).toBeNull()
  expect(screen.getByRole('button', { name: 'Confirm' })).toHaveProperty(
    'disabled',
    true,
  )
  expect(command).toHaveBeenCalledOnce()
  expect(command).toHaveBeenCalledWith(103, 7, 3, 0, 26, 1)
})
