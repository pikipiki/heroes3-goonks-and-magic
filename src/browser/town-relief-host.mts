import { required } from './required-value.mjs'
import type { ReliefQuality } from './relief/contracts/relief.types.mjs'
import type { CastleTown, TownReading } from './relief/contracts/town.types.mjs'
import type {
  TownReliefHost,
  TownReliefHostOptions,
} from './town-relief.types.mjs'

export function createTownReliefHost({
  root,
  load,
  onFailure,
}: TownReliefHostOptions): TownReliefHost {
  const host = document.createElement('div')
  let town: CastleTown | undefined
  let isShown = false
  let isOpen = false
  let visit = 0

  host.className = 'town-relief'

  function close(): void {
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

  function leave(): void {
    close()
    onFailure()
  }

  function show(shown: boolean): void {
    isShown = shown
    root.dataset.townView = shown ? 'relief' : 'flat'
  }

  async function open(
    quality: ReliefQuality,
    read: () => TownReading,
  ): Promise<void> {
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

  function resize(width: number, height: number): void {
    host.style.width = `${width}px`
    host.style.height = `${height}px`
  }

  function hasOpened(): boolean {
    return isOpen
  }

  function shownTown(): CastleTown | undefined {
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
