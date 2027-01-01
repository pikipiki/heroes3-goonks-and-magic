import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  recruitmentSummary,
  describeRecruitAmountSummary,
} from '../../web/recruitment-summary.mjs'
import { localeSession } from '../../web/locale-state.mjs'

const goldOnlyCost = [0, 0, 0, 0, 0, 0, 1250]
const mixedCost = [2, 0, 0, 0, 1, 0, 1500]
const freeCost = [0, 0, 0, 0, 0, 0, 0]

afterEach(() => {
  vi.unstubAllGlobals()
  vi.doUnmock('../../web/resources.mjs')
  vi.resetModules()
  localeSession.language = 'fr'
})

describe('recruitmentSummary', () => {
  it('returns loading text when unit or cost metadata is missing', () => {
    expect(recruitmentSummary({})).toBe('Chargement du recrutement…')
    expect(recruitmentSummary({}, 'fr')).toBe('Chargement du recrutement…')
    expect(recruitmentSummary({ recruitUnit: { cost: [1, 2] } }, 'en')).toBe(
      'Loading recruitment…',
    )

    vi.stubGlobal('window', {})
    localeSession.language = 'en'

    expect(recruitmentSummary({})).toBe('Loading recruitment…')
  })

  it('formats full and compact summaries with paid, free, out-of-stock, and missing resources', () => {
    const fullFrench = recruitmentSummary(
      {
        recruitUnit: { count: 4, cost: goldOnlyCost },
        recruitMaximum: 3,
        recruitAmount: 2,
      },
      'fr',
    )

    expect(fullFrench).toBe(
      'Stock : 4 · Recrutables : 3 · Prix par unité : 1250 or · Total : 2500 or',
    )

    const compactGrouped = recruitmentSummary(
      {
        recruitUnit: { count: 4, cost: mixedCost },
        recruitMaximum: 2,
        recruitAmount: 2,
      },
      'fr',
      { compact: true },
    )

    expect(compactGrouped).toBe('Total : 4 bois + 2 cristaux + 3 000 or')

    const freeUnit = recruitmentSummary(
      {
        recruitUnit: { count: 2, cost: freeCost },
        recruitMaximum: 2,
        recruitAmount: 1,
      },
      'en',
    )

    expect(freeUnit).toBe(
      'Available: 2 · Can recruit: 2 · Cost per unit: free · Total: free',
    )

    const freeFrench = recruitmentSummary(
      {
        recruitUnit: { count: 1, cost: freeCost },
        recruitMaximum: 1,
        recruitAmount: 1,
      },
      'fr',
    )

    expect(freeFrench).toBe(
      'Stock : 1 · Recrutables : 1 · Prix par unité : gratuit · Total : gratuit',
    )

    checkUnavailableRecruitment()
  })
})

describe('describeRecruitAmountSummary', () => {
  it('escapes loading fallback and renders resource icons, text fallbacks, free costs, and reasons', () => {
    localeSession.language = 'fr'

    expect(describeRecruitAmountSummary({}).loadingLabel).toBe(
      'Chargement du recrutement…',
    )
    expect(
      describeRecruitAmountSummary({ recruitUnit: { cost: [0] } }, 'en')
        .loadingLabel,
    ).toBe('Loading recruitment…')

    const withIcons = describeRecruitAmountSummary(
      {
        recruitUnit: { count: 4, cost: [2, 0, 0, 0, 1, 0, 1500, 3, 2] },
        recruitMaximum: 4,
        recruitAmount: 2,
        resourceTypes: [
          { key: 'wood', name: 'Wood' },
          { key: 'mercury', name: 'Mercury' },
          { key: 'ore', name: 'Ore' },
          { key: 'sulfur', name: 'Sulfur' },
          { key: 'crystal', name: 'Crystal' },
          { key: 'gems', name: 'Gems' },
          { key: 'gold', name: 'Gold' },
          { key: 'mithril', name: 'Mithril & <Ore>' },
          { key: 'aether', name: 'Aether', icon: 'aether.png' },
        ],
      },
      'en',
      [{ path: 'sprites/aether.png', url: 'blob:aether' }],
    )

    const [wood, , gold, mithril, aether] = withIcons.prices

    if (wood === undefined) {
      throw new Error('Missing wood')
    }

    if (mithril === undefined) {
      throw new Error('Missing mithril')
    }

    if (aether === undefined) {
      throw new Error('Missing aether')
    }

    if (gold === undefined) {
      throw new Error('Missing gold')
    }

    expect(wood.resourceKey).toBe('wood')
    expect(wood.iconSource).toContain('resource-wood.png')
    expect(mithril.resourceKey).toBe('mithril')
    expect(mithril.resourceLabel).toBe('Mithril & <Ore>')
    expect(aether.iconSource).toBe('blob:aether')
    expect(gold.quantityLabel).toBe('3 000')
    expect(withIcons.unavailableLabel).toBeUndefined()

    checkFreeRecruitment()
  })

  it('escapes nullish descriptor fields defensively when resources metadata omits strings', async () => {
    vi.resetModules()
    vi.doMock('../../web/resources.mjs', () => ({
      resourceDescriptors: () => [{ key: null, name: undefined, value: 1 }],
      resourceIconURL: () => '',
    }))

    const module = await import('../../web/recruitment-summary.mjs')
    const summary = module.describeRecruitAmountSummary(
      {
        recruitUnit: { count: 2, cost: goldOnlyCost },
        recruitMaximum: 2,
        recruitAmount: 1,
      },
      'en',
      [],
    )

    if (summary.prices[0] === undefined) {
      throw new Error('Missing summary.prices[0]')
    }

    expect(summary.prices[0].resourceKey).toBe('')
    expect(summary.prices[0]).toMatchObject({
      resourceLabel: '',
      quantityLabel: '1',
    })
  })
})

function checkFreeRecruitment(): void {
  vi.stubGlobal('window', { goonkAssetURLs: [] })

  const freeBlocked = describeRecruitAmountSummary(
    {
      recruitUnit: { count: 0, cost: freeCost },
      recruitMaximum: 0,
      recruitAmount: 0,
    },
    'fr',
  )

  expect(freeBlocked.prices).toEqual([])
  expect(freeBlocked.unavailableLabel).toBe('Stock épuisé.')

  const freeEnglish = describeRecruitAmountSummary(
    {
      recruitUnit: { count: 2, cost: freeCost },
      recruitMaximum: 2,
      recruitAmount: 0,
    },
    'en',
    [],
  )

  expect(freeEnglish.prices).toEqual([])
  expect(freeEnglish.unavailableLabel).toBeUndefined()
}

function checkUnavailableRecruitment(): void {
  expect(
    recruitmentSummary(
      {
        recruitUnit: { count: 0, cost: goldOnlyCost },
        recruitMaximum: 0,
        recruitAmount: 0,
      },
      'fr',
      { compact: true },
    ),
  ).toBe('Stock épuisé.')

  expect(
    recruitmentSummary(
      {
        recruitUnit: { count: 0, cost: goldOnlyCost },
        recruitMaximum: 0,
        recruitAmount: 0,
      },
      'en',
      { compact: true },
    ),
  ).toBe('Out of stock.')

  expect(
    recruitmentSummary(
      {
        recruitUnit: { count: 3, cost: mixedCost },
        recruitMaximum: 0,
        recruitAmount: 0,
        resources: [0, 0, 0, 0, 0, 0, 500],
      },
      'fr',
      { compact: true },
    ),
  ).toBe('Il manque 2 bois + 1 cristaux + 1000 or pour une unité.')

  expect(
    recruitmentSummary(
      {
        recruitUnit: { count: 3, cost: goldOnlyCost },
        recruitMaximum: 0,
        recruitAmount: 0,
      },
      'en',
      { compact: true },
    ),
  ).toBe('Missing 1250 gold for one unit.')

  expect(
    recruitmentSummary(
      {
        recruitUnit: { count: 3, cost: goldOnlyCost },
        recruitMaximum: 0,
        recruitAmount: 0,
        resources: [0, 0, 0, 0, 0, 0, 5000],
      },
      'fr',
      { compact: true },
    ),
  ).toBe('Recrutement indisponible pour le moment.')

  expect(
    recruitmentSummary(
      {
        recruitUnit: { count: 3, cost: goldOnlyCost },
        recruitMaximum: 0,
        recruitAmount: 0,
        resources: [0, 0, 0, 0, 0, 0, 5000],
      },
      'en',
      { compact: true },
    ),
  ).toBe('Recruitment unavailable at this time.')
}
