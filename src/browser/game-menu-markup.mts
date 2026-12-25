import { cheatCodes, unavailableReason } from './cheat-codes.mjs'
import type { MenuState } from './game-menu-model.mjs'
import { storageGuide } from './game-storage.mjs'
import { MAP_SPEEDS } from './map-settings.mjs'
import { spellIconURL } from './spell-icons.mjs'
import { escapeUI } from './ui/primitives.mjs'

const settingIcon = (spellId: number) =>
  `<img class="setting-icon" width="36" height="36" src="${spellIconURL(spellId)}" alt="" aria-hidden="true">`

const speedOptions = () =>
  MAP_SPEEDS.map(
    ({ value, label }) => `<option value="${value}">${label}</option>`,
  ).join('')

const mapSettingsMarkup = () =>
  `<section class="map-movement-settings"><h3>Déplacements sur la carte</h3><label class="setting-toggle"><input type="checkbox" data-map-one-click>${settingIcon(8)}<span>Déplacement en un clic</span></label><p>Activé : un clic sur une destination part directement. Désactivé : premier clic pour afficher le trajet, second clic pour partir. Réglage conservé sur cet appareil.</p><label class="map-speed-label setting-select">Vitesse de marche des héros<select data-map-speed aria-label="Vitesse de marche des héros">${speedOptions()}</select></label><p>La vitesse choisie s’applique à tes héros et à tes adversaires.</p><label class="setting-toggle"><input type="checkbox" data-hide-enemy aria-describedby="enemy-movement-help">${settingIcon(4)}<span>Masquer les déplacements ennemis</span></label><p id="enemy-movement-help"></p><p class="map-settings-health" role="status"></p></section>`

const battleSettingsMarkup = () =>
  `<section class="battle-view-setting"><h3>Déplacements en combat</h3><label class="setting-toggle"><input type="checkbox" data-battle-one-click>${settingIcon(53)}<span>Déplacement des troupes en un clic</span></label><p>Activé : touche une case accessible pour y déplacer la troupe. Désactivé : premier clic pour voir le trajet, second clic pour partir.</p><h3>Sélection des sorts</h3><label class="setting-toggle"><input type="checkbox" data-spell-one-click>${settingIcon(15)}<span>Sélection des sorts en un clic</span></label><p>Activé : touche un sort pour choisir sa cible immédiatement. Désactivé : consulte sa fiche, puis appuie sur « Choisir une cible » ou « Lancer le sort ». Réglage conservé sur cet appareil.</p><h3 data-loss-heading></h3><label class="setting-toggle"><input type="checkbox" data-battle-loss-estimates aria-describedby="battle-loss-help"><span data-loss-label></span></label><p id="battle-loss-help"></p><h3>Vue de combat par défaut</h3><label class="setting-select">Champ de bataille<select data-default-battle-view><option value=classic>Vue classique</option><option value=vertical>Vue verticale</option></select></label><p>Pour les prochains combats en portrait. Réglage conservé sur cet appareil.</p></section>`

export const settingsMarkup = () =>
  `<label class="language-setting setting-select">Language<select data-language><option value=en>English</option><option value=fr>Français</option></select></label><p>Native game text uses this language the next time you open the game.</p>${mapSettingsMarkup()}${battleSettingsMarkup()}<h3>Musique et effets sonores</h3><p>Ce réglage est conservé sur cet appareil.</p><button class="sound-toggle primary" data-menu="sound" role="switch" aria-label="Son"></button><p class="audio-health" role="status"></p><h3 data-turn-heading></h3><button data-menu="turn-notifications" role="switch"></button><p data-turn-help></p>`

export const menuMarkup =
  '<header><h2 id="game-menu-title">Heroes Goonk</h2><button data-menu="close" data-native-click aria-label="Fermer le menu">✕</button></header><p class="autosave-status" aria-live="polite">Sauvegarde automatique : toutes les 10 secondes</p><div class="game-menu-body"></div><p class="game-menu-status" role="status"></p>'

export const storageMarkup = (hostname: string) =>
  `${storageGuide(hostname)}<dl class="storage-sizes"><div><dt>Fichiers du jeu</dt><dd data-storage-game>Calcul en cours…</dd></div><div><dt>Sauvegardes</dt><dd data-storage-saves>Calcul en cours…</dd></div></dl><p>Pour libérer cet espace en gardant tes sauvegardes, ouvre la gestion du stockage. Elle ferme le jeu. Enregistre ta partie avant de continuer.</p><button class="storage-manage primary" data-menu="manage-storage">Quitter le jeu et gérer le stockage</button><div data-storage-warning aria-live="polite"></div>`

export const newGameMarkup = (pending: boolean) =>
  `<section class="ui-form-stack"><h3>Retourner au menu principal ?</h3><p>The current session will end. Your existing saved games will be kept. Save first if you want to keep your latest progress.</p><div class="menu-confirm-actions ui-action-group"><button data-menu=confirm-new-game${pending ? ' disabled aria-busy="true"' : ''}>Retour au menu principal</button></div></section>`

export function cheatsMarkup(state: MenuState): string {
  const context =
    state.townName ||
    state.selectedTownName ||
    state.heroName ||
    'Aucune partie sélectionnée'
  const cheats = cheatCodes.map((cheat) => {
    const reason = unavailableReason(cheat, state)

    return `<article class="game-cheat"><h3>${cheat.title}</h3><p>${cheat.description}</p><code>${cheat.code}</code><button data-cheat="${cheat.id}" ${reason ? 'disabled' : ''} aria-label="${escapeUI(`Appliquer : ${cheat.title}`)}">${reason || 'Appliquer'}</button></article>`
  })

  return `<p>${escapeUI(context)}</p><p>Utiliser un code marque cette partie comme trichée.</p>${cheats.join('')}`
}
