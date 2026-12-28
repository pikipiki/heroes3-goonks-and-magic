import { useOpeningCount } from '../../../hooks/useOpeningCount'
import { Dialog } from '../../../components/material/components.mjs'
import type { CSSProperties, ReactNode, SyntheticEvent } from 'react'
import type { GameDialogProps } from './GameDialog.types'

const ESCAPE = 'escapeKeyDown'

function keepInside(event: SyntheticEvent): void {
  event.stopPropagation()
}

const ISOLATION = {
  onKeyDown: keepInside,
  onPointerDown: keepInside,
  onPointerMove: keepInside,
  onPointerUp: keepInside,
  onMouseDown: keepInside,
  onMouseMove: keepInside,
  onMouseUp: keepInside,
  onTouchStart: keepInside,
  onTouchMove: keepInside,
  onTouchEnd: keepInside,
  onWheel: keepInside,
}

export function GameDialog({
  open,
  container,
  labelledBy,
  surface = {},
  fitted = false,
  isolated = false,
  children,
  onClose,
  onClosed = () => {},
}: GameDialogProps): ReactNode {
  const opening = useOpeningCount(open)
  const style: CSSProperties = {
    position: 'absolute',
    pointerEvents: open ? 'auto' : 'none',
  }
  const root = { style, inert: !open }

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
        root: isolated ? { ...ISOLATION, ...root } : root,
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
