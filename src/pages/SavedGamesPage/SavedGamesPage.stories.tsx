import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { SavedGamesPage } from './SavedGamesPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type {
  SavedGamesScreenState,
  SavedGamesServices,
} from '../../browser/saved-games.types.mjs'

const FIRST_SAVE = { index: 0, name: 'Duel' }
const SECOND_SAVE = { index: 1, name: 'Castle' }

const READY: SavedGamesScreenState = {
  saves: {
    lobbyReady: true,
    maps: [FIRST_SAVE, SECOND_SAVE],
    selectedIndex: FIRST_SAVE.index,
    selectedMap: FIRST_SAVE.name,
  },
  requestedIndex: null,
}

const LOADING: SavedGamesScreenState = { saves: {}, requestedIndex: null }

function SaveLibrary({
  services: { state, send, actions },
}: {
  readonly services: Omit<SavedGamesServices, 'root'>
}): ReactElement {
  const [root, setRoot] = useState<HTMLElement | null>(null)
  const [snapshot] = useState(() => createStateStore(state.read()))

  return (
    <Box component="main" ref={setRoot}>
      {root && (
        <SavedGamesPage services={{ root, state: snapshot, send, actions }} />
      )}
    </Box>
  )
}

const meta = {
  title: 'Pages/Parties sauvegardées',
  component: SaveLibrary,
  args: {
    services: {
      state: createStateStore(READY),
      send: fn(),
      actions: { choose: fn(), deleteAutosave: fn(() => Promise.resolve()) },
    },
  },
} satisfies Meta<typeof SaveLibrary>

export default meta

type Story = StoryObj<typeof meta>

const loadSelectedSave: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const load = readMessage('saves.load', language)
  const ready = readMessage('setup.ready', language)

  await expect(canvas.getByText(ready, { exact: false })).toBeVisible()

  await userEvent.click(canvas.getByRole('button', { name: load }))

  await expect(send).toHaveBeenCalledOnce()
  await expect(send).toHaveBeenCalledWith(orderCodes.startGame)
}

const chooseOtherSave: Story['play'] = async ({
  args: {
    services: {
      actions: { choose },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const summary = readMessage('saves.adventure', language)
  const title = readMessage('saves.title', language)
  const trigger = canvas.getByRole('button', { name: new RegExp(summary, 'u') })

  await userEvent.click(trigger)

  const dialog = await canvas.findByRole('dialog', { name: title })

  await userEvent.click(
    within(dialog).getByRole('button', { name: SECOND_SAVE.name }),
  )

  await expect(choose).toHaveBeenCalledOnce()
  await expect(choose).toHaveBeenCalledWith(SECOND_SAVE.index)
}

const waitForSavedGames: Story['play'] = async ({ canvas }) => {
  const load = readMessage('saves.load', getLanguage())

  await expect(canvas.getByRole('button', { name: load })).toBeDisabled()
}

export const PartiePrete: Story = { play: loadSelectedSave }

export const AutreSauvegarde: Story = { play: chooseOtherSave }

export const CatalogueEnChargement: Story = {
  args: {
    services: { ...meta.args.services, state: createStateStore(LOADING) },
  },
  play: waitForSavedGames,
}
