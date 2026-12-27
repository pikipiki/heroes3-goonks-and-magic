import type {
  BattleCameraButtonResult,
  BattleCameraView,
} from './battle-camera-button.types.mts'

const PORTRAIT_VERTICAL_LABEL_KEY = 'battleSettings.classic'
const PORTRAIT_DEFAULT_LABEL_KEY = 'battleSettings.vertical'
const LANDSCAPE_CLOSER_LABEL_KEY = 'battleCamera.fullView'
const LANDSCAPE_DEFAULT_LABEL_KEY = 'battleCamera.zoomIn'

export function battleCameraButton(
  portrait: boolean,
  vertical: boolean,
  closer: boolean,
  view: BattleCameraView,
): BattleCameraButtonResult {
  if (portrait) {
    const labelKey = vertical
      ? PORTRAIT_VERTICAL_LABEL_KEY
      : PORTRAIT_DEFAULT_LABEL_KEY
    const pressed = vertical

    return { labelKey, pressed }
  }

  const labelKey = closer
    ? LANDSCAPE_CLOSER_LABEL_KEY
    : LANDSCAPE_DEFAULT_LABEL_KEY
  const pressed = view === 'whole'

  return { labelKey, pressed }
}
