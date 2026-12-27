import type {
  ViewportNotchSide,
  ViewportScreenOrientation,
} from './mobile-notch-side.types.mts'

const TOP_SIDE: ViewportNotchSide = 'top'
const RIGHT_SIDE: ViewportNotchSide = 'right'
const LEFT_SIDE: ViewportNotchSide = 'left'
const RIGHT_ANGLE = -90
const ALTERNATE_RIGHT_ANGLE = 270
const FALLBACK_ANGLE = 0
const LANDSCAPE_SECONDARY_TYPE = 'landscape-secondary'

export function viewportNotchSide(
  isLandscape: boolean,
  orientation: number | undefined,
  screenOrientation?: ViewportScreenOrientation,
): ViewportNotchSide {
  if (!isLandscape) {
    return TOP_SIDE
  }

  let angle = FALLBACK_ANGLE

  if (typeof orientation === 'number') {
    angle = orientation
  } else if (screenOrientation) {
    angle = screenOrientation.angle
  }

  const isRightAngle = angle === RIGHT_ANGLE || angle === ALTERNATE_RIGHT_ANGLE
  const isLandscapeSecondary =
    screenOrientation?.type === LANDSCAPE_SECONDARY_TYPE
  const shouldUseRightSide = isRightAngle || isLandscapeSecondary

  if (shouldUseRightSide) {
    return RIGHT_SIDE
  }

  return LEFT_SIDE
}
