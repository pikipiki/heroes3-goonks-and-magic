import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  CREATURE_PORTRAIT_EDGE,
  createCreaturePortraitNode,
} from '../../generated/web/creature-portraits.mjs'
import {
  disposeMaterialRoot,
  showPurchaseRecruitCalendar,
  showPurchaseResources,
  showRecruitEconomy,
  showRecruitVariants,
} from '../../src/main.tsx'

vi.mock('../../web/goonk-hd-portraits.mjs', () => ({
  hdCreaturePortrait: vi.fn(),
  paintHDCreature: vi.fn(),
}))

const purchase = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(purchase)
})

afterEach(() => {
  disposeMaterialRoot(purchase, false)
})

it('mounts the purchase stock with its price slot', () => {
  showRecruitEconomy(purchase, { stockLabel: 'Stock', availableCount: 0 })

  expect(screen.getByText('Stock')).toBeTruthy()
  expect(screen.getByText('0')).toBeTruthy()
  expect(screen.getAllByRole('article')).toHaveLength(2)
})

it('mounts the resources displayed in the purchase header', () => {
  showPurchaseResources(purchase, [
    {
      resourceKey: 'gold',
      resourceLabel: 'Gold 500',
      quantityLabel: '500',
      iconSource: undefined,
    },
  ])

  expect(screen.getByRole('listitem', { name: 'Gold 500' })).toBeTruthy()
  expect(screen.getByText('500')).toBeTruthy()
})

it('mounts the countdown displayed in the purchase header', () => {
  showPurchaseRecruitCalendar(purchase, {
    recruitsLabel: 'Recruits',
    daysLabel: '3d',
  })

  expect(screen.getByText('Recruits')).toBeTruthy()
  expect(screen.getByText('3d')).toBeTruthy()
})

it('mounts a variant canvas compatible with the native portrait factory', () => {
  const nativePortrait = createCreaturePortraitNode({
    id: 4,
    key: 'archer',
    name: 'Archer',
  })

  showRecruitVariants(purchase, [
    {
      index: 1,
      selected: true,
      portraitId: '4',
      portraitKey: 'archer',
      portraitLabel: 'Archer',
      portraitEdge: CREATURE_PORTRAIT_EDGE,
      creatureName: 'Archer',
      rankLabel: 'I',
    },
  ])

  const variantPortrait = screen.getByRole('img', { name: 'Archer' })

  expect(screen.getByRole('button', { pressed: true })).toBeTruthy()
  expect(variantPortrait).toHaveAttribute('width', String(nativePortrait.width))
  expect(variantPortrait).toHaveAttribute(
    'height',
    String(nativePortrait.height),
  )
  expect(variantPortrait).toHaveAttribute('data-creature-key', 'archer')
  expect(screen.getByText('I')).toBeTruthy()
})
