import { expect, fn, within } from 'storybook/test'
import { CheckboxSetting } from '../CheckboxSetting/CheckboxSetting'
import { SetupSetting } from './SetupSetting'
import type { Meta, StoryObj } from '@storybook/react-vite'

const MAP_TITLE = 'Carte aléatoire'
const OPTION_LABEL = 'Inclure les souterrains'

const meta = {
  title: 'Préparation/Réglage de l’aventure',
  component: SetupSetting,
  args: {
    control: 'map',
    name: 'random-map',
    title: MAP_TITLE,
    titleId: 'random-map-setting-title',
    children: (
      <CheckboxSetting label={OPTION_LABEL} checked={false} onChange={fn()} />
    ),
  },
} satisfies Meta<typeof SetupSetting>

export default meta

type Story = StoryObj<typeof meta>

const checkMapRegion: Story['play'] = async ({ canvas }) => {
  const setting = canvas.getByRole('region', { name: MAP_TITLE })

  await expect(
    within(setting).getByRole('heading', { name: MAP_TITLE, level: 3 }),
  ).toBeVisible()
  await expect(
    within(setting).getByRole('checkbox', { name: OPTION_LABEL }),
  ).toBeEnabled()
}

const checkPending: Story['play'] = async ({ canvas }) => {
  const setting = canvas.getByRole('region', { name: MAP_TITLE })

  await expect(setting).toHaveAttribute('aria-busy', 'true')
}

export const CarteAleatoire: Story = { play: checkMapRegion }

export const ApplicationEnCours: Story = {
  args: { busy: true },
  play: checkPending,
}
