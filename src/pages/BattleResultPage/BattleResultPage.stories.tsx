import { expect, fn } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { BattleResultPage } from './BattleResultPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type {
  BattleResultServices,
  BattleResultState,
} from '../../browser/battle-result.mjs'

const VICTORY: BattleResultState = {
  report: {
    won: true,
    description: 'Glorious {battle}',
    sides: [
      {
        name: 'Sylvia',
        winner: true,
        losses: [{ id: 0, name: 'Pikeman', count: 3 }],
      },
      { name: 'Orrin', winner: false },
    ],
  },
  confirming: false,
}
const DEFEAT: BattleResultState = {
  report: {
    won: false,
    description: 'Sylvia’s army was defeated.',
    sides: [
      {
        name: 'Sylvia',
        winner: false,
        losses: [{ id: 0, name: 'Pikeman', count: 13 }],
      },
      { name: 'Orrin', winner: true },
    ],
  },
  confirming: true,
}
const VICTORY_STATE = createStateStore(VICTORY)

function confirmVictory(): void {
  VICTORY_STATE.publish({ ...VICTORY_STATE.read(), confirming: true })
}

function setupStory(): () => void {
  const language = localeSession.language

  localeSession.language = 'en'
  VICTORY_STATE.publish(VICTORY)

  return () => {
    localeSession.language = language
  }
}

const SERVICES: BattleResultServices = {
  state: VICTORY_STATE,
  titleId: 'battle-result-title',
  confirm: fn(confirmVictory),
}
const DEFEAT_SERVICES: BattleResultServices = {
  ...SERVICES,
  state: createStateStore(DEFEAT),
  confirm: fn(),
}

const meta = {
  title: 'Pages/Résultat de combat',
  component: BattleResultPage,
  args: { services: SERVICES },
  beforeEach: setupStory,
} satisfies Meta<typeof BattleResultPage>

export default meta

type Story = StoryObj<typeof meta>

const confirmResult: Story['play'] = async ({
  args: {
    services: { confirm },
  },
  canvas,
  userEvent,
}) => {
  const button = canvas.getByRole('button', { name: '✓ Confirm' })

  await expect(canvas.getByRole('heading', { name: 'Victory' })).toBeVisible()
  await expect(canvas.getByRole('img', { name: 'Pikeman' })).toBeVisible()
  await expect(canvas.getByText('Attacker losses')).toBeVisible()
  await expect(canvas.getByText('Defender losses')).toBeVisible()
  await expect(canvas.getByText('No casualties')).toBeVisible()

  await userEvent.click(button)

  await expect(confirm).toHaveBeenCalledOnce()
  await expect(button).toBeDisabled()
  await expect(button).toHaveAttribute('aria-busy', 'true')
}

const readDefeat: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('heading', { name: 'Defeat' })).toBeVisible()
  await expect(canvas.getByRole('button', { name: '✓ Confirm' })).toBeDisabled()
}

export const VictoireAvecConfirmation: Story = { play: confirmResult }

export const DefaiteEnAttente: Story = {
  args: { services: DEFEAT_SERVICES },
  play: readDefeat,
}
