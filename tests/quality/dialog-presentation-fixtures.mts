import { vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { firstPanel } from './first-panel.mts'

import type { DialogOptions } from '../../src/browser/dialog-session.mts'
import type {
  DialogData,
  NativeDialogState,
} from '../../src/browser/dialog-state.mts'
import type { CanvasContextSpyTarget } from './canvas-context-spy.types.mts'
import type {
  DialogCanvasFixture,
  DialogFixture,
  DialogFactory,
} from './dialog-presentation-fixtures.types.mts'

export function mountDialog(
  createDialogPresentation: DialogFactory,
  options: Partial<DialogOptions> = {},
): DialogFixture {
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
  const click = (selector: string): void =>
    required(
      panel.querySelector<HTMLElement>(selector),
      'dialog control',
    ).click()
  const choices = (): HTMLElement | null =>
    panel.querySelector<HTMLElement>('.dialog-choices')
  const choicesScroll = (): number =>
    required(choices(), 'dialog choices').scrollTop
  const scrollChoices = (top: number): void => {
    required(choices(), 'dialog choices').scrollTop = top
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

export function messageState(
  presentation: DialogData = {},
  extra: NativeDialogState = {},
): NativeDialogState {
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

export function fakeContext(): DialogCanvasFixture {
  return {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    getImageData: vi.fn(),
  }
}

export function stubCanvasContext<Context extends DialogCanvasFixture>(
  context: Context,
): Context
export function stubCanvasContext(): DialogCanvasFixture
export function stubCanvasContext(
  context: DialogCanvasFixture = fakeContext(),
): DialogCanvasFixture {
  vi.spyOn<CanvasContextSpyTarget, 'getContext'>(
    HTMLCanvasElement.prototype,
    'getContext',
  ).mockReturnValue(context)
  return context
}
