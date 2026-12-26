import { watchState } from './engine/engine-state.mjs'
import { formatBytes } from './loading.mjs'
import { getLanguage } from './locale-state.mjs'
import { createTimer } from './timed-wait.mjs'
import { createUIElement } from './ui/material-components.mjs'
import {
  readMessage,
  showTemporaryBootFailure,
  showTemporaryBootStage,
  updateScreen,
} from './ui/mui-runtime.mjs'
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
function initialStage() {
  const language = getLanguage()
  const stepLabel = readMessage('temporaryBoot.engineStep', language)
  const title = readMessage('temporaryBoot.engineTitle', language)
  const note = readMessage('temporaryBoot.note', language)
  return { stepLabel, title, detail: '', note }
}
function createStage(status) {
  const subscribers = new Set()
  let snapshot = initialStage()
  function getSnapshot() {
    return snapshot
  }
  function subscribe(notify) {
    subscribers.add(notify)
    return () => subscribers.delete(notify)
  }
  function replace(next) {
    updateScreen(() => {
      snapshot = next
      for (const notify of subscribers) {
        notify()
      }
    })
  }
  function isDeterminate() {
    return snapshot.progressValue !== undefined
  }
  function showData() {
    const language = getLanguage()
    const stepLabel = readMessage('temporaryBoot.dataStep', language)
    const title = readMessage('temporaryBoot.dataTitle', language)
    replace({ ...snapshot, stepLabel, title, detail: '', progressValue: 0 })
  }
  function rename(title) {
    replace({ ...snapshot, title })
  }
  function describe(detail) {
    replace({ ...snapshot, detail })
  }
  function paint(progressValue, loaded) {
    if (!isDeterminate()) {
      return
    }
    const detail = downloadedText(progressValue, loaded)
    replace({ ...snapshot, detail, progressValue })
  }
  const store = { getSnapshot, subscribe }
  showTemporaryBootStage(status, { store })
  return { isDeterminate, showData, rename, describe, paint }
}
export function createTemporaryBoot(status) {
  status.setAttribute('data-temporary-boot', '')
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
      if (!failed) {
        stage.showData()
      }
      paint()
      return twoFrames()
    },
    plan(bytes) {
      if (bytes > 0) expected = bytes
      paint()
    },
    launching() {
      if (!stage.isDeterminate()) return Promise.resolve()
      stage.rename(readMessage('temporaryBoot.starting', getLanguage()))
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
  watchdog.start()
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
