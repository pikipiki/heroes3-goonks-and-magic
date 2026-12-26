import { expect, fn } from 'storybook/test'
import { CampaignHeader } from './CampaignHeader'
import type { Meta, StoryObj } from '@storybook/react-vite'

const TITLE = 'Que vive la reine'
const CLOSE_CAMPAIGN = fn()

const meta = {
  title: 'Campagne/En-tête',
  component: CampaignHeader,
  args: {
    eyebrow: 'Campagne',
    title: TITLE,
    closeLabel: 'Fermer la campagne',
  },
} satisfies Meta<typeof CampaignHeader>

export default meta

type Story = StoryObj<typeof meta>

const closeCampaign: Story['play'] = async ({
  args: { closeLabel, onClose },
  canvas,
  userEvent,
}) => {
  await expect(
    canvas.getByRole('heading', { name: TITLE, level: 1 }),
  ).toBeVisible()
  await userEvent.click(canvas.getByRole('button', { name: closeLabel }))

  await expect(onClose).toHaveBeenCalledOnce()
}

const readTitle: Story['play'] = async ({ args: { closeLabel }, canvas }) => {
  await expect(
    canvas.getByRole('heading', { name: TITLE, level: 1 }),
  ).toBeVisible()
  await expect(
    canvas.queryByRole('button', { name: closeLabel }),
  ).not.toBeInTheDocument()
}

export const AvecFermeture: Story = {
  args: { onClose: CLOSE_CAMPAIGN },
  play: closeCampaign,
}

export const TitreSeul: Story = { play: readTitle }
