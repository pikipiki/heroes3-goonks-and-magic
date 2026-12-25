import type { PreviewState } from '../../../browser/scenario-preview-source.mjs'

export interface ScenarioPictureProps {
  readonly preview: PreviewState | null
  readonly description: string
  readonly emblem?: boolean
}
