import { ROOT } from './asset-cache.mjs'
import { storageMarkup } from './game-menu-markup.mjs'
import { blocksStorage } from './game-menu-model.mjs'
import {
  formatStorage,
  formatStorageFiles,
  storageSummary,
} from './game-storage.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
const temporaryNotice =
  'Mode temporaire. Connexion requise et sauvegardes disponibles dans cet onglet uniquement.'
const combatNotice =
  '<p class="storage-combat">Termine le combat avant de libérer l’espace du jeu.</p>'
const find = (root, selector) =>
  required(root.querySelector(selector), selector)
async function measure(sizes, listFiles) {
  try {
    const summary = storageSummary(await listFiles(ROOT))
    if (!sizes.isConnected) return
    const files = formatStorageFiles(summary.saveFiles)
    find(sizes, '[data-storage-game]').textContent = formatStorage(
      summary.gameBytes,
    )
    find(sizes, '[data-storage-saves]').textContent =
      `${formatStorage(summary.saveBytes)} · ${files}`
  } catch {
    if (!sizes.isConnected) return
    for (const entry of sizes.querySelectorAll('dd'))
      entry.textContent = 'Mesure indisponible'
  }
}
export function renderMenuStorage(content, state, listFiles) {
  const kind = window.Module?.goonkTemporaryStorage ? 'temporary' : 'ready'
  const drawn = content.dataset['storage'] === kind
  content.dataset['view'] = 'storage'
  content.dataset['storage'] = kind
  if (kind === 'temporary') {
    if (!drawn) renderMarkup(content, temporaryNotice)
    return
  }
  if (!drawn) {
    renderMarkup(content, storageMarkup(location.hostname))
    void measure(find(content, '.storage-sizes'), listFiles)
  }
  const blocked = blocksStorage(state)
  const manage = '[data-menu=manage-storage]'
  find(content, manage).disabled = blocked
  const warning = find(content, '[data-storage-warning]')
  if (warning.hasChildNodes() !== blocked)
    renderMarkup(warning, blocked ? combatNotice : '')
}
