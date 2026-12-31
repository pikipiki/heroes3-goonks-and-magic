import { expect } from 'storybook/test'
import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../../browser/relief-preferences.mjs'
import { getLanguage } from '../../../browser/locale-state.mjs'
import { readMessage } from '../../../i18n/messages'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReliefChoice } from '../../../browser/relief-preferences.types.mjs'
import { ReliefSettingsContainer } from './ReliefSettingsContainer'

function startWith(choice: ReliefChoice): () => () => void {
  function save(next: ReliefChoice): void {
    saveReliefPreferences({ ...reliefPreferences(), choice: next })
  }

  return () => {
    save(choice)

    return () => {
      save('off')
    }
  }
}

const meta: Meta<typeof ReliefSettingsContainer> = {
  title: 'Menu/ReliefSettingsContainer',
  component: ReliefSettingsContainer,
  args: { isSupported: true },
}

export default meta

type Story = StoryObj<typeof ReliefSettingsContainer>
type ReliefPlay = Pick<Parameters<NonNullable<Story['play']>>[0], 'canvas'>
type ReliefCanvas = ReliefPlay['canvas']
type ReliefMessage = Parameters<typeof readMessage>[0]

async function expectChoice(
  canvas: ReliefCanvas,
  message: ReliefMessage,
): Promise<void> {
  const text = readMessage(message, getLanguage())
  const name = new RegExp(readMessage('reliefSettings.display', getLanguage()))

  await expect(canvas.getByRole('combobox', { name })).toHaveTextContent(text)
}

async function playFlat({ canvas }: ReliefPlay): Promise<void> {
  await expectChoice(canvas, 'reliefSettings.off')
}

async function playLight({ canvas }: ReliefPlay): Promise<void> {
  await expectChoice(canvas, 'reliefSettings.light')
}

async function playHigh({ canvas }: ReliefPlay): Promise<void> {
  await expectChoice(canvas, 'reliefSettings.high')
}

async function playUnsupported({ canvas }: ReliefPlay): Promise<void> {
  await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument()
}

export const Flat: Story = { beforeEach: startWith('off'), play: playFlat }

export const Light: Story = { beforeEach: startWith('light'), play: playLight }

export const High: Story = { beforeEach: startWith('high'), play: playHigh }

export const Unsupported: Story = {
  beforeEach: startWith('off'),
  args: { isSupported: false },
  play: playUnsupported,
}
