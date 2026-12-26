import { expect, fn, within } from 'storybook/test'
import { RadioSetting } from '../../setup/RadioSetting/RadioSetting'
import french from '../../../i18n/fr.json'
import { PlayersPanel } from './PlayersPanel'
import type { Meta, StoryObj } from '@storybook/react-vite'

const PANEL_NAME = /^Joueurs et châteaux sur la carte sélectionnée/
const RED_INCOME = french['players.income'] + ' Rouge'
const BLUE_INCOME = french['players.income'] + ' Bleu'
const CHOICES = [
  { value: 100, label: '100 %' },
  { value: 85, label: '85 %' },
]

const meta = {
  title: 'Salon/Joueurs',
  component: PlayersPanel,
  args: {
    title: french['players.title'],
    help: french['players.help'],
    count: 2,
    children: [
      <RadioSetting
        key="red"
        name="income-red"
        title={RED_INCOME}
        choices={CHOICES}
        value={100}
        onChoose={fn()}
      />,
      <RadioSetting
        key="blue"
        name="income-blue"
        title={BLUE_INCOME}
        choices={CHOICES}
        value={85}
        disabled
        onChoose={fn()}
      />,
    ],
  },
} satisfies Meta<typeof PlayersPanel>

export default meta

type Story = StoryObj<typeof meta>

const readPlayers: Story['play'] = async ({
  args: { count, help },
  canvas,
}) => {
  const heading = canvas.getByRole('heading', { name: PANEL_NAME, level: 2 })
  const redPlayer = canvas.getByRole('radiogroup', { name: RED_INCOME })
  const blue = canvas.getByRole('radiogroup', { name: BLUE_INCOME })

  await expect(heading).toHaveTextContent(String(count))
  await expect(canvas.getByText(help)).toBeVisible()
  await expect(redPlayer).toBeVisible()
  await expect(blue).toBeVisible()
  await expect(
    within(redPlayer).getByRole('radio', { name: '100 %' }),
  ).toBeChecked()
  await expect(within(blue).getByRole('radio', { name: '85 %' })).toBeDisabled()
}

export const DeuxJoueurs: Story = { play: readPlayers }
