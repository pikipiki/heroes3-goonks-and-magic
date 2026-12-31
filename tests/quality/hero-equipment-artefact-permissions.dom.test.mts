import { screen, within } from 'storybook/test'
import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

const player = playerControls(document.body)
const confirmName = /^(?:Confirm|Valider)$/u
const cancelName = /^(?:Cancel|Annuler)$/u

const confirm: () => ReturnType<typeof player.button> = () =>
  player.button(confirmName)

const expectNoActions: () => void = () => {
  expect(player.findButton(confirmName)).toBeNull()
  expect(player.findButton(cancelName)).toBeNull()
}

it('allows moving a picked artefact only to an allowed slot and keeps an absent backpack empty', async (): Promise<void> => {
  const { equipment, command } = setupArmyEquipment('en')
  const hero = {
    id: 5,
    name: 'Orrin',
    owned: true,
    slots: [
      { slot: 0, name: '', allowed: true },
      { slot: 1, name: '', allowed: false },
    ],
  }
  const snapshot: Parameters<typeof equipment.update>[0] = {
    mode: 'hero',
    turn: true,
    heroWindow: hero,
  }

  equipment.update({
    ...snapshot,
    heroWindow: { ...hero, picked: { id: 2, name: 'Helm' } },
  })

  const allowed = player.button('Head: Empty')
  const blocked = player.button('Shoulders: Empty')

  expect(allowed.disabled).toBe(false)
  expect(allowed.classList.contains('can-receive')).toBe(true)
  expect(blocked.disabled).toBe(true)

  await player.user.click(blocked)

  expect(command).not.toHaveBeenCalled()
  expect(confirm().disabled).toBe(true)

  await player.user.click(allowed)

  expect(command).not.toHaveBeenCalled()
  expect(confirm().disabled).toBe(false)
  expect(player.button('Head: Empty').ariaPressed).toBe('true')

  await player.user.click(confirm())
  expectNoActions()

  expect(screen.getByText('Moving artefact…')).toBeTruthy()

  await player.press('Head: Empty')
  expectNoActions()

  expect(command).toHaveBeenCalledExactlyOnceWith(62, 0)

  equipment.update(snapshot)
  expectNoActions()
  await player.press(/^(?:Backpack|Sac) · /u)

  const backpack = screen.getByRole('region', { name: 'Backpack artefacts' })

  expect(player.button('Backpack · 0')).toBeTruthy()
  expect(within(backpack).queryByRole('button')).toBeNull()
  expect(command).toHaveBeenCalledOnce()
})

it('renders only native equipment positions with integer slot identifiers', async (): Promise<void> => {
  const { equipment, command } = setupArmyEquipment('en')
  const hero = {
    id: 5,
    name: 'Orrin',
    picked: { id: 2, name: 'Helm' },
    slots: [
      { slot: 0.5, name: '', allowed: true },
      { slot: 1, name: '', allowed: true },
    ],
  }

  equipment.update({ mode: 'hero', turn: true, heroWindow: hero })

  expect(screen.getAllByRole('button', { name: /: Empty$/u })).toHaveLength(1)

  const shoulders = player.button('Shoulders: Empty')

  expect(shoulders.ariaLabel).toBe('Shoulders: Empty')

  await player.user.click(shoulders)

  expect(command).not.toHaveBeenCalled()

  await player.user.click(confirm())

  expect(command).toHaveBeenCalledExactlyOnceWith(62, 1)
})

it.each<
  [
    'fr' | 'en',
    'Destination : Sac à dos 1 · Anneau' | 'Destination: Backpack 1 · Anneau',
    'Annuler' | 'Cancel',
  ]
>([
  ['fr', 'Destination : Sac à dos 1 · Anneau', 'Annuler'],
  ['en', 'Destination: Backpack 1 · Anneau', 'Cancel'],
])(
  'previews an occupied destination and cancels in %s',
  async (language, details, cancelLabel): Promise<void> => {
    const { equipment, command } = setupArmyEquipment(language)
    const backpack = [{ slot: 19, name: 'Anneau', allowed: true }]
    const snapshot: Parameters<typeof equipment.update>[0] & {
      heroWindow: NonNullable<
        Parameters<typeof equipment.update>[0]['heroWindow']
      >
    } = {
      mode: 'hero',
      turn: true,
      heroWindow: { id: 5, picked: { name: 'Ring' }, backpack },
    }

    const choose: () => Promise<void> = () => player.press(/Anneau/u)

    equipment.update(snapshot)
    await player.press(/^(?:Backpack|Sac) · /u)
    await choose()

    expect(screen.getByText(details)).toBeTruthy()

    equipment.update({
      ...snapshot,
      heroWindow: { ...snapshot.heroWindow, name: 'Orrin' },
    })

    expect(confirm().disabled).toBe(false)

    equipment.update({ ...snapshot, turn: false })

    expect(confirm().disabled).toBe(true)

    confirm().disabled = false
    await player.user.click(confirm())

    expect(command).not.toHaveBeenCalled()

    equipment.update(snapshot)

    expect(confirm().disabled).toBe(true)

    await choose()

    const cancel = player.button(cancelName)

    expect(cancel.textContent).toBe(cancelLabel)

    await player.user.click(cancel)

    expect(command).toHaveBeenCalledExactlyOnceWith(64)
    expect(confirm().disabled).toBe(true)

    await choose()
    await player.user.click(confirm())
    expectNoActions()

    expect(
      screen.getByText(
        language === 'fr' ? 'Déplacement en cours…' : 'Moving artefact…',
      ),
    ).toBeTruthy()
  },
)
