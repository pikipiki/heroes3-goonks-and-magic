import { afterEach, vi } from 'vitest'
import englishAliases from '../../web/i18n-aliases.json'
import frenchCatalogue from '../../web/i18n-dictionary.json'
import { useStyleIterator } from './creature-presentation-fixtures.mjs'

useStyleIterator()

let menuListeners

afterEach(async () => {
  menuListeners?.abort()
  const dialog = document.querySelector('#game-menu')
  if (dialog?.open) dialog.close()
  if (dialog) {
    const { useModalBoundary } = await import('../../web/ui/modal-boundary.mjs')
    useModalBoundary(dialog)?.dispose()
  }
  const { installScreenComponents } =
    await import('../../web/ui/components.mjs')
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
  delete window.goonkGameMenuState
  vi.useRealTimers()
  vi.doUnmock('../../work/vcmi-wasm/lib/html5/opfs-worker.js')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function trackMenuListeners() {
  menuListeners = new AbortController()
  const addListener = window.addEventListener.bind(window)
  const addDocumentListener = document.addEventListener.bind(document)
  vi.spyOn(document, 'addEventListener').mockImplementation(
    (eventName, listener, options) => {
      if (
        eventName !== 'DOMContentLoaded' &&
        (!options?.capture || !options?.passive)
      ) {
        return addDocumentListener(eventName, listener, options)
      }
      addDocumentListener(eventName, listener, {
        ...options,
        signal: menuListeners.signal,
      })
    },
  )
  vi.spyOn(window, 'addEventListener').mockImplementation(
    (eventName, listener, options) => {
      if (
        !eventName.startsWith('goonk-') &&
        !['focus', 'pageshow'].includes(eventName)
      ) {
        return addListener(eventName, listener, options)
      }
      addListener(eventName, listener, {
        ...options,
        signal: menuListeners.signal,
      })
    },
  )
}

export async function mountGameMenu({
  mobile = false,
  waitForMobile = false,
  language = 'en',
  storageList = vi.fn().mockResolvedValue({}),
  engine = {},
  hostedConfig,
  requestedMatch,
  waitForDocument = false,
} = {}) {
  vi.resetModules()
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  vi.stubGlobal('matchMedia', () => ({ matches: mobile }))
  vi.stubGlobal('goonkMobileActive', mobile)
  vi.stubGlobal('goonkHostedAlerts', hostedConfig)
  if (requestedMatch) history.replaceState(null, '', '?match=' + requestedMatch)
  const { localeSession } = await import('../../web/locale-state.mjs')
  localeSession.language = language
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url) =>
      Response.json(
        url.pathname.endsWith('/i18n-dictionary.json')
          ? frenchCatalogue
          : englishAliases,
      ),
    ),
  )
  const command = vi.fn()
  const enable = vi.fn()
  vi.stubGlobal('Module', {
    _vcmiMobileCommand: command,
    _vcmiMobileEnable: enable,
    ...engine,
  })
  vi.doMock('../../work/vcmi-wasm/lib/html5/opfs-worker.js', () => ({
    opfsList: storageList,
  }))
  const mountMobile = () => {
    document.body.innerHTML =
      '<main id="mobile-app"><header><span class="mobile-brand">Heroes Goonk</span></header><section id="mobile-viewport"></section></main>'
    window.dispatchEvent(new Event('goonk-mobile-mounted'))
  }
  if (mobile && !waitForMobile) mountMobile()
  trackMenuListeners()
  const documentState = waitForDocument
    ? vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    : null
  await import('../../web/game-menu.mjs')
  documentState?.mockRestore()
  const emit = (eventName, detail) =>
    window.dispatchEvent(new CustomEvent(eventName, { detail }))
  return {
    mountMobile,
    command,
    enable,
    emit,
    sendState: (detail) => emit('goonk-state', detail),
    toggle: () => document.querySelector('#game-menu-toggle'),
    dialog: () => document.querySelector('#game-menu'),
    action: (name) =>
      document.querySelector(`#game-menu [data-menu="${name}"]`),
  }
}
