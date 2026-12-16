import { createHillFort } from './hill-fort.mjs'

const snapshotAction = 0

export function createHillFortBridge({ root, getState }) {
  const view = createHillFort({
    root,
    command(action, mask, hash, token) {
      awaitingCommand = action
      if (snapshot) snapshot = { ...snapshot, operation: undefined }
      window.Module?._vcmiMobileHillFort?.(action, mask, hash, token)
    },
  })
  const navigation = root.querySelector('.mobile-nav')
  let windowToken
  let snapshot
  let awaitingCommand
  let lastRequest = -Infinity
  let navigationWasInert

  function clear() {
    if (navigationWasInert !== undefined) navigation.inert = navigationWasInert
    navigationWasInert = undefined
    windowToken = undefined
    snapshot = undefined
    awaitingCommand = undefined
    lastRequest = -Infinity
    view.update({})
  }

  window.addEventListener('goonk-hill-fort', (event) => {
    const data = event.detail
    if (data.windowToken !== windowToken) return
    if (awaitingCommand !== undefined && data.action !== awaitingCommand) return
    awaitingCommand = undefined
    snapshot = data
  })

  window.addEventListener('goonk-state', (event) => {
    if (windowToken !== undefined && event.detail.windowToken !== windowToken)
      clear()
  })

  return {
    paint(source) {
      const current = getState()
      const eligible =
        current.mode === 'dialog' &&
        !current.dialogKind &&
        !current.dialogPresentation &&
        Number.isInteger(current.windowToken)
      if (!eligible || !window.Module?._vcmiMobileHillFort) {
        if (windowToken !== undefined) clear()
        return false
      }
      if (current.windowToken !== windowToken) {
        clear()
        windowToken = current.windowToken
      }
      const now = performance.now()
      if (
        awaitingCommand === undefined &&
        (!snapshot || snapshot.quote) &&
        now - lastRequest >= 160
      ) {
        lastRequest = now
        window.Module._vcmiMobileHillFort(snapshotAction, 0, 0, windowToken)
      }
      if (!snapshot?.quote) {
        if (navigationWasInert !== undefined) clear()
        return false
      }
      if (navigationWasInert === undefined) {
        navigationWasInert = navigation.inert
        navigation.inert = true
      }
      view.update({
        ...current,
        hillFort: snapshot.quote,
        hillFortOperation: snapshot.operation,
      })
      return view.paint(source)
    },
  }
}
