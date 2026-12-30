export interface DefFrame extends Record<'data', Buffer> {
  name: string
  format: number
  fullWidth: number
  fullHeight: number
  width: number
  height: number
  left?: number
  top?: number
}
