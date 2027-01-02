import { expect, test, vi } from 'vitest'

import { renderResources } from '../../web/resources.mjs'

import type { ResourceList } from '../../src/browser/resources.types.mts'

const AMOUNTS = [12, 0, 0, 0, 0, 0, 250]

test('reports the missing resource by name when a list loses its rows', () => {
  const append = vi.fn()
  const setAttribute = vi.fn()
  const setProperty = vi.fn()
  const replaceChildren = vi.fn()
  const createElement = vi.fn(() => ({
    dataset: {},
    setAttribute,
    append: vi.fn(),
  }))
  const list: ResourceList = {
    dataset: {},
    style: { setProperty },
    children: [],
    append,
    replaceChildren,
    setAttribute,
  }

  vi.stubGlobal('document', { createElement })

  try {
    expect(() => renderResources(list, AMOUNTS)).toThrow(
      'Resource row is missing: wood',
    )
    expect(append).toHaveBeenCalledTimes(AMOUNTS.length)
  } finally {
    vi.unstubAllGlobals()
  }
})
