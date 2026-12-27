import { HostedMapLoadingNotice } from './HostedMapLoadingNotice'

import type { Meta, StoryObj } from '@storybook/react-vite'

const META = {
  title: 'En ligne/Avis de chargement des cartes',
  component: HostedMapLoadingNotice,
  args: {
    message: 'Chargement des autres cartes…',
    loading: true,
  },
} satisfies Meta<typeof HostedMapLoadingNotice>

export default META

type Story = StoryObj<typeof META>

export const ChargementDesCartes: Story = {}

export const EchecDuChargement: Story = {
  args: {
    message: 'Certaines cartes n’ont pas pu être chargées.',
    loading: false,
  },
}
