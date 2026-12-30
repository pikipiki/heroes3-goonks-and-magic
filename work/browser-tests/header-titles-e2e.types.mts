export type HeaderBounds = {
  x: number
  y: number
  width: number
  height: number
}
export type HeaderViewport = { width: number; height: number }
export interface HeaderWords {
  [screen: string]: string | undefined
  title: string
  hint: string
  empty: string
  menu: string
  close: string
  resources: string
  intro: string
  loading: string
  kind: string
}
