import type { Mock } from 'vitest'

import type { Language } from '../../src/browser/locale-state.mts'
import type { HallUnit } from '../../src/browser/recruitment-stock.mts'
import type * as townBuildingMenu from '../../src/browser/town-building-menu.mts'
import type {
  ConstructionBuilding,
  ConstructionState,
} from '../../src/browser/town-building-model.mts'
import type { TownBuildingMenuOptions } from '../../src/browser/town-building-session.mts'

export type TownMenuModule = typeof townBuildingMenu

export interface TownFixtureState extends ConstructionState {
  readonly buildings: readonly ConstructionBuilding[]
  readonly armies?: readonly {
    readonly id: number
    readonly slots: readonly HallUnit[]
  }[]
  readonly openTownHall?: boolean
}

export type TownWithoutBuildings = Omit<
  Partial<TownFixtureState>,
  'buildings'
> & {
  readonly buildings: undefined
}

export interface TownFixtureOptions {
  readonly initialState?: TownFixtureState
  readonly language?: Language
  readonly width?: number
  readonly height?: number
  readonly canOpen?: TownBuildingMenuOptions['canOpen']
  readonly asset?: TownBuildingMenuOptions['asset']
}

export interface TownFixture {
  readonly app: HTMLElement
  readonly sheet: HTMLElement
  readonly closeButton: HTMLButtonElement
  readonly body: HTMLElement
  readonly menu: townBuildingMenu.TownBuildingMenu
  readonly openSheet: Mock<TownBuildingMenuOptions['openSheet']>
  readonly closeSheet: Mock<TownBuildingMenuOptions['closeSheet']>
  readonly command: Mock<TownBuildingMenuOptions['command']>
  readonly notify: Mock<TownBuildingMenuOptions['notify']>
  readonly setState: (next: TownFixtureState) => void
}
