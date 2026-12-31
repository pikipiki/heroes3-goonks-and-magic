import { beforeEach, expect, it } from 'vitest'
import { within } from 'storybook/test'
import { createSceneControls } from '../../web/scene-controls.mjs'

const rootSize = { width: 390, height: 844 }
let root: HTMLElement
let controls: ReturnType<typeof createSceneControls>

beforeEach(() => {
  document.body.innerHTML = `<section>
    <div class="mobile-title">Titre</div>
    <button class="hero-mobile-switch">Vue mobile</button>
    <div class="scene-tools">
      <button data-ui="zoom-out">Dézoomer</button>
      <button data-ui="zoom-in">Zoomer</button>
      <button class="map-center">Héros</button>
      <button class="map-castle">Château</button>
    </div>
    <p class="scene-hint">Aide</p>
  </section>`

  if (!(document.body.firstElementChild instanceof HTMLElement)) {
    throw new Error('Missing scene root')
  }

  root = document.body.firstElementChild
  Object.assign(rootSize, { width: 390, height: 844 })
  controls = createSceneControls({ root, rootSize })
})

const labels = [
  'Titre',
  'Vue mobile',
  'Dézoomer',
  'Zoomer',
  'Héros',
  'Château',
  'Aide',
]

const shown = (mode: string): string[] => {
  controls.update({ mode })

  return labels.filter((label) => within(root).queryByText(label))
}

it('keeps only the map tools and the portrait hint on the map', () => {
  expect(shown('map')).toEqual(['Héros', 'Château', 'Aide'])

  Object.assign(rootSize, { width: 844, height: 390 })

  expect(shown('map')).toEqual(['Héros', 'Château'])
  expect(shown('battle')).toEqual([])
  expect(shown('fort')).toEqual([])
})

it('shows the title until the resources replace it', () => {
  expect(shown('town')).toEqual(['Titre'])

  controls.setResources(true)

  expect(shown('town')).toEqual([])

  controls.setResources(false)
  Object.assign(rootSize, { width: 844, height: 390 })

  expect(shown('town')).toEqual([])
  expect(shown('menu')).toEqual(['Titre'])
})

it('returns the native controls with each classic view', () => {
  controls.setResources(true)

  const native = ['Dézoomer', 'Zoomer']

  root.dataset.heroView = 'classic'

  expect(shown('hero')).toEqual(['Vue mobile'])

  root.dataset.heroView = 'mobile'

  expect(shown('hero')).toEqual([])

  root.dataset.marketView = 'classic'

  expect(shown('market')).toEqual([...native, 'Aide'])

  root.dataset.marketView = 'mobile'

  expect(shown('market')).toEqual([])
  expect(shown('hero-exchange')).toEqual(native)

  root.dataset.exchangeView = 'mobile'

  expect(shown('hero-exchange')).toEqual([])
  expect(shown('online-lobby')).toEqual([...native, 'Aide'])

  root.dataset.mobileOnline = ''

  expect(shown('online-lobby')).toEqual([])
})

it('keeps the hint out of redesigned dialogs and landscape', () => {
  controls.setResources(true)

  expect(shown('dialog')).toEqual(['Aide'])

  root.dataset.mobileTavern = ''

  expect(shown('dialog')).toEqual([])

  delete root.dataset.mobileTavern
  root.dataset.dialogPresentation = ''

  expect(shown('dialog')).toEqual([])

  delete root.dataset.dialogPresentation
  Object.assign(rootSize, { width: 844, height: 390 })

  expect(shown('dialog')).toEqual([])
})
