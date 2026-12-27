import { expect, it } from 'vitest'

import { battleCameraButton } from '../../generated/web/battle-camera-button.mjs'

it('offers the alternate view in portrait and tracks whether vertical view is active', () => {
  expect(battleCameraButton(true, true, false, 'close')).toEqual({
    labelKey: 'battleSettings.classic',
    pressed: true,
  })
  expect(battleCameraButton(true, false, true, 'whole')).toEqual({
    labelKey: 'battleSettings.vertical',
    pressed: false,
  })
})

it('offers the matching zoom in landscape and tracks the whole battle view', () => {
  expect(battleCameraButton(false, false, true, 'close')).toEqual({
    labelKey: 'battleCamera.fullView',
    pressed: false,
  })
  expect(battleCameraButton(false, true, false, 'whole')).toEqual({
    labelKey: 'battleCamera.zoomIn',
    pressed: true,
  })
})
