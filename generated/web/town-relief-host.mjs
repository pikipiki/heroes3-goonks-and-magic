import { required } from './required-value.mjs'
export function createTownReliefHost({ root, load, onFailure }) {
  const host = document.createElement('div')
  let town
  let isShown = false
  let isOpen = false
  let visit = 0
  host.className = 'town-relief'
  function close() {
    if (isOpen) {
      visit += 1
      isOpen = false
      town?.close()
      town = undefined
      isShown = false
      host.remove()
      delete root.dataset.townView
    }
  }
  function leave() {
    close()
    onFailure()
  }
  function show(shown) {
    isShown = shown
    root.dataset.townView = shown ? 'relief' : 'flat'
  }
  async function open(quality, read) {
    const opened = visit
    isOpen = true
    required(root.querySelector('.mobile-play'), 'game area').append(host)
    try {
      const { openCastleTown } = await load()
      if (opened === visit) {
        const options = { host, quality, read, onShown: show, onLeave: leave }
        town = openCastleTown(options)
      }
    } catch (error) {
      console.error(error)
      leave()
    }
  }
  function resize(width, height) {
    host.style.width = `${width}px`
    host.style.height = `${height}px`
  }
  function hasOpened() {
    return isOpen
  }
  function shownTown() {
    return isShown ? town : undefined
  }
  return {
    open,
    close,
    resize,
    isOpen: hasOpened,
    shownTown,
  }
}
