import type { PreviewState } from '../browser/scenario-preview-source.types.mjs'

export interface DescribedPreview {
  readonly preview: PreviewState | null
  readonly description: string
}
