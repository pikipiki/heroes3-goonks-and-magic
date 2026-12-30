import type { Mock } from 'vitest'

import type { createDialogPresentation } from '../../src/browser/dialog-presentation.mts'

export type DialogFactory = typeof createDialogPresentation

export type FixtureMock = Mock<(...args: unknown[]) => unknown>

export interface DialogFixture {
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

export interface DialogCanvasFixture {
  clearRect: FixtureMock
  drawImage: FixtureMock
  getImageData: FixtureMock
}
