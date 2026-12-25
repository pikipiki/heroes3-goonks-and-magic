import { careerEffects } from './advanced-classes-details.mjs'
import { careerChoiceName } from './advanced-classes-locales.mjs'
import { artifactPictures } from './engine/engine-pictures.mjs'
import { readProgression } from './engine/state-check.mjs'
import { createProgressionSession } from './progression-session.mjs'
import { required } from './required-value.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showProgression } from './ui/mui-runtime.mjs'
import type { CareerEffects } from './advanced-classes-details.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { ProgressionChoice } from './engine/progression-schema.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { Language } from './locale-state.mjs'
import type {
  ProgressionActions,
  ProgressionScreenState,
  ProgressionSession,
} from './progression-session.types.mjs'

export interface CareerDescription {
  readonly name: string
  readonly effects: CareerEffects | null
}

export interface ProgressionServices {
  readonly state: StateSource<ProgressionScreenState>
  readonly actions: ProgressionActions
  readonly describe: (
    choice: ProgressionChoice,
    language: Language,
  ) => CareerDescription
  readonly paintIcon: (canvas: HTMLCanvasElement | null) => void
}

export interface ProgressionDialog {
  readonly mode?: string
  readonly windowToken?: string | number
  readonly dialogPresentation?: {
    readonly progression?: string | null | undefined
  } | null
}

export interface ProgressionOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
}

export interface ProgressionChoices {
  readonly update: (dialog: ProgressionDialog) => boolean
  readonly paint: () => boolean
}

interface ArtifactCanvas extends HTMLCanvasElement {
  _atlas?: CanvasImageSource
  _id?: number
}

const CAREER = 'commander-career'
const DIALOG_MODE = 'dialog'
const TITLE_ID = 'progression-title'
const OPEN_ATTRIBUTE = 'data-progression-choice'
const ICON_SELECTOR = '[data-progression-icon]'
const ATLAS_CELL = 96
const ATLAS_COLUMNS = 8
const ICON_SIZE = 64

if (typeof document !== 'undefined') {
  const link = document.createElement('link')

  link.rel = 'stylesheet'
  link.href = new URL('./progression.css', import.meta.url).href
  document.head.append(link)
}

function paintIcon(canvas: ArtifactCanvas | null): void {
  const { atlas, cells } = artifactPictures()

  if (!canvas || !atlas || !cells) {
    return
  }

  const artifact = Number(canvas.dataset['progressionIcon'])
  const cell = cells.get(artifact)
  const isPainted = canvas._atlas === atlas && canvas._id === artifact

  if (cell === undefined || isPainted) {
    return
  }

  required(canvas.getContext('2d'), 'artifact canvas').drawImage(
    atlas,
    (cell % ATLAS_COLUMNS) * ATLAS_CELL,
    Math.floor(cell / ATLAS_COLUMNS) * ATLAS_CELL,
    ATLAS_CELL,
    ATLAS_CELL,
    0,
    0,
    ICON_SIZE,
    ICON_SIZE,
  )
  canvas._atlas = atlas
  canvas._id = artifact
}

export function paintProgressionArtifacts(root: ParentNode): void {
  root.querySelectorAll<ArtifactCanvas>(ICON_SELECTOR).forEach(paintIcon)
}

function describe(
  choice: ProgressionChoice,
  language: Language,
): CareerDescription {
  const isFrench = language === 'fr'

  return {
    name: careerChoiceName(choice, isFrench),
    effects: choice.career ? careerEffects(choice.career, isFrench) : null,
  }
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'progression-page progression-choices'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', TITLE_ID)

  return panel
}

function describePanel(panel: HTMLElement, kind: string): void {
  panel.dataset['progressionKind'] = kind

  if (kind === CAREER) {
    panel.setAttribute('translate', 'no')
  } else {
    panel.removeAttribute('translate')
  }
}

export function createProgressionChoices({
  root,
  command,
}: ProgressionOptions): ProgressionChoices {
  const panel = createPanel()
  let session: ProgressionSession | null = null

  function open({ state, actions }: ProgressionSession): void {
    root.append(panel)
    showProgression(panel, { state, actions, describe, paintIcon })
    useScreenComponents(panel)
  }

  function close(): void {
    root.removeAttribute(OPEN_ATTRIBUTE)

    if (session) {
      session = null
      required(useModalBoundary(panel), 'progression boundary').setOpen(false)
      disposeMaterialRoot(panel, false)
      panel.remove()
    }
  }

  function show(presentation: unknown, windowToken: unknown): void {
    const dialog = readProgression(presentation)

    if (!dialog) {
      return
    }

    const query = `${windowToken}:${dialog.queryId}`

    describePanel(panel, dialog.progression)

    if (session) {
      session.receive(dialog, query)
    } else {
      session = createProgressionSession(command, dialog, query)
      root.setAttribute(OPEN_ATTRIBUTE, '')
      open(session)
    }
  }

  function update(dialog: ProgressionDialog): boolean {
    const { mode, windowToken, dialogPresentation } = dialog

    if (mode === DIALOG_MODE && dialogPresentation?.progression) {
      show(dialogPresentation, windowToken)
    } else {
      close()
    }

    return session !== null
  }

  function paint(): boolean {
    paintProgressionArtifacts(panel)

    return session !== null
  }

  return { update, paint }
}
