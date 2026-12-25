import { plainGameText } from '../browser/game-text.mjs'
import { formatAmount } from './gameText'
import type { TavernState } from '../browser/engine/tavern-schema.mjs'
import type { Wording } from './gameText.types'
import type {
  EntranceName,
  TavernEntrance,
  TavernGuest,
  TavernView,
} from './tavernView.types'

const ENTRANCES: readonly EntranceName[] = ['thievesGuild', 'invite']

function guestsOf(
  { tavernHeroes = {} }: TavernState,
  { translate }: Wording,
): readonly TavernGuest[] {
  const heroesByPlace = Object.entries(tavernHeroes)

  return heroesByPlace.map(([place, hero]) => ({
    place: Number(place),
    heroId: hero.id,
    name: plainGameText(hero.name),
    description: `${plainGameText(hero.className)} · ${translate('tavern.level')} ${hero.level}`,
  }))
}

function entrancesOf({ tavern }: TavernState): readonly TavernEntrance[] {
  return ENTRANCES.flatMap((name) => {
    const area = tavern?.[name]

    return area ? [{ name, area }] : []
  })
}

function refusalOf(
  { turn, tavern }: TavernState,
  hasGuests: boolean,
  { translate }: Wording,
): string {
  if (!turn) {
    return translate('tavern.notYourTurn')
  }

  if (tavern?.canRecruit || !hasGuests) {
    return ''
  }

  return plainGameText(tavern?.recruitReason || translate('tavern.unavailable'))
}

export function tavernView(state: TavernState, wording: Wording): TavernView {
  const { turn = false, tavern } = state
  const guests = guestsOf(state, wording)

  const price = tavern
    ? `${formatAmount(tavern.cost, wording.language)} ${wording.translate('tavern.goldPerHero')}`
    : ''
  const canRecruit = turn && Boolean(tavern?.canRecruit)
  const entrances = entrancesOf(state)
  const refusal = refusalOf(state, guests.length > 0, wording)
  const rumor = plainGameText(tavern?.rumor)

  return {
    price,
    guests,
    canRecruit,
    entrances,
    refusal,
    rumor,
  }
}
