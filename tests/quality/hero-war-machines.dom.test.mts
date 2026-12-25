import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'
import type { Language } from '../../src/browser/locale-state.mts'
import type { WarMachine } from '../../src/browser/war-machine-stats.mts'

vi.hoisted(() => {
  HTMLImageElement.prototype.decode ??= () => Promise.resolve()
})

const { createHeroEquipment } =
  await import('../../generated/web/hero-equipment.mjs')

const HERO = { id: 21, name: 'Orrin', owned: true }

const MACHINES: readonly WarMachine[] = [
  {
    name: 'Ballista',
    level: 2,
    stats: { baseHealth: 300, damagePercent: 160 },
  },
  {
    name: 'First Aid Tent',
    level: 2,
    stats: { baseHealth: 175, healing: 180 },
  },
  { name: 'Ammo Cart', level: 2, stats: { baseHealth: 110, manaPerRound: 2 } },
]

const FIELD_MACHINES: readonly WarMachine[] = [
  { name: 'Ballista', level: 2, artifact: 4, active: true, count: 2 },
  { name: 'Catapult', artifact: 3, active: false, fieldOnly: true },
]

const command = vi.fn()

function createEquipment(): ReturnType<typeof createHeroEquipment> {
  const root = document.createElement('main')
  const playArea = document.createElement('div')

  root.id = 'mobile-app'
  playArea.className = 'mobile-play'
  root.append(playArea)
  document.body.replaceChildren(root)

  return createHeroEquipment({ root, command })
}

function press(name: string): Promise<void> {
  return setupUser().click(screen.getByRole('button', { name }))
}

afterEach(() => {
  document.body.replaceChildren()
  setLanguage('en')
  command.mockClear()
})

it('keeps hero equipment hidden when opened before a hero is available', () => {
  const equipment = createEquipment()

  equipment.showArmy()
  equipment.showMobile()

  expect(screen.queryByLabelText('Hero equipment')).toBeNull()
})

it.each<readonly [Language, string, string, string]>([
  ['fr', 'Machines de guerre', 'Niveau 2', 'Aucune machine équipée.'],
  ['en', 'War machines', 'Level 2', 'No equipped war machines.'],
])(
  'groups the equipped war machines and their stats in %s',
  async (language, label, level, empty) => {
    setLanguage(language)

    const french = language === 'fr'
    const hold = french ? 'Garder en réserve' : 'Hold in reserve'
    const resume = french ? 'Remettre en service' : 'Return to service'
    const equipment = createEquipment()

    function show(
      warMachines?: readonly WarMachine[],
      extra: { readonly picked?: { readonly name: string } } = {},
      turn = true,
    ): void {
      equipment.update({
        mode: 'hero',
        turn,
        heroWindow: { ...HERO, warMachines, ...extra },
      })
    }

    show()

    const panel = screen.getByLabelText('Hero equipment')

    expect(screen.queryByRole('button', { name: label })).toBeNull()

    show(MACHINES, { picked: { name: 'Ring' } })

    expect(screen.getByRole('button', { name: label })).toHaveProperty(
      'disabled',
      true,
    )

    show(MACHINES)
    await press(label)

    const grid = screen.getByLabelText(label)

    for (const text of [level, '300', '160%', '175', '180', '110']) {
      expect(grid.textContent).toContain(text)
    }

    expect(within(grid).getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(command).not.toHaveBeenCalled()

    show(FIELD_MACHINES, {}, false)

    expect(
      screen.getByRole('button', { name: `${resume} · Catapult` }),
    ).toHaveProperty('disabled', true)

    show(FIELD_MACHINES)
    await press(`${resume} · Catapult`)

    expect(command).toHaveBeenLastCalledWith(117, HERO.id, 3, 1)

    show(FIELD_MACHINES.map((machine) => ({ ...machine, active: true })))

    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: `${hold} · Catapult` }),
    )

    await press(`${hold} · Ballista`)

    expect(command).toHaveBeenLastCalledWith(117, HERO.id, 4, 0)

    show([])

    expect(screen.getByLabelText(label).textContent).toContain(empty)

    show()

    expect(panel.dataset['inventory']).toBe('army')
  },
)
