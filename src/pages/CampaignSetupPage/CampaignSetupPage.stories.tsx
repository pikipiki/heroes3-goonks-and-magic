import { useState } from 'react'
import { expect, fn, screen } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { CampaignSetupPage } from './CampaignSetupPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { CampaignSetupState } from '../../browser/campaign-setup-actions.types.mjs'
import type { CampaignSetupData } from '../../browser/engine/campaign-setup-schema.mjs'
import type { CampaignSetupPageProps } from './CampaignSetupPage.types'

const OPEN_CHAPTER = { id: 1, name: 'Dragon Pass', available: true }
const LOCKED_CHAPTER = { id: 2, name: 'Tower', available: false }
const RECRUITS = { id: 0, description: '14 Pikemen' }
const EXPERT = 3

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
    OPEN_CHAPTER,
    LOCKED_CHAPTER,
  ],
  bonuses: [RECRUITS, { id: 1, description: '10 Wood' }],
}

const READY: CampaignSetupState = {
  stage: 'preparation',
  screen: { campaignScenario: CAMPAIGN },
  starting: false,
  requested: null,
}

function Preparation({
  services: { state, actions },
}: CampaignSetupPageProps): ReactElement {
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="main">
      <CampaignSetupPage services={{ state: snapshot, actions }} />
    </Box>
  )
}

const meta = {
  title: 'Pages/Préparation de campagne',
  component: CampaignSetupPage,
  render: Preparation,
  args: {
    services: {
      state: createStateStore(READY),
      actions: {
        leave: fn(),
        skipIntroduction: fn(),
        chooseChapter: fn(),
        chooseBonus: fn(),
        chooseDifficulty: fn(),
        start: fn(),
      },
    },
  },
} satisfies Meta<typeof CampaignSetupPage>

export default meta

type Story = StoryObj<typeof meta>

const selectStartingOptions: Story['play'] = async ({
  args: {
    services: {
      actions: { chooseBonus, chooseDifficulty, start },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const difficulty = readMessage('difficulty.title', language)
  const expert = readMessage('difficulty.expert', language)
  const startLabel = readMessage('campaign.start', language)

  await userEvent.click(
    canvas.getByRole('button', { name: RECRUITS.description }),
  )
  await userEvent.click(canvas.getByRole('combobox', { name: difficulty }))

  const expertOption = await screen.findByRole('option', { name: expert })

  await userEvent.click(expertOption)
  await userEvent.click(canvas.getByRole('button', { name: startLabel }))

  await expect(chooseBonus).toHaveBeenCalledOnce()
  await expect(chooseBonus).toHaveBeenCalledWith(RECRUITS.id)
  await expect(chooseDifficulty).toHaveBeenCalledOnce()
  await expect(chooseDifficulty).toHaveBeenCalledWith(EXPERT)
  await expect(start).toHaveBeenCalledOnce()
}

const selectChapter: Story['play'] = async ({
  args: {
    services: {
      actions: { chooseChapter },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const chapter = readMessage('campaign.scenario', language)
  const locked = readMessage('campaign.locked', language)
  const lockedTitle = LOCKED_CHAPTER.name + ' · ' + locked

  await userEvent.click(canvas.getByRole('combobox', { name: chapter }))

  const lockedOption = await screen.findByRole('option', { name: lockedTitle })
  const openOption = await screen.findByRole('option', {
    name: OPEN_CHAPTER.name,
  })

  await expect(lockedOption).toHaveAttribute('aria-disabled', 'true')

  await userEvent.click(openOption)

  await expect(chooseChapter).toHaveBeenCalledOnce()
  await expect(chooseChapter).toHaveBeenCalledWith(OPEN_CHAPTER.id)
}

export const BonusEtDifficulte: Story = { play: selectStartingOptions }

export const ChapitreVerrouille: Story = { play: selectChapter }
