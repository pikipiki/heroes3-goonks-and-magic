import { HostedDeleteCopy } from '../../components/online/HostedDeleteCopy/HostedDeleteCopy'
import { renderScreen } from '../../ui/runtime.mjs'

import type { HostedDeleteConfirmationLabels } from './mountHostedDelete.types'

export function showHostedDeleteConfirmation(
  host: Element,
  { explanation, title }: HostedDeleteConfirmationLabels,
): void {
  renderScreen(
    host,
    <HostedDeleteCopy title={title} explanation={explanation} />,
  )
}
