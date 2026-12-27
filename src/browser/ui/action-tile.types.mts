export interface ActionTileOptions {
  readonly className?: string
  readonly cellClassName?: string
  readonly captionClassName?: string
  readonly iconSrc?: string
  readonly label?: string
  readonly disabled?: boolean
  readonly withCell?: boolean
  readonly onClick?: (event: MouseEvent) => void
}

export interface ActionTile {
  readonly root: HTMLElement
  readonly button: HTMLButtonElement
}
