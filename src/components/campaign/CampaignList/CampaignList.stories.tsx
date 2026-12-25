import { expect, fn } from 'storybook/test'
import { CampaignList } from './CampaignList'
import type { Meta, StoryObj } from '@storybook/react-vite'

const FATHER = { index: 1, name: 'Song for the Father' }
const EMPTY_MESSAGE = 'Aucune campagne compatible n’est installée.'

const meta = {
  title: 'Campagnes/Liste',
  component: CampaignList,
  args: {
    label: 'Campagnes disponibles',
    emptyMessage: EMPTY_MESSAGE,
    campaigns: [
      { index: 0, name: 'Long Live the Queen' },
      FATHER,
      { index: 2, name: 'In the Wake of Gods' },
    ],
    onChoose: fn(),
  },
} satisfies Meta<typeof CampaignList>

export default meta

type Story = StoryObj<typeof meta>

const chooseCampaign: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: FATHER.name }))

  await expect(onChoose).toHaveBeenCalledWith(FATHER)
}

const readEmptyMessage: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(EMPTY_MESSAGE)).toBeVisible()
}

export const Disponibles: Story = { play: chooseCampaign }

export const Vide: Story = { args: { campaigns: [] }, play: readEmptyMessage }
