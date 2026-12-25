import { ROOT } from './asset-cache.mjs'
import { getLanguage } from './locale-state.mjs'
import type {
  ClearableStorage,
  DeviceNavigator,
  HoldOptions,
  ManifestFile,
  ReadableStorage,
  RemovalOptions,
  ShellOptions,
  ShellRemovalOptions,
  StoredEntries,
  StoredEntry,
  WritableStorage,
} from './storage-platform.mjs'

const mebibyte = 1024 * 1024

export const GAME_NAME = 'HEROES GOONK'
export const STORAGE_LOCK = 'heroes-goonk-running'
export const ASSET_INDEX = 'heroes-goonk.asset-index.v1'
export const STORAGE_FAILED_KEY = 'heroes-goonk.storage-failed'

export function isMobileDevice(
  nav: DeviceNavigator | null | undefined = globalThis.navigator,
) {
  return (
    typeof nav !== 'undefined' &&
    (/Android|iPhone|iPad|iPod/i.test(nav?.userAgent || '') ||
      nav?.userAgentData?.mobile === true)
  )
}

export function defaultReserveBytes(
  nav: DeviceNavigator | null | undefined = globalThis.navigator,
) {
  return (isMobileDevice(nav) ? 256 : 128) * mebibyte
}

function attempt(action: () => void) {
  try {
    action()
  } catch {
    return
  }
}

export function isStorageFailed(
  storage: ReadableStorage | null | undefined = globalThis.localStorage,
  session: ReadableStorage | null | undefined = globalThis.sessionStorage,
) {
  try {
    return (
      storage?.getItem?.(STORAGE_FAILED_KEY) === 'true' ||
      session?.getItem?.(STORAGE_FAILED_KEY) === 'true'
    )
  } catch {
    return false
  }
}

export function markStorageFailed(
  storage: WritableStorage | null | undefined = globalThis.localStorage,
  session: WritableStorage | null | undefined = globalThis.sessionStorage,
) {
  attempt(() => storage?.setItem?.(STORAGE_FAILED_KEY, 'true'))
  attempt(() => session?.setItem?.(STORAGE_FAILED_KEY, 'true'))
}

export function clearStorageFailed(
  storage: ClearableStorage | null | undefined = globalThis.localStorage,
  session: ClearableStorage | null | undefined = globalThis.sessionStorage,
) {
  attempt(() => storage?.removeItem?.(STORAGE_FAILED_KEY))
  attempt(() => session?.removeItem?.(STORAGE_FAILED_KEY))
}

export function isStorageUnavailable(
  error?: { readonly name?: unknown; readonly message?: unknown } | null,
) {
  const text = `${String(error?.name || '')} ${String(error?.message || '')}`

  return /unknown transient reason|quota|space|storage|disk|full|notreadable|nomodification|no modification|file_error_no_space/i.test(
    text,
  )
}

function installedFiles(storage: ReadableStorage | null | undefined) {
  let index: unknown = {}
  try {
    index = JSON.parse(storage?.getItem?.(ASSET_INDEX) || '{}')
  } catch {
    index = {}
  }

  if (index === null) throw new TypeError('The installed file index is null')

  return new Map<string, unknown>(
    typeof index === 'object' ? Object.entries(index) : [],
  )
}

function isInstalled(file: ManifestFile, known: unknown) {
  const { hash, size }: { hash?: unknown; size?: unknown } =
    typeof known === 'object' && known ? known : {}

  return hash === file.hash && size === file.size
}

export function missingManifestBytes(
  manifest: { readonly files?: readonly ManifestFile[] } | null | undefined,
  storage?: ReadableStorage | null,
) {
  const files = manifest?.files || []
  if (!files.length) return 0

  const installed = installedFiles(storage)

  return files
    .filter((file) => !isInstalled(file, installed.get(file.path)))
    .reduce((missing, file) => missing + (file.size || 0), 0)
}

export function hasStorageQuota(
  estimate: StorageEstimate | null | undefined,
  neededBytes: number,
  reserveBytes = defaultReserveBytes(),
) {
  if (!(neededBytes > 0)) return true

  const quota = estimate?.quota
  if (quota === undefined || !Number.isFinite(quota)) return false

  const usage = Math.max(0, Number(estimate?.usage) || 0)

  return quota - usage >= neededBytes + reserveBytes
}

export function formatStorage(bytes: number, language: string = getLanguage()) {
  const french = language === 'fr'
  if (!Number.isFinite(bytes)) return french ? 'Indisponible' : 'Unavailable'

  const small = bytes < mebibyte
  const size = new Intl.NumberFormat(french ? 'fr-FR' : 'en', {
    maximumFractionDigits: 1,
  }).format(bytes / (small ? 1024 : mebibyte))
  if (small) return size + (french ? ' Ko' : ' KB')

  return size + (french ? ' Mo' : ' MB')
}

export function formatStorageFiles(
  count: number,
  language: string = getLanguage(),
) {
  const french = language === 'fr'
  const total = new Intl.NumberFormat(french ? 'fr-FR' : 'en').format(count)
  if (french) return `${total} ${count === 1 ? 'fichier' : 'fichiers'}`

  return `${total} ${count === 1 ? 'file' : 'files'}`
}

const relativePath = (path: string) =>
  path.startsWith(`${ROOT}/`) ? path.slice(ROOT.length + 1) : path

export function isGameData(path: string) {
  const relative = relativePath(path)

  return (
    /^(Data|Maps|Mp3|Mods)\//.test(relative) &&
    relative.split('/').every((part) => part && part !== '.' && part !== '..')
  )
}

const storedBytes = (file: StoredEntry) => Math.max(0, Number(file.length) || 0)

export function storageSummary(entries: StoredEntries) {
  const summary = {
    gameBytes: 0,
    saveBytes: 0,
    otherBytes: 0,
    gameFiles: 0,
    saveFiles: 0,
  }
  for (const [path, file] of Object.entries(entries)) {
    if (file.isDir) continue

    const bytes = storedBytes(file)
    if (isGameData(path)) {
      summary.gameBytes += bytes
      summary.gameFiles++
    } else if (/^Saves\//i.test(relativePath(path))) {
      summary.saveBytes += bytes
      summary.saveFiles++
    } else summary.otherBytes += bytes
  }

  return summary
}

export async function removeGameData({
  opfs,
  storage,
  onProgress = () => {},
}: RemovalOptions) {
  const entries = await opfs.list(ROOT)
  const files = Object.entries(entries).filter(
    ([path, file]) =>
      !file.isDir && path.startsWith(`${ROOT}/`) && isGameData(path),
  )
  let removedBytes = 0
  let count = 0
  try {
    for (const [path, file] of files) {
      await opfs.unlink(ROOT, relativePath(path))
      removedBytes += storedBytes(file)
      onProgress({ removedBytes, count: ++count, total: files.length })
    }
  } finally {
    await opfs.flush(ROOT)
    storage.removeItem(ASSET_INDEX)
  }

  return { removedBytes, count }
}

export async function offlineShellCaches({
  cacheStorage = globalThis.caches,
  scope = new URL('../', import.meta.url),
}: ShellOptions = {}) {
  const prefix = `heroes-goonk-shell:${scope.pathname}:`
  const names = (await cacheStorage?.keys()) || []

  return names.filter((name) => name.startsWith(prefix))
}

export async function removeOfflineShell({
  cacheStorage = globalThis.caches,
  serviceWorker = navigator.serviceWorker,
  scope = new URL('../', import.meta.url),
}: ShellRemovalOptions = {}) {
  const registration = await serviceWorker?.getRegistration(scope.href)
  if (registration?.scope === scope.href) await registration.unregister()

  const names = await offlineShellCaches({ cacheStorage, scope })
  await Promise.all(names.map((name) => cacheStorage.delete(name)))

  return names.length
}

export function holdGameStorage({
  locks = navigator.locks,
  target = window,
}: HoldOptions = {}) {
  if (!locks) return Promise.resolve(false)

  let release: (() => void) | null = null
  let held = false
  let hiddenIndex: string | null | undefined

  function currentIndex() {
    try {
      return target.localStorage?.getItem(ASSET_INDEX)
    } catch {
      return undefined
    }
  }

  const acquire = (restored: boolean) =>
    new Promise<boolean>((resolve) => {
      const hold = () =>
        new Promise<void>((done) => {
          release = done
          held = true
          if (
            restored &&
            hiddenIndex !== undefined &&
            currentIndex() !== hiddenIndex
          ) {
            target.location.reload()
            done()
          }

          resolve(true)
        })

      locks
        .request(STORAGE_LOCK, { mode: 'shared' }, hold)
        .catch(() => resolve(false))
    })

  target.addEventListener('pagehide', () => {
    hiddenIndex = currentIndex()
    if (!held) return

    held = false
    release?.()
    release = null
  })
  target.addEventListener('pageshow', (event) => {
    if (event.persisted && !held) void acquire(true)
  })

  return acquire(false)
}

export async function withStorageMaintenance<Result>(
  locks: Pick<LockManager, 'request'> | null | undefined,
  action: () => Result,
) {
  if (!locks)
    throw Error(
      'La suppression intégrée n’est pas disponible ici. Utilise les réglages du navigateur indiqués ci-dessous.',
    )

  return locks.request(
    STORAGE_LOCK,
    { mode: 'exclusive', ifAvailable: true },
    (lock) => {
      if (!lock)
        throw Error('Ferme les autres onglets Heroes Goonk, puis réessaie.')

      return action()
    },
  )
}

const escapeHTML = (value: unknown) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

export function storageGuide(hostname: string) {
  return `<section class="storage-identity"><strong>${GAME_NAME}</strong><p>Stocké sur cet appareil dans ton navigateur</p><code class="storage-site">${escapeHTML(hostname)}</code></section><p>Recherche cette adresse dans les données des sites du navigateur. Le jeu n’est pas enregistré dans un dossier Téléchargements.</p><button data-menu="storage-help">Où le supprimer dans les réglages ?</button>`
}

export const storageHelp = () =>
  `<section class="storage-help"><p><strong>iPhone / iPad · Safari</strong><br>Réglages → Apps → Safari → Avancé → Données de sites. Recherche l’adresse ci-dessus, puis supprime son entrée.</p><p><strong>Android · Chrome</strong><br>Chrome → Paramètres → Paramètres des sites → Tous les sites. Recherche l’adresse ci-dessus, puis efface ses données.</p><p><strong>PC · Chrome / Edge</strong><br>Ouvre les informations du site à gauche de son adresse → Paramètres du site → Supprimer les données.</p><p><strong>Mac · Safari</strong><br>Safari → Réglages → Confidentialité → Gérer les données de sites web. Recherche l’adresse ci-dessus, puis supprime-la.</p><p>Effacer toutes les données du site dans le navigateur efface aussi les sauvegardes locales. Pour les garder, utilise la suppression des fichiers du jeu proposée ici.</p><p>Netlify et GitHub Pages ont chacun leur stockage. Si tu as joué sur les deux adresses, leurs fichiers se suppriment séparément. Sur GitHub Pages, plusieurs projets du même domaine peuvent partager cette entrée.</p><p><a href="https://support.apple.com/en-gb/105082" target="_blank" rel="noopener">Aide Apple iPhone</a> · <a href="https://support.google.com/chrome/answer/95647?hl=fr" target="_blank" rel="noopener">Aide Chrome</a></p></section>`
