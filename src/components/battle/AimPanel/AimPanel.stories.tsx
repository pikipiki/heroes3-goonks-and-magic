import { expect, fn } from 'storybook/test'
import { AimPanel } from './AimPanel'
import type { Meta, StoryObj } from '@storybook/react-vite'

const LABELS = {
  title: 'Archer attaque Ogre',
  losses: 'Pertes ennemies prévues : −2–3',
  side: 'Côté 1 sur 4',
  previous: 'Côté précédent',
  next: 'Côté suivant',
  cancel: 'Annuler',
  attack: 'Attaquer',
}

const meta = {
  title: 'Combat/Attaque préparée',
  component: AimPanel,
  args: { labels: LABELS, onStep: fn() },
} satisfies Meta<typeof AimPanel>

export default meta

type Story = StoryObj<typeof meta>

const changeSide: Story['play'] = async ({
  args: { onStep },
  canvas,
  userEvent,
}) => {
  await userEvent.click(canvas.getByRole('button', { name: LABELS.next }))

  await expect(onStep).toHaveBeenCalledWith(1)
}

const readShot: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getAllByRole('button')).toHaveLength(2)
}

export const CorpsACorps: Story = { play: changeSide }

export const TirDeLoin: Story = {
  args: { labels: { ...LABELS, title: 'Archer tire sur Ogre', side: '' } },
  play: readShot,
}
