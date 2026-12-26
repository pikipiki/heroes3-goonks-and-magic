import { screen, userEvent } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { createCaveBuilder } from '../../generated/web/cave-builder.mjs'
import * as materialRuntime from '../../web/ui/mui-runtime.mjs'
import type { CaveBuilderShellProps } from '../../src/components/town/CaveBuilderShell/CaveBuilderShell.types.ts'

const WAITING_MESSAGE = 'Wait longer'
const ANNEX_NAME = 'Annex & <1>'
const MOVEMENT_COST = 150
const ANNEX_ID = 45
const UNNAMED_ANNEX_ID = 46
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
  buildings: [
    { id: ANNEX_ID, name: ANNEX_NAME, built: true },
    { id: UNNAMED_ANNEX_ID, built: true },
  ],
  caveBuilder: {
    available: true,
    canAct: false,
    hero: 7,
    town: 3,
    remaining: 0,
    ruined: true,
    rebuildReady: false,
    rebuildFactions: [0],
    rebuildReason: WAITING_MESSAGE,
    rebuildGold: 2000,
    movementCost: MOVEMENT_COST,
  },
}

it('remounts the ruined town controls in the same open Builder dialog', async () => {
  const root = document.createElement('main')
  const command = vi.fn()
  const user = userEvent.setup()
  const showShell = materialRuntime.showCaveBuilderShell
  let confirmFromShell: (() => void) | undefined

  function captureConfirmation(
    host: Element,
    services: CaveBuilderShellProps,
  ): void {
    confirmFromShell = services.onConfirm
    showShell(host, services)
  }

  const shell = vi.spyOn(materialRuntime, 'showCaveBuilderShell')

  shell.mockImplementation(captureConfirmation)

  document.body.append(root)

  const builder = createCaveBuilder({ root, command })

  try {
    builder.update(INTACT_TOWN)
    await user.click(screen.getByRole('button', { name: 'Builder' }))

    const dialog = screen.getByRole('dialog', { name: 'Builder' })

    if (!confirmFromShell) {
      throw new Error('The Builder shell did not receive confirmation controls')
    }

    confirmFromShell()

    expect(command).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: GRAIL_OFFER }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    confirmFromShell()
    builder.update(RUIN_WAITING)

    await user.click(screen.getByText(WAITING_MESSAGE))

    expect(screen.getByRole('dialog', { name: 'Builder' })).toBe(dialog)
    expect(screen.getByText(WAITING_MESSAGE)).toBeTruthy()
    expect(screen.getByText(/150 points de déplacement/u)).toBeTruthy()
    expect(
      screen.getByText(/Annex & <1>,\s+et leurs recrues en réserve/u),
    ).toBeTruthy()
    expect(screen.queryByRole('button', { name: GRAIL_OFFER })).toBeNull()
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(command).toHaveBeenCalledOnce()
    expect(command).toHaveBeenCalledWith(103, 7, 3, 0, 26, 1)
  } finally {
    builder.update({ mode: 'map' })
    shell.mockRestore()
    root.remove()
  }
})
