import { readBuilderTown } from './engine/state-check.mjs'
import { townOrders } from './engine/town-orders.mjs'
import { materials } from './cave-builder-offers.mjs'
import { chosenAction, createBuilderPage } from './cave-builder-page.mjs'
import {
  EMPTY_BUILDER_PROGRESS,
  advanceBuilderProgress,
} from './cave-builder-session.mjs'
import { closestTarget } from './closest-target.mjs'
import { createTimer } from './timed-wait.mjs'
import type { BuilderContext } from './cave-builder-offers.mjs'
import type { Choice } from './cave-builder-page.mjs'
import type {
  BuilderProgress,
  BuilderProgressEvent,
} from './cave-builder-session.types.mjs'

interface TownState {
  readonly mode?: string
  readonly resourceTypes?: unknown
  readonly buildings?: unknown
  readonly caveBuilder?: unknown
}

interface BuilderOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
}

const answerLimit = 5000
const firstExtension = 44
const defaultResources = [...materials, 'Or']

function contextOf(state: TownState): BuilderContext | null {
  const hasSnapshot =
    state.caveBuilder !== null && state.caveBuilder !== undefined

  if (state.mode !== 'town' || !hasSnapshot) {
    return null
  }

  const frame = readBuilderTown(state)

  if (!frame?.caveBuilder?.available) {
    return null
  }

  const { caveBuilder: builder, buildings, resourceTypes } = frame
  const extensions = (buildings ?? []).filter(
    (building) => building.built && building.id >= firstExtension,
  )
  const resourceNames =
    resourceTypes?.map(({ name }) => name) ?? defaultResources
  const extensionIds = extensions.map(({ id: buildingId }) => buildingId)
  const revision = JSON.stringify([state.caveBuilder, extensionIds])

  return { data: builder, revision, extensions, resourceNames }
}

function confirmationTarget(
  snapshot: TownState,
): { readonly hero: number; readonly town: number } | null {
  const builder = readBuilderTown(snapshot)?.caveBuilder

  if (!builder?.canAct) {
    return null
  }

  const { hero, town } = builder

  if (hero === undefined || town === undefined) {
    return null
  }

  return { hero, town }
}

function createBuilderMount(root: HTMLElement): {
  readonly scene: Element
  readonly host: HTMLDivElement
} {
  const scene = root.querySelector('.mobile-play') ?? root
  const host = document.createElement('div')
  host.className = 'cave-builder'

  return { scene, host }
}

export function createCaveBuilder({ root, command }: BuilderOptions) {
  const { host, scene } = createBuilderMount(root)
  const page = createBuilderPage(host, press)
  const answer = createTimer(answerLimit, () => advance({ kind: 'timeout' }))
  let progress: BuilderProgress<Choice> = EMPTY_BUILDER_PROGRESS
  let context: BuilderContext | null = null
  let latest: TownState = {}
  let open = false

  function reset(): void {
    progress = advanceBuilderProgress(progress, { kind: 'reset' })
    answer.stop()
  }

  function patch() {
    if (!context) {
      host.remove()

      return
    }

    const mount = open ? root : scene
    if (host.parentElement !== mount) mount.append(host)

    host.classList.toggle('is-open', open)
    if (!open) {
      page.showLauncher()

      return
    }

    if (page.show(context)) reset()

    page.paint(progress, context.data)
  }

  function advance(event: BuilderProgressEvent<Choice>): void {
    progress = advanceBuilderProgress(progress, event)
    patch()
  }

  function press(event: Event): void {
    const button = closestTarget<HTMLButtonElement>(event, 'button')

    if (!button || button.disabled) {
      return
    }

    if (button.hasAttribute('data-builder-close')) {
      open = false
      advance({ kind: 'close' })
      host.querySelector<HTMLElement>('[data-builder-open]')?.focus()
    } else if (!progress.pending) {
      if (button.dataset['builderOp'] !== undefined) {
        const choice = chosenAction(button)
        advance({ kind: 'choose', choice })
      } else if (
        button.hasAttribute('data-builder-confirm') &&
        progress.choice
      ) {
        confirm(progress.choice)
      }
    }
  }

  function confirm(choice: Choice): void {
    const target = confirmationTarget(latest)

    if (!target) {
      return
    }

    answer.start()
    advance({ kind: 'confirm' })
    townOrders.useCaveBuilder(command, target.hero, target.town, choice)
  }

  host.addEventListener('click', (event) => {
    if (!closestTarget(event, '[data-builder-open]')) return

    open = true
    advance({ kind: 'open' })
    page.focusClose()
  })

  return {
    update(state: TownState) {
      latest = state
      context = contextOf(state)
      if (!context) {
        open = false
        reset()
        page.forget()
      }

      patch()
    },
  }
}
