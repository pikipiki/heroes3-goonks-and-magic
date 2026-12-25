import type { ReactNode } from 'react'
import type { LobbyFaction } from '../../../browser/engine/lobby-schema.mjs'
import type { PictureLibrary } from '../../../browser/picture-library.types.mjs'
import type { TownPickerControl } from '../../../hooks/useTownPicker.types'

export interface TownChoiceContainerProps {
  readonly root: Element
  readonly library: PictureLibrary
  readonly picker: TownPickerControl
  readonly setting: string
  readonly title: string
  readonly badge?: ReactNode
  readonly towns: readonly LobbyFaction[]
  readonly chosen: number | undefined
  readonly waiting: boolean
  readonly busy?: boolean
  readonly disabled: boolean
  readonly onChoose: (town: number) => void
}
