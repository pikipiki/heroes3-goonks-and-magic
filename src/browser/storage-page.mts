import { opfsFlush, opfsList, opfsUnlink } from '../opfs-worker.js'
import { ROOT } from './asset-cache.mjs'
import {
  GAME_NAME,
  clearStorageFailed,
  formatStorage,
  formatStorageFiles,
  isStorageFailed,
  offlineShellCaches,
  removeGameData,
  removeOfflineShell,
  storageGuide,
  storageHelp,
  storageSummary,
  withStorageMaintenance,
} from './game-storage.mjs'
import { translate } from './i18n.mjs'
import { required } from './required-value.mjs'
import {
  decorateButton,
  renderMarkup,
  setClickHandler,
  useScreenComponents,
} from './ui/material-components.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'

const clearDescription =
  '<p>Le jeu, les cartes et les mods seront à télécharger lors de la prochaine ouverture. Tes sauvegardes et réglages restent sur cet appareil.</p>'

const pageMarkup = () =>
  `<header><h1>${GAME_NAME}</h1><p>Stockage sur cet appareil</p></header>${storageGuide(location.hostname)}<dl class="storage-sizes"><div><dt>Fichiers du jeu</dt><dd id="game-size">Calcul en cours…</dd></div><div><dt>Sauvegardes à conserver</dt><dd id="save-size">Calcul en cours…</dd></div></dl><p id="storage-status" role="status" aria-live="polite"></p><section id="storage-actions"></section><a class="storage-return" href="./game.html">Ouvrir le jeu</a>`

const elementIn = <Kind extends Element>(
  parent: ParentNode,
  selector: string,
) => required(parent.querySelector<Kind>(selector), `storage ${selector}`)

function arrangePage(root: HTMLElement) {
  renderMarkup(root, pageMarkup())
  const content = document.createElement('div')
  content.className = 'storage-content'
  for (const child of [...root.children])
    if (child.tagName !== 'HEADER' && !child.matches('.storage-return'))
      content.append(child)

  const footer = document.createElement('footer')
  const link = elementIn<HTMLAnchorElement>(root, '.storage-return')
  decorateButton(link)
  footer.append(link)
  root.append(content, footer)
  useScreenComponents(root)

  return content
}

function installBrowserHelp(root: HTMLElement, content: HTMLElement) {
  const button = elementIn<HTMLElement>(root, '[data-menu=storage-help]')
  const sizes = elementIn(content, '.storage-sizes')
  let help: HTMLElement | undefined
  button.setAttribute('aria-expanded', 'false')
  setClickHandler(button, () => {
    if (help) {
      disposeMaterialRoot(help, false)
      help.remove()
      help = undefined
      button.removeAttribute('aria-controls')
    } else {
      help = document.createElement('div')
      help.id = 'storage-browser-help'
      content.insertBefore(help, sizes)
      renderMarkup(help, storageHelp())
      button.setAttribute('aria-controls', help.id)
    }

    button.setAttribute('aria-expanded', String(Boolean(help)))
  })
}

document.title = translate(document.title)
const root = elementIn<HTMLElement>(document, '#storage-manager')
installBrowserHelp(root, arrangePage(root))
const status = elementIn(root, '#storage-status')
const actions = elementIn<HTMLElement>(root, '#storage-actions')
let clearButton: HTMLButtonElement | undefined
let canClear = false
let busy = false

function replaceStorageActions(markup: string) {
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
  clearButton = elementIn<HTMLButtonElement>(actions, '#clear-game')
  setClickHandler(clearButton, showConfirmation)
  if (restoreFocus) clearButton.focus()
}

function showConfirmation() {
  replaceStorageActions(
    `${clearDescription}<div id="clear-confirm"><p><strong>Supprimer les fichiers téléchargés de Heroes Goonk ?</strong><br>Les sauvegardes sont conservées.</p><button id="confirm-clear">Oui, supprimer les fichiers du jeu</button><button id="cancel-clear">Annuler</button></div>`,
  )
  clearButton = undefined
  const confirmButton = elementIn<HTMLButtonElement>(actions, '#confirm-clear')
  setClickHandler(confirmButton, clearGame)
  setClickHandler(elementIn<HTMLElement>(actions, '#cancel-clear'), () =>
    showClearAction(true),
  )
  confirmButton.focus()
}

async function refresh() {
  try {
    const value = storageSummary(await opfsList(ROOT))
    elementIn(root, '#game-size').textContent = formatStorage(value.gameBytes)
    elementIn(root, '#save-size').textContent =
      `${formatStorage(value.saveBytes)} · ${formatStorageFiles(value.saveFiles)}`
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
  } catch {
    status.textContent =
      'Le stockage du jeu est indisponible depuis cette page. Utilise les réglages du navigateur indiqués ci-dessous.'
    canClear = false
  }

  if (clearButton) clearButton.disabled = !canClear
}

function setConfirmationDisabled(disabled: boolean) {
  for (const action of actions.querySelectorAll<HTMLButtonElement>(
    '#clear-confirm button',
  ))
    action.disabled = disabled
}

async function removeDownloads() {
  const removed = await removeGameData({
    opfs: { list: opfsList, unlink: opfsUnlink, flush: opfsFlush },
    storage: localStorage,
    onProgress: ({ count, total }) => {
      status.textContent = `Suppression des fichiers du jeu… ${count} / ${total}`
    },
  })
  await removeOfflineShell()
  clearStorageFailed(localStorage, sessionStorage)

  return removed
}

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

async function clearGame() {
  if (busy) return

  busy = true
  setConfirmationDisabled(true)
  status.textContent = 'Suppression des fichiers du jeu…'
  try {
    const { removedBytes } = await withStorageMaintenance(
      navigator.locks,
      removeDownloads,
    )
    status.textContent = `${formatStorage(removedBytes)} de données supprimées, ainsi que le cache hors ligne. Sauvegardes et réglages conservés. L’installation permanente sera retentée à la prochaine ouverture.`
    canClear = false
    showClearAction()
  } catch (error) {
    status.textContent = messageOf(error)
  } finally {
    busy = false
    setConfirmationDisabled(false)
    await refresh()
  }
}

showClearAction()
void refresh()
