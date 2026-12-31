export type ChromeCalls = {
  heroSummary: HTMLElement[][]
  purchase: HTMLElement[]
  rail: HTMLElement[]
}
export interface MeasuredHeader
  extends Node, Pick<HTMLElement, 'className' | 'append'> {
  getBoundingClientRect(): Pick<DOMRect, 'height'>
}
export interface MountedKingdom {
  root: HTMLElement
  header: MeasuredHeader
  calendar: HTMLDivElement
  size: { width: number; height: number }
}
