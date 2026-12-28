import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { SessionRecoveryPage } from './SessionRecoveryPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { RecoveryInfo } from '../../browser/recovery-progress.mjs'
import type { SessionRecoveryPageProps } from './SessionRecoveryPage.types'

const SEARCHING: RecoveryInfo = {
  phase: 'opening',
  error: undefined,
  save: undefined,
  scenario: undefined,
  busy: true,
  canDismiss: true,
  requiresReload: false,
}

const RELOAD_REQUIRED: RecoveryInfo = {
  ...SEARCHING,
  phase: 'failed',
  error: 'The save could not be loaded.',
  busy: false,
  requiresReload: true,
}

function RecoveryDialog({
  services: { state, titleId, dismiss },
}: SessionRecoveryPageProps): ReactElement {
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="dialog" open aria-labelledby={titleId}>
      <SessionRecoveryPage services={{ state: snapshot, titleId, dismiss }} />
    </Box>
  )
}

const meta = {
  title: 'Pages/Reprise de session',
  component: SessionRecoveryPage,
  render: RecoveryDialog,
  args: {
    services: {
      state: createStateStore(SEARCHING),
      titleId: 'recovery-story-title',
      dismiss: fn(),
    },
  },
} satisfies Meta<typeof SessionRecoveryPage>

export default meta

type Story = StoryObj<typeof meta>

const chooseAnother: Story['play'] = async ({
  args: {
    services: { dismiss },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const title = readMessage('recovery.title', language)
  const status = readMessage('recovery.searching', language)
  const leave = readMessage('recovery.chooseAnother', language)
  const dialog = canvas.getByRole('dialog', { name: title })

  await expect(within(dialog).getByRole('status')).toHaveTextContent(status)

  await userEvent.click(within(dialog).getByRole('button', { name: leave }))

  await expect(dismiss).toHaveBeenCalledOnce()
}

const showReloadAction: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const title = readMessage('recovery.title', language)
  const reload = readMessage('recovery.reload', language)
  const dialog = canvas.getByRole('dialog', { name: title })

  await expect(within(dialog).getByRole('status')).toBeVisible()
  await expect(
    within(dialog).getByRole('button', { name: reload }),
  ).toBeEnabled()
}

export const RechercheLocale: Story = { play: chooseAnother }

export const RechargementNecessaire: Story = {
  args: {
    services: {
      ...meta.args.services,
      state: createStateStore(RELOAD_REQUIRED),
    },
  },
  play: showReloadAction,
}
