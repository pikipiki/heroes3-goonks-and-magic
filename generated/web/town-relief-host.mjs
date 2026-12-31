import { required } from './required-value.mjs'
const LATE_CLASS = 'town-relief--late'
export function createTownReliefHost({ root, load, onFailure }) {
  const host = document.createElement('div')
  let town
  let openFaction
  let isAwake = false
  let isShown = false
  let visit = 0
  host.className = 'town-relief'
  function rest() {
    if (isAwake) {
      isAwake = false
      isShown = false
      town?.rest()
      host.remove()
      delete root.dataset.townView
    }
  }
  function close() {
    rest()
    visit += 1
    openFaction = undefined
    town?.close()
    town = undefined
  }
  function leave() {
    close()
    onFailure()
  }
  function onShown(shown) {
    isShown = shown
    if (isAwake) {
      root.dataset.townView = shown ? 'relief' : 'flat'
    }
  }
  async function open(request) {
    const opened = visit
    try {
      const { openReliefTown } = await load()
      if (opened === visit) {
        town = openReliefTown({ ...request, host, onShown, onLeave: leave })
        if (isAwake) {
          town?.wake()
        }
      }
    } catch (error) {
      console.error(error)
      leave()
    }
  }
  function prepare(request) {
    if (openFaction !== request.faction) {
      close()
      openFaction = request.faction
      void open(request)
    }
    return town?.isReady() ?? false
  }
  function show(width, height) {
    host.style.width = `${width}px`
    host.style.height = `${height}px`
    if (!isAwake) {
      isAwake = true
      host.classList.toggle(LATE_CLASS, town?.isReady() !== true)
      required(root.querySelector('.mobile-play'), 'game area').append(host)
      town?.wake()
    }
  }
  function shownTown() {
    return isShown ? town : undefined
  }
  return { prepare, show, rest, close, shownTown }
}
