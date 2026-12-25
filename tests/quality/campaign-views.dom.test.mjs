import { screen, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { createCampaignSetup } from '../../web/campaign-setup.mjs'
import {
  campaignMediaPicture,
  closeCampaignMediaViewer,
} from '../../web/campaign-media.mjs'
import { campaignMedia } from '../../web/campaign-media-data.mjs'
import { campaignMovieMedia } from '../../web/campaign-movie-data.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  chooseOption,
  editUnrelatedField,
  materialField,
  playerControls,
} from './mobile-user-fixtures.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  closeCampaignMediaViewer()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function stubCanvasPainting() {
  const drawCalls = []

  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 200,
    height: 120,
  })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillStyle: '',
    fillRect: vi.fn(),
    drawImage: (...args) => drawCalls.push(args),
  })

  return drawCalls
}

const player = playerControls(document.body)

const campaignPanel = () =>
  screen.queryByRole('region', { name: 'Campaign setup' })

const focusedField = (name) =>
  document.activeElement === screen.getByRole('combobox', { name })

const viewer = () => screen.queryByRole('dialog', { name: 'Illustration' })

function createCampaignHarness() {
  const root = document.createElement('div')

  root.id = 'mobile-app'

  const play = document.createElement('div')

  play.className = 'mobile-play'

  const nav = document.createElement('nav')

  nav.className = 'mobile-nav'
  nav.innerHTML = '<button>Fallback</button>'
  root.append(play, nav)
  document.body.append(root)

  const commands = []
  const setup = createCampaignSetup({
    root,
    command: (...args) => commands.push(args),
  })

  return { play, nav, commands, setup }
}

const sampleScenarioState = {
  mode: 'campaign-scenario',
  campaignScenario: {
    name: 'Long Live the Queen',
    selected: 0,
    scenarioName: 'Homecoming',
    scenarioDescription: '{Defend} the coast',
    canStart: true,
    bonus: 1,
    chooseDifficulty: true,
    difficulty: 2,
    mapRect: { x: 10, y: 20, w: 300, h: 200 },
    scenarios: [
      { id: 0, name: 'Homecoming', available: true, completed: false },
      { id: 1, name: 'map.locked', available: false, completed: false },
      { id: 2, name: 'Done', available: true, completed: true },
    ],
    bonuses: [
      { id: 0, description: '{Gold}', rect: { x: 1, y: 2, w: 58, h: 64 } },
      { id: 1, description: '', rect: { x: 60, y: 2, w: 58, h: 64 } },
    ],
  },
}

it('renders campaign scenario controls, clears .mobile-nav and dispatches commands', async () => {
  const { play, nav, commands, setup } = createCampaignHarness()

  expect(campaignPanel()).toBeNull()
  expect(setup.paint({ width: 800, height: 600 })).toBe(false)

  setup.update(sampleScenarioState)
  await Promise.resolve()

  expect(nav.childElementCount).toBe(0)

  const panel = campaignPanel()

  player.button('Bonus 2').focus()

  const updatedBonus = {
    ...sampleScenarioState,
    campaignScenario: { ...sampleScenarioState.campaignScenario, bonus: 0 },
  }

  setup.update(updatedBonus)
  setup.update(updatedBonus)

  expect(document.activeElement).toBe(player.button('Bonus 2'))

  await player.press('Bonus 2')

  expect(commands.at(-1)).toEqual([66, 1])

  const scenario = await materialField('Scenario')

  await chooseOption(scenario, 'Done · Completed')

  expect(commands.at(-1)).toEqual([65, 2])
  expect(focusedField('Scenario')).toBe(true)

  setup.update({
    ...sampleScenarioState,
    campaignScenario: { ...sampleScenarioState.campaignScenario, selected: 2 },
  })

  expect(focusedField('Scenario')).toBe(true)

  setup.update(sampleScenarioState)

  expect(focusedField('Scenario')).toBe(true)

  await chooseOption(await materialField('Difficulty'), 'Impossible')

  expect(commands.at(-1)).toEqual([69, 4])

  const difficult = { ...sampleScenarioState.campaignScenario, difficulty: 4 }

  setup.update({ ...sampleScenarioState, campaignScenario: difficult })

  expect(focusedField('Difficulty')).toBe(true)

  const drawCalls = stubCanvasPainting()

  expect(setup.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls.length).toBeGreaterThanOrEqual(3)
  expect(setup.paint({ width: 800, height: 600 })).toBe(true)
})

it('handles fixed difficulty, intro, loading and closing states in campaign setup', async () => {
  const { play, commands, setup } = createCampaignHarness()

  setup.update({
    ...sampleScenarioState,
    campaignScenario: {
      ...sampleScenarioState.campaignScenario,
      selected: 2,
      chooseDifficulty: false,
      difficulty: 99,
      bonuses: [],
      canStart: false,
    },
  })

  const panel = campaignPanel()

  expect(panel.textContent).toContain('Set by the campaign')

  setup.update(sampleScenarioState)
  await player.press('Start scenario')

  expect(commands.at(-1)).toEqual([67])

  await player.press('Close')

  expect(commands.at(-1)).toEqual([0])

  setup.update({
    mode: 'campaign-scenario',
    campaignScenario: {
      name: 'A & <B>',
      selected: 0,
      scenarioName: 'Start',
      scenarioDescription: 'Plain',
      difficulty: 1,
      canStart: false,
      scenarios: [{ id: 0, name: 'Start', available: true }],
    },
  })

  const start = player.button('Starting scenario…')

  expect(start.disabled).toBe(true)

  const sent = commands.length

  await player.user.click(start)
  await player.user.click(within(panel).getByRole('heading', { level: 1 }))
  await editUnrelatedField(player.user, panel)

  expect(commands).toHaveLength(sent)
  expect(setup.paint({ width: 800, height: 600 })).toBe(true)

  setup.update({ mode: 'campaign-intro', rect: { x: 0, y: 0, w: 800, h: 600 } })
  await player.user.click(
    await screen.findByRole('button', { name: 'Continue →' }),
  )

  expect(commands.at(-1)).toEqual([68])

  const drawCalls = stubCanvasPainting()

  vi.stubGlobal('devicePixelRatio', 0)

  expect(setup.paint({ width: 800, height: 600 })).toBe(true)
  expect(drawCalls).toHaveLength(1)

  setup.update({ mode: 'campaign-loading' })

  expect(await screen.findByText('Loading the adventure…')).toBeTruthy()

  setup.update(sampleScenarioState)

  const previous = await screen.findByRole('button', { name: 'Close' })

  setup.update({ mode: 'map' })
  await Promise.resolve()

  expect(panel.isConnected).toBe(false)
  expect(campaignPanel()).toBeNull()

  setup.update(sampleScenarioState)

  expect(campaignPanel()).not.toBeNull()

  await player.user.click(previous)

  expect(commands.at(-1)).toEqual([68])
})

it('renders thumbnails for image or movie media, opens modal viewer and cleans up', async () => {
  expect(campaignMediaPicture({ mediaKey: 'missing-key' })).toBeNull()

  const imageKey = Object.keys(campaignMedia)[0]
  const movieKey = Object.keys(campaignMovieMedia)[0]

  localeSession.language = 'fr'

  const imageButton = campaignMediaPicture({
    mediaKey: imageKey,
    hint: 'Castle artwork',
  })

  document.body.append(imageButton)

  expect(imageButton.getAttribute('aria-label')).toBe('Agrandir l’image')

  await player.press('Agrandir l’image')

  const firstDialog = viewer()

  expect(firstDialog).not.toBeNull()
  expect(firstDialog.open).toBe(true)

  localeSession.language = 'en'

  const movieButton = campaignMediaPicture({ mediaKey: movieKey })

  document.body.append(movieButton)

  expect(movieButton.getAttribute('aria-label')).toBe('Enlarge image')

  await player.press('Enlarge image')
  await Promise.resolve()

  const secondDialog = viewer()

  expect(secondDialog).not.toBeNull()
  expect(secondDialog.open).toBe(true)

  await player.user.click(
    within(secondDialog).getByRole('button', { name: 'Close' }),
  )
  await Promise.resolve()

  expect(viewer()).toBeNull()

  await player.user.click(movieButton)
  movieButton.remove()
  closeCampaignMediaViewer()
  await Promise.resolve()

  expect(viewer()).toBeNull()
})
