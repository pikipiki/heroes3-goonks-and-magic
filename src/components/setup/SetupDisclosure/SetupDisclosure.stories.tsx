import { useState } from 'react'
import { expect, fn, waitFor } from 'storybook/test'
import { Typography } from '../../../components/material/components.mjs'
import { SetupDisclosure } from './SetupDisclosure'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { SetupDisclosureProps } from './SetupDisclosure.types'

const RULES_TITLE = 'Règles de la carte'
const RULES_TEXT = 'Les joueurs peuvent choisir leur château.'

function MapRules({
  className = 'lobby-rules',
  title,
  open,
  busy = false,
  children,
  onToggle,
}: SetupDisclosureProps): ReactElement {
  const [expanded, setExpanded] = useState(open)

  function toggle(next: boolean): void {
    setExpanded(next)
    onToggle(next)
  }

  return (
    <SetupDisclosure
      className={className}
      title={title}
      open={expanded}
      busy={busy}
      onToggle={toggle}
    >
      {children}
    </SetupDisclosure>
  )
}

const meta = {
  title: 'Préparation/Section repliable',
  component: SetupDisclosure,
  render: MapRules,
  args: {
    title: RULES_TITLE,
    open: false,
    children: <Typography component="p">{RULES_TEXT}</Typography>,
    onToggle: fn(),
  },
} satisfies Meta<typeof SetupDisclosure>

export default meta

type Story = StoryObj<typeof meta>

const openRules: Story['play'] = async ({
  args: { onToggle },
  canvas,
  userEvent,
}) => {
  const summary = canvas.getByRole('button', { name: RULES_TITLE })

  await expect(summary).toHaveAttribute('aria-expanded', 'false')

  await userEvent.click(summary)

  await expect(summary).toHaveAttribute('aria-expanded', 'true')
  await waitFor(() => expect(canvas.getByText(RULES_TEXT)).toBeVisible())
  await expect(onToggle).toHaveBeenCalledWith(true)
}

const checkCollapsedRules: Story['play'] = async ({ canvas }) => {
  const summary = canvas.getByRole('button', { name: RULES_TITLE })

  await expect(summary).toHaveAttribute('aria-expanded', 'false')
  await expect(
    canvas.queryByRole('region', { name: RULES_TITLE }),
  ).not.toBeInTheDocument()
}

export const OuvertureDesRegles: Story = { play: openRules }

export const ReglesRepliees: Story = { play: checkCollapsedRules }
