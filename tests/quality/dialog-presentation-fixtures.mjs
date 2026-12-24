import { vi } from 'vitest'
import { firstPanel } from './first-panel.mjs'

export function mountDialog(createDialogPresentation, options = {}) {
  const root = document.createElement('div')
  document.body.append(root)
  const command = vi.fn()
  const pointer = vi.fn()
  const refresh = vi.fn()
  const dialog = createDialogPresentation({
    root,
    command,
    pointer,
    refresh,
    ...options,
  })
  const panel = firstPanel(dialog, root, '.dialog-presentation', messageState())
  const click = (selector) => panel.querySelector(selector).click()
  const choices = () => panel.querySelector('.dialog-choices')
  const choicesScroll = () => choices().scrollTop
  const scrollChoices = (top) => {
    choices().scrollTop = top
  }
  return {
    root,
    command,
    pointer,
    refresh,
    dialog,
    panel,
    click,
    choicesScroll,
    scrollChoices,
  }
}

export function messageState(presentation = {}, extra = {}) {
  return {
    mode: 'dialog',
    dialogKind: 'message',
    windowToken: 1,
    dialogPresentation: {
      title: 'Notice',
      lines: ['Hello', 'Hello', 'or', ''],
      ...presentation,
    },
    ...extra,
  }
}

export function fakeContext() {
  return {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn(),
  }
}

export function stubCanvasContext(context = fakeContext()) {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  return context
}
