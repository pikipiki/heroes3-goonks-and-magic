import { plainGameText } from '../browser/game-text.mjs'
import { formatAmount } from './gameText'
import type { TavernState } from '../browser/engine/tavern-schema.mjs'
import type { Wording } from './blacksmithView.types'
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
  return Object.entries(tavernHeroes).map(([place, hero]) => ({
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

  return {
    price: tavern
      ? `${formatAmount(tavern.cost, wording.language)} ${wording.translate('tavern.goldPerHero')}`
      : '',
    guests,
    canRecruit: turn && Boolean(tavern?.canRecruit),
    entrances: entrancesOf(state),
    refusal: refusalOf(state, guests.length > 0, wording),
    rumor: plainGameText(tavern?.rumor),
  }
}
