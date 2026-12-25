import {
  hasWaitingTroops,
  heroAt,
  mustKeepOne,
  selectedLimit,
  showsTroops,
  slotsOf,
} from './exchange-data.mjs'
import { translate } from './exchange-slot-markup.mjs'
import type { DrawnExchange } from './exchange-slot-markup.mjs'

function joiningText(screen: DrawnExchange) {
  if (!hasWaitingTroops(screen.session))
    return translate(
      screen,
      'Troupe prête ! Ferme (✕) pour continuer l’aventure.',
      'Unit ready! Close (✕) to continue.',
    )

  return screen.session.joinExchanged
    ? translate(
        screen,
        'Échange effectué. Confirme l’échange pour continuer ; les troupes restées à gauche ne te suivront pas.',
        'Swap done. Confirm the exchange to continue; units left on the left will not follow you.',
      )
    : translate(
        screen,
        'Sélectionne une troupe à transférer, ou clique sur « Ne rien transférer » pour continuer sans elle.',
        'Select a unit to transfer, or tap “Transfer nothing” to continue without it.',
      )
}

function firstChoiceText(screen: DrawnExchange) {
  const { session } = screen
  if (session.joining) return joiningText(screen)

  if (!showsTroops(session))
    return translate(
      screen,
      'Choisis un objet à transférer.',
      'Choose an item to transfer.',
    )

  return session.heroes.every(({ owned }) => owned)
    ? translate(
        screen,
        'Choisis une troupe à transférer.',
        'Choose a unit to transfer.',
      )
    : translate(
        screen,
        'Choisis une de tes troupes à donner à ton allié.',
        'Choose one of your units to give to your ally.',
      )
}

const keepOneText = (screen: DrawnExchange) =>
  translate(
    screen,
    'Chaque héros doit garder au moins une créature.',
    'Each hero must keep at least one creature.',
  )

const noDestinationText = (screen: DrawnExchange) =>
  screen.session.troopsOnly
    ? translate(screen, 'Aucun emplacement compatible.', 'No compatible slot.')
    : translate(
        screen,
        'Aucun emplacement compatible chez l’autre héros.',
        'No compatible slot on the other hero.',
      )

const destinationText = (screen: DrawnExchange) =>
  screen.session.troopsOnly
    ? translate(
        screen,
        'Choisis un emplacement en surbrillance.',
        'Choose a highlighted slot.',
      )
    : translate(
        screen,
        'Choisis un emplacement en surbrillance chez l’autre héros.',
        'Choose a highlighted slot on the other hero.',
      )

function swapText(screen: DrawnExchange) {
  if (!showsTroops(screen.session))
    return translate(
      screen,
      'Les deux objets vont changer de héros.',
      'Both items will swap heroes.',
    )

  return screen.session.troopsOnly
    ? translate(
        screen,
        'Les deux troupes vont être échangées.',
        'Both units will swap places.',
      )
    : translate(
        screen,
        'Les deux troupes vont changer de héros.',
        'Both units will swap heroes.',
      )
}

function transferText(screen: DrawnExchange) {
  if (!showsTroops(screen.session))
    return translate(
      screen,
      'L’objet va rejoindre l’autre héros.',
      'The item will join the other hero.',
    )

  return screen.session.troopsOnly
    ? translate(
        screen,
        'Les créatures vont rejoindre votre armée.',
        'The creatures will join your army.',
      )
    : translate(
        screen,
        'Les créatures vont rejoindre l’autre héros.',
        'The creatures will join the other hero.',
      )
}

export function instructionText(screen: DrawnExchange): string {
  const { choice, session } = screen
  const { item, limit, swap, target } = choice
  const { destination, quantity, source } = session
  if (!session.turn)
    return translate(screen, 'Disponible à ton tour', 'Available on your turn')

  if (!item || !source) return firstChoiceText(screen)

  const troops = showsTroops(session)
  const hero = heroAt(session, source.side)
  if (troops && hero.withdrawAllowed === false && !target)
    return translate(
      screen,
      'Réorganise cette garnison ; ses troupes ne peuvent pas sortir.',
      'Rearrange this garrison; its units cannot leave.',
    )

  const keepsOne =
    troops && mustKeepOne(hero) && destination?.side !== source.side
  const hasDestination = [0, 1].some((side) =>
    slotsOf(session, side)?.some(
      (slot) => selectedLimit(session, side, slot) > 0,
    ),
  )
  if (!hasDestination)
    return keepsOne ? keepOneText(screen) : noDestinationText(screen)

  if (!target) return destinationText(screen)

  if (swap) return swapText(screen)

  return keepsOne && quantity >= limit
    ? keepOneText(screen)
    : transferText(screen)
}
