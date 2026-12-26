import { screen, userEvent } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCaveBuilder } from '../../generated/web/cave-builder.mjs'
import { createStateStore } from '../../generated/web/engine/state-store.mjs'
import {
  disposeMaterialRoot,
  showBuilderLauncher,
  showCaveBuilderShell,
} from '../../src/main.tsx'
import type { CaveBuilderShellProps } from '../../src/components/town/CaveBuilderShell/CaveBuilderShell.types'
import type * as MaterialRuntime from '../../src/browser/ui/mui-runtime.mjs'

const noteShell = vi.hoisted(() =>
  vi.fn<(services: CaveBuilderShellProps) => void>(),
)
const game = document.createElement('main')

vi.mock('../../web/ui/mui-runtime.mjs', async (importOriginal) => {
  const original = await importOriginal<typeof MaterialRuntime>()

  function showCaveBuilderShell(
    host: Element,
    services: CaveBuilderShellProps,
  ): void {
    noteShell(services)
    original.showCaveBuilderShell(host, services)
  }

  return { ...original, showCaveBuilderShell }
})

beforeEach(() => {
  document.body.replaceChildren(game)
})

afterEach(() => {
  disposeMaterialRoot(game, false)
  noteShell.mockClear()
  game.replaceChildren()
})

it('mounts the builder launcher and shell through the React entry points', async () => {
  const user = userEvent.setup()
  const closeBuilder = vi.fn()
  const state = createStateStore({
    status: '',
    canConfirm: false,
    offers: { intro: [], buildings: [], actions: [] },
    selectedIndex: undefined,
  })

  function translateStatus(): string {
    return 'Choose an action.'
  }

  function openBuilder(): void {
    showCaveBuilderShell(game, {
      state,
      translateStatus,
      onChoose: vi.fn(),
      onClose: closeBuilder,
      onConfirm: vi.fn(),
    })
  }

  showBuilderLauncher(game, openBuilder)
  await user.click(screen.getByRole('button', { name: 'Builder' }))

  expect(screen.getByRole('heading', { name: 'Builder' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Confirm' })).toHaveProperty(
    'disabled',
    true,
  )

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(closeBuilder).toHaveBeenCalledOnce()
})

it('ignores a confirmation callback without a choice or with an order pending', async () => {
  const command = vi.fn()
  const builder = createCaveBuilder({ root: game, command })
  const user = userEvent.setup()

  builder.update({
    mode: 'town',
    caveBuilder: {
      available: true,
      canAct: true,
      hero: 1,
      town: 2,
      remaining: 1,
      ruined: true,
      ghosts: 1,
      ghostArmySpace: false,
      ghostRecruitment: [{ count: 1, enabled: true }],
    },
  })
  await user.click(screen.getByRole('button', { name: 'Builder' }))

  const shell = noteShell.mock.lastCall?.[0]

  if (!shell) {
    throw new Error('The browser adapter did not mount the builder shell')
  }

  shell.onConfirm()

  expect(command).not.toHaveBeenCalled()

  await user.click(
    screen.getByRole('button', { name: 'Recruit 1 ghost (free)' }),
  )
  await user.click(screen.getByRole('button', { name: 'Confirm' }))
  shell.onConfirm()

  expect(command).toHaveBeenCalledExactlyOnceWith(103, 1, 2, 4, 1, 0)

  builder.update({ mode: 'map' })
})
