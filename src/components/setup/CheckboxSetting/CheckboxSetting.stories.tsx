import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { CheckboxSetting } from './CheckboxSetting'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { CheckboxSettingProps } from './CheckboxSetting.types'

function AdventureCheckbox({
  label,
  checked,
  disabled = false,
  onChange,
}: CheckboxSettingProps): ReactElement {
  const [enabled, setEnabled] = useState(checked)

  function toggle(next: boolean): void {
    setEnabled(next)
    onChange(next)
  }

  return (
    <CheckboxSetting
      label={label}
      checked={enabled}
      disabled={disabled}
      onChange={toggle}
    />
  )
}

const meta = {
  title: 'Préparation/Case à cocher',
  component: CheckboxSetting,
  render: AdventureCheckbox,
  args: {
    label: 'Activer les règles WoG',
    checked: false,
    onChange: fn(),
  },
} satisfies Meta<typeof CheckboxSetting>

export default meta

type Story = StoryObj<typeof meta>

const toggleRule: Story['play'] = async ({
  args: { label, onChange },
  canvas,
  userEvent,
}) => {
  const option = canvas.getByRole('checkbox', { name: label })

  await userEvent.click(option)

  await expect(option).toBeChecked()

  await userEvent.keyboard('[Space]')

  await expect(option).not.toBeChecked()
  await expect(onChange).toHaveBeenNthCalledWith(1, true)
  await expect(onChange).toHaveBeenNthCalledWith(2, false)
}

const checkDisabled: Story['play'] = async ({ args: { label }, canvas }) => {
  const option = canvas.getByRole('checkbox', { name: label })

  await expect(option).toBeDisabled()
  await expect(option).toBeChecked()
}

export const Modifiable: Story = { play: toggleRule }

export const Verrouillee: Story = {
  args: { checked: true, disabled: true },
  play: checkDisabled,
}
