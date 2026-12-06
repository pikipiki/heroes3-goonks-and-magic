import {
  useScreenComponents,
  decorateButton,
  renderMarkup,
  setClickHandler,
} from './ui/material-components.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'
import { ROOT } from './asset-cache.mjs'
import { translate } from './i18n.mjs'
import {
  GAME_NAME,
  formatStorage,
  formatStorageFiles,
  storageSummary,
  storageGuide,
  storageHelp,
  removeGameData,
  offlineShellCaches,
  removeOfflineShell,
  withStorageMaintenance,
  clearStorageFailed,
  isStorageFailed,
} from './game-storage.mjs'
import { opfsList, opfsUnlink, opfsFlush } from '../opfs-worker.js'
document.title = translate(document.title)
const root = document.querySelector('#storage-manager')
renderMarkup(
  root,
  `<header><h1>${GAME_NAME}</h1><p>Stockage sur cet appareil</p></header>${storageGuide(location.hostname)}<dl class="storage-sizes"><div><dt>Fichiers du jeu</dt><dd id="game-size">Calcul en cours…</dd></div><div><dt>Sauvegardes à conserver</dt><dd id="save-size">Calcul en cours…</dd></div></dl><p id="storage-status" role="status" aria-live="polite"></p><section id="storage-actions"></section><a class="storage-return" href="./game.html">Ouvrir le jeu</a>`,
)
const content = document.createElement('div')
content.className = 'storage-content'
for (const child of [...root.children])
  if (child.tagName !== 'HEADER' && !child.matches('.storage-return'))
    content.append(child)
const footer = document.createElement('footer'),
  link = root.querySelector('.storage-return')
decorateButton(link)
footer.append(link)
root.append(content, footer)
useScreenComponents(root)
const helpButton = root.querySelector('[data-menu=storage-help]')
const storageSizes = content.querySelector('.storage-sizes')
let browserHelp
helpButton.setAttribute('aria-expanded', 'false')
setClickHandler(helpButton, () => {
  if (browserHelp) {
    disposeMaterialRoot(browserHelp, false)
    browserHelp.remove()
    browserHelp = undefined
    helpButton.removeAttribute('aria-controls')
  } else {
    browserHelp = document.createElement('div')
    browserHelp.id = 'storage-browser-help'
    content.insertBefore(browserHelp, storageSizes)
    renderMarkup(browserHelp, storageHelp())
    helpButton.setAttribute('aria-controls', browserHelp.id)
  }
  helpButton.setAttribute('aria-expanded', String(Boolean(browserHelp)))
})

const status = root.querySelector('#storage-status')
const actions = root.querySelector('#storage-actions')
const clearDescription =
  '<p>Le jeu, les cartes et les mods seront à télécharger lors de la prochaine ouverture. Tes sauvegardes et réglages restent sur cet appareil.</p>'
let clearButton
let canClear = false
let busy = false

function replaceStorageActions(markup) {
  for (const action of actions.querySelectorAll('button'))
    setClickHandler(action, null)
  renderMarkup(actions, markup)
  for (const action of actions.querySelectorAll('button'))
    decorateButton(action)
}

function showClearAction(restoreFocus = false) {
  replaceStorageActions(
    `<button id="clear-game" type="button" ${canClear ? '' : 'disabled'}>Libérer l’espace du jeu</button>${clearDescription}`,
  )
  clearButton = actions.querySelector('#clear-game')
  setClickHandler(clearButton, showConfirmation)
  if (restoreFocus) clearButton.focus()
}

function showConfirmation() {
  replaceStorageActions(
    `${clearDescription}<div id="clear-confirm"><p><strong>Supprimer les fichiers téléchargés de Heroes Goonk ?</strong><br>Les sauvegardes sont conservées.</p><button id="confirm-clear">Oui, supprimer les fichiers du jeu</button><button id="cancel-clear">Annuler</button></div>`,
  )
  clearButton = undefined
  const confirmButton = actions.querySelector('#confirm-clear')
  setClickHandler(confirmButton, clearGame)
  setClickHandler(actions.querySelector('#cancel-clear'), () =>
    showClearAction(true),
  )
  confirmButton.focus()
}

async function refresh() {
  try {
    const value = storageSummary(await opfsList(ROOT))
    root.querySelector('#game-size').textContent = formatStorage(
      value.gameBytes,
    )
    root.querySelector('#save-size').textContent =
      formatStorage(value.saveBytes) +
      ' · ' +
      formatStorageFiles(value.saveFiles)
    const failed = isStorageFailed(localStorage, sessionStorage)
    canClear =
      !busy &&
      (value.gameFiles > 0 ||
        (await offlineShellCaches()).length > 0 ||
        failed) &&
      Boolean(navigator.locks)
    if (failed && !status.textContent)
      status.textContent =
        'Le mode temporaire en mémoire est actif (espace de stockage restreint). Libère de l’espace sur ton appareil puis utilise « Libérer l’espace du jeu » pour réactiver l’installation permanente.'
  } catch (error) {
    status.textContent =
      'Le stockage du jeu est indisponible depuis cette page. Utilise les réglages du navigateur indiqués ci-dessous.'
    canClear = false
  }
  if (clearButton) clearButton.disabled = !canClear
}

function setConfirmationDisabled(disabled) {
  for (const action of actions.querySelectorAll('#clear-confirm button'))
    action.disabled = disabled
}

async function clearGame() {
  if (busy) return
  busy = true
  setConfirmationDisabled(true)
  status.textContent = 'Suppression des fichiers du jeu…'
  try {
    const result = await withStorageMaintenance(navigator.locks, async () => {
      const removed = await removeGameData({
        opfs: { list: opfsList, unlink: opfsUnlink, flush: opfsFlush },
        storage: localStorage,
        onProgress: (progress) => {
          status.textContent =
            'Suppression des fichiers du jeu… ' +
            progress.count +
            ' / ' +
            progress.total
        },
      })
      await removeOfflineShell()
      clearStorageFailed(localStorage, sessionStorage)
      return removed
    })
    status.textContent =
      formatStorage(result.removedBytes) +
      ' de données supprimées, ainsi que le cache hors ligne. Sauvegardes et réglages conservés. L’installation permanente sera retentée à la prochaine ouverture.'
    canClear = false
    showClearAction()
  } catch (error) {
    status.textContent = error.message
  } finally {
    busy = false
    setConfirmationDisabled(false)
    await refresh()
  }
}

showClearAction()
refresh()
