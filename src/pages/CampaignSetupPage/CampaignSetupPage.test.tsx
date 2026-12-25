import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { CampaignSetupPage } from './CampaignSetupPage'
import type { CampaignSetupState } from '../../browser/campaign-setup-actions.types.mjs'
import type { CampaignSetupData } from '../../browser/engine/campaign-setup-schema.mjs'

const CAMPAIGN: CampaignSetupData = {
  name: 'Long Live the Queen',
  selected: 0,
  scenarioName: 'Homecoming',
  scenarioDescription: '{Defend} the coast',
  difficulty: 2,
  chooseDifficulty: true,
  canStart: true,
  bonus: 1,
  scenarios: [
    { id: 0, name: 'Homecoming', available: true },
    { id: 1, name: 'Dragon Pass', available: true },
    { id: 2, name: 'Tower', available: false },
  ],
  bonuses: [
    { id: 0, description: '14 Pikemen' },
    { id: 1, description: '10 Wood' },
  ],
}

const READY: CampaignSetupState = {
  stage: 'preparation',
  screen: { campaignScenario: CAMPAIGN },
  starting: false,
  requested: null,
}

const actions = {
  leave: vi.fn(),
  skipIntroduction: vi.fn(),
  chooseChapter: vi.fn(),
  chooseBonus: vi.fn(),
  chooseDifficulty: vi.fn(),
  start: vi.fn(),
}

function showSetup(changes: Partial<CampaignSetupState> = {}): void {
  const state = createStateStore({ ...READY, ...changes })

  render(<CampaignSetupPage services={{ state, actions }} />)
}

beforeEach(() => {
  vi.clearAllMocks()
  localeSession.language = 'en'
})

it('starts the scenario with the chosen settings', async () => {
  const user = userEvent.setup()

  showSetup()

  await user.click(screen.getByRole('button', { name: '14 Pikemen' }))
  await user.click(screen.getByRole('combobox', { name: 'Difficulty' }))
  await user.click(screen.getByRole('option', { name: 'Expert' }))
  await user.click(screen.getByRole('button', { name: 'Start scenario' }))

  expect(actions.chooseBonus).toHaveBeenCalledExactlyOnceWith(0)
  expect(actions.chooseDifficulty).toHaveBeenCalledExactlyOnceWith(3)
  expect(actions.start).toHaveBeenCalledOnce()
})

it('chooses an open scenario and keeps the locked ones', async () => {
  const user = userEvent.setup()

  showSetup()

  await user.click(screen.getByRole('combobox', { name: 'Scenario' }))

  expect(
    screen.getByRole('option', { name: 'Tower · Locked' }),
  ).toHaveAttribute('aria-disabled', 'true')

  await user.click(screen.getByRole('option', { name: 'Dragon Pass' }))

  expect(actions.chooseChapter).toHaveBeenCalledExactlyOnceWith(1)
})

it('protects the names from the browser translation', () => {
  showSetup()

  expect(screen.getByText('Long Live the Queen')).toHaveAttribute(
    'translate',
    'no',
  )
  expect(screen.getByRole('heading', { name: 'Homecoming' })).toBeVisible()
})

it('leaves the campaign', async () => {
  const user = userEvent.setup()

  showSetup()

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(actions.leave).toHaveBeenCalledOnce()
})

it.each<[Partial<CampaignSetupState>, string, string]>([
  [{ starting: true }, 'Starting scenario…', 'Starting scenario…'],
  [{ requested: 1 }, 'Updating scenario…', 'Start scenario'],
  [
    { screen: { campaignScenario: { ...CAMPAIGN, canStart: false } } },
    'Select a starting bonus before continuing.',
    'Start scenario',
  ],
  [
    { screen: {} },
    'Select a starting bonus before continuing.',
    'Start scenario',
  ],
])('holds the start: %j', (changes, status, label) => {
  showSetup(changes)

  expect(screen.getByRole('status')).toHaveTextContent(status)
  expect(screen.getByRole('button', { name: label })).toBeDisabled()
})

it('says when the campaign sets the difficulty', () => {
  showSetup({
    screen: {
      campaignScenario: {
        ...CAMPAIGN,
        scenarioName: '',
        chooseDifficulty: false,
      },
    },
  })

  expect(screen.getByText('Hard · Set by the campaign')).toBeVisible()
  expect(screen.queryByRole('combobox', { name: 'Difficulty' })).toBeNull()
})

it('continues past the introduction', async () => {
  const user = userEvent.setup()

  showSetup({ stage: 'introduction', screen: {} })

  expect(screen.getByLabelText('Campaign introduction')).toBeVisible()
  expect(screen.queryByRole('status')).toBeNull()

  await user.click(screen.getByRole('button', { name: 'Continue →' }))

  expect(actions.skipIntroduction).toHaveBeenCalledOnce()
})

it('waits for the adventure', () => {
  showSetup({ stage: 'loading', screen: {} })

  expect(screen.getByRole('status')).toHaveTextContent('Loading the adventure…')
  expect(screen.queryByRole('button')).toBeNull()
})
