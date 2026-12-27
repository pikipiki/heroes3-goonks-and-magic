import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  HeroSheetVitalView,
  HeroSheetVitalsProps,
} from '../components/hero/HeroSheetVitals/HeroSheetVitals.types.js'
import type { HenchmanUnit } from './henchman-sheet.types.mjs'
import type { HeroSheet, TroopUnit } from './hero-sheet-data.mjs'

export type HeroPortrait = (unit: TroopUnit | HenchmanUnit) => Node | null

function vitalView(
  text: string,
  iconIndex: number | undefined,
): HeroSheetVitalView {
  if (typeof iconIndex !== 'number' || !Number.isInteger(iconIndex)) {
    return { text }
  }

  return { text, iconIndex }
}

export function heroVitalsView(hero: HeroSheet): HeroSheetVitalsProps {
  const language = getLanguage()
  const manaUnit = readMessage('heroSheet.manaUnit', language)
  const { experience, experienceIcon, mana, manaIcon, manaLimit } = hero
  const manaText = `${mana ?? 0} / ${manaLimit ?? 0} ${manaUnit}`
  const manaView = vitalView(manaText, manaIcon)
  if (experience === undefined) {
    return { mana: manaView }
  }

  const experienceUnit = readMessage('heroSheet.experienceUnit', language)
  const experienceText = `${experience.toLocaleString()} ${experienceUnit}`
  const experienceView = vitalView(experienceText, experienceIcon)

  return { mana: manaView, experience: experienceView }
}
