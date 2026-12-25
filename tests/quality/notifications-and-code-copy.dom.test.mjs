import { within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { createTurnNotifications } from '../../web/turn-notifications.mjs'
import { createHostedCodeCopy } from '../../web/hosted-code-copy.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  localStorage.clear()
})

const fallbackField = (widget) => within(widget.element).queryByRole('textbox')

const message = (widget) =>
  within(widget.element).getByRole('status').textContent

it('manages turn notification permissions, persistence, languages and error paths', async () => {
  const defaultApi = createTurnNotifications({
    notification: null,
    serviceWorker: null,
  })

  expect(defaultApi.supported).toBe(false)
  expect(await defaultApi.toggle()).toBe(false)

  const throwingStorage = {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('quota')
    },
  }
  const shown = []
  let permission = 'default'
  let resolvePerm = null
  const notification = {
    get permission() {
      return permission
    },
    requestPermission: vi.fn(
      () =>
        new Promise((resolve) => {
          resolvePerm = resolve
        }),
    ),
  }
  let regActive = true
  const serviceWorker = {
    getRegistration: vi.fn(async () => ({
      active: regActive,
      showNotification: async (...args) => shown.push(args),
    })),
  }
  let isHidden = true
  let lang = 'en'
  const api = createTurnNotifications({
    storage: throwingStorage,
    notification,
    serviceWorker,
    hidden: () => isHidden,
    language: () => lang,
  })

  expect(api.supported).toBe(true)

  const firstToggle = api.toggle()

  expect(api.pending).toBe(true)
  expect(await api.toggle()).toBe(false)

  permission = 'granted'
  resolvePerm('granted')

  expect(await firstToggle).toBe(true)
  expect(api.enabled).toBe(true)

  expect(await api.update({ onlineGame: true, turn: true, day: 1 })).toBe(true)
  expect(shown[0][1].body).toContain('your turn')
  expect(await api.update({ onlineGame: true, turn: true, day: 1 })).toBe(false)

  await api.update({ onlineGame: true, turn: false, day: 1 })
  lang = 'fr'

  expect(await api.update({ onlineGame: true, turn: true, day: 2 })).toBe(true)
  expect(shown[1][1].body).toContain('à toi')

  await api.update({ onlineGame: true, turn: false, day: 2 })
  regActive = false

  expect(await api.update({ onlineGame: true, turn: true, day: 3 })).toBe(false)

  await api.update({ onlineGame: true, turn: false, day: 3 })
  serviceWorker.getRegistration.mockRejectedValueOnce(new Error('sw-err'))

  expect(await api.update({ onlineGame: true, turn: true, day: 4 })).toBe(false)

  expect(await api.toggle()).toBe(false)

  notification.requestPermission.mockRejectedValueOnce(new Error('perm-err'))

  expect(await api.toggle()).toBe(false)
})

it('uses default hidden and language callbacks for turn notifications', async () => {
  const shown = []

  Object.defineProperty(document, 'hidden', { configurable: true, value: true })

  const defaultCbApi = createTurnNotifications({
    storage: { getItem: () => 'true', setItem: vi.fn() },
    notification: { permission: 'granted', requestPermission: vi.fn() },
    serviceWorker: {
      getRegistration: async () => ({
        active: true,
        showNotification: async (...args) => shown.push(args),
      }),
    },
  })

  expect(
    await defaultCbApi.update({ onlineGame: true, turn: true, day: 5 }),
  ).toBe(true)
  expect(shown[0][1].body).toContain('your turn')

  const defaultOptsApi = createTurnNotifications()

  expect(defaultOptsApi.pending).toBe(false)
})

it('stays silent when permission is granted without a service worker', async () => {
  const api = createTurnNotifications({
    storage: { getItem: () => 'true', setItem: vi.fn() },
    notification: { permission: 'granted', requestPermission: vi.fn() },
    serviceWorker: null,
    hidden: () => true,
  })

  expect(api.enabled).toBe(true)
  expect(await api.update({ onlineGame: true, turn: true, day: 1 })).toBe(false)
})

it('copies hosted resume codes with clipboard success, fallback selection and race guards', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)

  vi.stubGlobal('navigator', { clipboard: { writeText } })

  const frWidget = createHostedCodeCopy(true)
  const enWidget = createHostedCodeCopy(false)

  document.body.append(frWidget.element, enWidget.element)

  expect(fallbackField(frWidget)).toBeNull()
  expect(fallbackField(enWidget)).toBeNull()

  await frWidget.copy()
  frWidget.setCode()
  frWidget.setCode('ABCD-1234')
  frWidget.setCode('ABCD-1234')
  await frWidget.copy()

  expect(fallbackField(frWidget)).toBeNull()
  expect(message(frWidget)).toContain('copié')

  let resolveSlow = null

  writeText.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveSlow = resolve
      }),
  )

  const staleCopy = frWidget.copy()

  frWidget.setCode('NEXT-9999')
  resolveSlow()
  await staleCopy

  expect(message(frWidget)).toBe('')

  writeText.mockRejectedValueOnce(new Error('denied'))
  await frWidget.copy()

  const fallback = fallbackField(frWidget)

  expect(document.activeElement).toBe(fallback)
  expect(fallback.value).toBe('NEXT-9999')
  expect([fallback.selectionStart, fallback.selectionEnd]).toEqual([0, 9])
  expect(message(frWidget)).toContain('sélectionné')

  writeText.mockRejectedValueOnce(new Error('denied again'))
  await frWidget.copy()

  expect(fallbackField(frWidget)).toBe(fallback)

  await frWidget.copy()

  expect(fallbackField(frWidget)).toBeNull()
  expect(fallback.value).toBe('')

  enWidget.setCode('EN-1111')
  await enWidget.copy()

  expect(message(enWidget)).toContain('copied')

  writeText.mockRejectedValueOnce(new Error('denied'))
  await enWidget.copy()

  expect(message(enWidget)).toContain('selected')

  enWidget.setCode('EN-2222')

  expect(fallbackField(enWidget)).toBeNull()

  let rejectDetached = null

  writeText.mockImplementationOnce(
    () =>
      new Promise((resolve, reject) => {
        rejectDetached = reject
      }),
  )

  const detachedCopy = enWidget.copy()

  enWidget.element.remove()
  rejectDetached(new Error('denied'))
  await detachedCopy
})
