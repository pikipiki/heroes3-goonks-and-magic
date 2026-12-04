import { vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'

let townMenuModule
let originalDecode

export async function loadTownBuildingMenuModule() {
  if (!townMenuModule) {
    originalDecode = HTMLImageElement.prototype.decode
    if (!originalDecode) {
      HTMLImageElement.prototype.decode = () => Promise.resolve()
    }
    townMenuModule = await import('../../web/town-building-menu.mjs')
  }
  return townMenuModule
}

export function restoreImageDecode() {
  if (originalDecode === undefined) {
    delete HTMLImageElement.prototype.decode
  } else {
    HTMLImageElement.prototype.decode = originalDecode
  }
}

export class ControllableImage {
  static mode = 'onload'
  static instances = []

  constructor() {
    this.complete = false
    this.naturalWidth = 0
    this._src = ''
    ControllableImage.instances.push(this)
  }

  get src() {
    return this._src
  }

  decode() {
    return Promise.resolve()
  }

  set src(value) {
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
  static callbacks = []

  constructor(callback) {
    this.callback = callback
    MockResizeObserver.callbacks.push(callback)
  }

  observe() {}

  disconnect() {}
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

const defaultBuildings = [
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

export function sampleTownState(overrides = {}) {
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
} = {}) {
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
  const backButton = document.createElement('button')
  const body = document.createElement('div')
  sheet.append(closeButton, backButton, body)
  app.append(sheet)
  document.body.append(app)

  const openSheet = vi.fn()
  const closeSheet = vi.fn()
  const command = vi.fn()
  const notify = vi.fn()
  const menu = createTownBuildingMenu({
    body,
    getState: () => state,
    asset,
    backButton,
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
    backButton,
    body,
    menu,
    openSheet,
    closeSheet,
    command,
    notify,
    setState(next) {
      state = next
    },
  }
}
