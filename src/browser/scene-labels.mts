import { getLanguage, type Language } from './locale-state.mjs'

export interface LabelledState {
  readonly mode: string
  readonly worldView?: boolean
  readonly heroName?: string | undefined
  readonly towns?: readonly unknown[]
}

export interface SceneLabelsOptions {
  readonly center: HTMLButtonElement
  readonly castle: HTMLButtonElement
  readonly overview: HTMLElement
  readonly townZoom: HTMLElement
}

type CenterTarget = 'hero' | 'worldView'
interface Label {
  readonly text: string
  readonly description: string
}

const centerLabels: Record<Language, Record<CenterTarget, Label>> = {
  fr: {
    hero: { text: '◎ Héros', description: 'Recentrer sur le héros' },
    worldView: {
      text: '🗺️ Vue normale',
      description: 'Quitter la vue aérienne et revenir au héros',
    },
  },
  en: {
    hero: { text: '◎ Hero', description: 'Center on hero' },
    worldView: {
      text: '🗺️ Normal view',
      description: 'Exit aerial view and return to hero',
    },
  },
}
const overviewLabels = {
  map: 'Vue d’ensemble de la carte. Flèches pour déplacer la vue.',
  town: 'Town overview',
}
const zoomLabels = { whole: '＋ Zoom in', close: '− Zoom out' }

function labelOverview(overview: HTMLElement, mode: string) {
  if (mode === 'town') overview.setAttribute('aria-label', overviewLabels.town)

  if (mode === 'map') {
    overview.setAttribute('aria-label', overviewLabels.map)
    overview.setAttribute('role', 'group')
    overview.tabIndex = 0

    return
  }

  overview.removeAttribute('role')
  overview.removeAttribute('tabindex')
}

export function createSceneLabels(options: SceneLabelsOptions) {
  const { center, castle, overview, townZoom } = options

  function labelCenter({ mode, worldView }: LabelledState) {
    const isWorldView = mode === 'map' && !!worldView
    const { text, description } =
      centerLabels[getLanguage()][isWorldView ? 'worldView' : 'hero']
    if (center.textContent !== text) center.textContent = text

    if (center.getAttribute('aria-label') !== description)
      center.setAttribute('aria-label', description)

    center.classList.toggle('map-view-air-active', isWorldView)
  }

  return {
    labelCenter,
    update(state: LabelledState) {
      labelOverview(overview, state.mode)
      center.disabled = !state.heroName && !state.worldView
      castle.disabled = !state.towns?.length
      labelCenter(state)
    },
    labelTownZoom(whole: boolean) {
      townZoom.textContent = whole ? zoomLabels.whole : zoomLabels.close
    },
  }
}
