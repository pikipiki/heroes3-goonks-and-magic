import { expect, fn, waitFor } from 'storybook/test'
import { Stack, Typography } from '../../../components/material/components.mjs'
import { SpellIcon } from './SpellIcon'
import type { Meta, StoryObj } from '@storybook/react-vite'

const SPELL_ID = 15
const SPELL_NAME = 'Flèche magique'
const BROKEN_IMAGE = 'data:image/png;base64,IA=='

function iconOf(spellId: number): string {
  return `./web/h3-theme/spells/${spellId}.png`
}

function unavailableIcon(): string {
  return BROKEN_IMAGE
}

function findNoPicture(): null {
  return null
}

const FIND_MISSING_PICTURE = fn(findNoPicture)

const meta = {
  title: 'Sorts/Icône de sort',
  component: SpellIcon,
  args: {
    spellId: SPELL_ID,
    pictures: { icon: iconOf, findNative: findNoPicture },
  },
  decorators: [
    (Story) => (
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Story />
        <Typography component="span">{SPELL_NAME}</Typography>
      </Stack>
    ),
  ],
} satisfies Meta<typeof SpellIcon>

export default meta

type Story = StoryObj<typeof meta>

const readDecorativeIcon: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(SPELL_NAME)).toBeVisible()
  await expect(canvas.getByRole('presentation')).toHaveAttribute('alt', '')
  await expect(canvas.queryByRole('img')).not.toBeInTheDocument()
}

const readWithoutIcon: Story['play'] = async ({ canvas }) => {
  await waitFor(() =>
    expect(FIND_MISSING_PICTURE).toHaveBeenCalledWith(SPELL_ID),
  )
  await expect(canvas.getByText(SPELL_NAME)).toBeVisible()
  await waitFor(() =>
    expect(canvas.queryByRole('presentation')).not.toBeInTheDocument(),
  )
}

export const Decorative: Story = { play: readDecorativeIcon }

export const IllustrationIndisponible: Story = {
  args: {
    pictures: { icon: unavailableIcon, findNative: FIND_MISSING_PICTURE },
  },
  play: readWithoutIcon,
}
