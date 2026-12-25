import { createStateStore } from '../browser/engine/state-store.mjs'
import { useScenarioPreviews } from '../providers/ScenarioPreviewProvider/ScenarioPreviewProvider'
import { useSource } from './useSource'
import { useTranslation } from './useTranslation'
import type { StateSource } from '../browser/engine/state-store.types.mjs'
import type { PreviewState } from '../browser/scenario-preview-source.types.mjs'
import type { PreviewOptions } from '../browser/scenario-preview.mjs'
import type { DescribedPreview } from './useScenarioPreview.types'

const NO_PREVIEW: StateSource<PreviewState | null> =
  createStateStore<PreviewState | null>(null)

export function useScenarioPreview(
  path: string | undefined,
  options?: PreviewOptions,
): DescribedPreview {
  const translate = useTranslation()
  const findPreview = useScenarioPreviews()
  const preview = useSource<PreviewState | null>(
    path ? findPreview(path, options) : NO_PREVIEW,
  )

  const description = preview ? translate(`preview.${preview.status}`) : ''

  return {
    preview,
    description,
  }
}
