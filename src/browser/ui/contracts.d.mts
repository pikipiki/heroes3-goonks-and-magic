export interface ModalContract {
  readonly name: string
  readonly modal?: boolean
  readonly close?: string
}

export declare const screenContract: (
  element: Element,
) => ModalContract | undefined
