import type { SyncProgress } from './asset-progress.mjs'
import { required } from './required-value.mjs'
import { escapeUI, renderMarkup } from './ui/material-components.mjs'

type ActiveFile = SyncProgress['active'][number]

const megabyte = 1048576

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

function fileMarkup(file: ActiveFile) {
  const percent = file.size
    ? Math.min(100, (file.loaded / file.size) * 100).toFixed(0)
    : 100
  const info = `${percent} % · ${formatBytes(file.loaded)} / ${formatBytes(file.size)} · ${fileActivity(file)}`
  const path = escapeUI(file.file)
  const name = escapeUI(file.file.split('/').at(-1))

  return `<li><span title="${path}" aria-label="${path}">${name}</span><small>${escapeUI(info)}</small></li>`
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
  renderMarkup(
    view,
    '<h2></h2><p data-loading-summary></p><progress max="100" value="0" aria-label="Progression totale"></progress><p data-loading-detail></p><ul></ul>',
  )

  const part = <Kind extends Element>(selector: string) =>
    required(view.querySelector<Kind>(selector), `loading view ${selector}`)

  return {
    view,
    title: part('h2'),
    summary: part('[data-loading-summary]'),
    bar: part<HTMLProgressElement>('[role=progressbar]'),
    details: part('[data-loading-detail]'),
    list: part('ul'),
  }
}

export function createLoadingView(status: Element) {
  const { view, title, summary, bar, details, list } = createView()
  status.replaceChildren(view)
  let latest: SyncProgress
  let frame = 0

  const render = () => {
    frame = 0
    title.textContent = titleOf(latest.phase)
    summary.textContent = `${latest.percent.toFixed(1)} % · ${formatBytes(latest.loaded)} / ${formatBytes(latest.totalBytes)}`
    bar.value = latest.percent
    details.textContent = detailText(latest)
    renderMarkup(list, latest.active.map(fileMarkup).join(''))
  }

  return (progress: SyncProgress) => {
    latest = progress
    if (!frame) frame = requestAnimationFrame(render)
  }
}
