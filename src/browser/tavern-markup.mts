import { plainGameText } from './game-text.mjs'
import { getLanguage } from './locale-state.mjs'
import type { NativeDialogState, NativeRect } from './native-dialog.mjs'
import { escapeUI } from './ui/material-components.mjs'

export interface TavernHero {
  readonly id?: number | null
  readonly name?: unknown
  readonly className?: unknown
  readonly level?: number | null
  readonly rect?: NativeRect | null
}

export interface TavernOffer {
  readonly canRecruit?: boolean
  readonly recruitReason?: string
  readonly cost?: number | null
  readonly rumor?: string
  readonly thievesGuild?: NativeRect | null
  readonly invite?: NativeRect | null
}

export interface TavernState extends NativeDialogState {
  readonly turn?: boolean
  readonly tavern?: TavernOffer | null
  readonly tavernHeroes?: Readonly<Record<string, TavernHero>> | null
}

const translate = (french: string, english: string) =>
  getLanguage() === 'fr' ? french : english

const escape = (value: unknown) => escapeUI(plainGameText(value))

function priceOf({ cost }: TavernOffer): string {
  if (typeof cost !== 'number' || !Number.isFinite(cost)) return ''

  const locale = translate('fr-FR', 'en-US')

  return new Intl.NumberFormat(locale).format(cost)
}

function refusalOf(state: TavernState, tavern: TavernOffer, offered: boolean) {
  if (!state.turn)
    return translate(
      'Recrutement disponible à ton tour.',
      'You can recruit on your turn.',
    )

  if (tavern.canRecruit || !offered) return ''

  return (
    tavern.recruitReason ||
    translate('Recrutement indisponible.', 'Recruitment unavailable.')
  )
}

const extrasMarkup = (tavern: TavernOffer, rumorOpen: boolean) =>
  [
    tavern.thievesGuild
      ? `<button type="button" data-tavern-extra="thievesGuild">${translate('Guilde des voleurs', 'Thieves’ Guild')}</button>`
      : '',
    tavern.invite
      ? `<button type="button" data-tavern-extra="invite">${translate('Inviter un héros', 'Invite a hero')}</button>`
      : '',
    tavern.rumor
      ? `<details ${rumorOpen ? 'open' : ''}><summary>${translate('Rumeur', 'Rumor')}</summary><p>${escape(tavern.rumor)}</p></details>`
      : '',
  ].join('')

const heroMarkup = (
  index: string,
  hero: TavernHero,
  canRecruit: boolean,
) => `<article class="tavern-hero">
          <div class="tavern-identity"><canvas width="116" height="128" data-tavern-portrait="${index}" aria-hidden="true"></canvas>
            <div><h3>${escape(hero.name)}</h3><p>${escape(hero.className)}${hero.level ? ` · ${translate('Niv.', 'Lv.')} ${hero.level}` : ''}</p></div></div>
          <div class="tavern-actions">
            <button type="button" data-tavern-equipment="${index}" aria-label="${translate('Équipement de', 'Equipment of')} ${escape(hero.name)}">${translate('Équipement', 'Equipment')}</button>
            <button type="button" class="primary" data-tavern-recruit="${index}" aria-label="${translate('Recruter', 'Recruit')} ${escape(hero.name)}" ${canRecruit && Number.isInteger(hero.id) ? '' : 'disabled'}>${translate('Recruter', 'Recruit')}</button>
          </div></article>`

export function tavernMarkup(state: TavernState, rumorOpen: boolean): string {
  const tavern = state.tavern || {}
  const heroes = Object.entries(state.tavernHeroes || {})
  const canRecruit = !!state.turn && !!tavern.canRecruit
  const reason = refusalOf(state, tavern, heroes.length > 0)
  const amount = priceOf(tavern)
  const extras = extrasMarkup(tavern, rumorOpen)

  return `<header class="tavern-header"><h2 id="mobile-tavern-title">${translate('Taverne', 'Tavern')}</h2>
      ${amount ? `<span class="tavern-cost"><img src="./web/h3-theme/resource-gold.png" alt="">${amount} ${translate('or par héros', 'gold per hero')}</span>` : ''}
      <button type="button" data-tavern-close aria-label="${translate('Fermer la taverne', 'Close tavern')}">✕</button></header>
      <div class="tavern-heroes" aria-label="${translate('Héros à recruter', 'Heroes for hire')}">
        ${heroes.map(([index, hero]) => heroMarkup(index, hero, canRecruit)).join('') || `<p>${translate('Aucun héros à recruter.', 'No heroes available for hire.')}</p>`}
      </div>
      ${reason ? `<p class="tavern-status" role="status">${escape(reason)}</p>` : ''}
      ${extras ? `<footer class="tavern-extras">${extras}</footer>` : ''}`
}
