import type {
  EditingViewportBoundary,
  ViewportGeometry,
} from './mobile-viewport-conditions.types.mjs'

const EDITABLE_INPUT_TYPE_PATTERN =
  /^(text|search|email|url|tel|password|number)$/

export function editingViewport(boundary: EditingViewportBoundary): boolean {
  const activeElement = boundary.document?.activeElement
  const activeTagName = activeElement?.tagName
  const activeType = activeElement?.type || 'text'
  const isTextarea = activeTagName === 'TEXTAREA'
  const isEditableInput =
    activeTagName === 'INPUT' && EDITABLE_INPUT_TYPE_PATTERN.test(activeType)

  return isTextarea || isEditableInput
}

export function isStaleCssViewport(
  dynamicGeometry: ViewportGeometry | null | undefined,
  dynamicChanged: boolean,
  isLandscape: boolean,
  layoutGeometry: ViewportGeometry,
  visibleGeometry: ViewportGeometry,
): boolean {
  if (dynamicChanged) {
    return false
  }

  if (dynamicGeometry === null || dynamicGeometry === undefined) {
    return false
  }

  const hasPositiveDynamicDimensions =
    dynamicGeometry.width > 0 && dynamicGeometry.height > 0

  if (!hasPositiveDynamicDimensions) {
    return false
  }

  const hasStaleDynamicOrientation =
    dynamicGeometry.width > dynamicGeometry.height !== isLandscape

  if (!hasStaleDynamicOrientation) {
    return false
  }

  const isLayoutLandscape = layoutGeometry.width > layoutGeometry.height
  const isVisibleLandscape = visibleGeometry.width > visibleGeometry.height
  const measuredViewportsMatchOrientation =
    isLayoutLandscape === isLandscape && isVisibleLandscape === isLandscape

  return measuredViewportsMatchOrientation
}
