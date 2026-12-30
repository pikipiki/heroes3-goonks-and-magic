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

export const Off: Story = {
  beforeEach: startWith('off'),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox')).toHaveTextContent(
      readMessage('reliefSettings.off', getLanguage()),
    )
  },
}

export const Light: Story = {
  beforeEach: startWith('light'),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox')).toHaveTextContent(
      readMessage('reliefSettings.light', getLanguage()),
    )
  },
}

export const High: Story = {
  beforeEach: startWith('high'),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox')).toHaveTextContent(
      readMessage('reliefSettings.high', getLanguage()),
    )
  },
}

export const Unsupported: Story = {
  beforeEach: startWith('off'),
  args: { isSupported: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument()
  },
}
