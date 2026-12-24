export interface ModalBoundary {
  readonly open: boolean
  readonly setOpen: (open: boolean) => void
}

export declare function useModalBoundary(
  root: Element,
): ModalBoundary | undefined
