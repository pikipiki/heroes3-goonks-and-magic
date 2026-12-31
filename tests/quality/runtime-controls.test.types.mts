import type { createActionFeedback } from '../../web/action-feedback.mjs'

export interface TestButton {
  isConnected: boolean
  disabled: boolean
  setAttribute(name: string, value: string): void
  getAttribute(name: string): string | undefined
  removeAttribute(name: string): void
  closest(selector: string): TestButton | null
}

type FeedbackRoot = Parameters<typeof createActionFeedback>[0]
type ClickHandler = Parameters<FeedbackRoot['addEventListener']>[1]
export type ClickTarget = Parameters<ClickHandler>[0]['target']
export type ClickRoot = FeedbackRoot & Pick<EventTarget, 'dispatchEvent'>

export interface FeedbackFixture {
  feedback: ReturnType<typeof createActionFeedback>
  click: (target: ClickTarget) => void
}
