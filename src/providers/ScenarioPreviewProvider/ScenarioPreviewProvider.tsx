import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import type { PreviewLibrary } from '../../browser/scenario-preview-source.types.mjs'
import type { ScenarioPreviewProviderProps } from './ScenarioPreviewProvider.types'

const PreviewContext = createContext<PreviewLibrary | null>(null)

export function useScenarioPreviews(): PreviewLibrary {
  const previews = useContext(PreviewContext)

  if (!previews) {
    throw new Error('ScenarioPreviewProvider is missing')
  }

  return previews
}

export function ScenarioPreviewProvider({
  previews,
  children,
}: ScenarioPreviewProviderProps): ReactNode {
  return <PreviewContext value={previews}>{children}</PreviewContext>
}
