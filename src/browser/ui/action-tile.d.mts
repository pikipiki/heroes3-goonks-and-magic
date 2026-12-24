export interface ActionTileOptions {
  readonly className?: string
  readonly cellClassName?: string
  readonly captionClassName?: string
  readonly iconSrc?: string
  readonly label?: string
  readonly disabled?: boolean
  readonly withCell?: boolean
}

export interface ActionTile {
  readonly root: HTMLElement
  readonly button: HTMLButtonElement
}

export declare function createActionTile(
  options?: ActionTileOptions,
): ActionTile
