import { vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'

import type { TownBuildingMenuOptions } from '../../src/browser/town-building-session.mts'
import type {
  ConstructionBuilding,
  ConstructionState,
} from '../../src/browser/town-building-model.mts'
import type {
  TownFixture,
  TownFixtureOptions,
  TownFixtureState,
  TownMenuModule,
  TownWithoutBuildings,
} from './town-building-menu-fixtures.types.mts'

declare const HTMLImageElement: {
  readonly prototype: Partial<Pick<HTMLImageElement, 'decode'>>
}

let townMenuModule: TownMenuModule | undefined
let originalDecode: HTMLImageElement['decode'] | undefined

export async function loadTownBuildingMenuModule(): Promise<TownMenuModule> {
  if (!townMenuModule) {
    originalDecode = HTMLImageElement.prototype.decode
    if (!originalDecode) {
      HTMLImageElement.prototype.decode = () => Promise.resolve()
    }
    townMenuModule = await import('../../web/town-building-menu.mjs')
  }
  return townMenuModule
}

export function restoreImageDecode(): void {
  if (originalDecode === undefined) {
    delete HTMLImageElement.prototype.decode
  } else {
    HTMLImageElement.prototype.decode = originalDecode
  }
}

export class ControllableImage {
  static mode = 'onload'
  static instances: ControllableImage[] = []
  declare complete: boolean
  declare naturalWidth: number
  declare _src: string
  declare onload?: () => void
  declare onerror?: () => void

  constructor() {
    this.complete = false
    this.naturalWidth = 0
    this._src = ''
    ControllableImage.instances.push(this)
  }

  get src(): string {
    return this._src
  }

  decode(): Promise<void> {
    return Promise.resolve()
  }

  set src(value: string) {
    this._src = value
    if (ControllableImage.mode === 'complete') {
      this.complete = true
      this.naturalWidth = 64
      return
    }
    if (ControllableImage.mode === 'onload') {
      queueMicrotask(() => {
        this.complete = true
        this.naturalWidth = 64
        this.onload?.()
      })
    } else if (ControllableImage.mode === 'onerror') {
      queueMicrotask(() => {
        this.complete = true
        this.naturalWidth = 0
        this.onerror?.()
      })
    }
  }
}

export class MockResizeObserver {
  static callbacks: (() => void)[] = []
  declare callback: () => void

  constructor(callback: () => void) {
    this.callback = callback
    MockResizeObserver.callbacks.push(callback)
  }

  observe(): void {}

  disconnect(): void {}
}

const defaultResourceTypes = [
  { key: 'wood', name: 'Bois' },
  { key: 'mercury', name: 'Mercure' },
  { key: 'ore', name: 'Minerai' },
  { key: 'sulfur', name: 'Soufre' },
  { key: 'crystal', name: 'Cristal' },
  { key: 'gems', name: 'Gemmes' },
  { key: 'gold', name: 'Or' },
]

const defaultBuildings: readonly ConstructionBuilding[] = [
  {
    id: 1,
    key: 'core:mageGuild1',
    name: 'Guilde des mages 1',
    description: 'Apprend des sorts de niveau 1.',
    built: false,
    allowed: true,
    state: 0,
    cost: [5, 0, 5, 0, 0, 0, 2000],
  },
  {
    id: 2,
    key: 'core:citadel',
    name: 'Citadelle',
    description: 'Renforce les murs.',
    built: false,
    allowed: false,
    state: 8,
    missingPrerequisites: [10],
    cost: [0, 0, 5, 0, 0, 0, 2500],
  },
  {
    id: 3,
    key: 'core:castle',
    name: 'Château',
    description: 'Doubles les créatures.',
    built: false,
    allowed: false,
    state: 9,
    missingPrerequisites: [10, 2],
    cost: [10, 0, 10, 0, 0, 0, 5000],
  },
  {
    id: 4,
    key: 'core:townHall',
    name: 'Mairie',
    description: 'Produit 1000 or.',
    built: true,
    allowed: false,
    state: 2,
    cost: [0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 5,
    key: 'core:townHall',
    name: 'Mairie',
    description: 'Produit 1000 or.',
    built: true,
    allowed: false,
    state: 2,
    cost: [0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 6,
    key: 'core:townHall',
    name: 'Mairie',
    description: 'Variante améliorée.',
    built: true,
    allowed: false,
    state: 2,
    cost: [0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 7,
    key: 'core:dwellingLvl1',
    name: 'Caserne',
    description: 'Recrute des piquiers.',
    built: false,
    allowed: false,
    state: 5,
    unlocksCreature: { id: 1, key: 'core:pikeman', name: 'Piquier' },
    cost: [0, 0, 0, 0, 0, 0, 500],
  },
  {
    id: 8,
    key: 'core:grail',
    name: 'Colosse',
    description: 'Bâtiment du Graal.',
    built: false,
    allowed: true,
    needsGrail: true,
    state: 0,
    cost: [0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 9,
    key: 'core:specialShrine',
    name: 'specialShrine',
    description: '',
    built: false,
    allowed: false,
    state: 6,
    baseId: 4,
    cost: [0, 0, 0, 0, 0, 0, 1000],
  },
  {
    id: 10,
    key: 'core:fort',
    name: 'Fort',
    description: 'Base des défenses.',
    built: false,
    allowed: true,
    state: 0,
    cost: [20, 0, 20, 0, 0, 0, 5000],
  },
  {
    id: 11,
    key: '',
    name: '',
    description: 'Sans nom mais décrit.',
    built: false,
    allowed: false,
    state: 4,
    cost: [],
  },
]

export function sampleTownState(
  overrides: TownWithoutBuildings,
): ConstructionState
export function sampleTownState(
  overrides?: Partial<TownFixtureState>,
): TownFixtureState
export function sampleTownState(
  overrides: Partial<TownFixtureState> | TownWithoutBuildings = {},
): ConstructionState {
  return {
    mode: 'town',
    turn: true,
    townName: 'Steadwick',
    townFaction: 'core:castle',
    armyTownId: 7,
    resourceTypes: defaultResourceTypes,
    buildings: defaultBuildings.map((item) => ({ ...item })),
    ...overrides,
  }
}

export async function mountTownMenu({
  initialState = sampleTownState(),
  language = 'fr',
  width = 800,
  height = 500,
  canOpen = () => true,
  asset = (path) => (path ? `/assets/${path}` : ''),
}: TownFixtureOptions = {}): Promise<TownFixture> {
  const { createTownBuildingMenu } = await loadTownBuildingMenuModule()
  localeSession.language = language
  let state = initialState
  const app = document.createElement('div')
  app.id = 'mobile-app'
  app.dataset.sheet = 'build'
  Object.defineProperty(app, 'clientWidth', {
    configurable: true,
    get: () => width,
  })
  Object.defineProperty(app, 'clientHeight', {
    configurable: true,
    get: () => height,
  })
  const sheet = document.createElement('section')
  sheet.className = 'mobile-sheet'
  const closeButton = document.createElement('button')
  closeButton.dataset.ui = 'close-sheet'
  const body = document.createElement('div')
  sheet.append(closeButton, body)
  app.append(sheet)
  document.body.append(app)

  const openSheet = vi.fn<TownBuildingMenuOptions['openSheet']>()
  const closeSheet = vi.fn<TownBuildingMenuOptions['closeSheet']>()
  const command = vi.fn<TownBuildingMenuOptions['command']>()
  const notify = vi.fn<TownBuildingMenuOptions['notify']>()
  const menu = createTownBuildingMenu({
    body,
    getState: () => state,
    asset,
    canOpen,
    openSheet,
    closeSheet,
    command,
    notify,
  })
  return {
    app,
    sheet,
    closeButton,
    body,
    menu,
    openSheet,
    closeSheet,
    command,
    notify,
    setState(next: TownFixtureState): void {
      state = next
    },
  }
}
