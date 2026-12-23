import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import LinearProgress from '@mui/material/LinearProgress'
import Stack from '@mui/material/Stack'
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles'
import React from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { heroesTheme } from './theme.mjs'

const placed = { position: 'absolute' }

function StatusDialog({ open, content, container, onClosed }) {
  const { title, message, busy, actions } = content
  return (
    <Dialog
      open={open}
      container={container}
      maxWidth="sm"
      fullWidth
      disableScrollLock
      closeAfterTransition={false}
      onTransitionExited={onClosed}
      slotProps={{
        root: { translate: 'no', style: placed },
        backdrop: { style: placed },
      }}
    >
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ width: '100%' }}>
          <DialogContentText role="status">{message}</DialogContentText>
          {busy && <LinearProgress aria-label={title} />}
        </Stack>
      </DialogContent>
      <DialogActions>
        {actions.map(({ label, primary, onClick }) => (
          <Button
            key={label}
            variant={primary ? 'contained' : 'outlined'}
            onClick={onClick}
          >
            {label}
          </Button>
        ))}
      </DialogActions>
    </Dialog>
  )
}

export function openMaterialStatus(first) {
  const container = document.querySelector('#mobile-viewport') ?? document.body
  const host = document.createElement('div')
  host.dataset.uiMaterialPrompt = ''
  container.append(host)
  const react = createRoot(host)
  let content = first
  const dispose = () =>
    queueMicrotask(() => {
      react.unmount()
      host.remove()
    })
  const render = (open) =>
    flushSync(() =>
      react.render(
        <StyledEngineProvider enableCssLayer>
          <ThemeProvider theme={heroesTheme}>
            <StatusDialog
              open={open}
              content={content}
              container={container}
              onClosed={dispose}
            />
          </ThemeProvider>
        </StyledEngineProvider>,
      ),
    )
  render(true)
  return {
    update(next) {
      content = next
      render(true)
    },
    close: () => render(false),
  }
}
