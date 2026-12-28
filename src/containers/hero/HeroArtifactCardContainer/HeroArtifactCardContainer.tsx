import { HeroArtifactCard } from '../../../components/hero/HeroArtifactCard/HeroArtifactCard'
import { useSource } from '../../../hooks/useSource'
import type { ReactNode } from 'react'
import type { HeroArtifactCardContainerProps } from './HeroArtifactCardContainer.types'

export function HeroArtifactCardContainer({
  state,
  actions,
  dock,
}: HeroArtifactCardContainerProps): ReactNode {
  const view = useSource(state)
  const { controls } = view
  const combination = controls.kind === 'item' ? controls.combination : null

  function combine(): void {
    if (combination) {
      actions.combine(combination.kind)
    }
  }

  const commands = { ...actions, combine }

  return <HeroArtifactCard view={view} actions={commands} dock={dock} />
}
