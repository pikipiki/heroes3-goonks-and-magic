import { expect, it } from 'vitest'

import { buildingPrerequisitesVisible } from '../../generated/web/building-prerequisites-visible.mjs'

it('preserves building-prerequisites-visible on legacy inputs', () => {
  expect(buildingPrerequisitesVisible(undefined)).toEqual(false)
  expect(buildingPrerequisitesVisible(0)).toEqual(false)
  expect(buildingPrerequisitesVisible(1)).toEqual(true)
  expect(buildingPrerequisitesVisible(8)).toEqual(true)
})
