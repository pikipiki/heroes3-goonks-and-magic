import { useState } from 'react'
import { expect, fn, screen } from 'storybook/test'
import { SelectSetting } from './SelectSetting'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { SelectFieldProps } from '../SelectField/SelectField.types'

const HOURGLASS = 'sablier'
const CRYSTAL = 'cristal'

function StartingBonus({
  label,
  choices,
  value,
  disabled = false,
  onChange,
}: SelectFieldProps): ReactElement {
  const [current, setCurrent] = useState(value)

  function selectBonus(next: string): void {
    setCurrent(next)
    onChange(next)
  }

  return (
    <SelectSetting
      label={label}
      value={current}
      choices={choices}
      disabled={disabled}
      onChange={selectBonus}
    />
  )
}

const meta = {
  title: 'Préparation/Liste avec libellé',
  component: SelectSetting,
  render: StartingBonus,
  args: {
    label: 'Bonus de départ',
    value: HOURGLASS,
    choices: [
      { value: HOURGLASS, label: 'Sablier' },
      { value: CRYSTAL, label: 'Cristal' },
    ],
    onChange: fn(),
  },
} satisfies Meta<typeof SelectSetting>

export default meta

type Story = StoryObj<typeof meta>

const selectStartingBonus: Story['play'] = async ({
  args: { label, onChange },
  canvas,
  userEvent,
}) => {
  const field = canvas.getByRole('combobox', { name: label })

  await userEvent.click(field)

  const option = await screen.findByRole('option', { name: 'Cristal' })

  await userEvent.click(option)

  await expect(field).toHaveTextContent('Cristal')
  await expect(onChange).toHaveBeenCalledWith(CRYSTAL)
}

const checkLockedBonus: Story['play'] = async ({ args: { label }, canvas }) => {
  const field = canvas.getByRole('combobox', { name: label })

  await expect(field).toHaveAttribute('aria-disabled', 'true')
}

export const BonusDeDepart: Story = { play: selectStartingBonus }

export const BonusVerrouille: Story = {
  args: { disabled: true },
  play: checkLockedBonus,
}
