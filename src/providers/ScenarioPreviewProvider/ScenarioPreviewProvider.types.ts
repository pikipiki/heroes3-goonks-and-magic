import type { ReactNode } from 'react'
import type { PreviewLibrary } from '../../browser/scenario-preview-source.types.mjs'

export interface ScenarioPreviewProviderProps {
  readonly previews: PreviewLibrary
  readonly children: ReactNode
}
