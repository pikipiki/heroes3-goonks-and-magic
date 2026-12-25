import { createStateStore } from './engine/state-store.mjs'
import { restartLaunchURL } from './menu-launch.mjs'
import {
  disposeMaterialRoot,
  showHome,
  showLaunchStatus,
} from './ui/mui-runtime.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.mjs'
import type { LaunchAction, PendingLaunch } from './menu-launch.mjs'

export interface OnlineChoices {
  readonly device: boolean
  readonly hosted: boolean
}

export interface HomeState {
  readonly connecting: boolean
  readonly launch: PendingLaunch | null
  readonly online: OnlineChoices
}

export interface HomeActions {
  readonly openHostedMatch: () => void
  readonly restart: (action: LaunchAction) => void
}

export interface HomeServices {
  readonly state: StateSource<HomeState>
  readonly send: SendOrder
  readonly actions: HomeActions
}

export interface HomeScreenOptions {
  readonly menu: HTMLElement
  readonly play: Element
  readonly send: SendOrder
}

export interface HomeScreen {
  readonly update: (mode: string) => void
  readonly showLaunch: (launch: PendingLaunch | null) => void
}

const HOME_KIND = 'menu'
const CONNECTING_MODE = 'connecting'
const HOSTED_MATCH_EVENT = 'goonk-open-hosted-match'

function readOnlineChoices(): OnlineChoices {
  return {
    device: Boolean(window.goonkOnlineConfigured),
    hosted: Boolean(window.goonkHostedAlerts),
  }
}

function openHostedMatch(): void {
  window.dispatchEvent(new Event(HOSTED_MATCH_EVENT))
}

function restart(action: LaunchAction): void {
  location.assign(restartLaunchURL(location.href, action))
}

function openStatus(play: Element): HTMLElement {
  const status = document.createElement('section')
  status.className = 'menu-launch-status'
  status.setAttribute('role', 'status')
  play.append(status)

  return status
}

export function createHomeScreen({
  menu,
  play,
  send,
}: HomeScreenOptions): HomeScreen {
  const state = createStateStore<HomeState>({
    connecting: false,
    launch: null,
    online: readOnlineChoices(),
  })
  const services = { state, send, actions: { openHostedMatch, restart } }
  let status: HTMLElement | null = null

  function update(mode: string): void {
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

  function closeStatus(): void {
    if (status) {
      disposeMaterialRoot(status, false)
      status.remove()
      status = null
    }
  }

  function showLaunch(launch: PendingLaunch | null): void {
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
