import { expect, it } from 'vitest'

import { recruitmentInputState } from '../../generated/web/recruitment-input-state.mjs'

it('disables empty recruitment and keeps zero as the default quantity', () => {
  expect(recruitmentInputState(undefined, undefined)).toEqual({
    maximum: 0,
    disabled: true,
    value: 0,
  })
  expect(recruitmentInputState(0, 0)).toEqual({
    maximum: 0,
    disabled: true,
    value: 0,
  })
})

it('projects recruitment quantities and enables input only for a positive capacity', () => {
  expect(recruitmentInputState(12, 4)).toEqual({
    maximum: 12,
    disabled: false,
    value: 4,
  })
  expect(recruitmentInputState(-2, 1)).toEqual({
    maximum: -2,
    disabled: true,
    value: 1,
  })
})
