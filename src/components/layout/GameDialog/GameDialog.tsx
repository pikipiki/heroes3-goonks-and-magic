import { useOpeningCount } from '../../../hooks/useOpeningCount'
import { Dialog } from '../../../ui/components.mjs'
import type { CSSProperties, ReactNode } from 'react'
import type { GameDialogProps } from './GameDialog.types'

const ESCAPE = 'escapeKeyDown'

export function GameDialog({
  open,
  container,
  labelledBy,
  surface = {},
  fitted = false,
  children,
  onClose,
  onClosed = () => {},
}: GameDialogProps): ReactNode {
  const opening = useOpeningCount(open)
  const style: CSSProperties = {
    position: 'absolute',
    pointerEvents: open ? 'auto' : 'none',
  }

  function closeOnEscape(_event: unknown, reason: string): void {
    if (reason === ESCAPE) {
      onClose()
    }
  }

  return (
    <Dialog
      key={opening}
      open={open}
      container={container}
      maxWidth={fitted ? 'sm' : false}
      fullWidth={fitted}
      disableScrollLock
      closeAfterTransition={false}
      aria-labelledby={labelledBy}
      slotProps={{
        root: { style },
        backdrop: { style },
        paper: surface,
        transition: { onExited: onClosed },
      }}
      onClose={closeOnEscape}
    >
      {children}
    </Dialog>
  )
}
