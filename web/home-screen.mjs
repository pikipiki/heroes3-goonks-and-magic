import { createStateStore } from './engine/state-store.mjs'
import { restartLaunchURL } from './menu-launch.mjs'
import {
  disposeMaterialRoot,
  showHome,
  showLaunchStatus,
} from './ui/mui-runtime.mjs'
const HOME_KIND = 'menu'
const CONNECTING_MODE = 'connecting'
const HOSTED_MATCH_EVENT = 'goonk-open-hosted-match'
function readOnlineChoices() {
  return {
    device: Boolean(window.goonkOnlineConfigured),
    hosted: Boolean(window.goonkHostedAlerts),
  }
}
function openHostedMatch() {
  window.dispatchEvent(new Event(HOSTED_MATCH_EVENT))
}
function restart(action) {
  location.assign(restartLaunchURL(location.href, action))
}
function openStatus(play) {
  const status = document.createElement('section')
  status.className = 'menu-launch-status'
  status.setAttribute('role', 'status')
  play.append(status)
  return status
}
export function createHomeScreen({ menu, play, send }) {
  const state = createStateStore({
    connecting: false,
    launch: null,
    online: readOnlineChoices(),
  })
  const services = { state, send, actions: { openHostedMatch, restart } }
  let status = null
  function update(mode) {
    state.publish({
      ...state.read(),
      connecting: mode === CONNECTING_MODE,
      online: readOnlineChoices(),
    })
    if (menu.dataset['kind'] === HOME_KIND) {
      return
    }
    menu.dataset['kind'] = HOME_KIND
    showHome(menu, services)
  }
  function closeStatus() {
    if (status) {
      disposeMaterialRoot(status, false)
      status.remove()
      status = null
    }
  }
  function showLaunch(launch) {
    state.publish({ ...state.read(), launch })
    if (!launch) {
      closeStatus()
    } else if (!status) {
      status = openStatus(play)
      showLaunchStatus(status, services)
    }
  }
  return { update, showLaunch }
}
