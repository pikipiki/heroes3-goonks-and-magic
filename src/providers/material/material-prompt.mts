import type { ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import { themed } from './themed.mts'
import { nativeElement } from './native-element.mjs'
import { render } from './root-mount.mjs'

import type { DialogProps } from '@mui/material/Dialog'
import type { PromptRequest, PromptViewProps } from './runtime.types.mjs'

function promptView({
  open,
  container,
  confirmation,
  close,
  finish,
  title,
  message,
  confirmLabel,
  cancelLabel,
  closeLabel,
}: PromptViewProps): ReactElement {
  return nativeElement(
    Dialog,
    {
      open,
      container,
      maxWidth: 'sm',
      fullWidth: true,
      disableScrollLock: true,
      closeAfterTransition: false,
      onClose: (
        _event: unknown,
        reason: Parameters<NonNullable<DialogProps['onClose']>>[1],
      ) => {
        if (reason === 'escapeKeyDown') close(false)
      },
      onTransitionExited: finish,
      slotProps: {
        root: {
          style: {
            position: 'absolute',
            pointerEvents: open ? 'auto' : 'none',
          },
        },
        backdrop: {
          style: {
            position: 'absolute',
            pointerEvents: open ? 'auto' : 'none',
          },
        },
      },
    },
    nativeElement(DialogTitle, null, title),
    nativeElement(
      DialogContent,
      null,
      nativeElement(
        DialogContentText,
        { sx: { whiteSpace: 'pre-line' } },
        message,
      ),
    ),
    nativeElement(
      DialogActions,
      null,
      confirmation
        ? nativeElement(Button, { onClick: () => close(false) }, cancelLabel)
        : null,
      nativeElement(
        Button,
        {
          variant: 'contained',
          onClick: () => close(true),
          autoFocus: true,
        },
        confirmation ? confirmLabel : closeLabel,
      ),
    ),
  )
}

function requestMaterialPrompt(
  {
    title,
    message,
    confirmLabel,
    cancelLabel,
    closeLabel,
    container: target,
  }: PromptRequest,
  confirmation: boolean,
): Promise<boolean | undefined> {
  const container =
    target || document.querySelector('#mobile-app') || document.body
  const host = document.createElement('div')
  host.dataset.uiMaterialPrompt = ''
  host.style.display = 'contents'
  container.append(host)
  const react = createRoot(host)
  let open = true,
    settled = false,
    value = false
  return new Promise((resolve) => {
    const close = (answer: boolean): void => {
      if (settled) return
      settled = true
      value = answer
      open = false
      update()
    }
    const finish = () =>
      queueMicrotask(() => {
        react.unmount()
        host.remove()
        resolve(confirmation ? value : undefined)
      })
    const update = () =>
      flushSync(() =>
        react.render(
          themed(
            promptView({
              open,
              container,
              confirmation,
              close,
              finish,
              title,
              message,
              confirmLabel,
              cancelLabel,
              closeLabel,
            }),
          ),
        ),
      )
    update()
  })
}

export function requestMaterialConfirmation(options: PromptRequest) {
  return requestMaterialPrompt(options, true)
}

export function requestMaterialNotice(options: PromptRequest) {
  return requestMaterialPrompt(options, false)
}
