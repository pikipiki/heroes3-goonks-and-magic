import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { StoragePage } from './StoragePage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type {
  StorageCleanupState,
  StorageServices,
} from '../../browser/storage-cleanup.types.mjs'
import type { StoragePageProps } from './StoragePage.types'

const EXAMPLE_HOST = 'goonk.example'
const MEASURED: StorageCleanupState = {
  measure: {
    gameBytes: 4096,
    saveBytes: 2048,
    otherBytes: 0,
    gameFiles: 1,
    saveFiles: 2,
  },
  step: 'waiting',
  canClear: true,
  cancelled: false,
  notice: { kind: 'none' },
}

function storageServices(initial: StorageCleanupState): StorageServices {
  const state = createStateStore(initial)
  const actions = { requestClear: fn(), cancel: fn(), clear: fn() }

  return { state, actions, hostname: EXAMPLE_HOST }
}

function StoragePreview({
  services: {
    state: initial,
    actions: { requestClear, cancel, clear },
    hostname,
  },
}: StoragePageProps): ReactElement {
  const [state] = useState(() => createStateStore(initial.read()))

  function requestConfirmation(): void {
    const current = state.read()

    state.publish({ ...current, step: 'confirming' })
    requestClear()
  }

  function cancelConfirmation(): void {
    const current = state.read()

    state.publish({ ...current, step: 'waiting', cancelled: true })
    cancel()
  }

  const actions = {
    requestClear: requestConfirmation,
    cancel: cancelConfirmation,
    clear,
  }

  return <StoragePage services={{ state, actions, hostname }} />
}

const meta = {
  title: 'Pages/Stockage',
  component: StoragePage,
  render: StoragePreview,
  args: { services: storageServices(MEASURED) },
} satisfies Meta<typeof StoragePage>

export default meta

type Story = StoryObj<typeof meta>

const checkPendingMeasure: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const measuring = readMessage('storage.measuring', language)
  const clearLabel = readMessage('storage.clear', language)

  await expect(canvas.getAllByText(measuring)).toHaveLength(2)
  await expect(canvas.getByRole('button', { name: clearLabel })).toBeDisabled()
}

const openAndCloseHelp: Story['play'] = async ({ canvas, userEvent }) => {
  const language = getLanguage()
  const where = readMessage('storage.where', language)
  const chrome = readMessage('storageHelp.chromeLink', language)
  const openGame = readMessage('storage.openGame', language)
  const help = canvas.getByRole('button', { name: where })

  await expect(canvas.getByText(EXAMPLE_HOST)).toBeVisible()
  await expect(canvas.getByRole('link', { name: openGame })).toHaveAttribute(
    'href',
    './game.html',
  )

  await userEvent.click(help)

  await expect(help).toHaveAttribute('aria-expanded', 'true')
  await expect(canvas.getByRole('link', { name: chrome })).toBeVisible()

  await userEvent.click(help)

  await expect(help).toHaveAttribute('aria-expanded', 'false')
  await expect(canvas.queryByRole('link', { name: chrome })).toBeNull()
}

const cancelRemoval: Story['play'] = async ({
  args: {
    services: {
      actions: { requestClear, cancel, clear },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const clearLabel = readMessage('storage.clear', language)
  const confirmLabel = readMessage('storage.clearConfirm', language)
  const cancelLabel = readMessage('common.cancel', language)
  const promise = readMessage('storage.clearPromise', language)

  await userEvent.click(canvas.getByRole('button', { name: clearLabel }))

  await expect(requestClear).toHaveBeenCalledOnce()
  await expect(await canvas.findByText(promise)).toBeVisible()
  await expect(canvas.getByRole('button', { name: confirmLabel })).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: cancelLabel }))

  await expect(cancel).toHaveBeenCalledOnce()
  await expect(clear).not.toHaveBeenCalled()
  const restored = await canvas.findByRole('button', { name: clearLabel })

  await expect(restored).toHaveFocus()
}

export const CalculEnCours: Story = {
  args: {
    services: storageServices({ ...MEASURED, measure: null, canClear: false }),
  },
  play: checkPendingMeasure,
}

export const AideDuNavigateur: Story = { play: openAndCloseHelp }

export const AnnulerLaSuppression: Story = { play: cancelRemoval }
