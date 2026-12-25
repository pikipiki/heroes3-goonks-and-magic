import type { AutosaveStatus } from './autosave.mjs'
import type { MenuSound, MenuState } from './game-menu-model.mjs'
import { getLanguage } from './i18n.mjs'
import type { MapSettings } from './map-settings.mjs'
import { uiText } from './ui/primitives.mjs'

const clockTime = (time: number) =>
  new Date(time).toLocaleTimeString(getLanguage() === 'fr' ? 'fr-FR' : 'en-GB')

export function autosaveMessage(status: AutosaveStatus): string {
  const { phase, error, deferred, lastSaved } = status
  if (phase === 'error') return `Sauvegarde automatique : ${error}`

  if (phase === 'saving') return 'Sauvegarde automatique en cours…'

  if (deferred)
    return `Combat en cours : sauvegarde différée${lastSaved ? ` · dernière à ${clockTime(lastSaved)}` : ''}`

  if (lastSaved)
    return `Sauvegarde automatique : ${clockTime(lastSaved)} · cycle 10 s`

  return 'Sauvegarde automatique : cycle 10 s · en attente d’un état enregistrable'
}

export function savedMessage({ phase, error }: AutosaveStatus): string {
  if (phase === 'saved') return uiText('Game saved.', 'Partie sauvegardée.')

  if (phase === 'error')
    return error || uiText('Save failed.', 'Échec de la sauvegarde.')

  return uiText(
    'Saving is unavailable right now.',
    'Sauvegarde indisponible pour le moment.',
  )
}

export function soundMessage(
  { muted, phase }: MenuSound,
  { soundVolume, musicVolume }: MenuState,
): string {
  if (muted) return 'Musique et effets coupés.'

  if (phase === 'paused')
    return 'Audio en pause. Coupe puis réactive le son avec ce bouton.'

  if (phase === 'closed') return 'Audio indisponible : recharge le jeu.'

  if (phase === 'loading') return 'Initialisation audio…'

  if (soundVolume === 0 && musicVolume === 0)
    return 'Volume du jeu à zéro. Coupe puis réactive le son avec ce bouton.'

  return 'Audio du jeu prêt.'
}

export function enemyMovementMessage(settings: MapSettings): string {
  if (settings.hideEnemyMoves)
    return 'Les adversaires jouent normalement, sans animation de marche ni suivi de caméra.'

  if (settings.moveTime === 0)
    return 'La caméra suit les héros ennemis visibles. La vitesse instantanée saute l’animation de marche.'

  return 'La caméra suit les héros ennemis pendant leur tour, dans les zones visibles de la carte.'
}

export function mapSettingsMessage(progress: {
  readonly ready: boolean
  readonly pending: boolean
}): string {
  if (!progress.ready) return 'Chargement des réglages…'

  if (progress.pending) return 'Application des réglages…'

  return 'Réglages conservés sur cet appareil.'
}

export const lossHelp = () =>
  uiText(
    'Shows estimated casualties from attacks and spells. Healing shows restored HP in green, and resurrection the number of creatures that can return. Excludes random effects, additional strikes and retaliation; the range can vary with the attack hex. Saved on this device.',
    'Affiche les pertes estimées par frappe et par sort. Les soins montrent les PV restaurés en vert, et les résurrections le nombre de créatures récupérables. Hors effets aléatoires, frappes supplémentaires et ripostes ; la fourchette peut varier selon la case d’attaque. Conservé sur cet appareil.',
  )

export const turnHelp = () =>
  uiText(
    'Alerts during online games while the game is running in the background. On iPhone, open the game from the Home Screen.',
    'Alertes en multijoueur quand le jeu tourne en arrière-plan. Sur iPhone, ouvre le jeu depuis l’écran d’accueil.',
  )

export const turnAlertsMessage = (enabled: boolean) =>
  enabled
    ? uiText('Notifications enabled.', 'Notifications activées.')
    : uiText(
        'Notifications off. Check browser permissions if needed.',
        'Notifications désactivées. Vérifie l’autorisation du navigateur si nécessaire.',
      )
