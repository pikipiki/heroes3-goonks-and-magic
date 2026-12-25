import type { HeroSession, TroopUnit } from './hero-sheet-data.mjs'
import type { PanelMount } from './ui/material-components.mjs'

export type TroopPortraitSource = (unit: TroopUnit) => string | undefined

export interface DrawnArmy {
  readonly heroKey: number | string | undefined
  readonly french: boolean
  readonly owned: boolean
}

export interface ArmyViewOptions {
  readonly panel: HTMLElement
  readonly mount: PanelMount
  readonly session: HeroSession
  readonly portraitSource: TroopPortraitSource
}
