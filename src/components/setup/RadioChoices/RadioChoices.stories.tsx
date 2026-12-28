import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'
import { Box, Typography } from '../../../components/material/components.mjs'
import { RadioChoices } from './RadioChoices'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { RadioChoicesProps } from './RadioChoices.types'

const SIZE_TITLE = 'Taille de la carte'
const SMALL_MAP = 1
const LARGE_MAP = 2

function MapSize({
  className,
  labelledBy,
  choices,
  value,
  disabled = false,
  onChoose,
}: RadioChoicesProps): ReactElement {
  const [current, setCurrent] = useState(value)

  function chooseSize(next: number, control: HTMLInputElement): void {
    setCurrent(next)
    onChoose(next, control)
  }

  return (
    <Box>
      <Typography component="p" id={labelledBy}>
        {SIZE_TITLE}
      </Typography>
      <RadioChoices
        className={className}
        labelledBy={labelledBy}
        choices={choices}
        value={current}
        disabled={disabled}
        onChoose={chooseSize}
      />
    </Box>
  )
}

const meta = {
  title: 'Préparation/Choix par boutons radio',
  component: RadioChoices,
  render: MapSize,
  args: {
    className: 'lobby-map-sizes',
    labelledBy: 'sample-map-size',
    choices: [
      { value: SMALL_MAP, label: 'Petite' },
      { value: LARGE_MAP, label: 'Grande' },
    ],
    value: SMALL_MAP,
    onChoose: fn(),
  },
} satisfies Meta<typeof RadioChoices>

export default meta

type Story = StoryObj<typeof meta>

const chooseMapSize: Story['play'] = async ({
  args: { onChoose },
  canvas,
  userEvent,
}) => {
  const group = canvas.getByRole('radiogroup', { name: SIZE_TITLE })
  const large = within(group).getByRole('radio', { name: 'Grande' })

  await userEvent.click(large)

  await expect(large).toBeChecked()
  await expect(onChoose).toHaveBeenCalledWith(LARGE_MAP, large)
}

export const TailleDeCarte: Story = { play: chooseMapSize }
