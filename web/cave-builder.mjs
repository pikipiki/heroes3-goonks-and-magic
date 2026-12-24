import { materials } from './cave-builder-offers.mjs'
import { chosenAction, createBuilderPage } from './cave-builder-page.mjs'
import { closestTarget } from './closest-target.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
const builderAction = 103
const answerLimit = 5000
const firstExtension = 44
const defaultResources = [...materials, 'Or']
const untouched = { choice: null, pending: false, timedOut: false }
function contextOf(state) {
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
export function createCaveBuilder({ root, command }) {
  const scene = root.querySelector('.mobile-play') || root
  const host = document.createElement('div')
  const page = createBuilderPage(host, press)
  const answer = createTimer(answerLimit, () =>
    advance({ ...untouched, timedOut: true }),
  )
  let progress = untouched
  let context = null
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
  function advance(next) {
    progress = next
    patch()
  }
  function press(event) {
    const button = closestTarget(event, 'button')
    if (!button || button.disabled) return
    if (button.hasAttribute('data-builder-close')) {
      open = false
      advance({ ...progress, choice: null })
      host.querySelector('[data-builder-open]')?.focus()
    } else if (progress.pending) return
    else if (button.dataset['builderOp'] !== undefined)
      advance({ ...untouched, choice: chosenAction(button) })
    else if (button.hasAttribute('data-builder-confirm') && progress.choice)
      confirm(progress.choice)
  }
  function confirm({ operation, selection, option }) {
    const { hero, town, canAct } = required(context, 'cave builder').data
    if (!canAct) return
    answer.start()
    advance({ ...progress, pending: true })
    command(builderAction, hero, town, operation, selection, option)
  }
  host.addEventListener('click', (event) => {
    if (!closestTarget(event, '[data-builder-open]')) return
    open = true
    advance({ ...progress, timedOut: false })
    page.focusClose()
  })
  return {
    update(state) {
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
