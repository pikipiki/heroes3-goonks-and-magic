import { createBlacksmith } from './blacksmith.mjs'
import { createThievesGuild } from './thieves-guild-view.mjs'
import type { SendOrder } from './engine/order-codes.mjs'

export interface TownServicesOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
}

interface TownServiceFrame {
  readonly mode?: string
  readonly dialogKind?: string
  readonly blacksmith?: unknown
  readonly thievesGuild?: unknown
}

export interface TownServices {
  readonly update: (frame: TownServiceFrame) => void
  readonly paint: (source: HTMLCanvasElement) => boolean
}

const DIALOG_MODE = 'dialog'
const BLACKSMITH_KIND = 'blacksmith'
const GUILD_KIND = 'thieves-guild'

export function createTownServices(options: TownServicesOptions): TownServices {
  const blacksmith = createBlacksmith(options)
  const thievesGuild = createThievesGuild(options)

  function update(frame: TownServiceFrame): void {
    const kind = frame.mode === DIALOG_MODE ? frame.dialogKind : ''
    const forging = kind === BLACKSMITH_KIND

    options.root.toggleAttribute(
      'data-town-service',
      forging || kind === GUILD_KIND,
    )

    if (forging) {
      thievesGuild.update(frame)
      blacksmith.update(frame)
    } else {
      blacksmith.update(frame)
      thievesGuild.update(frame)
    }
  }

  function paint(source: HTMLCanvasElement): boolean {
    return thievesGuild.paint() || blacksmith.paint(source)
  }

  return { update, paint }
}
