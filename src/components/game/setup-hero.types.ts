import type React from 'react'

export type SetupHeroSelectOption = {
  value: string
  label: string
  disabled?: boolean
}

export type SetupHeroFilter = {
  id: string
  label?: string
  value?: string
  options: SetupHeroSelectOption[]
  onChange?: (value: string) => void
  disabled?: boolean
}

export type SetupHeroPlayer = {
  id: string
  name: string
  color?: string
  ready?: boolean
  faction?: string
  team?: string
  control?: string
}

export type SetupHeroStat = { label: string; value: number | string }

export type SetupHeroHero = {
  name?: string
  className?: string
  level?: number
  specialty?: string
  portrait?: string
  stats?: SetupHeroStat[]
  mana?: number
  maxMana?: number
  experience?: number
  experienceProgress?: number
}

export type SetupHeroArmySlot = {
  name?: string
  count?: number
  image?: string
  art?: React.ReactNode
  disabled?: boolean
}

export type SetupHeroInventorySlot = {
  id?: string | number
  name?: string
  slotName?: string
  reason?: string
  image?: string
  disabled?: boolean
}

export type SetupHeroSide = 'left' | 'right'

export type SetupHeroSelection = {
  side?: SetupHeroSide
  index?: number
  count?: number
}

export type SetupHeroRoute = { from?: { count?: number } }

export type SetupHeroPane = {
  name?: string
  slots: (SetupHeroArmySlot & SetupHeroInventorySlot)[]
}

export type SetupHeroQuantity = number
