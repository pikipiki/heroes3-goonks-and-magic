export interface RoomWording {
  readonly more: string
  readonly classic: string
  readonly views: Readonly<
    Record<string, readonly [heading: string, action: string]>
  >
}
