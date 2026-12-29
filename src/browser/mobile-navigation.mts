import { battleGuidance } from './battle-guidance.mjs'
import { isSelectedUnit } from './battle-shown-unit.mjs'
import { chooseTarget, targetPickerNodes } from './battle-target-picker.mjs'
import { getLanguage } from './locale-state.mjs'
import { bindPress } from './mobile-press.mjs'
import { wordingFor } from './scene-action.mjs'
import { sceneActionNodes } from './scene-actions.mjs'
import {
  placeMithrilAction,
  useKingdomChrome,
  useNavigation,
} from './ui/material-components.mjs'
import { renderPreparedNodes } from './ui/render.mjs'

import type { MobileNavigationOptions } from './mobile-navigation.types.mjs'

const COMPACT_HEIGHT = 600
const HERO_ROSTER = '.hero-movement-list'

function controlsFor(options: MobileNavigationOptions): readonly HTMLElement[] {
  const language = getLanguage()
  const french = language === 'fr'
  const state = options.current()
  const showPicker = state.mode === 'battle' && options.targetPicker()
  if (showPicker) {
    const guidance = battleGuidance(options.effectiveBattle())
    const choice = chooseTarget(
      state,
      guidance,
      options.battleTab(),
      options.selected(),
    )
    const shouldPreview =
      choice.picked !== null &&
      !isSelectedUnit(choice.picked, options.selected())
    if (shouldPreview) {
      options.previewTarget(choice.picked)
    }

    return targetPickerNodes({
      ...choice,
      guidance,
      casting: Boolean(options.current().spellTargeting),
      french,
    })
  }

  return sceneActionNodes(options.actionView(wordingFor(french)), getLanguage())
}

export function createMobileNavigation(
  options: MobileNavigationOptions,
): () => void {
  const { root, navigation, rootSize } = options
  let rendered: readonly HTMLElement[] = []

  function update(): void {
    options.sceneControls.update(options.current())
    const nodes = controlsFor(options)
    const heroScroll = navigation.querySelector(HERO_ROSTER)?.scrollLeft || 0
    const compact =
      rootSize.width > rootSize.height && rootSize.height < COMPACT_HEIGHT
    const layout = compact ? 'compact' : 'regular'
    const sameControls =
      nodes.every((node, index) => node.isEqualNode(rendered[index] ?? null)) &&
      rendered.length === nodes.length
    if (!sameControls || navigation.dataset.uiLayout !== layout) {
      renderPreparedNodes(navigation, nodes, { stable: true })
      rendered = nodes
      navigation.dataset.uiLayout = layout
      if (options.targetPicker()) {
        for (const button of navigation.querySelectorAll<HTMLButtonElement>(
          '.target-picker-head button',
        )) {
          button.setAttribute(
            'aria-pressed',
            String(button.dataset.ui === 'battle-' + options.battleTab()),
          )
        }
      }
    }

    placeMithrilAction(root)
    useNavigation(navigation)
    useKingdomChrome(root)
    const presentationBack = navigation.querySelector<HTMLButtonElement>(
      '[data-ui=presentation-back]',
    )
    if (presentationBack && !presentationBack.dataset.directPress) {
      bindPress(presentationBack, options.closePresentation)
    }

    options.paintFeedback()
    const heroList = navigation.querySelector(HERO_ROSTER)
    if (heroList) {
      heroList.scrollLeft = heroScroll
    }

    options.paintHeroMovement()
  }

  return update
}
