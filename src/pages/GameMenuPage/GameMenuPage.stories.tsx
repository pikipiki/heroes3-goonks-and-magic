import { useState } from 'react'
import { expect, fn, within } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { CLOSED_MENU } from '../../browser/game-menu-state.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { Box } from '../../components/material/components.mjs'
import { GameMenuPage } from './GameMenuPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type { GameMenuServices } from '../../browser/game-menu-screen.types.mjs'
import type {
  GameMenuScreenState,
  MenuPage,
} from '../../browser/game-menu-state.types.mjs'

const HOME: GameMenuScreenState = {
  ...CLOSED_MENU,
  open: true,
  game: { mode: 'map', day: 1, autosaveAllowed: true },
  sound: { muted: false, pending: null, ready: true, phase: 'running' },
  movement: {
    moveTime: 150,
    hideEnemyMoves: false,
    ready: true,
    pending: false,
  },
  alerts: { supported: true, enabled: false, pending: false },
  preferences: {
    mapOneClick: true,
    battleOneClick: false,
    spellOneClick: false,
    lossEstimates: true,
    battleView: 'vertical',
  },
  temporaryStorage: false,
  hostedMatches: false,
  mobileLayout: false,
}

const SETTINGS: GameMenuScreenState = { ...HOME, page: 'settings' }

const PICTURES = {
  mapMovement: './web/h3-theme/spells/8.png',
  enemyMovement: './web/h3-theme/spells/4.png',
  battleMovement: './web/h3-theme/spells/53.png',
  spellSelection: './web/h3-theme/spells/15.png',
}

function GameMenuPreview({
  services: { state, actions, pictures, hostname },
}: {
  readonly services: Omit<GameMenuServices, 'root'>
}): ReactElement {
  const [root, setRoot] = useState<HTMLElement | null>(null)
  const [snapshot] = useState(() => createStateStore(state.read()))

  function showPage(page: MenuPage): void {
    snapshot.publish({ ...snapshot.read(), page, returnedFrom: null })
    actions.show(page)
  }

  function showHome(): void {
    const current = snapshot.read()

    snapshot.publish({ ...current, page: 'home', returnedFrom: current.page })
    actions.back()
  }

  const navigation = { ...actions, show: showPage, back: showHome }

  return (
    <Box component="main" ref={setRoot}>
      {root && (
        <GameMenuPage
          services={{
            root,
            state: snapshot,
            actions: navigation,
            pictures,
            hostname,
          }}
        />
      )}
    </Box>
  )
}

const meta = {
  title: 'Pages/Menu du jeu',
  component: GameMenuPreview,
  args: {
    services: {
      state: createStateStore(HOME),
      pictures: PICTURES,
      hostname: 'goonk.example',
      actions: {
        show: fn(),
        back: fn(),
        close: fn(),
        save: fn(),
        leaveGame: fn(),
        useCheat: fn(),
        toggleSound: fn(),
        toggleAlerts: fn(),
        changeMovement: fn(),
        changePreferences: fn(),
        changeLanguage: fn(),
        manageStorage: fn(),
        mountHostedMatch: fn(() => fn()),
      },
    },
  },
} satisfies Meta<typeof GameMenuPreview>

export default meta

type Story = StoryObj<typeof meta>

const navigateMenu: Story['play'] = async ({
  args: {
    services: {
      actions: { show, back },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const title = readMessage('menu.home', language)
  const settings = readMessage('menu.settings', language)
  const returnLabel = readMessage('common.back', language)
  const menu = await canvas.findByRole('dialog', { name: title })

  await userEvent.click(within(menu).getByRole('button', { name: settings }))

  const options = await canvas.findByRole('dialog', { name: settings })

  await userEvent.click(
    within(options).getByRole('button', { name: returnLabel }),
  )

  await expect(show).toHaveBeenCalledOnce()
  await expect(show).toHaveBeenCalledWith('settings')
  await expect(back).toHaveBeenCalledOnce()
  await expect(await canvas.findByRole('dialog', { name: title })).toBeVisible()
}

const changeSettings: Story['play'] = async ({
  args: {
    services: {
      actions: { changePreferences, toggleSound },
    },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const settings = readMessage('menu.settings', language)
  const movement = readMessage('mapSettings.oneClick', language)
  const sound = readMessage('sound.name', language)
  const options = await canvas.findByRole('dialog', { name: settings })

  await userEvent.click(
    within(options).getByRole('checkbox', { name: movement }),
  )
  await userEvent.click(within(options).getByRole('switch', { name: sound }))

  await expect(changePreferences).toHaveBeenCalledOnce()
  await expect(changePreferences).toHaveBeenCalledWith({
    mapOneClick: false,
  })
  await expect(toggleSound).toHaveBeenCalledOnce()
}

export const Navigation: Story = { play: navigateMenu }

export const ReglagesDuJeu: Story = {
  args: {
    services: { ...meta.args.services, state: createStateStore(SETTINGS) },
  },
  play: changeSettings,
}
