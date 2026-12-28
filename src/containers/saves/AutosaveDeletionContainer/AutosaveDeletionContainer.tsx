import { useState } from 'react'
import { PromptDialog } from '../../../components/feedback/PromptDialog/PromptDialog'
import { useTranslation } from '../../../hooks/useTranslation'
import { Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type {
  AutosaveDeletionContainerProps,
  DeletionPrompt,
} from './AutosaveDeletionContainer.types'

export function AutosaveDeletionContainer({
  root,
  available,
  deleting,
  onDelete,
  onDeleting,
}: AutosaveDeletionContainerProps): ReactNode {
  const [prompt, setPrompt] = useState<DeletionPrompt>(null)
  const translate = useTranslation()

  function closePrompt(): void {
    setPrompt(null)
  }

  async function deleteAutosave(): Promise<void> {
    closePrompt()
    onDeleting(true)

    try {
      await onDelete()
    } catch {
      onDeleting(false)
      setPrompt('failure')
    }
  }

  return (
    <>
      {available && (
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          disabled={deleting}
          onClick={() => setPrompt('confirmation')}
        >
          {translate('saves.deleteAutosave')}
        </Button>
      )}
      <PromptDialog
        open={prompt === 'confirmation'}
        container={root}
        title={translate('saves.autosave')}
        message={translate('saves.deleteQuestion')}
        confirmLabel={translate('common.delete')}
        cancelLabel={translate('common.cancel')}
        onConfirm={() => void deleteAutosave()}
        onCancel={closePrompt}
      />
      <PromptDialog
        open={prompt === 'failure'}
        container={root}
        title={translate('saves.autosave')}
        message={translate('saves.deleteFailed')}
        confirmLabel={translate('common.close')}
        onConfirm={closePrompt}
        onCancel={closePrompt}
      />
    </>
  )
}
