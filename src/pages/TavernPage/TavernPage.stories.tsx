import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { TavernPage } from './TavernPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { TavernState } from '../../browser/engine/tavern-schema.mjs'
import type { TavernServices } from '../../browser/mobile-tavern.mjs'
import type { TavernPageProps } from './TavernPage.types'

const ORRIN_ID = 12
const OPEN_TAVERN: TavernState = {
  turn: true,
  tavern: { cost: 2500, canRecruit: true },
  tavernHeroes: {
    0: { id: ORRIN_ID, name: 'Orrin', className: 'Knight', level: 3 },
    1: { id: 14, name: 'Solmyr', className: 'Wizard', level: 1 },
  },
}
const RUMOR = 'Gold near the lake'

function tavernServices(initial: TavernState): TavernServices {
  const state = createStateStore(initial)
  const send = fn()
  const pressScene = fn()

  return { state, send, pressScene }
}

function TavernPreview({
  services: { state: initial, send, pressScene },
}: TavernPageProps): ReactElement {
  const [state] = useState(() => createStateStore(initial.read()))

  return <TavernPage services={{ state, send, pressScene }} />
}

const meta = {
  title: 'Pages/Taverne',
  component: TavernPage,
  render: TavernPreview,
  args: { services: tavernServices(OPEN_TAVERN) },
} satisfies Meta<typeof TavernPage>

export default meta

type Story = StoryObj<typeof meta>

const inspectAndRecruit: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const equipment = readMessage('tavern.equipmentOf', language) + ' Solmyr'
  const recruit = readMessage('tavern.recruit', language) + ' Orrin'

  await expect(canvas.getByRole('heading', { name: 'Orrin' })).toBeVisible()
  await expect(canvas.getByRole('heading', { name: 'Solmyr' })).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: equipment }))

  await expect(send).toHaveBeenLastCalledWith(orderCodes.inspectTavernHero, 1)

  await userEvent.click(canvas.getByRole('button', { name: recruit }))

  await expect(send).toHaveBeenLastCalledWith(
    orderCodes.recruitHero,
    0,
    ORRIN_ID,
  )
}

const hearRumorOffTurn: Story['play'] = async ({ canvas, userEvent }) => {
  const language = getLanguage()
  const rumor = readMessage('tavern.rumor', language)
  const recruit = readMessage('tavern.recruit', language) + ' Orrin'
  const unavailable = readMessage('tavern.notYourTurn', language)
  const toggle = canvas.getByRole('button', { name: rumor })

  await expect(canvas.getByRole('status')).toHaveTextContent(unavailable)
  await expect(canvas.getByRole('button', { name: recruit })).toBeDisabled()

  await userEvent.click(toggle)

  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(await canvas.findByText(RUMOR)).toBeVisible()
}

export const HerosARecruter: Story = { play: inspectAndRecruit }

export const RumeurHorsTour: Story = {
  args: {
    services: tavernServices({
      ...OPEN_TAVERN,
      turn: false,
      tavern: { cost: 2500, canRecruit: true, rumor: RUMOR },
    }),
  },
  play: hearRumorOffTurn,
}
