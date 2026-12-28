import type { BrowserWindowLike } from './mobile-orientation.types.mjs'

const LANDSCAPE_ANGLE_DEGREES = 90
const LANDSCAPE_MEDIA_QUERY = '(orientation: landscape)'
const PORTRAIT_MEDIA_QUERY = '(orientation: portrait)'
const LANDSCAPE_ORIENTATION_PREFIX = 'landscape'
const MOBILE_USER_AGENT_PATTERN = /Android|iPhone|iPad|iPod/

function hasMobileUserAgentData(userAgentData: unknown): boolean {
  if (typeof userAgentData !== 'object' || userAgentData === null) {
    return false
  }

  if (!('mobile' in userAgentData)) {
    return false
  }

  return userAgentData.mobile === true
}

export function isLandscapeOrientation(
  windowCandidate: BrowserWindowLike | null = typeof window === 'undefined'
    ? null
    : window,
  layoutWidth: number = 0,
  layoutHeight: number = 0,
): boolean {
  if (typeof windowCandidate?.orientation === 'number') {
    return Math.abs(windowCandidate.orientation) === LANDSCAPE_ANGLE_DEGREES
  }

  const navigatorLike = windowCandidate?.navigator
  const userAgent = navigatorLike?.userAgent ?? ''
  const hasMobileUserAgent = MOBILE_USER_AGENT_PATTERN.test(userAgent)
  const isMobileUserAgentData = hasMobileUserAgentData(
    navigatorLike?.userAgentData,
  )
  const usesPhysicalScreen =
    !navigatorLike || isMobileUserAgentData || hasMobileUserAgent
  const screenOrientationType = windowCandidate?.screen?.orientation?.type

  if (usesPhysicalScreen && screenOrientationType) {
    return screenOrientationType.startsWith(LANDSCAPE_ORIENTATION_PREFIX)
  }

  if (windowCandidate?.matchMedia?.(LANDSCAPE_MEDIA_QUERY)?.matches) {
    return true
  }

  if (windowCandidate?.matchMedia?.(PORTRAIT_MEDIA_QUERY)?.matches) {
    return false
  }

  if (layoutWidth > 0 && layoutHeight > 0) {
    return layoutWidth > layoutHeight
  }

  const windowWidth = windowCandidate?.innerWidth ?? 0
  const windowHeight = windowCandidate?.innerHeight ?? 0

  if (windowWidth > 0 && windowHeight > 0) {
    return windowWidth > windowHeight
  }

  if (screenOrientationType) {
    return screenOrientationType.startsWith(LANDSCAPE_ORIENTATION_PREFIX)
  }

  return false
}
