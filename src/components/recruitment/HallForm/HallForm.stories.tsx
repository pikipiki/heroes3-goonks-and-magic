import { expect, fn } from 'storybook/test'
import { CreaturePrice } from '../CreaturePrice/CreaturePrice'
import { HallForm } from './HallForm'
import type { Meta, StoryObj } from '@storybook/react-vite'

const DETACH_PICTURE = fn<() => void>()

function attachPicture(): () => void {
  return DETACH_PICTURE
}

const PRICE = [
  { name: 'Or', picture: './web/h3-theme/resource-gold.png', amount: '60' },
]
const PIKEMAN = {
  unitId: 0,
  name: 'Piquier',
  label: 'Piquier, forme I, débloquée',
  rank: 'I',
  locked: false,
  selected: true,
  cost: [0, 0, 0, 0, 0, 0, 60],
}
const UNNAMED = {
  ...PIKEMAN,
  name: '',
  label: ', forme I, débloquée',
  selected: false,
}
const HALBERDIER = {
  unitId: 1,
  name: 'Hallebardier',
  label: 'Hallebardier, forme II, verrouillée',
  rank: 'II',
  locked: true,
  selected: false,
  cost: [0, 0, 0, 0, 0, 0, 75],
}

const meta = {
  title: 'Recrutement/Forme du hall',
  component: HallForm,
  args: {
    form: PIKEMAN,
    price: <CreaturePrice prices={PRICE} />,
    lockLabel: 'Verrouillé',
    attachPicture,
    onPress: fn(),
    onFocus: fn(),
  },
} satisfies Meta<typeof HallForm>

export default meta

type Story = StoryObj<typeof meta>

const activateSelected: Story['play'] = async ({
  args: {
    form: { label, unitId },
    onFocus,
    onPress,
  },
  canvas,
  userEvent,
}) => {
  const choice = canvas.getByRole('button', {
    name: /^Piquier.*60/u,
    pressed: true,
  })

  await userEvent.tab()
  await expect(choice).toHaveFocus()
  await expect(choice).toHaveAttribute('aria-description', label)
  await userEvent.keyboard('{Enter}')

  await expect(onFocus).toHaveBeenCalledWith(unitId)
  await expect(onPress).toHaveBeenCalledWith(unitId)
}

const readLocked: Story['play'] = async ({
  args: {
    form: { label },
    lockLabel,
  },
  canvas,
}) => {
  const choice = canvas.getByRole('button', {
    name: /^Hallebardier.*Verrouillé/u,
    pressed: false,
  })

  await expect(choice).toBeVisible()
  await expect(choice).toHaveAttribute('aria-description', label)
  await expect(canvas.getByText(lockLabel)).toBeVisible()
}

const readUnnamed: Story['play'] = async ({ canvas }) => {
  const choice = canvas.getByRole('button', { name: /^I.*60/u })

  await expect(choice).toBeVisible()
  await expect(choice).toHaveAttribute('aria-description', UNNAMED.label)
}

export const SelectionAuClavier: Story = { play: activateSelected }

export const Verrouillee: Story = {
  args: { form: HALBERDIER },
  play: readLocked,
}

export const FormeSansNom: Story = {
  args: { form: UNNAMED },
  play: readUnnamed,
}
