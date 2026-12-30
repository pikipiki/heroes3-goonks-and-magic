import React, { useState } from 'react'
import { expect, fireEvent, within } from 'storybook/test'
import {
  HeroesPanel,
  QuantityControl,
} from '../../../src/components/game/heroes-kit.mts'

import type { ReactElement } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { QuantityStoryArgs } from './quantity-control.stories.types.ts'

function QuantityExample({ label, max }: QuantityStoryArgs): ReactElement {
  const [quantity, setQuantity] = useState(1)
  return (
    <HeroesPanel title={label}>
      <QuantityControl
        label={label}
        value={quantity}
        max={max}
        onChange={setQuantity}
      />
    </HeroesPanel>
  )
}

export default {
  title: 'Recrutement/Quantité',
  component: QuantityControl,
  render: (argumentsList) => <QuantityExample {...argumentsList} />,
  args: { label: 'Quantité', max: 8 },
} satisfies Omit<Meta<QuantityStoryArgs>, 'component'> & {
  component: typeof QuantityControl
}

async function exerciseQuantity({
  args,
  canvasElement,
  userEvent,
}: Parameters<
  NonNullable<StoryObj<QuantityStoryArgs>['play']>
>[0]): Promise<void> {
  const canvas = within(canvasElement)
  const field = canvas.getByRole('spinbutton', { name: args.label })
  const slider = canvas.getByRole('slider', { name: args.label })
  await userEvent.click(field)
  await fireEvent.change(field, { target: { value: '2' } })
  await expect(field).toHaveValue(2)
  await expect(slider).toHaveAttribute('aria-valuenow', '2')
  await userEvent.tab()
  await expect(slider).toHaveFocus()
  await userEvent.keyboard('{End}')
  await expect(field).toHaveValue(8)
}

export const StockDisponible: StoryObj<QuantityStoryArgs> = {
  play: exerciseQuantity,
}
export const AvailableStock: StoryObj<QuantityStoryArgs> = {
  args: { label: 'Quantity' },
  play: exerciseQuantity,
}
export const StockEpuise: StoryObj<QuantityStoryArgs> = {
  args: { max: 0 },
  async play({ args, canvasElement }): Promise<void> {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole('spinbutton', { name: args.label }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole('slider', { name: args.label }),
    ).toBeDisabled()
  },
}
