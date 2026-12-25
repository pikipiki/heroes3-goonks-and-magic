import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { BlacksmithPage } from './BlacksmithPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { BlacksmithServices } from '../../browser/blacksmith.types.mjs'
import type { BlacksmithState } from '../../browser/engine/blacksmith-schema.mjs'
import type { BlacksmithPageProps } from './BlacksmithPage.types'

const MACHINE = 'Ballista'
const BALLISTA: BlacksmithState = {
  unit: { name: MACHINE },
  cost: 2500,
  canBuy: true,
}

function forgeServices(initial: BlacksmithState): BlacksmithServices {
  const state = createStateStore(initial)
  const send = fn()

  return { state, send }
}

function ForgePreview({
  services: { state: initial, send },
}: BlacksmithPageProps): ReactElement {
  const [state] = useState(() => createStateStore(initial.read()))

  return <BlacksmithPage services={{ state, send }} />
}

const meta = {
  title: 'Pages/Forgeron',
  component: BlacksmithPage,
  render: ForgePreview,
  args: { services: forgeServices(BALLISTA) },
} satisfies Meta<typeof BlacksmithPage>

export default meta

type Story = StoryObj<typeof meta>

const buyAndClose: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const purchaseLabel = readMessage('forge.buy', language) + ' ' + MACHINE
  const close = readMessage('common.close', language)

  await expect(canvas.getByRole('img', { name: MACHINE })).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: purchaseLabel }))

  await expect(send).toHaveBeenLastCalledWith(orderCodes.confirm)

  await userEvent.click(canvas.getByRole('button', { name: close }))

  await expect(send).toHaveBeenLastCalledWith(orderCodes.cancel)
}

const readRefusal: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const purchaseLabel = readMessage('forge.buy', language) + ' ' + MACHINE
  const refusal = readMessage('forge.alreadyOwned', language)

  await expect(canvas.getByRole('status')).toHaveTextContent(refusal)
  await expect(
    canvas.getByRole('button', { name: purchaseLabel }),
  ).toBeDisabled()
}

export const AcheterUneBaliste: Story = { play: buyAndClose }

export const MachineDejaPossedee: Story = {
  args: {
    services: forgeServices({ ...BALLISTA, canBuy: false, alreadyOwned: true }),
  },
  play: readRefusal,
}
