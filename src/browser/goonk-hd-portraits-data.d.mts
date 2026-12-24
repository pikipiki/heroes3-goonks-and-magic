export interface PortraitCrop {
  readonly file: string
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

declare const portraits: Readonly<Record<string, PortraitCrop>>
export default portraits
