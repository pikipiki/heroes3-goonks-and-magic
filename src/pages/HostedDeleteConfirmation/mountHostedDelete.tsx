import { HostedDeleteActions } from '../../components/online/HostedDeleteActions/HostedDeleteActions'
import { HostedDeleteCopy } from '../../components/online/HostedDeleteCopy/HostedDeleteCopy'
import { renderScreen } from '../../ui/runtime.mjs'

import type { HostedDeleteConfirmationLabels } from './mountHostedDelete.types'

export function showHostedDeleteConfirmation(
  host: Element,
  {
    cancelLabel,
    confirmLabel,
    explanation,
    title,
  }: HostedDeleteConfirmationLabels,
): void {
  renderScreen(
    host,
    <HostedDeleteCopy
      title={title}
      explanation={explanation}
      actions={
        <HostedDeleteActions
          cancelLabel={cancelLabel}
          confirmLabel={confirmLabel}
          busy={false}
        />
      }
    />,
  )
}
