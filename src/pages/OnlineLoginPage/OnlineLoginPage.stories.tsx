import { useState } from 'react'
import { expect, fn } from 'storybook/test'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { getLanguage } from '../../browser/locale-state.mjs'
import { readMessage } from '../../i18n/messages'
import { OnlineLoginPage } from './OnlineLoginPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactElement } from 'react'
import type {
  OnlineLoginServices,
  OnlineLoginState,
} from '../../browser/online-login.mjs'
import type { OnlineLoginPageProps } from './OnlineLoginPage.types'

const PLAYER_NAME = 'Hero1234'
const UPDATED_NAME = 'Hero12345'
const LOGIN_STATUS = 'Connexion indisponible'
const NEW_PLAYER: OnlineLoginState = {
  login: { onlineHasAccount: false, onlineStatus: LOGIN_STATUS },
  playerName: PLAYER_NAME,
  submitting: false,
}

function loginServices(login: OnlineLoginState): OnlineLoginServices {
  const state = createStateStore(login)
  const rename = fn()
  const connect = fn()
  const leave = fn()

  return { state, rename, connect, leave }
}

function LoginPreview({
  services: { state: initial, rename, connect, leave },
}: OnlineLoginPageProps): ReactElement {
  const [state] = useState(() => createStateStore(initial.read()))

  function changeName(playerName: string): void {
    const current = state.read()

    state.publish({ ...current, playerName })
    rename(playerName)
  }

  return (
    <OnlineLoginPage services={{ state, rename: changeName, connect, leave }} />
  )
}

const meta = {
  title: 'Pages/Connexion',
  component: OnlineLoginPage,
  render: LoginPreview,
  args: { services: loginServices(NEW_PLAYER) },
} satisfies Meta<typeof OnlineLoginPage>

export default meta

type Story = StoryObj<typeof meta>

const signInWithName: Story['play'] = async ({
  args: {
    services: { rename, connect },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const nameLabel = readMessage('onlineLogin.playerName', language)
  const nameRule = readMessage('onlineLogin.nameRule', language)

  function isPlayerName(label: string): boolean {
    return label.startsWith(nameLabel)
  }

  const field = canvas.getByRole('textbox', { name: isPlayerName })

  await expect(field).toHaveValue(PLAYER_NAME)
  await expect(field).toHaveAccessibleDescription(nameRule)
  await expect(canvas.getByRole('status')).toHaveTextContent(LOGIN_STATUS)

  await userEvent.type(field, '5')
  await userEvent.keyboard('{Enter}')

  await expect(field).toHaveValue(UPDATED_NAME)
  await expect(rename).toHaveBeenCalledWith(UPDATED_NAME)
  await expect(connect).toHaveBeenCalledOnce()
}

const checkPendingLogin: Story['play'] = async ({ canvas }) => {
  const language = getLanguage()
  const connecting = readMessage('onlineLogin.connecting', language)
  const close = readMessage('common.close', language)
  const submit = canvas.getByRole('button', { name: connecting })

  await expect(canvas.getByRole('textbox')).toBeDisabled()
  await expect(submit).toBeDisabled()
  await expect(submit).toHaveAttribute('aria-busy', 'true')
  await expect(canvas.getByRole('button', { name: close })).toBeDisabled()
}

const closeKnownAccount: Story['play'] = async ({
  args: {
    services: { leave },
  },
  canvas,
  userEvent,
}) => {
  const language = getLanguage()
  const connect = readMessage('onlineLogin.connect', language)
  const close = readMessage('common.close', language)

  await expect(canvas.queryByRole('textbox')).not.toBeInTheDocument()
  await expect(canvas.getByRole('button', { name: connect })).toBeEnabled()

  await userEvent.click(canvas.getByRole('button', { name: close }))

  await expect(leave).toHaveBeenCalledOnce()
}

export const NouveauJoueur: Story = { play: signInWithName }

export const ConnexionEnCours: Story = {
  args: {
    services: loginServices({
      ...NEW_PLAYER,
      login: { onlineHasAccount: false, onlinePending: true },
    }),
  },
  play: checkPendingLogin,
}

export const CompteConnu: Story = {
  args: {
    services: loginServices({
      ...NEW_PLAYER,
      login: { onlineHasAccount: true },
    }),
  },
  play: closeKnownAccount,
}
