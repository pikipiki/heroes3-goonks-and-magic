import { createStateStore } from '../browser/engine/state-store.mjs'
import { previewSource } from '../browser/scenario-preview-source.mjs'
import { useSource } from './useSource'
import { useTranslation } from './useTranslation'
import type { StateSource } from '../browser/engine/state-store.mjs'
import type { PreviewState } from '../browser/scenario-preview-source.mjs'
import type { PreviewOptions } from '../browser/scenario-preview.mjs'
import type { DescribedPreview } from './useScenarioPreview.types'

const NO_PREVIEW: StateSource<PreviewState | null> =
  createStateStore<PreviewState | null>(null)

export function useScenarioPreview(
  path: string | undefined,
  options?: PreviewOptions,
): DescribedPreview {
  const translate = useTranslation()
  const preview = useSource<PreviewState | null>(
    path ? previewSource(path, options) : NO_PREVIEW,
  )

  return {
    preview,
    description: preview ? translate(`preview.${preview.status}`) : '',
  }
}
