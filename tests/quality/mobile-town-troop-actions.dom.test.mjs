import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const garrisonSlot = (number) =>
  screen.queryByRole('button', {
    name: new RegExp(`^Garnison, emplacement ${number} :`, 'u'),
  })

const openArmies = async (player) => {
  await player.press('Autres actions')
  await player.user.click(screen.getByRole('menuitem', { name: 'Armées' }))
}

const pressAction = (player, name) =>
  player.user.click(screen.getByRole('menuitem', { name }))

const shownSheet = () =>
  screen.getByRole('dialog', { name: 'Organiser les armées' })

let environment
let mobile

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  mobile = screen.getByRole('region', { name: 'Heroes Goonk tactile' })
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('opens garrison troop management and makes inspection a separate native command', async () => {
  const command = environment.runtime._vcmiMobileCommand
  const town = {
    mode: 'town',
    turn: true,
    armyTownId: 7,
    armies: [
      {
        id: 8,
        name: 'Garnison',
        slots: [{ id: 0, name: 'Piquier', count: 8, canDismiss: true }],
      },
    ],
  }

  sendState(town, environment)

  const player = playerControls(mobile)

  await openArmies(player)

  const more = player.button('Plus')

  command.mockClear()

  expect(more.disabled).toBe(true)

  await player.user.click(garrisonSlot(1))

  expect(more.disabled).toBe(false)

  await player.user.click(more)
  await pressAction(player, 'Gérer')

  const management = screen.getByRole('dialog', { name: 'Gérer la troupe' })
  const page = within(management)

  expect(page.getByRole('heading', { level: 3 }).textContent).toBe(
    'Piquier × 8',
  )
  expect(
    page.getByRole('button', { name: /^Laisser sur la carte/u }).disabled,
  ).toBe(true)
  expect(management.textContent).toContain('Ferme le château')
  expect(command).not.toHaveBeenCalled()

  await player.user.click(page.getByRole('button', { name: 'Fermer' }))

  expect(management.isConnected).toBe(false)

  if (more.getAttribute('aria-expanded') !== 'true')
    await player.user.click(more)

  await pressAction(player, 'Fiche')

  expect(command).toHaveBeenCalledExactlyOnceWith(41, 8, 0, 0, 0, 0)

  if (more.getAttribute('aria-expanded') !== 'true')
    await player.user.click(more)

  expect(more.getAttribute('aria-expanded')).toBe('true')

  await pressAction(player, 'Fiche')

  expect(command).toHaveBeenCalledOnce()
})

it('waits for the garrison roster and reconciles a split without replacing its controls', async () => {
  const command = environment.runtime._vcmiMobileCommand
  const town = { mode: 'town', turn: true, armyTownId: 7 }

  sendState({ mode: 'map', turn: true }, environment)
  vi.advanceTimersByTime(600)
  sendState(town, environment)

  const player = playerControls(mobile)

  await openArmies(player)

  expect(garrisonSlot(1)).toBeNull()
  expect(screen.getByText(/^Aucun héros en visite\./u)).toBeTruthy()
  expect(player.button('Plus').disabled).toBe(true)

  command.mockClear()

  const pikeman = { id: 0, name: 'Piquier', count: 8 }
  const garrison = { id: 8, name: 'Garnison', slots: [pikeman] }

  sendState({ ...town, armies: [garrison] }, environment)

  const originalSlot = garrisonSlot(2)

  await player.user.click(garrisonSlot(1))
  await player.user.click(screen.getByRole('checkbox', { name: 'Scinder' }))

  expect(
    screen.getByRole('spinbutton', { name: 'Nombre de créatures à séparer' })
      .value,
  ).toBe('4')

  await player.user.click(originalSlot)

  expect(command).toHaveBeenCalledExactlyOnceWith(11, 8, 0, 8, 1, 4)
  expect(shownSheet().getAttribute('aria-busy')).toBe('true')

  const split = { ...pikeman, count: 4 }

  sendState(
    { ...town, armies: [{ ...garrison, slots: [split, split] }] },
    environment,
  )

  expect(garrisonSlot(2)).toBe(originalSlot)
  expect(originalSlot.getAttribute('aria-label')).toContain('Piquier, 4')
  expect(document.activeElement).toBe(originalSlot)
  expect(shownSheet().hasAttribute('aria-busy')).toBe(false)

  sendState(town, environment)

  expect(garrisonSlot(1)).toBeNull()
  expect(originalSlot.isConnected).toBe(false)
  expect(player.button('Plus').disabled).toBe(true)
  expect(command).toHaveBeenCalledTimes(1)
})
