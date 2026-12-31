import { afterEach, beforeEach, expect, test } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { addReleaseStyles } from '../../web/release-styles.mjs'
import { createSceneLabels } from '../../web/scene-labels.mjs'

import type { Language } from '../../web/locale-state.mjs'
import type {
  LabelFixture,
  SceneSetup,
} from './scene-labels.dom.test.types.mts'

declare const Object: SceneSetup
const language = localeSession.language
const scene: LabelFixture = {}

beforeEach(() => {
  const [center, castle, townZoom] = Array.from({ length: 3 }, () =>
    document.createElement('button'),
  )
  const overview = document.createElement('canvas')

  if (center === undefined) {
    throw new Error('Missing center')
  }

  if (castle === undefined) {
    throw new Error('Missing castle')
  }

  if (townZoom === undefined) {
    throw new Error('Missing townZoom')
  }

  Object.assign(scene, { center, castle, townZoom, overview })
  scene.labels = createSceneLabels(scene)
})

afterEach(() => {
  localeSession.language = language
})

test.each<[Language, boolean, string, string]>([
  ['fr', false, '◎ Héros', 'Recentrer sur le héros'],
  ['en', false, '◎ Hero', 'Center on hero'],
  ['fr', true, '🗺️ Vue normale', 'Quitter la vue aérienne et revenir au héros'],
  ['en', true, '🗺️ Normal view', 'Exit aerial view and return to hero'],
])(
  'names the centre button in %s, world view %s',
  (chosen, worldView, text, description) => {
    if (scene.labels === undefined) {
      throw new Error('Missing scene.labels')
    }

    if (scene.center === undefined) {
      throw new Error('Missing scene.center')
    }

    localeSession.language = chosen
    scene.labels.labelCenter({ mode: 'map', worldView })
    scene.labels.labelCenter({ mode: 'map', worldView })

    expect(scene.center.textContent).toBe(text)
    expect(scene.center.getAttribute('aria-label')).toBe(description)
    expect(scene.center.classList.contains('map-view-air-active')).toBe(
      worldView,
    )
  },
)

test('lets the player centre only on what exists', () => {
  const { center, castle, labels } = scene

  if (center === undefined) {
    throw new Error('Missing center')
  }

  if (castle === undefined) {
    throw new Error('Missing castle')
  }

  if (labels === undefined) {
    throw new Error('Missing labels')
  }

  labels.update({ mode: 'map' })

  expect([center.disabled, castle.disabled]).toEqual([true, true])

  labels.update({ mode: 'map', heroName: 'Gem', towns: [{}] })

  expect([center.disabled, castle.disabled]).toEqual([false, false])

  labels.update({ mode: 'map', worldView: true, towns: [] })

  expect([center.disabled, castle.disabled]).toEqual([false, true])
})

test('makes the overview reachable on the map only', () => {
  const { overview, labels } = scene

  if (overview === undefined) {
    throw new Error('Missing overview')
  }

  if (labels === undefined) {
    throw new Error('Missing labels')
  }

  labels.update({ mode: 'map' })

  expect(overview.getAttribute('role')).toBe('group')
  expect(overview.tabIndex).toBe(0)
  expect(overview.getAttribute('aria-label')).toMatch(/^Vue d’ensemble/)

  labels.update({ mode: 'town' })

  expect(overview.hasAttribute('role')).toBe(false)
  expect(overview.hasAttribute('tabindex')).toBe(false)
  expect(overview.getAttribute('aria-label')).toBe('Town overview')

  labels.update({ mode: 'battle' })

  expect(overview.getAttribute('aria-label')).toBe('Town overview')
})

test('names the other zoom of the town', () => {
  if (scene.labels === undefined) {
    throw new Error('Missing scene.labels')
  }

  if (scene.townZoom === undefined) {
    throw new Error('Missing scene.townZoom')
  }

  scene.labels.labelTownZoom(true)

  expect(scene.townZoom.textContent).toBe('＋ Zoom in')

  scene.labels.labelTownZoom(false)

  expect(scene.townZoom.textContent).toBe('− Zoom out')
})

test('loads the styles of the same release', () => {
  document.head.replaceChildren()
  addReleaseStyles('https://example.test/web/mobile.mjs?v=12', ['one', 'two'])

  expect(
    [...document.head.children].map(
      ({
        rel,
        href,
      }: Element & Partial<Pick<HTMLLinkElement, 'rel' | 'href'>>) => [
        rel,
        href,
      ],
    ),
  ).toEqual([
    ['stylesheet', 'https://example.test/web/one.css?v=12'],
    ['stylesheet', 'https://example.test/web/two.css?v=12'],
  ])
})
