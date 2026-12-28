import {
  installScreenComponents,
  refreshScreenComponents,
} from './ui/components.mjs'
export const normalizeReturnControls = refreshScreenComponents

export function standardizeBackButtons(
  scope: HTMLElement = document.body,
): () => void {
  const components = installScreenComponents(scope)

  return () => components.dispose()
}
