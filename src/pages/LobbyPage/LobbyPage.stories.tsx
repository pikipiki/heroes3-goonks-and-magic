import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { EMPTY_LOBBY } from '../../browser/lobby-locks.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { createPictureLibrary } from '../../browser/picture-library.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { LobbyPage } from './LobbyPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { LobbyScreenState } from '../../browser/lobby-locks.types.mjs'
import type { LobbyServices } from '../../browser/lobby-setup.types.mjs'
import type { PreviewState } from '../../browser/scenario-preview-source.types.mjs'

const CASTLE = { id: 0, name: 'Castle', key: 'core:castle' }
const RAMPART = { id: 1, name: 'Rampart', key: 'core:rampart' }
const SCENARIO = { index: 0, name: 'Dragon Pass' }

const READY: LobbyScreenState = {
  ...EMPTY_LOBBY,
  lobby: {
    lobbyReady: true,
    maps: [SCENARIO],
    selectedMap: SCENARIO.name,
    selectedFaction: CASTLE.id,
    factions: [CASTLE, RAMPART],
  },
}

const NO_PREVIEW = createStateStore<PreviewState>({ status: 'missing' })

function unavailablePreview(): typeof NO_PREVIEW {
  return NO_PREVIEW
}

function showPicture(): Promise<boolean> {
  return Promise.resolve(true)
}

function AdventureLobby({
  services: { state, library, previews, send, actions },
}: {
  readonly services: Omit<LobbyServices, 'root'>
}): ReactElement {
  const [root, setRoot] = useState<HTMLElement | null>(null)
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="main" ref={setRoot}>
      {root && (
        <LobbyPage
          services={{ root, state: snapshot, library, previews, send, actions }}
        />
      )}
    </Box>
  )
}

const meta = {
  title: 'Pages/Préparation de l’aventure',
  component: AdventureLobby,
  args: {
    services: {
      state: createStateStore(READY),
      library: createPictureLibrary(showPicture),
      previews: unavailablePreview,
      send: fn(),
      actions: {
        chooseScenario: fn(),
        chooseTown: fn(),
        chooseDifficulty: fn(),
        choosePlayerTown: fn(),
        choosePlayerIncome: fn(),
        chooseRule: fn(),
        generateMap: fn(),
      },
    },
  },
} satisfies Meta<typeof AdventureLobby>

export default meta

type Story = StoryObj<typeof meta>

const startAdventure: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const start = readMessage('lobby.start', language)
  const ready = readMessage('setup.ready', language)
  const status = SCENARIO.name + ' · ' + ready

  await expect(canvas.getByText(ready, { exact: false })).toHaveTextContent(
    status,
  )

  await userEvent.click(canvas.getByRole('button', { name: start }))

  await expect(send).toHaveBeenCalledOnce()
  await expect(send).toHaveBeenCalledWith(orderCodes.startGame)
}

const waitForScenarios: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const choose = readMessage('lobby.choose', language)
  const start = readMessage('lobby.start', language)

  await expect(canvas.getByText(choose)).toBeVisible()
  await expect(canvas.getByRole('button', { name: start })).toBeDisabled()
}

export const AventurePrete: Story = { play: startAdventure }

export const ChoixEnChargement: Story = {
  args: {
    services: {
      ...meta.args.services,
      state: createStateStore(EMPTY_LOBBY),
    },
  },
  play: waitForScenarios,
}
