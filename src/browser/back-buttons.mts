import {
  installScreenComponents,
  refreshScreenComponents,
} from './ui/components.mjs'
export const normalizeReturnControls = refreshScreenComponents

export function standardizeBackButtons(
  scope: Element = document.body,
): () => void {
  const components = installScreenComponents(scope)

  return () => components.dispose()
}
