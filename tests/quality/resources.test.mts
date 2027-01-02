import { afterEach, describe, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import {
  compactResource,
  formatResourceCost,
  renderResources,
  resourceDescriptors,
  resourceIconURL,
} from '../../web/resources.mjs'

import type { ModResourceIcon } from '../../src/browser/resources.types.mts'
import type { ResourceElement } from './resources.test.types.mts'

function createFakeElement(tagName: string): ResourceElement {
  const attributes = new Map<string, string>()
  const styles = new Map<string, string>()
  const children: ResourceElement[] = []

  return {
    tagName: tagName.toUpperCase(),
    className: '',
    hidden: false,
    dataset: {},
    textContent: '',
    title: '',
    alt: '',
    src: '',
    width: 0,
    height: 0,
    onerror: null,
    children,
    style: {
      setProperty: (name, value) => styles.set(name, value),
      getPropertyValue: (name) => styles.get(name) || '',
    },
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    replaceChildren(...nodes) {
      children.splice(0, children.length, ...nodes)
    },
    replaceChild(next, previous) {
      expect(children).toContain(previous)

      children.splice(children.indexOf(previous), 1, next)
    },
    append(...nodes) {
      children.push(...nodes)
    },
    get lastElementChild() {
      return children.at(-1) || null
    },
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  localeSession.language = 'en'
})

describe('resources helpers', () => {
  it('formats compact resources across units, thousands, millions, and invalid values', () => {
    localeSession.language = 'en'

    expect(compactResource('invalid')).toBe('0')
    expect(compactResource(999)).toBe('999')
    expect(compactResource(-250)).toBe('-250')
    expect(compactResource(1590)).toBe('1.5k')
    expect(compactResource(2550000)).toBe('2.5M')

    localeSession.language = 'fr'

    expect(compactResource(1590)).toBe('1,5k')
  })

  it(
    'builds descriptors for baseline and extra native resources and formats costs',
    checkDescriptors,
  )

  it('resolves baseline, scoped, unscoped, and rejected resource icon URLs', () => {
    expect(resourceIconURL({ baseline: true, key: 'gold' })).toContain(
      'resource-gold.png',
    )
    expect(resourceIconURL({ baseline: false, icon: '' })).toBe('')
    expect(resourceIconURL({ baseline: false, icon: '../secret.png' })).toBe('')

    const entries = [
      {
        path: 'mods/wog/mods/core/content/sprites/mithril.png',
        url: 'blob:scoped-mithril',
      },
      { path: 'mods/other/content/sprites2x/aether.png', url: 'blob:aether2x' },
      { path: 'sprites/missing-url.png' },
    ]

    expect(
      resourceIconURL(
        { baseline: false, scope: 'wog.core', icon: '\\mithril.png' },
        entries,
      ),
    ).toBe('blob:scoped-mithril')
    expect(
      resourceIconURL(
        { baseline: false, scope: 'wog.core', icon: 'absent.png' },
        entries,
      ),
    ).toBe('')
    expect(
      resourceIconURL({ baseline: false, icon: '/aether.png' }, entries),
    ).toBe('blob:aether2x')
    expect(
      resourceIconURL({ baseline: false, icon: 'missing-url.png' }, entries),
    ).toBe('')
    expect(resourceIconURL({ baseline: false, icon: 'unknown.png' })).toBe('')
  })
})

describe('renderResources', () => {
  it('renders only the resource icon or its fallback and keeps the quantity on image error', () => {
    vi.stubGlobal('document', { createElement: createFakeElement })

    const container = createFakeElement('div')

    expect(renderResources(container, [1, 2, 3])).toBe(false)

    localeSession.language = 'fr'
    vi.stubGlobal('window', {
      goonkAssetURLs: [{ path: 'sprites/mithril.png', url: 'blob:mithril' }],
    })

    const metadata = [
      {},
      {},
      {},
      {},
      {},
      {},
      {},
      { key: 'mithril', name: 'Mithril', icon: 'mithril.png' },
      { key: 'dust', name: 'Poussière' },
    ]
    const values = [12, 0, 150000, 0, 0, 0, 250000, 4, 9]

    expect(renderResources(container, values, metadata)).toBe(true)
    expect(container.getAttribute('aria-label')).toBe('Ressources du royaume')
    expect(container.style.getPropertyValue('--resource-count')).toBe('9')
    expect(container.children).toHaveLength(9)

    checkInitialQuantities(container)

    const mithril = container.children[7]
    const dust = container.children[8]

    if (mithril === undefined || dust === undefined) {
      throw new Error('Missing custom resource')
    }

    const [image, quantity] = mithril.children

    expect(mithril.children).toHaveLength(2)

    if (image === undefined || quantity === undefined) {
      throw new Error('Missing resource icon or quantity')
    }

    expect(image.src).toBe('blob:mithril')
    expect(dust.children).toHaveLength(2)

    if (dust.children[0] === undefined) {
      throw new Error('Missing dust label')
    }

    expect(dust.children[0].textContent).toBe('Poussière')
    expect(dust.children[0].className).toBe('resource-name')

    if (image.onerror === null) {
      throw new Error('Missing image error handler')
    }

    image.onerror()

    expect(mithril.children).toHaveLength(2)
    expect(mithril.children).not.toContain(image)

    if (mithril.children[0] === undefined) {
      throw new Error('Missing fallback')
    }

    expect(mithril.children[0].textContent).toBe('Mithril')
    expect(mithril.lastElementChild).toBe(quantity)

    const firstChildRef = container.children[0]
    const updatedValues = values.map((value, index) =>
      index === 7 ? 8 : value,
    )

    expect(renderResources(container, updatedValues, metadata)).toBe(true)
    expect(container.children[0]).toBe(firstChildRef)
    expect(mithril.lastElementChild).toBe(quantity)
    expect(quantity.textContent).toBe('8')

    expect(renderResources(container, undefined)).toBe(false)
    expect(container.children).toHaveLength(0)
    expect(renderResources(container, updatedValues, metadata)).toBe(true)
    expect(container.children).toHaveLength(9)
    expect(container.children[0]).not.toBe(firstChildRef)

    localeSession.language = 'en'
    vi.stubGlobal('window', undefined)

    expect(renderResources(container, [1, 2, 3, 4, 5, 6, 7])).toBe(true)
    expect(container.getAttribute('aria-label')).toBe('Kingdom resources')
    expect(container.children).toHaveLength(7)
  })
})

describe('resource icon cache', () => {
  it('resolves each manifest icon once per manifest', () => {
    let reads = 0
    const entry = {
      get path() {
        reads += 1

        return 'mods/aether/content/sprites/aether.png'
      },
      url: 'blob:aether',
    }
    const manifest = [entry]
    const resource: ModResourceIcon = {
      baseline: false,
      scope: '',
      icon: 'aether.png',
    }

    expect(resourceIconURL(resource, manifest)).toBe('blob:aether')

    const firstReads = reads

    expect(resourceIconURL(resource, manifest)).toBe('blob:aether')
    expect(reads).toBe(firstReads)
    expect(resourceIconURL({ baseline: true, key: 'wood' })).toBe(
      resourceIconURL({ baseline: true, key: 'wood' }),
    )
  })
})

function checkDescriptors(): void {
  expect(resourceDescriptors(null, null, 'fr')).toEqual([])
  expect(resourceDescriptors([5], null, 'fr')).toEqual([
    {
      index: 0,
      id: 0,
      key: 'wood',
      name: 'Bois',
      scope: '',
      icon: '',
      value: 5,
      baseline: true,
    },
  ])

  const extraMeta = [
    { id: 0 },
    {},
    {},
    {},
    {},
    {},
    {},
    {
      id: 7,
      key: 'mithril',
      name: 'Mithril',
      scope: 'wog.core',
      icon: 'mithril.png',
    },
    {},
  ]
  const french = resourceDescriptors(
    [10, 0, 0, 0, 0, 0, 500, 3, 2],
    extraMeta,
    'fr',
  )

  expect(french[0]).toMatchObject({
    id: 0,
    key: 'wood',
    name: 'Bois',
    baseline: true,
    value: 10,
  })
  expect(french[7]).toMatchObject({
    id: 7,
    key: 'mithril',
    name: 'Mithril',
    scope: 'wog.core',
    icon: 'mithril.png',
    baseline: false,
    value: 3,
  })
  expect(french[8]).toMatchObject({
    id: 8,
    key: 'resource-8',
    name: 'Ressource 9',
    baseline: false,
    value: 2,
  })

  const english = resourceDescriptors(
    [1, 2, 3, 4, 5, 6, 7, 0, 1],
    extraMeta,
    'en',
  )

  if (english[6] === undefined || english[8] === undefined) {
    throw new Error('Missing English resources')
  }

  expect(english[6].name).toBe('Gold')
  expect(english[8].name).toBe('Resource 9')

  localeSession.language = 'fr'

  expect(formatResourceCost(null)).toBe('')
  expect(formatResourceCost([2, 0, 0, 0, 0, 0, 100, 4], extraMeta)).toBe(
    '2 bois · 100 or · 4 Mithril',
  )
}

function checkInitialQuantities(container: ResourceElement): void {
  if (
    container.children[2] === undefined ||
    container.children[2].lastElementChild === null
  ) {
    throw new Error('Missing quantity')
  }

  expect(container.children[2].lastElementChild.textContent).toBe('150k')

  if (
    container.children[6] === undefined ||
    container.children[6].lastElementChild === null
  ) {
    throw new Error('Missing quantity')
  }

  expect(container.children[6].lastElementChild.textContent).toContain('250')
}
