import { artifactPictures } from './engine/engine-pictures.mjs'
import { progressionOrders } from './engine/hero-orders.mjs'
import { closestTarget } from './closest-target.mjs'
import {
  buildShell,
  careerKind,
  mountPanel,
  patchPanel,
  renderOffers,
  selectedIndex,
  structureOf,
  type ProgressionData,
} from './progression-page.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'

export type DialogPresentation =
  ProgressionData | { readonly progression?: '' | null | undefined }

interface DialogState {
  readonly mode?: string
  readonly windowToken?: string | number
  readonly dialogPresentation?: DialogPresentation | null
}

interface ProgressionOptions {
  readonly root: HTMLElement
  readonly command: (action: number, ...values: number[]) => void
}

interface ArtifactCanvas extends HTMLCanvasElement {
  _atlas?: CanvasImageSource
  _id?: number
}

const atlasCell = 96
const atlasColumns = 8
const iconSize = 64

if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./progression.css', import.meta.url).href
  document.head.append(link)
}

export function paintProgressionArtifacts(root: ParentNode): void {
  const { atlas, cells } = artifactPictures()
  if (!atlas || !cells) return

  for (const canvas of root.querySelectorAll<ArtifactCanvas>(
    '[data-progression-icon]',
  )) {
    const artifact = Number(canvas.dataset['progressionIcon'])
    const cell = cells.get(artifact)
    const painted = canvas._atlas === atlas && canvas._id === artifact
    if (cell === undefined || painted) continue

    required(canvas.getContext('2d'), 'artifact canvas').drawImage(
      atlas,
      (cell % atlasColumns) * atlasCell,
      Math.floor(cell / atlasColumns) * atlasCell,
      atlasCell,
      atlasCell,
      0,
      0,
      iconSize,
      iconSize,
    )
    canvas._atlas = atlas
    canvas._id = artifact
  }
}

const isProgression = (
  presentation: DialogPresentation,
): presentation is ProgressionData => Boolean(presentation.progression)

function progressionOf({ mode, dialogPresentation }: DialogState) {
  return mode === 'dialog' &&
    dialogPresentation &&
    isProgression(dialogPresentation)
    ? dialogPresentation
    : null
}

const startingFamily = ({ choices }: ProgressionData) =>
  choices.find((choice) => choice.selected)?.familyId ??
  choices[0]?.familyId ??
  null

function buildPanel(
  panel: HTMLElement,
  data: ProgressionData,
  family: number | null,
) {
  buildShell(panel, data)
  renderOffers(panel, data.choices, family)
}

function unmountPanel(panel: HTMLElement) {
  required(useModalBoundary(panel), 'progression boundary').setOpen(false)
  renderMarkup(panel, '')
  panel.remove()
}

function openChoices(
  { root, command }: ProgressionOptions,
  opened: ProgressionData,
) {
  const panel = mountPanel(root, changeFamily, press)
  let data = opened
  let mounted = true
  let family: number | null = null
  let requested: number | null = null
  let identity = ''
  let signature = ''

  function patch() {
    if (mounted) patchPanel(panel, { data, family, requested })
  }

  function select(index: number) {
    if (!data.choices[index]?.selectable) return

    requested = selectedIndex(data) === index ? null : index
    progressionOrders.select(command, index, data.queryId)
    patch()
  }

  function changeFamily(event: Event) {
    const field = closestTarget<HTMLSelectElement>(
      event,
      '[data-progression-family]',
    )
    if (!field) return

    family = Number(field.value)
    renderOffers(panel, data.choices, family)
    const index = data.choices.findIndex((choice) => choice.familyId === family)
    if (index >= 0) select(index)

    patch()
  }

  function press(event: Event) {
    const button = closestTarget<HTMLButtonElement>(event, 'button')
    if (!button || button.disabled) return

    const { progressionChoice } = button.dataset
    const selected = selectedIndex(data)
    if (progressionChoice !== undefined) select(Number(progressionChoice))
    else if (button.hasAttribute('data-progression-cancel'))
      progressionOrders.cancel(command, data.queryId)
    else if (
      button.hasAttribute('data-progression-confirm') &&
      selected >= 0 &&
      requested === null
    ) {
      button.disabled = true
      progressionOrders.confirm(command, selected, data.queryId)
    }
  }

  return {
    panel,
    changeLanguage() {
      if (!panel.isConnected || data.progression !== careerKind) return

      buildPanel(panel, data, family)
      patch()
    },
    receive(next: ProgressionData, query: string) {
      data = next
      if (identity !== query) {
        identity = query
        family = startingFamily(data)
        requested = null
        signature = ''
      }

      if (requested === selectedIndex(data)) requested = null

      const structure = structureOf(data)
      if (signature !== structure) {
        signature = structure
        buildPanel(panel, data, family)
      }

      patch()
    },
    close() {
      mounted = false
      panel.removeEventListener('change', changeFamily)
      panel.removeEventListener('click', press)
      unmountPanel(panel)
    },
  }
}

export function createProgressionChoices(options: ProgressionOptions) {
  let session: ReturnType<typeof openChoices> | null = null
  window.addEventListener('goonk-language', () => session?.changeLanguage())

  return {
    update(next: DialogState) {
      const data = progressionOf(next)
      options.root.toggleAttribute('data-progression-choice', Boolean(data))
      if (!data) {
        session?.close()
        session = null

        return false
      }

      session ??= openChoices(options, data)
      session.receive(data, `${next.windowToken}:${data.queryId}`)

      return true
    },
    paint() {
      if (session) paintProgressionArtifacts(session.panel)

      return session !== null
    },
  }
}
