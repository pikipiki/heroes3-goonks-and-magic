import { readSpellbook } from './engine/state-check.mjs'
import { drawNativeArea } from './native-area.mjs'
import { required } from './required-value.mjs'
import { spellIconURL, warmSpellIcons } from './spell-icons.mjs'
import { shownSchoolIndex } from './spell-schools.mjs'
import { createSpellbookSession } from './spellbook-session.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import { disposeMaterialRoot, showSpellbook } from './ui/mui-runtime.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource } from './engine/state-store.types.mjs'
import type { HeroIdentity } from './spell-memory.types.mjs'
import type {
  SpellbookActions,
  SpellbookFrame,
  SpellbookScreenState,
} from './spellbook-session.types.mjs'

export type DrawPicture = (canvas: HTMLCanvasElement | null) => void

export interface SpellPictures {
  readonly icon: (spellId: number) => string
  readonly findNative: (spellId: number) => DrawPicture | null
}

export interface SpellbookServices {
  readonly state: StateSource<SpellbookScreenState>
  readonly actions: SpellbookActions
  readonly pictures: SpellPictures
}

export interface SpellbookOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
}

export interface MobileSpellbook {
  readonly update: (frame: SpellbookFrame) => void
  readonly active: boolean
}

const NAME_ID = 'spellbook-name'
const SPELLBOOK_MODE = 'spellbook'
const UNKNOWN_HERO = 'current'
const NATIVE_SCREEN = '#canvas'
const PICTURE_WIDTH = 65
const PICTURE_HEIGHT = 64

function heroOf({ heroId, heroName }: SpellbookFrame): HeroIdentity {
  return heroId ?? heroName ?? UNKNOWN_HERO
}

function createPictures(
  state: StateSource<SpellbookScreenState>,
): SpellPictures {
  function findNative(spellId: number): DrawPicture | null {
    const screen = document.querySelector<HTMLCanvasElement>(NATIVE_SCREEN)
    const { spells } = state.read().book
    const [area] = spells.flatMap(({ id: shownId, x: left, y: top }) =>
      shownId === spellId && left !== undefined && top !== undefined
        ? [{ x: left, y: top, w: PICTURE_WIDTH, h: PICTURE_HEIGHT }]
        : [],
    )

    if (!screen || !area) {
      return null
    }

    return (canvas) => {
      if (canvas) {
        drawNativeArea(canvas, screen, area)
      }
    }
  }

  return { icon: spellIconURL, findNative }
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')

  panel.className = 'mobile-spellbook'
  panel.setAttribute('aria-labelledby', NAME_ID)

  return panel
}

function describePanel(
  panel: HTMLElement,
  { book, previous }: SpellbookScreenState,
): void {
  const { dataset } = panel

  dataset['browsing'] = String(!book.inCombat)
  dataset['scrolling'] = String(book.inCombat)
  dataset['readOnly'] = String(book.readOnly)
  dataset['spellPalette'] = String(shownSchoolIndex(book.school))
  dataset['hasReuse'] = String(!book.readOnly && previous !== null)
}

export function createMobileSpellbook({
  root,
  command,
}: SpellbookOptions): MobileSpellbook {
  const panel = createPanel()
  const session = createSpellbookSession(command)
  const { state, actions } = session
  const pictures = createPictures(state)
  let wasOpen = false

  function open(): void {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showSpellbook(panel, { state, actions, pictures })
    useScreenComponents(panel)
  }

  function close(): void {
    session.forget()

    if (panel.isConnected) {
      required(useModalBoundary(panel), 'spellbook boundary').setOpen(false)
      disposeMaterialRoot(panel, false)
      panel.remove()
    }
  }

  function update(frame: SpellbookFrame): void {
    const { mode, heroMana } = frame
    const isOpen = mode === SPELLBOOK_MODE
    const book = isOpen ? readSpellbook(frame.spellbook) : null
    const hero = heroOf(frame)

    session.settle({
      hero,
      mode,
      mana: book?.mana ?? heroMana,
      reopened: isOpen && !wasOpen,
    })
    wasOpen = isOpen

    if (!isOpen) {
      close()

      return
    }

    if (book) {
      session.receive(book, hero)
    }

    if (!panel.isConnected) {
      open()
    }
  }

  warmSpellIcons()
  state.subscribe(() => describePanel(panel, state.read()))

  return {
    update,
    get active() {
      return panel.isConnected
    },
  }
}
