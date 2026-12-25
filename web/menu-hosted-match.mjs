import { mountHostedTurnNotifications } from './hosted-turn-notifications.mjs'
import { getLanguage } from './locale-state.mjs'
import { handlesOwnPress } from './menu-press.mjs'
import { elementOf } from './press-target.mjs'
import { required } from './required-value.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'
function activateOnClick(host, activate) {
  function press(event) {
    const button = elementOf(event.target)?.closest('button')
    if (!button || handlesOwnPress(button)) {
      return
    }
    event.preventDefault()
    event.stopImmediatePropagation()
    activate(button)
  }
  host.addEventListener('click', press, { capture: true })
}
export function createHostedMatchPage(onJoining) {
  let matches
  let requested = null
  function request(matchCode) {
    requested = matchCode
  }
  function back() {
    return matches?.back() ?? false
  }
  function dispose() {
    matches?.dispose()
    matches = undefined
  }
  function open(host) {
    const mounted = mountHostedTurnNotifications(
      host,
      required(window.goonkHostedAlerts, 'hosted alerts'),
      getLanguage,
      onJoining,
      requested,
    )
    if (mounted) {
      matches = mounted
      activateOnClick(host, mounted.activate)
    }
  }
  function mount(host) {
    let shown = host
    function openWhenShown() {
      if (shown) {
        open(shown)
      }
    }
    function unmount() {
      shown = null
      dispose()
      queueMicrotask(() => disposeMaterialRoot(host))
    }
    queueMicrotask(openWhenShown)
    return unmount
  }
  return { request, mount, back, dispose }
}
