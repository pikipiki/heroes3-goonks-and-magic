import { it, expect, vi, afterEach } from 'vitest'
import { screen, within } from 'storybook/test'
import { createTroopDeployment } from '../../generated/web/troop-deployment.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { editUnrelatedField, playerControls } from './mobile-user-fixtures.mjs'
import { passTime, simulateTime } from './simulated-time-fixture.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

function sampleDeployState(overrides = {}) {
  return {
    mode: 'hero',
    turn: true,
    troopDeployment: {
      heroId: 10,
      revision: 1,
      troops: [
        { slot: 0, name: 'Pikeman', count: 5, maximum: 4 },
        { slot: 1, name: 'Archer', count: 1, maximum: 0 },
        { slot: 2, name: 'Griffin', count: 3, maximum: 2 },
      ],
      targets: [
        { direction: 0, x: 4, y: 5, available: true },
        { direction: 1, x: 5, y: 5, available: false },
      ],
      ...overrides,
    },
  }
}

const page = () => screen.queryByRole('dialog')

const summary = (message) => within(page()).getByText(message)

function mountDeployment(command) {
  const root = document.createElement('div')

  document.body.append(root)

  const deployment = createTroopDeployment({ root, command })

  return { root, deployment, player: playerControls(root) }
}

async function writeCount(user, amount) {
  const field = screen.getByRole('spinbutton', { name: 'Quantité' })

  await user.clear(field)
  await user.type(field, amount)

  return field
}

it('manages troop deployment selection, quantity inputs, confirm, timeout and closure', async () => {
  simulateTime()

  const commands = []
  const { deployment, player } = mountDeployment((...args) =>
    commands.push(args),
  )

  deployment.show(0)

  expect(deployment.paint()).toBe(false)
  expect(page()).toBeNull()

  deployment.update(sampleDeployState())
  deployment.show(9)

  expect(deployment.paint()).toBe(true)

  const panel = page()

  localeSession.language = 'fr'
  deployment.update(sampleDeployState())

  const north = within(panel).getByRole('button', { name: 'N · 4, 5' })
  const directions = within(panel).getAllByRole('button', { pressed: false })
  const quantity = within(panel).getByRole('spinbutton', { name: 'Quantité' })
  const slider = within(panel).getByRole('slider', { name: 'Quantity' })
  const takeBack = within(panel).getByRole('checkbox', {
    name: 'Me permettre de récupérer cette troupe gratuitement',
  })

  expect(quantity.getAttribute('data-mui-field')).toBe('text')
  expect(slider.getAttribute('data-mui-field')).toBe('range')
  expect(takeBack.getAttribute('data-mui-field')).toBe('choice')
  expect(directions).toHaveLength(8)

  for (const direction of directions) {
    expect(direction.getAttribute('data-mui-component')).toBe('Button')
  }

  expect(player.button('NE · 5, 5').disabled).toBe(true)
  expect(player.button('O').disabled).toBe(true)

  await writeCount(player.user, '3')

  const countInput = await writeCount(player.user, '99')

  expect(countInput.value).toBe('99')
  expect(document.activeElement).toBe(countInput)

  countInput.addEventListener('change', () => countInput.focus(), {
    capture: true,
    once: true,
  })
  await player.user.tab()

  expect(countInput.value).toBe('3')

  await player.press('+')
  await player.press('Max')
  await player.user.click(north)

  expect(
    within(panel).getByRole('button', { name: 'N · 4, 5', pressed: true }),
  ).toBe(north)
  expect(commands).toEqual([])

  await player.user.click(takeBack)
  await player.press('Laisser la troupe ici')

  expect(commands).toEqual([[110, 10, 0, 4, 0, 1]])

  expect(countInput.disabled).toBe(true)
  expect(north.disabled).toBe(true)

  countInput.disabled = false
  await writeCount(player.user, '2')
  await player.user.tab()

  expect(countInput.value).toBe('2')

  countInput.disabled = true
  await player.press('← Retour au héros')

  expect(page()).toBe(panel)

  const sameRevision = sampleDeployState({
    revision: 1,
    troops: [],
    targets: [],
  })

  deployment.update(sameRevision)

  expect(summary('En attente du jeu…')).toBeTruthy()

  await passTime(5000)

  expect(summary(/Dépôt non confirmé/u)).toBeTruthy()
  expect(within(panel).getByRole('spinbutton', { name: 'Quantité' })).toBe(
    countInput,
  )
  expect(north.disabled).toBe(false)

  await player.user.click(takeBack)
  await player.press('Laisser la troupe ici')

  expect(commands.at(-1)).toEqual([110, 10, 0, 4, 0, 0])

  deployment.update(sampleDeployState({ revision: 2 }))

  expect(panel.isConnected).toBe(false)
  expect(deployment.paint()).toBe(false)
})

it('handles troop deployment edge cases, invalid confirms and hero switching', async () => {
  localeSession.language = 'en'

  const commands = []
  const { root, deployment, player } = mountDeployment((...args) =>
    commands.push(args),
  )
  const opener = document.createElement('button')

  root.append(opener)
  opener.focus()

  const state = sampleDeployState()

  deployment.update(state)
  deployment.show(2)

  const panel = page()

  deployment.show(2)

  expect(page()).toBe(panel)

  await player.user.selectOptions(
    screen.getByRole('combobox', { name: 'Troop' }),
    'Pikeman × 5',
  )

  expect(summary('Select a destination.')).toBeTruthy()
  expect(player.button('W').disabled).toBe(true)

  const [pikeman, ...others] = state.troopDeployment.troops

  deployment.update(
    sampleDeployState({ troops: [{ ...pikeman, maximum: 0 }, ...others] }),
  )

  expect(summary(/cannot be left here/u)).toBeTruthy()

  const confirmBtn = player.button('Leave troops here')

  expect(confirmBtn.disabled).toBe(true)

  confirmBtn.disabled = false
  await player.user.click(confirmBtn)
  await player.user.click(screen.getByRole('heading', { name: 'Leave troops' }))
  await editUnrelatedField(player.user, panel)

  expect(commands).toEqual([])

  await player.pressKey(player.button('← Back to hero'))

  expect(panel.isConnected).toBe(false)
  expect(document.activeElement).toBe(opener)

  deployment.update(state)
  deployment.show(0)

  expect(screen.getAllByRole('dialog')).toHaveLength(1)

  opener.remove()
  deployment.update(sampleDeployState({ troops: [] }))

  expect(panel.isConnected).toBe(false)

  deployment.update(sampleDeployState())
  deployment.show(0)
  deployment.update(sampleDeployState({ heroId: 99 }))

  expect(panel.isConnected).toBe(false)

  deployment.update(state)
  deployment.show(0)
  deployment.update({ ...state, turn: false })

  expect(page()).toBeNull()

  deployment.update({ mode: 'map', turn: true })

  expect(panel.isConnected).toBe(false)
})

it('keeps a second deployment pending for its own deadline after synchronous native acceptance', async () => {
  simulateTime()
  localeSession.language = 'en'

  let state = sampleDeployState()
  const command = vi.fn().mockImplementationOnce(() => {
    state = sampleDeployState({ revision: 2 })
    deployment.update(state)
  })
  const { deployment, player } = mountDeployment(command)

  deployment.update(state)

  const confirmDeployment = async () => {
    deployment.show(0)
    await player.press('N · 4, 5')
    await player.pressKey(player.button('Leave troops here'))
  }

  await confirmDeployment()

  expect(page()).toBeNull()

  await passTime(2000)

  await confirmDeployment()
  await passTime(3000)

  expect(summary('Waiting for the game…')).toBeTruthy()
  expect(player.button('Leave troops here').disabled).toBe(true)

  await passTime(2000)

  expect(summary(/Deployment not confirmed/u)).toBeTruthy()
  expect(command.mock.calls).toEqual([
    [110, 10, 0, 1, 0, 0],
    [110, 10, 0, 1, 0, 0],
  ])
})

it('ignores a queued expiration when the engine acknowledges the same deployment', async () => {
  const firstDeadline = new AbortController()
  const nextDeadline = new AbortController()
  const command = vi.fn()
  const { deployment, player } = mountDeployment(command)

  localeSession.language = 'en'
  vi.spyOn(AbortSignal, 'timeout')
    .mockReturnValueOnce(firstDeadline.signal)
    .mockReturnValue(nextDeadline.signal)
  deployment.update(sampleDeployState())
  deployment.show(0)
  await player.press('N · 4, 5')
  await player.press('Leave troops here')

  firstDeadline.abort()
  deployment.update(sampleDeployState({ revision: 2 }))
  deployment.show(0)
  await player.press('N · 4, 5')

  expect(summary('Pikeman × 1 → 4, 5')).toBeTruthy()
  expect(player.button('Leave troops here').disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(1)
})
