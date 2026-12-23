import { screen, waitFor } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import {
  button,
  dialog,
  endPause,
  follow,
  idle,
  inGame,
  prepareReconnection,
  scene,
  settle,
} from './hosted-reconnect-fixtures.mjs'
import { setupUser } from './mobile-user-fixtures.mjs'

const catchingUp = { mode: 'battle', canAct: false }

async function comeBack(language) {
  follow({ language })
  idle()
  scene.sockets[0].drop(1006)
  await settle()
}

async function noDialog() {
  await vi.runOnlyPendingTimersAsync()
  await waitFor(() => expect(dialog()).toBeNull())
}

prepareReconnection()

it('explains the battle that starts again until the player can act', async () => {
  await comeBack('fr')
  inGame({ mode: 'map' })
  inGame(catchingUp)
  await settle()
  expect(screen.getByText('Retour au combat')).toBeTruthy()
  expect(screen.getByText(/avec les mêmes résultats/u)).toBeTruthy()
  inGame(catchingUp)
  inGame({ mode: 'battle', canAct: true })
  await noDialog()
  inGame(catchingUp)
  await noDialog()
})

it('lets the player watch the battle instead', async () => {
  await comeBack('en')
  inGame(catchingUp)
  await settle()
  await setupUser().click(button('Watch the battle'))
  inGame(catchingUp)
  await noDialog()
})

it('explains the battle after a return from the menu', async () => {
  follow()
  inGame(catchingUp)
  await settle()
  expect(screen.getByText('Back to the battle')).toBeTruthy()
  inGame({ mode: 'dialog' })
  await noDialog()
})

it('stays silent when the player can act at once', async () => {
  follow()
  inGame({ mode: 'battle', canAct: true })
  inGame(catchingUp)
  await noDialog()
})

it('leaves the battles that start later alone', async () => {
  follow()
  inGame({ mode: 'map' })
  await endPause(5000)
  inGame({ mode: 'map' })
  inGame(catchingUp)
  await noDialog()
})
