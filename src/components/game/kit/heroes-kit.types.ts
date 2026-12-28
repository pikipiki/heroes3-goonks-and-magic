import type { Key, ReactNode, MouseEvent } from 'react'
import type { BoxProps } from '@mui/material/Box'
import type { ButtonProps } from '@mui/material/Button'
import type { AccordionProps } from '@mui/material/Accordion'

export interface HeroesPanelProps extends Omit<BoxProps, 'title'> {
  children?: ReactNode
  title?: ReactNode
  className?: string
  ornate?: boolean
}

export interface HeroesButtonProps extends ButtonProps {
  tone?: string
  children?: ReactNode
  [key: string]: unknown
}

export interface HeroesCloseProps extends ButtonProps {
  label?: string
  [key: string]: unknown
}

export type ResourceCostMap = Record<string, number>

export interface ResourceCostProps {
  cost: ResourceCostMap
  iconURL: (key: string) => string
  labels?: Readonly<Record<string, string | undefined>> | undefined
  className?: string
  includeZero?: boolean
}

export interface ResourceStripProps {
  resources: ResourceCostMap
  iconURL: (key: string) => string
  labels?: Readonly<Record<string, string | undefined>> | undefined
}

export interface PortraitData {
  file: string
  x: number
  y: number
  w: number
  h: number
}

export interface CreatureArtProps {
  portrait: PortraitData
  label: string
  assetURL: (file: string) => string
}

export interface EvolutionCardProps extends Omit<ButtonProps, 'name'> {
  name: ReactNode
  tier: ReactNode
  selected?: boolean
  onClick?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined
  children?: ReactNode
  [key: string]: unknown
}

export interface StatEntry {
  label: string
  value: ReactNode
}

export interface StatGridProps {
  stats: readonly StatEntry[]
}

export interface QuantityControlProps {
  value: number
  onChange?: ((next: number) => void) | undefined
  max: number
  label?: string
  disabled?: boolean
}

export interface ActionDockProps {
  children?: ReactNode
}

export interface ScreenShellProps {
  title?: ReactNode
  chrome?: ReactNode
  children?: ReactNode
  actions?: ReactNode
  commands?: ReactNode
  onClose?: () => void | undefined
}

export interface PurchaseSummaryProps {
  available: number
  cost: ResourceCostMap
  quantity: number
  iconURL: (key: string) => string
  labels?: Readonly<Record<string, string | undefined>> | undefined
  onQuantity?: (next: number) => void | undefined
  stockLabel?: string
  priceLabel?: string
  quantityLabel?: string
  totalLabel?: string
}

export interface ArmySlotProps {
  name?: ReactNode
  count?: ReactNode
  selected?: boolean
  onClick?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined
  children?: ReactNode
  emptyLabel?: string
}

export interface ChoiceTileProps extends Omit<ButtonProps, 'name'> {
  name?: ReactNode
  subtitle?: ReactNode
  selected?: boolean
  onClick?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined
  children?: ReactNode
  [key: string]: unknown
}

export interface ConfirmDialogProps {
  open: boolean
  title?: ReactNode
  children?: ReactNode
  onClose?: () => void | undefined
  onConfirm?: () => void | undefined
  cancelLabel?: string
  confirmLabel?: string
}

export interface DataTableColumn {
  key: string
  label: ReactNode
}

export interface HeroesDataTableProps {
  label: string
  columns: readonly DataTableColumn[]
  rows: readonly Record<string, ReactNode>[]
  rowKey?: string
}

export interface HeroesAccordionProps extends Omit<
  AccordionProps,
  'children' | 'title'
> {
  title?: ReactNode
  icon?: ReactNode
  children?: ReactNode
  [key: string]: unknown
}
