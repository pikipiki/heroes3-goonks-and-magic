import { required } from './required-value.mjs'
import { renderExistingChildren } from './ui/material-components.mjs'
import { readMessage, showAssetDownloads } from './ui/mui-runtime.mjs'

import type { AssetDownloadRowProps } from '../components/loading/AssetDownloadRow/AssetDownloadRow.types.js'
import type { SyncProgress } from './asset-progress.mjs'

type ActiveFile = SyncProgress['active'][number]

const megabyte = 1048576
const MAXIMUM_PROGRESS = 100

export const formatBytes = (value: number) =>
  value >= megabyte
    ? (value / megabyte).toFixed(1) + ' Mo'
    : Math.round(value / 1024) + ' Ko'

const formatCount = (value: number) => value.toLocaleString('fr-FR')

function titleOf(phase: SyncProgress['phase']) {
  if (phase === 'ready') return 'Données prêtes'

  if (phase === 'save') return 'Enregistrement sur cet appareil'

  return 'Téléchargement du jeu'
}

function fileActivity(file: ActiveFile) {
  if (file.state === 'verify') return 'Vérification'

  if (file.state === 'write') return 'Enregistrement'

  if (file.state === 'unpack') return 'Extraction du lot'

  return `${formatBytes(file.speed)}/s`
}

function describeFile(file: ActiveFile): AssetDownloadRowProps {
  const percent = file.size
    ? Math.min(
        MAXIMUM_PROGRESS,
        (file.loaded / file.size) * MAXIMUM_PROGRESS,
      ).toFixed(0)
    : MAXIMUM_PROGRESS
  const progressLabel = `${percent} % · ${formatBytes(file.loaded)} / ${formatBytes(file.size)} · ${fileActivity(file)}`
  const fullPath = file.file
  const lastSeparator = fullPath.lastIndexOf('/')
  const filename = fullPath.slice(lastSeparator + 1)

  return { filename, fullPath, progressLabel }
}

function currentStep({ active, phase }: SyncProgress) {
  if (active.length) return ` · ${active.length} en cours`

  return phase === 'ready' ? ' · Démarrage du moteur…' : ''
}

function detailText(progress: SyncProgress) {
  const { speed, remaining, total, reused } = progress
  const present = reused ? ` · ${formatCount(reused)} déjà présents` : ''

  return `${formatBytes(speed)}/s · ${formatCount(remaining)} fichiers restants sur ${formatCount(total)}${present}${currentStep(progress)}`
}

function createView() {
  const view = document.createElement('section')
  view.id = 'asset-loading'
  view.setAttribute('aria-label', 'Chargement du jeu')
  const heading = document.createElement('h2')
  const summary = document.createElement('p')
  summary.setAttribute('data-loading-summary', '')
  const progressBar = document.createElement('progress')
  progressBar.max = MAXIMUM_PROGRESS
  progressBar.value = 0
  progressBar.setAttribute(
    'aria-label',
    readMessage('assetLoading.totalProgress', 'fr'),
  )
  const details = document.createElement('p')
  details.setAttribute('data-loading-detail', '')
  const list = document.createElement('ul')
  view.append(heading, summary, progressBar, details, list)
  renderExistingChildren(view)

  const part = <Kind extends Element>(selector: string) =>
    required(view.querySelector<Kind>(selector), `loading view ${selector}`)

  return {
    view,
    title: part('h2'),
    summary: part('[data-loading-summary]'),
    progressBar: part<HTMLProgressElement>('[role=progressbar]'),
    details: part('[data-loading-detail]'),
    list: part('ul'),
  }
}

export function createLoadingView(status: Element) {
  const { view, title, summary, progressBar, details, list } = createView()
  status.replaceChildren(view)
  let latest: SyncProgress
  let frame = 0

  const render = () => {
    frame = 0
    title.textContent = titleOf(latest.phase)
    summary.textContent = `${latest.percent.toFixed(1)} % · ${formatBytes(latest.loaded)} / ${formatBytes(latest.totalBytes)}`
    progressBar.value = latest.percent
    details.textContent = detailText(latest)
    const files = latest.active.map(describeFile)
    showAssetDownloads(list, files)
  }

  return (progress: SyncProgress) => {
    latest = progress
    if (!frame) frame = requestAnimationFrame(render)
  }
}
