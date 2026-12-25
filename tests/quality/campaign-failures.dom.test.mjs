import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createCampaignSetup } from '../../web/campaign-setup.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const scenario = {
  mode: 'campaign-scenario',
  campaignScenario: {
    name: 'Long Live the Queen',
    selected: 0,
    scenarioName: 'Homecoming',
    scenarioDescription: '',
    difficulty: 1,
    canStart: true,
    scenarios: [{ id: 0, name: 'Homecoming', available: true }],
  },
}
const start = 67
const advance = 68
let setup
let command
let drawImage

beforeEach(() => {
  localeSession.language = 'en'
  drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
    fillRect: vi.fn(),
  })

  const root = document.createElement('main')

  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  command = vi.fn()
  setup = createCampaignSetup({ root, command })
})

afterEach(() => {
  setup.update({ mode: 'menu' })
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

const campaign = () => screen.getByRole('region', { name: 'Campaign setup' })

it.each([
  ['before loading', []],
  ['while loading', [{ mode: 'campaign-loading' }]],
])(
  'lets the player start again when a scenario fails %s',
  async (moment, steps) => {
    setup.update(scenario)
    await playerControls(campaign()).press('Start scenario')

    expect(command).toHaveBeenCalledExactlyOnceWith(start)
    expect(
      within(campaign()).getByRole('button', { name: 'Starting scenario…' })
        .disabled,
    ).toBe(true)

    for (const step of steps) setup.update(step)

    setup.update({ mode: 'dialog', dialogKind: 'message' })

    expect(screen.queryByRole('region', { name: 'Campaign setup' })).toBeNull()

    setup.update(scenario)
    await playerControls(campaign()).press('Start scenario')

    expect(command.mock.calls).toEqual([[start], [start]])
  },
)

it('continues past an introduction whose picture never comes', async () => {
  setup.update({ mode: 'campaign-intro', rect: { x: 0, y: 0, w: 0, h: 0 } })
  setup.paint({ width: 800, height: 600 })

  expect(
    within(campaign()).getByLabelText('Campaign introduction'),
  ).toBeTruthy()
  expect(drawImage).not.toHaveBeenCalled()

  await playerControls(campaign()).press(/^Continue/u)

  expect(command).toHaveBeenCalledExactlyOnceWith(advance)

  setup.update({ mode: 'map' })

  expect(screen.queryByRole('region', { name: 'Campaign setup' })).toBeNull()
})

it('keeps the last campaign when the engine sends an incomplete one', () => {
  const report = vi.fn()

  vi.stubGlobal('reportError', report)
  setup.update(scenario)
  setup.update({ mode: 'campaign-scenario', campaignScenario: { name: 4 } })
  vi.unstubAllGlobals()

  expect(
    within(campaign()).getByRole('heading', { name: 'Long Live the Queen' }),
  ).toBeTruthy()
  expect(report).toHaveBeenCalled()
})
