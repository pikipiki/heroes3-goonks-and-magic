import { it, expect, vi, afterEach } from 'vitest'
import { screen, within } from 'storybook/test'
import { createCaveBuilder } from '../../web/cave-builder.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'
import { controlNetworkLimits, passLimits } from './network-limit-fixture.mjs'

afterEach(() => {
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

const sampleTownState = {
  mode: 'town',
  buildings: [{ id: 45, name: 'Ext & <1>', built: true }],
  caveBuilder: {
    available: true,
    canAct: true,
    hero: 7,
    town: 3,
    remaining: 2,
    movementCost: 150,
    ruined: false,
    buildings: [
      {
        building: 10,
        name: 'Hall',
        gold: 500,
        minimumExperience: 1000,
        minimumArmyHealth: 200,
        salvage: [2, 0, 1],
        ruinExtensionLosses: [{ name: 'Annex' }],
        ruinStockLosses: [{ count: 4, tier: 2 }],
        reason: 'Blocked',
        occupants: 5,
        evacuationGold: 300,
        enabled: true,
        fightEnabled: true,
        recoverGrailAvailable: true,
        recoverGrailGold: 1000,
      },
      { building: 30, name: 'Tower', gold: 100, enabled: false },
      { building: 32, name: 'Hut', gold: 10, enabled: true },
      {
        building: 31,
        gold: 50,
        occupants: 2,
        evacuationGold: 25,
        enabled: false,
        fightEnabled: false,
      },
    ],
  },
}

const launcher = () => screen.queryByRole('button', { name: 'Builder' })

const builderPanel = () => screen.queryByRole('dialog', { name: 'Builder' })

const control = (name) => screen.getByRole('button', { name })

const evacuateHall = () => control('Evacuate (300 extra gold) and demolish')

const closeName = /^(?:Fermer|Close)$/u

const builderStatus = () => screen.getByRole('status').textContent

function mountBuilder(root, command) {
  document.body.append(root)

  const builder = createCaveBuilder({ root, command })
  const player = playerControls(root)

  return {
    builder,
    player,
    open: () => player.pressKey(launcher()),
    close: () => player.pressKey(control(closeName)),
  }
}

it('renders demolition choices, confirms action and handles timeout', async () => {
  const limits = controlNetworkLimits()
  const root = document.createElement('div')
  const commands = []
  const { builder, player, open, close } = mountBuilder(root, (...args) =>
    commands.push(args),
  )

  builder.update({ mode: 'map' })

  expect(root.childElementCount).toBe(0)

  builder.update(sampleTownState)

  expect(builderPanel()).toBeNull()

  const firstLauncher = launcher()

  builder.update(structuredClone(sampleTownState))

  expect(launcher()).toBe(firstLauncher)

  await open()

  const panel = builderPanel()

  expect(launcher()).toBeNull()
  expect(document.activeElement).toBe(control(closeName))
  expect(panel.textContent).toContain('Cette démolition met la ville en ruine.')

  const extraBtn = document.createElement('button')

  panel.append(extraBtn)
  await player.user.click(extraBtn)
  extraBtn.remove()
  await player.user.click(evacuateHall())

  expect(evacuateHall().getAttribute('aria-pressed')).toBe('true')

  await player.press('Confirm')

  expect(commands).toEqual([[103, 7, 3, 0, 10, 1]])

  await player.user.click(
    screen.getAllByRole('button', {
      name: 'Fight the occupants, then demolish',
    })[0],
  )
  await passLimits(limits)

  expect(builderStatus()).toContain('Aucun changement reçu')

  builder.update({
    mode: 'town',
    caveBuilder: {
      available: true,
      canAct: false,
      remaining: 0,
      ruined: false,
    },
  })
  await player.user.click(screen.getByRole('heading', { name: 'Builder' }))
  await close()

  expect(builderPanel()).toBeNull()
  expect(document.activeElement).toBe(launcher())
})

it('keeps one pending command through reopening and removes the builder on leaving town', async () => {
  const limits = controlNetworkLimits()
  const root = document.createElement('main')
  const command = vi.fn()
  const { builder, player, open, close } = mountBuilder(root, command)

  builder.update(sampleTownState)

  await open()
  await player.user.click(evacuateHall())
  await player.press('Confirm')
  await close()

  expect(builderPanel()).toBeNull()

  await open()
  await player.user.click(evacuateHall())

  expect(control('Confirm').disabled).toBe(true)
  expect(builderStatus()).toBe('En attente du jeu…')
  expect(command).toHaveBeenCalledOnce()

  builder.update({ mode: 'map' })

  expect(root.childElementCount).toBe(0)

  await passLimits(limits)
  builder.update(sampleTownState)
  await open()

  expect(builderStatus()).toBe('Choisis une action.')
  expect(control('Confirm').disabled).toBe(true)
  expect(command).toHaveBeenCalledOnce()
})

it('renders ruined town ghost recruitment and faction rebuild options', async () => {
  const root = document.createElement('div')
  const commands = []
  const { builder, player, open } = mountBuilder(root, (...args) =>
    commands.push(args),
  )

  builder.update({
    mode: 'town',
    resourceTypes: [{ name: 'Wood' }, { name: 'Mercury' }],
    caveBuilder: {
      available: true,
      canAct: true,
      hero: 1,
      town: 2,
      remaining: 1,
      ruined: true,
      rebuildReady: true,
      rebuildGold: 5000,
      rebuildMinimumExperience: 500,
      rebuildMinimumArmyHealth: 100,
      goonkFaction: 9,
      rebuildFactions: [0, 9],
      ghosts: 12,
      ghostArmySpace: false,
      ghostRecruitment: [
        { count: 1, enabled: true },
        { count: 5, enabled: false, cost: [10, 0, 3] },
      ],
    },
  })
  await open()

  const panel = builderPanel()

  expect(panel.textContent).toContain('Goonks')
  expect(panel.textContent).toContain('gratuit')
  expect(panel.textContent).toContain('3 ressources')

  await player.press('Recruter 1 fantôme (gratuit)')
  await player.press('Confirm')

  expect(commands).toEqual([[103, 1, 2, 4, 1, 0]])

  const waitingRuins = {
    available: true,
    canAct: false,
    hero: 1,
    town: 2,
    remaining: 0,
    ruined: true,
    rebuildReady: false,
    rebuildGold: 2000,
  }

  builder.update({
    mode: 'town',
    caveBuilder: { ...waitingRuins, rebuildReadyDay: 8 },
  })

  expect(panel.textContent).toContain('8')

  builder.update({
    mode: 'town',
    caveBuilder: { ...waitingRuins, rebuildReason: 'Wait longer', ghosts: 2 },
  })

  expect(panel.textContent).toContain('Wait longer')

  builder.update(sampleTownState)

  expect(builderPanel()).toBe(panel)
  expect(screen.queryByText('Wait longer')).toBeNull()

  await player.press('Recover the Grail (1000 gold, no materials)')
  await player.press('Confirm')

  builder.update({
    mode: 'town',
    caveBuilder: { ...waitingRuins, rebuildReason: 'Wait longer', ghosts: 2 },
  })

  expect(builderPanel()).toBe(panel)
  expect(screen.queryByText('Wait longer')).not.toBeNull()
  expect(
    screen.queryByRole('button', {
      name: 'Recover the Grail (1000 gold, no materials)',
    }),
  ).toBeNull()
  expect(control('Confirm')).toHaveProperty('disabled', true)
  expect(commands).toEqual([
    [103, 1, 2, 4, 1, 0],
    [103, 7, 3, 0, 26, 1],
  ])
})

it('keeps native acknowledgement and cleanup working inside the Material dialog', async () => {
  const limits = controlNetworkLimits()

  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
    new DOMRect(0, 0, 320, 400),
  ])

  const root = document.createElement('main')

  root.id = 'mobile-app'

  const receipt = structuredClone(sampleTownState)

  receipt.caveBuilder.dailyLimit = 4

  const command = vi.fn(() => builder.update(receipt))
  const { builder, player, open, close } = mountBuilder(root, command)

  builder.update(sampleTownState)
  await open()

  expect(builderPanel().closest('.MuiDialog-root')).not.toBeNull()

  await player.user.click(evacuateHall())
  await player.press('Confirm')

  expect(command).toHaveBeenCalledExactlyOnceWith(103, 7, 3, 0, 10, 1)

  await passLimits(limits)

  expect(builderStatus()).toBe('Choisis une action.')

  await close()

  expect(screen.queryByText(/demolitions remaining today/u)).toBeNull()
  expect(document.activeElement).toBe(launcher())
})

it('keeps the launcher in the town scene, away from the action dock', async () => {
  const root = document.createElement('main')

  root.id = 'mobile-app'

  const scene = document.createElement('div')

  scene.className = 'mobile-play'
  scene.setAttribute('role', 'region')
  scene.setAttribute('aria-label', 'Ville')
  root.append(scene)
  document.body.append(root)
  createCaveBuilder({ root, command: vi.fn() }).update(sampleTownState)

  const sceneLauncher = () =>
    within(screen.getByRole('region', { name: 'Ville' })).getByRole('button', {
      name: 'Builder',
    })

  const player = playerControls(root)

  await player.pressKey(sceneLauncher())
  await player.pressKey(control(closeName))

  expect(sceneLauncher()).toBeTruthy()
})

it.each(['canAct', 'hero', 'town', 'snapshot'])(
  'sends nothing when the current snapshot loses %s before confirmation',
  async (field) => {
    const command = vi.fn()
    const root = document.createElement('main')
    const { builder, player, open } = mountBuilder(root, command)
    const state = structuredClone(sampleTownState)

    builder.update(state)
    await open()
    await player.user.click(evacuateHall())

    if (field === 'snapshot') {
      state.caveBuilder = null
    } else if (field === 'canAct') {
      state.caveBuilder.canAct = false
    } else {
      delete state.caveBuilder[field]
    }

    await player.press('Confirm')

    expect(command).not.toHaveBeenCalled()
    expect(builderStatus()).not.toBe('En attente du jeu…')
  },
)

it('clears the choice when the town changes and closes for null or absent snapshots', async () => {
  const command = vi.fn()
  const root = document.createElement('main')
  const { builder, player, open } = mountBuilder(root, command)
  const nextTown = structuredClone(sampleTownState)
  const closedSnapshots = [
    { mode: 'town', caveBuilder: null },
    { mode: 'town' },
    { mode: 'town', caveBuilder: { available: false } },
  ]

  nextTown.caveBuilder.town += 1
  builder.update(sampleTownState)
  await open()
  await player.user.click(evacuateHall())
  builder.update(nextTown)

  expect(control('Confirm').disabled).toBe(true)

  for (const snapshot of closedSnapshots) {
    builder.update(snapshot)

    expect(builderPanel()).toBeNull()
    expect(launcher()).toBeNull()
  }

  expect(command).not.toHaveBeenCalled()
})
