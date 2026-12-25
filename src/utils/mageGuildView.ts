import { plainGameText } from '../browser/game-text.mjs'
import type {
  GuildSpell,
  MageGuildState,
} from '../browser/engine/mage-guild-schema.mjs'
import type { MageGuildScreenState } from '../browser/mage-guild.mjs'
import type {
  EmptyShelfReason,
  GuildShelf,
  MageGuildView,
  ShelfSpell,
} from './mageGuildView.types'

type SpellPicture = (spellId: number) => string

function emptyReason(
  { built, levels }: MageGuildState,
  level: number,
): EmptyShelfReason {
  if (level <= built) {
    return 'noSpells'
  }

  return level <= levels ? 'notBuilt' : 'unavailable'
}

function describe(spell: GuildSpell, pictureOf: SpellPicture): ShelfSpell {
  const name = plainGameText(spell.name)
  const description = plainGameText(spell.description)
  const picture = pictureOf(spell.id)

  return {
    id: spell.id,
    name,
    description,
    picture,
  }
}

function shelfOf(
  { guild, level, spellId }: MageGuildScreenState,
  pictureOf: SpellPicture,
): GuildShelf {
  const { allSpells, spells = [], canResearch = false } = guild

  if (allSpells) {
    return { kind: 'all', place: allSpells }
  }

  const shown = spells.filter((spell) => spell.level === level)
  const chosen = shown.find((spell) => spell.id === spellId) ?? shown[0]

  if (!chosen) {
    const reason = emptyReason(guild, level)

    return { kind: 'empty', reason }
  }

  const selected = describe(chosen, pictureOf)

  const shownSpells = shown.map((spell) => describe(spell, pictureOf))

  return {
    kind: 'spells',
    spells: shownSpells,
    selected,
    place: chosen,
    canResearch,
  }
}

export function mageGuildView(
  screen: MageGuildScreenState,
  pictureOf: SpellPicture,
): MageGuildView {
  const count = Math.max(1, screen.guild.levels)

  const shelf = shelfOf(screen, pictureOf)

  const shownLevels = Array.from(
    { length: count },
    (_level, index) => index + 1,
  )

  return {
    levels: shownLevels,
    shelf,
  }
}
