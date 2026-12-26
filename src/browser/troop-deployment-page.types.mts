export interface DeploymentDirectionControl {
  readonly direction: number
  readonly button: HTMLButtonElement
  readonly label: HTMLElement
}

export interface DeploymentControl {
  readonly label: HTMLElement
  readonly rule: HTMLElement
  readonly troop: HTMLSelectElement
  readonly count: HTMLInputElement
  readonly range: HTMLInputElement
  readonly decrease: HTMLButtonElement
  readonly increase: HTMLButtonElement
  readonly max: HTMLButtonElement
  readonly takeBack: HTMLInputElement
  readonly summary: HTMLElement
  readonly confirm: HTMLButtonElement
  readonly back: HTMLButtonElement
}

export interface DeploymentPage {
  readonly controls: DeploymentControl
  readonly directions: readonly DeploymentDirectionControl[]
  readonly title: HTMLElement
  readonly quantityLabel: HTMLElement
  readonly targetLabel: HTMLElement
  readonly returnLabel: HTMLElement
}

export type LayoutAttributes = Readonly<Record<string, string | true>>
export type LayoutChild = HTMLElement | string
