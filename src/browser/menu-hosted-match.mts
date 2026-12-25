import { mountHostedTurnNotifications } from './hosted-turn-notifications.mjs'
import { getLanguage } from './locale-state.mjs'
import { handlesOwnPress } from './menu-press.mjs'
import { elementOf } from './press-target.mjs'
import { required } from './required-value.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'

type HostedMatches = NonNullable<
  ReturnType<typeof mountHostedTurnNotifications>
>

export interface HostedMatchPage {
  readonly request: (matchCode: string | null) => void
  readonly mount: (host: HTMLElement | null) => () => void
  readonly back: () => boolean
  readonly dispose: () => void
}

function activateOnClick(
  host: HTMLElement,
  activate: (button: HTMLButtonElement) => unknown,
): void {
  function press(event: MouseEvent): void {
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

export function createHostedMatchPage(onJoining: () => void): HostedMatchPage {
  let matches: HostedMatches | undefined
  let requested: string | null = null

  function request(matchCode: string | null): void {
    requested = matchCode
  }

  function back(): boolean {
    return matches?.back() ?? false
  }

  function dispose(): void {
    matches?.dispose()
    matches = undefined
  }

  function open(host: HTMLElement): void {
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

  function mount(host: HTMLElement | null): () => void {
    let shown = host

    function openWhenShown(): void {
      if (shown) {
        open(shown)
      }
    }

    function unmount(): void {
      shown = null
      dispose()
      queueMicrotask(() => disposeMaterialRoot(host))
    }

    queueMicrotask(openWhenShown)

    return unmount
  }

  return { request, mount, back, dispose }
}
