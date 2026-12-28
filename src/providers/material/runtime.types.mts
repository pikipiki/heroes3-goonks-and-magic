import type { MaterialMenu } from '../../browser/ui/mui-runtime.mjs'
import type Button from '@mui/material/Button'
import type IconButton from '@mui/material/IconButton'
import type { ForwardRefExoticComponent, RefAttributes } from 'react'
import type { NativeNodeSnapshot } from '../../utils/rendered-nodes.types.mjs'
import type { ButtonProps } from '@mui/material/Button'
import type { IconButtonProps } from '@mui/material/IconButton'
import type { ReactNode, CSSProperties } from 'react'
import type { Root } from 'react-dom/client'
import type { ReactNodeProps } from '../../utils/rendered-nodes.types.mjs'
import type { MaterialDialogOptions } from '../../browser/ui/mui-runtime.mjs'

export type NativeDomElement = HTMLElement | SVGElement
export type NativeClickComponent = typeof Button | typeof IconButton
export type NativeInputValue =
  string | number | boolean | Record<string, string>
export type FieldAttributes = Partial<Record<string, NativeInputValue>>

export interface NativeFieldProps {
  readonly input: FieldAttributes
}

export interface ChoiceFieldProps extends NativeFieldProps {
  readonly label?: readonly ReactNode[]
  readonly labelProps?: ReactNodeProps
  readonly standalone?: boolean
}

export interface NativeButtonProps {
  readonly component: NativeClickComponent
  readonly props: (ButtonProps & IconButtonProps) | ReactNodeProps
  readonly children: readonly ReactNode[]
  readonly tooltip?: ReactNode
}

export interface NativeListProps {
  readonly props: ReactNodeProps
  readonly items: readonly NativeDomElement[]
}

export interface NativeSplitProps {
  readonly props: ReactNodeProps
  readonly confirmNode: HTMLButtonElement | null
  readonly selectNode: HTMLSelectElement | null
}

export interface NativeAccordionProps {
  readonly props: ReactNodeProps
  readonly summary: NativeDomElement | null
  readonly content: readonly Node[]
}

export interface NativeRootRecord {
  readonly host: DocumentFragment
  readonly react: Root
  connected: boolean
}

export interface RuntimeDialogOptions extends MaterialDialogOptions {
  readonly ariaLabel?: string | undefined
  readonly ariaLabelledby?: string | undefined
  readonly ariaDescribedby?: string | undefined
}

export interface RuntimeDialogBoundary {
  readonly anchor: Comment | null
  readonly dialogRoot: HTMLElement | null
  readonly open: boolean
  readonly setOpen: (value: boolean) => void
  readonly update: (options?: RuntimeDialogOptions) => void
  readonly dispose: () => void
}

export interface PromptRequest {
  readonly container?: Element
  readonly title: string
  readonly message: string
  readonly confirmLabel?: string | undefined
  readonly cancelLabel?: string | undefined
  readonly closeLabel?: string | undefined
}

export interface NativePaperProps {
  readonly children?: ReactNode
  readonly ownerState?: unknown
  readonly as?: unknown
  readonly elevation?: unknown
  readonly className: string
  readonly role?: string
  readonly tabIndex?: number
}

export interface NativeContainerProps {
  readonly children?: ReactNode
  readonly ownerState?: unknown
  readonly style?: CSSProperties
  readonly onFocus?: EventListener
  readonly tabIndex?: number
}

export interface RangeSteps {
  readonly min: number
  readonly max: number
  readonly step: number | null
}

export interface NativeListOption {
  readonly value: string
  readonly label: string | null
  readonly disabled: boolean
  readonly selected: boolean
}

export interface PromptViewProps extends PromptRequest {
  readonly open: boolean
  readonly container: Element
  readonly confirmation: boolean
  readonly close: (answer: boolean) => void
  readonly finish: () => void
}

export interface DialogOwner {
  readonly nativeRoot: HTMLElement
  readonly originalAttributes: Map<string, string | null>
  readonly appliedAttributes: Map<string, string>
  readonly addedClasses: Set<string>
  readonly originalStyles: Map<string, readonly [string, string]>
  options: RuntimeDialogOptions
  react: Root | null
  host: HTMLDivElement | null
  anchor: Comment | null
  open: boolean
  disposed: boolean
  paperHost: HTMLDivElement | null
  modalRoot: HTMLElement | null
}

export interface DialogSlots {
  readonly paper: ForwardRefExoticComponent<
    NativePaperProps & RefAttributes<HTMLElement>
  >
  readonly container: ForwardRefExoticComponent<
    NativeContainerProps & RefAttributes<HTMLElement>
  >
}

export interface MountedRoot {
  readonly react: Root
  snapshot: NativeNodeSnapshot[]
}

export type NativeListener = readonly [
  string,
  EventListenerOrEventListenerObject | null,
  AddEventListenerOptions | boolean | undefined,
]

export type RuntimeMaterialMenu = Omit<MaterialMenu, 'list'> & {
  readonly list: HTMLElement | null
}

export interface NativeRangeValue extends RangeSteps {
  readonly value: number
  readonly disabled: boolean
}
