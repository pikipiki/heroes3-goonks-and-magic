import type { OutsideTavern } from './native-dialog.types.mts'

export interface NativeRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface SceneLayout {
  readonly x: number
  readonly y: number
  readonly dx: number
  readonly dy: number
  readonly scale: number
}

export interface NativeDialogState {
  readonly mode?: string
  readonly dialogKind?: string
  readonly dialogCloseRect?: NativeRect | null
}

const minimumTouchSize = 44

export const canCloseTavern = (
  state: NativeDialogState | null | undefined,
): boolean => state?.mode === 'dialog' && state.dialogKind === 'tavern'

export function nativeCloseTarget<const State extends NativeDialogState>(
  state: State,
  layout: [State] extends [OutsideTavern<State>]
    ? Partial<SceneLayout>
    : SceneLayout,
  width: number,
  height: number,
): NativeRect | null
export function nativeCloseTarget(
  state: NativeDialogState | null | undefined,
  layout: SceneLayout | null | undefined,
  width: number,
  height: number,
): NativeRect | null
export function nativeCloseTarget(
  state: NativeDialogState | null | undefined,
  layout: SceneLayout | null | undefined,
  width: number,
  height: number,
): NativeRect | null {
  return canCloseTavern(state)
    ? nativeDialogTarget(state?.dialogCloseRect, layout, width, height)
    : null
}

export function nativeDialogTarget(
  rect: NativeRect | null | undefined,
  layout: SceneLayout | null | undefined,
  width: number,
  height: number,
): NativeRect | null {
  if (!layout || !rect || rect.w <= 0 || rect.h <= 0) return null

  const centerX = layout.dx + (rect.x + rect.w / 2 - layout.x) * layout.scale
  const centerY = layout.dy + (rect.y + rect.h / 2 - layout.y) * layout.scale
  if (centerX < 0 || centerY < 0 || centerX > width || centerY > height)
    return null

  const targetWidth = Math.min(
    width,
    Math.max(minimumTouchSize, rect.w * layout.scale),
  )
  const targetHeight = Math.min(
    height,
    Math.max(minimumTouchSize, rect.h * layout.scale),
  )

  return {
    x: Math.max(0, Math.min(width - targetWidth, centerX - targetWidth / 2)),
    y: Math.max(0, Math.min(height - targetHeight, centerY - targetHeight / 2)),
    w: targetWidth,
    h: targetHeight,
  }
}
