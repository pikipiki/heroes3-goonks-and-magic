import type { ReactNode } from 'react'
import type { TavernServices } from '../../../browser/mobile-tavern.mjs'
import type { TavernView } from '../../../utils/tavernView.types'

export type TavernContainerProps = Pick<TavernServices, 'pressScene' | 'state'>

export type TavernExtrasProps = Pick<TavernServices, 'pressScene'> &
  Pick<TavernView, 'entrances' | 'rumor'> & { readonly children: ReactNode }
