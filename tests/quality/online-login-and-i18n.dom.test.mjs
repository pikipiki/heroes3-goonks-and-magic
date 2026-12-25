import { screen } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import { guardOnlineNameKeyboard } from '../../web/online-login.mjs'
import { createTranslator, translate, setLanguage } from '../../web/i18n.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { announceDocumentReady } from './browser-signal-fixtures.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
  localStorage.clear()
  delete window.Module
})

it('guards keyboard events for troop deployment and focused online/campaign inputs', () => {
  const listeners = {}
  const fakeWindow = {
    document,
    addEventListener: (type, handler) => {
      listeners[type] = handler
    },
  }

  guardOnlineNameKeyboard(fakeWindow)

  const deploy = document.createElement('section')

  deploy.className = 'troop-deployment-page'

  const backBtn = document.createElement('button')

  backBtn.dataset.deployBack = ''

  const backClicks = []

  backBtn.addEventListener('click', () => backClicks.push('back'))
  deploy.append(backBtn)
  document.body.append(deploy)

  const escDown = {
    type: 'keydown',
    key: 'Escape',
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
  }

  listeners.keydown(escDown)

  expect(escDown.stopImmediatePropagation).toHaveBeenCalledTimes(1)
  expect(backClicks).toEqual(['back'])

  const escUp = {
    type: 'keyup',
    key: 'Escape',
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
  }

  listeners.keyup(escUp)

  expect(backClicks).toEqual(['back'])

  const letterDown = {
    type: 'keydown',
    key: 'a',
    preventDefault: vi.fn(),
    stopImmediatePropagation: vi.fn(),
  }

  listeners.keydown(letterDown)

  expect(letterDown.preventDefault).not.toHaveBeenCalled()

  deploy.hidden = true

  const login = document.createElement('section')

  login.className = 'online-login'

  const input = document.createElement('input')

  input.dataset.onlineName = ''
  login.append(input)
  document.body.append(login)
  input.focus()

  const focusedEvt = {
    type: 'keydown',
    key: 'a',
    stopImmediatePropagation: vi.fn(),
  }

  listeners.keydown(focusedEvt)

  expect(focusedEvt.stopImmediatePropagation).toHaveBeenCalledTimes(1)

  input.blur()

  const idleEvt = {
    type: 'keydown',
    key: 'a',
    stopImmediatePropagation: vi.fn(),
  }

  listeners.keydown(idleEvt)

  expect(idleEvt.stopImmediatePropagation).not.toHaveBeenCalled()
})

it.each(['Enter', ' '])(
  'announces the key %j on the army dock without letting the game read it',
  async (key) => {
    const listeners = {}
    const announced = vi.fn()

    vi.resetModules()
    vi.doMock('../../web/mobile-press.mjs', async (load) => ({
      ...(await load()),
      notifyProtectedKeyboardActivation: announced,
    }))

    const login = await import('../../web/online-login.mjs')

    vi.doUnmock('../../web/mobile-press.mjs')
    login.guardOnlineNameKeyboard({
      document,
      addEventListener: (type, handler) => {
        listeners[type] = handler
      },
    })

    const app = document.createElement('main')

    app.id = 'mobile-app'
    app.innerHTML =
      '<div class="hero-army-dock-tools"><button>Armée</button></div>'
    document.body.append(app)

    const button = screen.getByRole('button', { name: 'Armée' })

    button.focus()

    const received = {
      key,
      target: button,
      preventDefault: vi.fn(),
      stopImmediatePropagation: vi.fn(),
    }

    listeners.keydown({ ...received, type: 'keydown' })

    expect(announced.mock.calls.map(([root]) => root)).toEqual([app])

    announced.mockClear()
    listeners.keyup({ ...received, type: 'keyup' })

    expect(announced).not.toHaveBeenCalled()
    expect(received.stopImmediatePropagation).toHaveBeenCalledTimes(2)
    expect(received.preventDefault).not.toHaveBeenCalled()
  },
)

it('translates phrases, protects localized names, swaps HP/PV and observes DOM mutations', async () => {
  const translatePhrase = createTranslator(
    { Attaque: 'Attack', 'Points de vie': 'Health' },
    { Hit: 'Frappe' },
  )

  expect(translatePhrase(undefined, 'en')).toBe('')
  expect(translatePhrase('Attack', 'en')).toBe('Attack')
  expect(translatePhrase('Attaque', 'en')).toBe('Attack')
  expect(translatePhrase('Attaque +10 PV', 'en')).toBe('Attack +10 HP')
  expect(translatePhrase('Attack +10 HP', 'fr')).toBe('Attaque +10 PV')
  expect(translatePhrase('Attaqued', 'en')).toBe('Attaqued')
  expect(translatePhrase('SuperAttaque', 'en')).toBe('SuperAttaque')
  expect(translatePhrase('Hit', 'fr')).toBe('Frappe')
  expect(translatePhrase('Attack and Health', 'fr')).toBe(
    'Attaque and Points de vie',
  )
  expect(translatePhrase('Points de vie & Attaque', 'en')).toBe(
    'Health & Attack',
  )
  expect(translatePhrase('Health & Attaque', 'en')).toBe('Health & Attack')

  const overlapTranslator = createTranslator({
    'Points de vie': 'Health',
    'de vie': 'Life',
  })

  expect(overlapTranslator('Points de vie!', 'en')).toBe('Health!')
  expect(translatePhrase('Hit')).toBe('Hit')

  expect(translate('Test')).toBe('Test')
  expect(setLanguage('fr')).toBe('fr')
  expect(setLanguage('en')).toBe('en')

  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota')
  })

  expect(setLanguage('fr')).toBe('fr')

  vi.restoreAllMocks()

  const prevObserver = localeSession.observer
  const prevRedraw = localeSession.redraw

  prevObserver?.disconnect()
  localeSession.observer = null
  localeSession.pendingStart = false

  const box = document.createElement('div')

  box.setAttribute('aria-label', 'HP')
  box.innerHTML =
    '<span>10 HP</span><code translate="no">HP</code><!-- note -->'

  const codeText = document.createTextNode('Back')

  document.body.append(box)
  screen.getByText('HP', { selector: 'code' }).append(codeText)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) => ({
      ok: true,
      json: async () =>
        String(url).includes('aliases')
          ? { Cancel: 'Annuler' }
          : { Retour: 'Back' },
    })),
  )
  vi.resetModules()

  const freshI18n = await import('../../web/i18n.mjs')

  freshI18n.setLanguage('fr')
  freshI18n.setLanguage('en')
  freshI18n.setLanguage('fr')

  expect(box.getAttribute('aria-label')).toBe('PV')

  const added = document.createElement('p')

  added.textContent = 'Back'
  document.body.append(added)
  box.setAttribute('title', 'Back')
  await Promise.resolve()

  expect(added.textContent).toBe('Retour')

  codeText.nodeValue = 'HP'
  await Promise.resolve()
  localeSession.observer?.disconnect()
  localeSession.observer = prevObserver
  localeSession.redraw = prevRedraw
})

it('handles i18n cache overflow, loading DOMContentLoaded, fetch failure and headless globals', async () => {
  const prevObserver = localeSession.observer
  const prevRedraw = localeSession.redraw

  prevObserver?.disconnect()
  localeSession.observer = null
  localeSession.pendingStart = false

  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 404 })),
  )

  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

  Object.defineProperty(document, 'readyState', {
    value: 'loading',
    configurable: true,
  })
  vi.resetModules()

  const loadingI18n = await import('../../web/i18n.mjs')

  expect(errorSpy).toHaveBeenCalled()

  const fakeObserver = { disconnect: vi.fn() }

  localeSession.observer = fakeObserver
  announceDocumentReady()
  localeSession.observer = null
  localeSession.pendingStart = false
  Object.defineProperty(document, 'readyState', {
    value: 'complete',
    configurable: true,
  })

  const overflow = document.createElement('div')

  for (let index = 0; index < 3005; index += 1) {
    const span = document.createElement('span')

    span.textContent = `item-${index}`
    overflow.append(span)
  }

  document.body.append(overflow)
  loadingI18n.setLanguage('fr')
  loadingI18n.setLanguage('fr')

  const savedWindow = globalThis.window
  const savedDocument = globalThis.document

  vi.stubGlobal('window', undefined)
  vi.stubGlobal('document', undefined)
  vi.resetModules()

  const headlessI18n = await import('../../web/i18n.mjs')

  expect(headlessI18n.setLanguage('en')).toBe('en')

  vi.stubGlobal('window', savedWindow)
  vi.stubGlobal('document', savedDocument)
  localeSession.observer?.disconnect()
  localeSession.observer = prevObserver
  localeSession.redraw = prevRedraw
})
