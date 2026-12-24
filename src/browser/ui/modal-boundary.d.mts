export interface ModalContract {
  readonly name: string
  readonly modal: boolean
  readonly close: string
}

export interface ModalBoundary {
  readonly open: boolean
  readonly setOpen: (open: boolean) => void
}

export declare function useModalBoundary(
  root: Element,
  contract?: ModalContract,
): ModalBoundary | undefined
