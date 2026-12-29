import { copy, language } from './troop-sheet-copy.mjs'

export const stats = [
  { key: 'attack', name: copy.attack, value: 14, max: 20 },
  { key: 'defense', name: copy.defense, value: 13, max: 20 },
  { key: 'damage', name: copy.damage, value: '4–7', average: 5.5, max: 10 },
  { key: 'health', name: copy.health, value: 22, max: 30 },
  { key: 'speed', name: copy.speed, value: 7, max: 10 },
]
export const currentRank = 4
export const experience = 7750
export const thresholds = [
  0, 1000, 2400, 4000, 6000, 8000, 10400, 13000, 15600, 18600, 22000,
]
export const maxRank = thresholds.length - 1
export const milestones = [
  { rank: 1, stat: 'attack', amount: 1 },
  { rank: 3, stat: 'defense', amount: 2 },
  { rank: 4, stat: 'attack', amount: 2 },
  { rank: 5, stat: 'speed', amount: 1 },
  { rank: 7, stat: 'attack', amount: 2 },
  { rank: 8, power: copy.retaliation },
  { rank: 10, stat: 'health', amount: 3 },
]
const numberFormat = new Intl.NumberFormat(language, { useGrouping: 'always' })
export const nextThreshold = thresholds[currentRank + 1]

export const formatExperience = (amount: number): string =>
  numberFormat.format(amount) + ' XP'
