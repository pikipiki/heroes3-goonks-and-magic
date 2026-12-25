import { expect } from 'storybook/test'
import { RecruitPortrait } from '../RecruitPortrait/RecruitPortrait'
import { RecruitedCreature } from './RecruitedCreature'
import type { Meta, StoryObj } from '@storybook/react-vite'

const PIKEMAN = { id: 0, key: 'core:pikeman', name: 'Piquier', icon: '' }

const meta = {
  title: 'Recrutement/Créature du lot',
  component: RecruitedCreature,
  args: {
    name: PIKEMAN.name,
    facts: '3 recrutées · 2 disponibles',
    portrait: <RecruitPortrait unit={PIKEMAN} picture="" />,
  },
} satisfies Meta<typeof RecruitedCreature>

export default meta

type Story = StoryObj<typeof meta>

const readCreature: Story['play'] = async ({
  args: { facts, name },
  canvas,
}) => {
  await expect(canvas.getByRole('heading', { name })).toBeInTheDocument()
  await expect(canvas.getByRole('img', { name })).toBeInTheDocument()
  await expect(canvas.getByText(facts)).toBeInTheDocument()
}

export const RecruesEtReste: Story = { play: readCreature }
