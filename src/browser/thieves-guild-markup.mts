import { creaturePortrait } from './creature-portraits.mjs'
import { plainGameText } from './game-text.mjs'
import type { Language } from './locale-state.mjs'
import {
  actionDockMarkup,
  escapeUI,
  screenHeaderMarkup,
  statGridMarkup,
} from './ui/material-components.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

export interface GuildPlayer {
  readonly color: number
  readonly hero?: string
  readonly heroPortrait?: number
  readonly creatureId?: number
  readonly creature?: string
  readonly personality?: string
  readonly primarySkills?: readonly number[]
}

export interface GuildRow {
  readonly label: string
  readonly ranks?: Readonly<Record<number, number>>
}

export interface GuildData {
  readonly players?: readonly GuildPlayer[]
  readonly rows?: readonly GuildRow[]
  readonly primaryIcons?: readonly number[]
}

export type GuildViewName = 'rankings' | 'intelligence' | 'radar'

export interface GuildScreen {
  readonly data: GuildData
  readonly language: Language
  readonly view: GuildViewName
  readonly color: number | null
  readonly comparison: number | null
}

export const guildViews: readonly GuildViewName[] = [
  'rankings',
  'intelligence',
  'radar',
]

const kingdomNames = {
  fr: [
    'Rouge',
    'Bleu',
    'Ocre',
    'Vert',
    'Orange',
    'Violet',
    'Turquoise',
    'Rose',
  ],
  en: ['Red', 'Blue', 'Tan', 'Green', 'Orange', 'Purple', 'Teal', 'Pink'],
}
const kingdomCodes = {
  fr: ['Rg', 'Bl', 'Oc', 'Vt', 'Or', 'Vi', 'Tu', 'Rs'],
  en: ['Rd', 'Bl', 'Tn', 'Gr', 'Or', 'Pu', 'Te', 'Pi'],
}
const frenchLabels: Readonly<Record<string, string>> = {
  Towns: 'Villes',
  Heroes: 'Héros',
  Gold: 'Or',
  'Wood and ore': 'Bois et minerai',
  'Rare resources': 'Ressources rares',
  Obelisks: 'Obélisques',
  Artifacts: 'Artefacts',
  'Army strength': 'Puissance des armées',
  'Daily income': 'Revenus quotidiens',
}
const frenchPersonalities: Readonly<Record<string, string>> = {
  Builder: 'Constructeur',
  Warrior: 'Guerrier',
  Explorer: 'Explorateur',
}

export const gameMarkup = (value: unknown): string =>
  escapeUI(plainGameText(value ?? ''))

export const translator =
  ({ language }: Pick<GuildScreen, 'language'>) =>
  <Text,>(english: Text, french: Text): Text =>
    language === 'fr' ? french : english

export const kingdomName = (
  { language }: Pick<GuildScreen, 'language'>,
  { color }: GuildPlayer,
): string =>
  kingdomNames[language][color] || (language === 'fr' ? 'Royaume' : 'Kingdom')

export const rowName = (
  { language }: Pick<GuildScreen, 'language'>,
  { label }: GuildRow,
): string => (language === 'fr' && frenchLabels[label]) || label

const iconMarkup = (iconId: number | undefined, label: string) =>
  Number.isInteger(iconId)
    ? `<canvas width="48" height="48" data-guild-icon="${iconId}" role="img" aria-label="${gameMarkup(label)}"></canvas>`
    : ''

function playerFieldMarkup(screen: GuildScreen, compare = false) {
  const text = translator(screen)
  const players = screen.data.players || []
  const chosen = compare ? screen.comparison : screen.color
  const nobody = compare
    ? `<option value="" ${chosen === null ? 'selected' : ''}>${text('No comparison', 'Sans comparaison')}</option>`
    : ''
  const options = players.map(
    (player) =>
      `<option value="${player.color}" ${chosen === player.color ? 'selected' : ''}>${gameMarkup(kingdomName(screen, player))}</option>`,
  )
  const label = compare
    ? text('Compare with', 'Comparer avec')
    : text('Kingdom to inspect', 'Royaume à consulter')

  return `<label class="guild-player-field"><select ${compare ? 'data-guild-compare' : 'data-guild-player'} aria-label="${label}" ${players.length ? '' : 'disabled'}>${nobody}${options.join('')}</select></label>`
}

function rankingsMarkup(screen: GuildScreen) {
  const text = translator(screen)
  const players = screen.data.players || []
  const codes = kingdomCodes[screen.language]
  const headings = players.map((player) => {
    const name = gameMarkup(kingdomName(screen, player))

    return `<th scope="col" aria-label="${name}"><span class="kingdom-flag" data-color="${player.color}" aria-hidden="true"></span><abbr title="${name}">${codes[player.color] || '?'}</abbr></th>`
  })
  const unknown = `<span aria-label="${text('Unknown', 'Inconnu')}">?</span>`
  const rows = (screen.data.rows || []).map((row) => {
    const cells = players.map(({ color }) => {
      const rank = row.ranks?.[color]

      return `<td>${rank ? `<span class="guild-rank">${gameMarkup(rank)}</span>` : unknown}</td>`
    })

    return `<tr><th scope="row">${gameMarkup(rowName(screen, row))}</th>${cells.join('')}</tr>`
  })

  return `<section id="guild-rankings" class="guild-rankings" data-guild-section="rankings" role="tabpanel" aria-labelledby="guild-tab-rankings"><table aria-label="${text('Kingdom rankings', 'Classements des royaumes')}"><thead><tr><th scope="col">${text('Kingdoms', 'Royaumes')}</th>${headings.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></section>`
}

const intelligenceMarkup = (screen: GuildScreen) =>
  `<section id="guild-intelligence" class="guild-details" data-guild-section="intelligence" role="tabpanel" aria-labelledby="guild-tab-intelligence">${playerFieldMarkup(screen)}<div class="guild-profile"></div></section>`

function radarMarkup(screen: GuildScreen) {
  const explanation = translator(screen)(
    'Compare known kingdom rankings. Points farther from the centre indicate a better rank.',
    'Compare les classements connus des royaumes. Les points éloignés du centre indiquent un meilleur rang.',
  )

  return `<section id="guild-radar" class="guild-radar" data-guild-section="radar" role="tabpanel" aria-labelledby="guild-tab-radar"><div class="guild-radar-controls">${playerFieldMarkup(screen)}${playerFieldMarkup(screen, true)}</div><p class="guild-radar-explanation">${explanation}</p><p class="guild-radar-status" role="status"></p><p class="guild-radar-legend"></p><div id="guild-radar-summary" class="guild-radar-summary"></div></section>`
}

const sections: Record<GuildViewName, (screen: GuildScreen) => string> = {
  rankings: rankingsMarkup,
  intelligence: intelligenceMarkup,
  radar: radarMarkup,
}

export const sectionMarkup = (screen: GuildScreen): string =>
  sections[screen.view](screen)

export function guildMarkup(screen: GuildScreen): string {
  const text = translator(screen)
  const labels: Record<GuildViewName, string> = {
    rankings: text('Table', 'Tableau'),
    intelligence: text('Details', 'Détails'),
    radar: 'Radar',
  }
  const header = screenHeaderMarkup({
    title: text('Thieves’ Guild', 'Guilde des voleurs'),
    closeAttributes: 'data-service-back',
    closeLabel: text('Close', 'Fermer'),
  })
  const tabs = verticalTabsMarkup({
    className: 'guild-view-tabs',
    label: text('Intelligence views', 'Vues des renseignements'),
    landscapeOnly: true,
    indicatorSide: 'left',
    items: guildViews.map((name) => ({
      label: labels[name],
      selected: screen.view === name,
      attributes: `id="guild-tab-${name}" data-guild-view="${name}" aria-controls="guild-${name}"`,
    })),
  })
  const dock = actionDockMarkup(
    `<p class="guild-help" translate="no">${text('? = unknown', '? = inconnu')}</p>`,
  )

  return `${header}${tabs}<div class="guild-workspace" translate="no"></div>${dock}`
}

const primarySkills = (
  screen: GuildScreen,
): readonly { readonly name: string; readonly short: string }[] =>
  translator(screen)(
    [
      { name: 'Attack', short: 'ATK' },
      { name: 'Defense', short: 'DEF' },
      { name: 'Power', short: 'PWR' },
      { name: 'Knowledge', short: 'KNW' },
    ],
    [
      { name: 'Attaque', short: 'ATT' },
      { name: 'Défense', short: 'DÉF' },
      { name: 'Puissance', short: 'PUI' },
      { name: 'Connaissance', short: 'CON' },
    ],
  )

export const primarySkillNames = (screen: GuildScreen): readonly string[] =>
  primarySkills(screen).map(({ name }) => name)

export function profileMarkup(
  screen: GuildScreen,
  player: GuildPlayer,
): string {
  const text = translator(screen)
  const { personality = '' } = player
  const character =
    (screen.language === 'fr' && frenchPersonalities[personality]) ||
    personality ||
    '?'
  const skills = primarySkills(screen).map(({ name, short }, index) => ({
    name: short,
    value: player.primarySkills?.[index] ?? '?',
    icon: iconMarkup(screen.data.primaryIcons?.[index], name),
  }))
  const portrait =
    player.creatureId !== undefined && Number.isInteger(player.creatureId)
      ? creaturePortrait({
          id: player.creatureId,
          name: player.creature || '',
        })
      : ''
  const stats = statGridMarkup(skills, {
    label: text(
      'Best hero characteristics',
      'Caractéristiques du meilleur héros',
    ),
  })

  return `<article class="guild-profile-card"><h3>${text('Best hero', 'Meilleur héros')}</h3><div class="guild-profile-identity">${iconMarkup(player.heroPortrait, player.hero || '?')}<strong>${gameMarkup(player.hero || '?')}</strong></div></article><article class="guild-profile-card"><h3>${text('Strongest creature', 'Créature la plus puissante')}</h3><div class="guild-profile-identity">${portrait}<strong>${gameMarkup(player.creature || '?')}</strong></div><p class="guild-personality"><span>${text('Personality', 'Personnalité')}</span> ${gameMarkup(character)}</p></article>${stats}`
}
