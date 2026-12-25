import type { PreviewState } from '../../../browser/scenario-preview-source.types.mjs'

export interface ScenarioPictureProps {
  readonly preview: PreviewState | null
  readonly description?: string | undefined
  readonly emblem?: boolean
}
