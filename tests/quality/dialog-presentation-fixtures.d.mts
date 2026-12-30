import type { Mock } from 'vitest'

import type { createDialogPresentation } from '../../src/browser/dialog-presentation.mts'
import type { DialogOptions } from '../../src/browser/dialog-session.mts'
import type {
  DialogData,
  NativeDialogState,
} from '../../src/browser/dialog-state.mts'

type FixtureMock = Mock<(...args: unknown[]) => unknown>

interface DialogFixture {
  root: HTMLDivElement
  command: FixtureMock
  pointer: FixtureMock
  refresh: FixtureMock
  dialog: ReturnType<typeof createDialogPresentation>
  panel: HTMLElement
  click(selector: string): void
  choicesScroll(): number
  scrollChoices(offset: number): void
}

interface DialogCanvasFixture {
  clearRect: FixtureMock
  drawImage: FixtureMock
  getImageData: FixtureMock
}

export function mountDialog(
  create: typeof createDialogPresentation,
  options?: Partial<DialogOptions>,
): DialogFixture

export function messageState(
  presentation?: DialogData,
  extra?: NativeDialogState,
): NativeDialogState

export function fakeContext(): DialogCanvasFixture

export function stubCanvasContext<Context extends DialogCanvasFixture>(
  context: Context,
): Context

export function stubCanvasContext(): DialogCanvasFixture
