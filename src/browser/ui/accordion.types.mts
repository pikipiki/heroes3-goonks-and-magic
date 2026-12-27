export interface AccordionOptions {
  readonly parent: Element
  readonly summaryText: string
  readonly content?: readonly Node[]
  readonly className?: string
  readonly open?: boolean
  readonly existingHost?: HTMLElement | null | undefined
}
