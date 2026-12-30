import { screen } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createDialogPresentation } from '../../web/dialog-presentation.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  messageState,
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const refuse = 0

beforeEach(() => {
  localeSession.language = 'en'
  stubCanvasContext()
})

afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

it('closes the shipyard without building a boat', async () => {
  const { command, dialog, panel } = mountDialog(createDialogPresentation)
  const offer = { title: 'Shipyard', lines: ['1000 Gold'], cancel: true }

  dialog.update(messageState(offer, { dialogKind: 'shipyard' }))

  const player = playerControls(panel)

  expect(player.button('Build boat').disabled).toBe(false)

  await player.press('← Back')

  expect(command).toHaveBeenCalledExactlyOnceWith(refuse)

  dialog.update({ mode: 'map' })

  expect(screen.queryByText('1000 Gold')).toBeNull()
})

it.each([
  ['henchman-offer', 'Choose a henchman', 'Fight without a henchman'],
  ['henchman-choice', 'Choose this creature', 'Skip this choice'],
  ['henchman-resurrection', 'Resurrect henchman', 'Enter without resurrecting'],
])('lets the player decline the %s question', async (kind, accept, decline) => {
  const { command, dialog, panel } = mountDialog(createDialogPresentation)
  const question = { queryId: 12, lines: ['A question'], cancel: true }
  const asked = messageState(question, { dialogKind: kind })

  dialog.update(asked)

  const player = playerControls(panel)

  await player.press(decline)

  expect(command).toHaveBeenCalledExactlyOnceWith(refuse)

  dialog.update(asked)

  expect(player.button(accept).disabled).toBe(true)

  await player.press(accept)

  expect(command).toHaveBeenCalledTimes(1)

  dialog.update(messageState({ lines: ['The next message'] }))

  expect(player.button('✓ Confirm').disabled).toBe(false)
  expect(player.findButton(decline)).toBeNull()
})
