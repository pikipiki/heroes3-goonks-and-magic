import { watchState } from './engine/engine-state.mjs'
import { formatBytes } from './loading.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
import {
  createUIElement,
  escapeUI,
  renderMarkup,
} from './ui/material-components.mjs'
import { readMessage, showTemporaryBootFailure } from './ui/mui-runtime.mjs'
export const TEMPORARY_STARTUP_BYTES = 405 * 1024 * 1024
const engineLimit = 180000
const readyDuration = 6000
const monitorPeriod = 500
const menuModes = ['menu', 'lobby']
export const temporaryProgress = (bytes, expected = TEMPORARY_STARTUP_BYTES) =>
  Math.min(99, Math.floor((bytes / expected) * 100))
const nextFrame = (callback) => requestAnimationFrame(callback)
const twoFrames = () =>
  new Promise((resolve) => {
    nextFrame(() => nextFrame(resolve))
  })
const engineProgressText = () => {
  const download = globalThis.goonkEngineProgress
  return download
    ? `${formatBytes(download.loaded)} / ${formatBytes(download.total)} · Engine data`
    : 'Downloading and compiling the engine…'
}
const downloadedText = (percent, loaded) =>
  `${percent} % · ${formatBytes(loaded)} téléchargés`
const stageMarkup = (step, label, determinate) =>
  `<small class="temporary-boot-step">Étape ${step} sur 2</small><p>${escapeUI(label)}</p><progress aria-label="${escapeUI(label)}" ${determinate ? 'max="100" value="0"' : ''}></progress><p class="temporary-boot-detail" aria-live="polite"></p><small>Ce premier chargement peut prendre un moment.</small>`
function announceReady() {
  const notice = createUIElement('div')
  const dismissal = createTimer(readyDuration, dismiss)
  function dismiss() {
    dismissal.stop()
    stopFollowing()
    notice.remove()
  }
  function followGame(state) {
    if (state?.mode && !menuModes.includes(state.mode)) dismiss()
  }
  notice.className = 'temporary-boot-ready'
  notice.setAttribute('role', 'status')
  notice.textContent = '✓ Jeu chargé — prêt à jouer'
  document.body.append(notice)
  dismissal.start()
  const stopFollowing = watchState(followGame)
}
function retryStartup() {
  location.reload()
}
function showFailure(status, error) {
  console.error('Temporary game startup failed', error)
  const language = getLanguage()
  const message = readMessage('temporaryBoot.failure', language)
  const retryLabel = readMessage('temporaryBoot.retry', language)
  showTemporaryBootFailure(status, {
    message,
    retryLabel,
    onRetry: retryStartup,
  })
}
function createStage(status) {
  const partOf = (selector) =>
    required(status.querySelector(selector), `boot ${selector}`)
  let bar = null
  let detail = null
  return {
    get determinate() {
      return bar !== null
    },
    show(step, label, determinate) {
      renderMarkup(status, stageMarkup(step, label, determinate))
      bar = determinate ? status.querySelector('[role=progressbar]') : null
      detail = partOf('.temporary-boot-detail')
    },
    rename(label) {
      partOf('p').textContent = label
    },
    describe(text) {
      required(detail, 'boot detail').textContent = text
    },
    paint(percent, loaded) {
      if (!bar) return
      bar.value = percent
      required(detail, 'boot detail').textContent = downloadedText(
        percent,
        loaded,
      )
    },
  }
}
export function createTemporaryBoot(status) {
  const stage = createStage(status)
  const watchdog = createTimer(engineLimit, () =>
    api.fail(Error('Engine initialization timed out.')),
  )
  const monitor = setInterval(() => {
    if (stageOne) stage.describe(engineProgressText())
  }, monitorPeriod)
  let failed = false
  let finished = false
  let stageOne = true
  let loaded = 0
  let expected = TEMPORARY_STARTUP_BYTES
  const paint = () => stage.paint(temporaryProgress(loaded, expected), loaded)
  function stopWaiting() {
    clearInterval(monitor)
    watchdog.stop()
  }
  const api = {
    start() {
      stageOne = false
      watchdog.stop()
      if (!failed)
        stage.show(2, 'Chargement des données du jeu en mode temporaire…', true)
      paint()
      return twoFrames()
    },
    plan(bytes) {
      if (bytes > 0) expected = bytes
      paint()
    },
    launching() {
      if (!stage.determinate) return Promise.resolve()
      stage.rename('Démarrage du jeu…')
      paint()
      return twoFrames()
    },
    progress(bytes) {
      if (finished) return
      loaded += bytes
      paint()
    },
    ready() {
      if (finished) return
      finished = true
      stopWaiting()
      stage.paint(100, loaded)
      announceReady()
    },
    fail(error) {
      if (failed || !document.body.hasAttribute('data-goonk-boot')) return
      failed = true
      stopWaiting()
      showFailure(status, error)
    },
  }
  status.setAttribute('data-temporary-boot', '')
  watchdog.start()
  stage.show(1, 'Chargement du moteur en mode temporaire…', false)
  if (globalThis.goonkEngineStartupError)
    queueMicrotask(() => api.fail(globalThis.goonkEngineStartupError))
  return api
}
const isVisible = (state) =>
  Boolean(state?.mode && state.rect && state.rect.w > 0 && state.rect.h > 0)
export function createBootHandoff({ finish, schedule = nextFrame }) {
  let queued = false
  let done = false
  return {
    receive(state) {
      if (queued || done || !isVisible(state)) return
      queued = true
      schedule(() =>
        schedule(() => {
          done = true
          finish()
        }),
      )
    },
    get done() {
      return done
    },
  }
}
if (
  typeof window !== 'undefined' &&
  document.body?.hasAttribute('data-goonk-boot')
) {
  const handoff = createBootHandoff({
    finish: () => {
      document.body.removeAttribute('data-goonk-boot')
      document.querySelector('#spinner')?.remove()
      stopWatching()
      window.goonkTemporaryBoot?.ready()
    },
  })
  const stopWatching = watchState((state) => handoff.receive(state))
}
