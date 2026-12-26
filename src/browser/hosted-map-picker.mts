import { scenarioMetadata } from './hosted-match-catalogue.mjs'
import { createStatusSlot, elementIn } from './hosted-match-form.mjs'
import { required } from './required-value.mjs'
import { scenarioDetails } from './scenario-details.mjs'
import { mountScenarioFilters } from './scenario-filters.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import { scenarioTitle } from './scenario-title.mjs'
import { createUIElement, renderMarkup } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  showHostedMapLoadingNotice,
} from './ui/mui-runtime.mjs'

import type { HostedCastles } from './hosted-castles.mjs'
import type { HostTranslate } from './hosted-match-answer.mjs'
import type { Catalogues, HostedScenario } from './hosted-match-catalogue.mjs'
import type { HostedForm } from './hosted-match-form.mjs'

interface PickerContext {
  readonly form: HostedForm
  readonly catalogues: Catalogues
  readonly french: boolean
  readonly translate: HostTranslate
  readonly getSelected: () => HostedScenario | undefined
  readonly getCastles: () => HostedCastles
}

const rowMarkup =
  '<img src="./web/h3-theme/adventure-map.svg" alt=""><span class="lobby-choice-copy"><span class="lobby-choice-name" translate="no"></span><small class="lobby-map-meta"></small></span><span class="lobby-choice-check" aria-hidden="true"></span>'

function createRow(item: HostedScenario, selected: boolean) {
  const row = createUIElement('button')
  row.type = 'button'
  row.dataset.choiceValue = item.id
  row.dataset.totalPlayers = String(item.players)
  row.dataset.nativeClick = ''
  row.setAttribute('aria-pressed', String(selected))
  renderMarkup(row, rowMarkup)
  showScenarioPreview(row.querySelector('img'), item.id, {
    catalogueOnly: true,
  })
  elementIn(row, '.lobby-choice-name').textContent = scenarioTitle(item.name)
  if (selected) elementIn(row, '.lobby-choice-check').textContent = '✓'

  return row
}

function createLoadingNotice(grid: Element, translate: HostTranslate) {
  const slot = createStatusSlot()

  return {
    show() {
      grid.before(slot)
      const message = translate(
        'Loading more maps…',
        'Chargement des autres cartes…',
      )
      showHostedMapLoadingNotice(slot, { message, loading: true })

      return (complete: boolean) => {
        if (complete) {
          disposeMaterialRoot(slot, false)
          slot.remove()

          return
        }

        const failure = translate(
          'Some maps could not be loaded.',
          'Certaines cartes n’ont pas pu être chargées.',
        )
        showHostedMapLoadingNotice(slot, { message: failure, loading: false })
      }
    },
  }
}

function labelPicker(picker: Element, translate: HostTranslate) {
  elementIn(picker, 'header button').setAttribute(
    'aria-label',
    translate('Close map picker', 'Fermer le choix de carte'),
  )
  elementIn(picker, '.lobby-picker-search span').textContent = translate(
    'Search maps',
    'Chercher une carte',
  )
}

export function createMapPicker(context: PickerContext) {
  const { form, catalogues, french, translate } = context
  const { picker, map, players } = form
  picker.addEventListener('close', () => map.focus({ preventScroll: true }))
  const title = elementIn(picker, 'h2')
  const content = elementIn(picker, '.lobby-picker-content')
  const grid = elementIn(picker, '.lobby-picker-grid')
  const loadingNotice = createLoadingNotice(grid, translate)
  const filters = mountScenarioFilters(picker, { nativeResetClick: true })
  let loading = false
  labelPicker(picker, translate)

  function createEntry(item: HostedScenario) {
    const isSelected = () => item === context.getSelected()

    const row = createRow(item, isSelected())
    const details = elementIn(row, '.lobby-map-meta')
    const metadata = scenarioMetadata(item)

    const usualHumans = () =>
      isSelected() ? context.getCastles().humanSeats.length : metadata.humans

    return {
      row,
      name: scenarioTitle(item.name),
      map: metadata,
      showComposition(humans: number | undefined) {
        const count = filters.compositionFiltered ? humans : usualHumans()
        details.textContent = scenarioDetails(
          { ...metadata, humans: count },
          french,
        )
      },
    }
  }

  function render() {
    const items = catalogues.all()
    items.sort((left, right) =>
      scenarioTitle(left.name).localeCompare(scenarioTitle(right.name)),
    )
    const rows = items.map(createEntry)
    grid.replaceChildren(...rows.map(({ row }) => row))
    filters.update(rows, { french })
  }

  async function loadMissing() {
    const missing = [...players.options]
      .map(({ value }) => Number(value))
      .filter((total) => !catalogues.has(total))
    if (!missing.length || loading) return

    loading = true
    const finish = loadingNotice.show()
    const results = await Promise.allSettled(
      missing.map((total) => catalogues.load(total, () => {})),
    )
    loading = false
    finish(results.every(({ status }) => status === 'fulfilled'))
    if (picker.open) render()
  }

  return {
    filters,
    async show() {
      title.textContent = translate('Adventure maps', 'Cartes d’aventure')
      render()
      picker.showModal()
      content.scrollTop = 0
      await loadMissing()
    },
    choose(button: HTMLElement) {
      const { totalPlayers, choiceValue } = button.dataset
      const choice = catalogues
        .get(Number(totalPlayers))
        ?.scenarios.find((item) => item.id === choiceValue)
      const humans =
        choice && filters.compositionFiltered
          ? filters.matchingHumans(scenarioMetadata(choice))
          : undefined
      picker.close()

      return choice ? { choice, humans } : undefined
    },
  }
}
