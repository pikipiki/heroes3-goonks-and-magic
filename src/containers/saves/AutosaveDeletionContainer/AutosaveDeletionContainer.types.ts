export interface AutosaveDeletionContainerProps {
  readonly root: Element
  readonly available: boolean
  readonly deleting: boolean
  readonly onDelete: () => Promise<void>
  readonly onDeleting: (deleting: boolean) => void
}

export type DeletionPrompt = 'confirmation' | 'failure' | null
