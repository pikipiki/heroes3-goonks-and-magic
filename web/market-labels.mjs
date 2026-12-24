import { getLanguage } from './locale-state.mjs'
import { resourceIconURL } from './resources.mjs'
const englishNames = new Map([
  ['wood', 'Wood'],
  ['mercury', 'Mercury'],
  ['ore', 'Ore'],
  ['sulfur', 'Sulfur'],
  ['crystal', 'Crystal'],
  ['gems', 'Gems'],
  ['gold', 'Gold'],
])
const english = {
  title: 'Marketplace',
  give: 'You give',
  receive: 'You receive',
  quantity: 'Lots',
  trade: 'Exchange',
  classic: 'Classic',
  close: 'Close marketplace',
  prompt: 'Choose two different resources.',
  shortage: 'You cannot afford this exchange.',
  success: 'Exchange completed.',
  waiting: 'Exchanging…',
  offTurn: 'Available on your turn',
  timeout: 'Exchange could not be confirmed.',
  minus: 'Fewer lots',
  plus: 'More lots',
  max: 'Max',
  total: 'Trade total',
}
export const marketWords = {
  en: english,
  fr: {
    title: 'Marché',
    give: 'Tu donnes',
    receive: 'Tu reçois',
    quantity: 'Lots',
    trade: 'Échanger',
    classic: 'Classique',
    close: 'Fermer le marché',
    prompt: 'Choisis deux ressources différentes.',
    shortage: 'Tu ne peux pas payer cet échange.',
    success: 'Échange effectué.',
    waiting: 'Échange en cours…',
    offTurn: 'Disponible à ton tour',
    timeout: 'Impossible de confirmer l’échange.',
    minus: 'Moins de lots',
    plus: 'Plus de lots',
    max: 'Max',
    total: 'Total de l’échange',
  },
}
export const resourceName = ({ key, name }) =>
  (getLanguage() === 'en' && englishNames.get(key)) || name
export const iconOf = (resource) =>
  resourceIconURL(resource, window.goonkAssetURLs)
export const grouped = (value, language) =>
  new Intl.NumberFormat(language).format(value).replace(/[\u00a0\u202f]/g, ' ')
export function createImage(url, name) {
  const icon = document.createElement('img')
  icon.src = url
  icon.alt = name
  return icon
}
export function createLabel(tag, className) {
  const label = document.createElement(tag)
  label.className = className
  return label
}
