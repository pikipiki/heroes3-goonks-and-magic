import { townOrders } from './engine/town-orders.mjs'
import {
  materials,
  type BuilderContext,
  type BuilderData,
  type NativeBuilding,
} from './cave-builder-offers.mjs'
import {
  chosenAction,
  createBuilderPage,
  type Choice,
  type Progress,
} from './cave-builder-page.mjs'
import { closestTarget } from './closest-target.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'

interface TownState {
  readonly mode?: string
  readonly resourceTypes?: readonly { readonly name: string }[]
  readonly buildings?: readonly NativeBuilding[]
  readonly caveBuilder?: BuilderData | null
}

interface BuilderOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
}

const answerLimit = 5000
const firstExtension = 44
const defaultResources = [...materials, 'Or']
const untouched: Progress = { choice: null, pending: false, timedOut: false }

function contextOf(state: TownState): BuilderContext | null {
  const { mode, buildings, caveBuilder, resourceTypes } = state
  if (mode !== 'town' || !caveBuilder?.available) return null

  return {
    data: caveBuilder,
    extensions: (buildings || []).filter(
      (item) => item.built && item.id >= firstExtension,
    ),
    resourceNames: resourceTypes?.map(({ name }) => name) || defaultResources,
  }
}

export function createCaveBuilder({ root, command }: BuilderOptions) {
  const scene = root.querySelector('.mobile-play') || root
  const host = document.createElement('div')
  const page = createBuilderPage(host, press)
  const answer = createTimer(answerLimit, () =>
    advance({ ...untouched, timedOut: true }),
  )
  let progress = untouched
  let context: BuilderContext | null = null
  let open = false
  host.className = 'cave-builder'

  function reset() {
    progress = untouched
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

  function advance(next: Progress) {
    progress = next
    patch()
  }

  function press(event: Event) {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    if (button.hasAttribute('data-builder-close')) {
      open = false
      advance({ ...progress, choice: null })
      host.querySelector<HTMLElement>('[data-builder-open]')?.focus()
    } else if (progress.pending) return
    else if (button.dataset['builderOp'] !== undefined)
      advance({ ...untouched, choice: chosenAction(button) })
    else if (button.hasAttribute('data-builder-confirm') && progress.choice)
      confirm(progress.choice)
  }

  function confirm(choice: Choice) {
    const { hero, town, canAct } = required(context, 'cave builder').data
    if (!canAct) return

    answer.start()
    advance({ ...progress, pending: true })
    townOrders.useCaveBuilder(command, hero, town, choice)
  }

  host.addEventListener('click', (event) => {
    if (!closestTarget(event, '[data-builder-open]')) return

    open = true
    advance({ ...progress, timedOut: false })
    page.focusClose()
  })

  return {
    update(state: TownState) {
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
