import { plainGameText } from '../browser/game-text.mjs'
import { readMessage } from '../i18n/messages'
import type {
  GuildPlayer,
  ThievesGuildState,
} from '../browser/engine/thieves-guild-schema.mjs'
import type { MessageKey } from '../i18n/messages'
import type {
  GuildKingdom,
  GuildRankings,
  HeroSkill,
  InspectedKingdom,
  KingdomProfile,
  Translate,
} from './thievesGuildView.types'

type MessagePair = readonly [name: MessageKey, code: MessageKey]

export const UNKNOWN = '?'
const ENGINE_LANGUAGE = 'en'

const KINGDOMS: readonly MessagePair[] = [
  ['kingdom.red', 'kingdomCode.red'],
  ['kingdom.blue', 'kingdomCode.blue'],
  ['kingdom.tan', 'kingdomCode.tan'],
  ['kingdom.green', 'kingdomCode.green'],
  ['kingdom.orange', 'kingdomCode.orange'],
  ['kingdom.purple', 'kingdomCode.purple'],
  ['kingdom.teal', 'kingdomCode.teal'],
  ['kingdom.pink', 'kingdomCode.pink'],
]

const SKILLS: readonly MessagePair[] = [
  ['skill.attack', 'skillCode.attack'],
  ['skill.defense', 'skillCode.defense'],
  ['skill.power', 'skillCode.power'],
  ['skill.knowledge', 'skillCode.knowledge'],
]

const ENGINE_WORDS: readonly MessageKey[] = [
  'thievesGuild.towns',
  'thievesGuild.heroes',
  'thievesGuild.gold',
  'thievesGuild.woodAndOre',
  'thievesGuild.rareResources',
  'thievesGuild.obelisks',
  'thievesGuild.artifacts',
  'thievesGuild.armyStrength',
  'thievesGuild.dailyIncome',
  'thievesGuild.builder',
  'thievesGuild.warrior',
  'thievesGuild.explorer',
]

function engineWord(word: string, translate: Translate): string {
  const messageKey = ENGINE_WORDS.find(
    (wordKey) => readMessage(wordKey, ENGINE_LANGUAGE) === word,
  )

  return messageKey ? translate(messageKey) : plainGameText(word)
}

function knownText(text = ''): string {
  return plainGameText(text) || UNKNOWN
}

export function guildKingdoms(
  { players = [] }: ThievesGuildState,
  translate: Translate,
): GuildKingdom[] {
  return players.map(({ color }) => {
    const messages = KINGDOMS[color]

    const shownName = translate(messages?.[0] ?? 'kingdom.unknown')
    const shownCode = messages ? translate(messages[1]) : UNKNOWN

    return {
      color,
      name: shownName,
      code: shownCode,
    }
  })
}

export function guildRankings(
  guild: ThievesGuildState,
  translate: Translate,
): GuildRankings {
  const { players = [], rows = [] } = guild

  const kingdoms = guildKingdoms(guild, translate)
  const lines = rows.map(({ label, ranks }) => ({
    label: engineWord(label, translate),
    ranks: players.map(({ color }) => ranks?.[color] || null),
  }))

  return {
    kingdoms,
    lines,
  }
}

function heroSkills(
  { primarySkills }: GuildPlayer,
  { primaryIcons }: ThievesGuildState,
  translate: Translate,
): HeroSkill[] {
  return SKILLS.map(([name, code], index) => ({
    name: translate(name),
    code: translate(code),
    value: String(primarySkills?.[index] ?? UNKNOWN),
    icon: primaryIcons?.[index],
  }))
}

export function kingdomProfile(
  { guild, color }: InspectedKingdom,
  translate: Translate,
): KingdomProfile | null {
  const player = guild.players?.find((entry) => entry.color === color)

  if (!player) {
    return null
  }

  const hero = knownText(player.hero)
  const creature = knownText(player.creature)
  const personality = engineWord(player.personality || UNKNOWN, translate)
  const skills = heroSkills(player, guild, translate)

  return {
    hero,
    heroPortrait: player.heroPortrait,
    creature,
    creatureId: player.creatureId,
    personality,
    skills,
  }
}
