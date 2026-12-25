import { screen, waitFor } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { mountGameMenu, openMenuPage, press } from './game-menu-fixtures.mts'
import {
  chooseOption,
  materialField,
  setupUser,
} from './mobile-user-fixtures.mjs'

const SETTINGS = /^(?:Réglages|Settings)$/u
const SOUND = /^(?:Son|Sound)$/u
const SPEED = 'Hero movement speed'
const HIDE_ENEMY = 'Hide enemy movement'

async function toggle(name: string): Promise<void> {
  await setupUser().click(screen.getByRole('checkbox', { name }))
}

async function choose(field: string, option: string): Promise<void> {
  await chooseOption(await materialField(field), option)
}

async function pressSound(): Promise<void> {
  await setupUser().click(screen.getByRole('switch', { name: SOUND }))
}

function soundWith(audioContext: object): object {
  return { SDL2: { audioContext } }
}

it('stores the preferences of the player and translates the whole menu', async () => {
  mountGameMenu().observe({ mode: 'map', day: 1, autosaveAllowed: true })
  await openMenuPage('Settings')
  await toggle('One-click movement')
  await toggle('One-click troop movement')
  await toggle('One-click spell selection')
  await toggle('Casualty and healing estimates')
  await choose('Battlefield', 'Vertical view')
  await choose('Language', 'French')

  expect(localStorage.getItem('heroes-goonk.map-two-clicks')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.battle-one-click')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.spell-one-click')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.battle-loss-estimates')).toBe(
    'false',
  )
  expect(localStorage.getItem('heroes-goonk.default-battle-view')).toBe(
    'vertical',
  )

  const moves = screen.getByRole<HTMLInputElement>('checkbox', {
    name: 'Déplacement en un clic',
  })

  expect(moves.checked).toBe(false)

  await press('Retour')

  expect(screen.getByRole('button', { name: 'Sauvegarder' })).toBeTruthy()

  await press('Réglages')
  await choose('Langue', 'English')
  await press('Back')

  expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy()
})

it('waits for the movement settings and sends the chosen ones', async () => {
  const menu = mountGameMenu()

  await openMenuPage(SETTINGS)

  const hideEnemy = screen.getByRole<HTMLInputElement>('checkbox', {
    name: HIDE_ENEMY,
  })

  expect(hideEnemy.disabled).toBe(true)
  expect(screen.getByText('Loading settings…')).toBeTruthy()

  menu.observe({ mapSettings: { moveTime: 150, enemyMoveTime: 150 } })

  await waitFor(() => expect(hideEnemy.disabled).toBe(false))

  const speed = await materialField(SPEED)

  speed.focus()
  menu.observe({ mapSettings: { moveTime: 50, enemyMoveTime: 50 } })
  await setupUser().hover(speed)

  expect(speed.textContent).toBe('Normal')

  await setupUser().tab()

  await waitFor(() => expect(speed.textContent).toBe('Very fast'))

  await choose(SPEED, 'Instant')

  expect(menu.send).toHaveBeenLastCalledWith(orderCodes.setMovementSpeed, 0, 0)
  expect(screen.getByText('Applying settings…')).toBeTruthy()
  expect(screen.getByText('Movement settings updated.')).toBeTruthy()
  expect(screen.getByText(/Instant speed skips the walk/u)).toBeTruthy()

  await toggle(HIDE_ENEMY)

  expect(menu.send).toHaveBeenLastCalledWith(orderCodes.setMovementSpeed, 0, 1)

  menu.observe({ mapSettings: { moveTime: 0, enemyMoveTime: -1 } })

  expect(await screen.findByText('Settings saved on this device.')).toBeTruthy()
  expect(localStorage.getItem('heroes-goonk.map-settings')).toBe(
    JSON.stringify({ moveTime: 0, hideEnemyMoves: true }),
  )
})

it('applies the movement settings for the session when storage is full', async () => {
  const menu = mountGameMenu()

  menu.observe({ mapSettings: { moveTime: 150, enemyMoveTime: 150 } })
  await openMenuPage(SETTINGS)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  await toggle(HIDE_ENEMY)

  expect(menu.send).toHaveBeenLastCalledWith(
    orderCodes.setMovementSpeed,
    150,
    1,
  )
  expect(screen.getByText('Settings applied for this session.')).toBeTruthy()
  expect(localStorage.getItem('heroes-goonk.map-settings')).toBeNull()
})

it('restores a stored silence and waits for the engine before the sound returns', async () => {
  localStorage.setItem('heroes-goonk.audio-muted', 'true')

  const menu = mountGameMenu({ engine: soundWith({ state: 'running' }) })

  await openMenuPage(SETTINGS)

  const sound = screen.getByRole<HTMLButtonElement>('switch', { name: SOUND })

  expect(sound.disabled).toBe(true)
  expect(menu.isReady()).toBe(false)

  menu.observe({ audioMuted: false })
  menu.observe({ audioMuted: false })

  expect(menu.isReady()).toBe(true)
  expect(menu.send.mock.calls).toEqual([[orderCodes.setSoundMuted, 1]])

  await waitFor(() => expect(sound.getAttribute('aria-busy')).toBe('true'))

  menu.observe({ audioMuted: true })

  await waitFor(() => expect(sound.disabled).toBe(false))

  expect(sound.getAttribute('aria-checked')).toBe('false')

  await pressSound()

  expect(await screen.findByText('Sound restored.')).toBeTruthy()
  expect(menu.send.mock.calls.slice(1)).toEqual([
    [orderCodes.setSoundMuted, 0],
    [orderCodes.setSoundMuted, 0, 1],
  ])
  expect(sound.disabled).toBe(true)

  menu.observe({ audioMuted: false })

  await waitFor(() => expect(sound.disabled).toBe(false))

  expect(sound.getAttribute('aria-checked')).toBe('true')
  expect(localStorage.getItem('heroes-goonk.audio-muted')).toBe('false')
})

it('explains a sound that the browser refuses to play', async () => {
  const menu = mountGameMenu({ engine: soundWith({ state: 'closed' }) })

  menu.observe({ audioMuted: false })
  await openMenuPage(SETTINGS)

  expect(screen.getByText(/^Audio unavailable/u)).toBeTruthy()

  await pressSound()

  expect(screen.getAllByText('Music and effects muted.')).toHaveLength(2)

  menu.observe({ audioMuted: true })
  await pressSound()

  expect(await screen.findByText(/^Switch sound off and on/u)).toBeTruthy()
  expect(menu.send.mock.calls).toEqual([
    [orderCodes.setSoundMuted, 1],
    [orderCodes.setSoundMuted, 0],
  ])
})

it('keeps the silence chosen while the sound was still returning', async () => {
  const resumed = Promise.withResolvers<void>()
  const audioContext = {
    state: 'suspended',
    resume: vi.fn().mockReturnValue(resumed.promise),
  }
  const menu = mountGameMenu({ engine: soundWith(audioContext) })

  menu.observe({ audioMuted: true })
  menu.observe({ audioMuted: true })
  await openMenuPage(SETTINGS)
  await pressSound()

  expect(screen.getByText('Resuming audio…')).toBeTruthy()

  menu.observe({ audioMuted: false })
  await pressSound()
  audioContext.state = 'running'
  resumed.resolve()
  await press('Back')

  expect(menu.send.mock.calls).toEqual([
    [orderCodes.setSoundMuted, 0],
    [orderCodes.setSoundMuted, 1],
  ])
  expect(screen.getByText('Music and effects muted.')).toBeTruthy()
})

it('tells a paused sound from a game whose volume is zero', async () => {
  const resume = vi.fn().mockRejectedValue(new Error('Audio needs a press'))
  const audioContext = { state: 'suspended', resume }
  const menu = mountGameMenu({ engine: soundWith(audioContext) })

  menu.observe({ audioMuted: false })
  await openMenuPage(SETTINGS)

  expect(screen.getByText(/^Audio paused/u)).toBeTruthy()

  audioContext.state = 'running'
  menu.observe({ soundVolume: 0, musicVolume: 0 })

  expect(await screen.findByText(/^Game volume is zero/u)).toBeTruthy()
})

it('uses the sound of the session when the browser refuses to store it', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('Storage is closed', 'SecurityError')
  })

  const menu = mountGameMenu()

  menu.observe({ mode: 'map' })

  expect(window.goonkGameMenuState?.muted).toBe(false)
  expect(menu.send).not.toHaveBeenCalled()

  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  await openMenuPage(SETTINGS)
  await pressSound()

  expect(menu.send).toHaveBeenCalledExactlyOnceWith(orderCodes.setSoundMuted, 1)
})
