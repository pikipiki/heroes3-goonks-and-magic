import { required } from './required-value.mjs'
import {
  createFilterPanel,
  fillFields,
  fitsFields,
  humansFor,
  inactiveFields,
  showCount,
  type FieldValues,
  type FilterPanel,
  type ScenarioMap,
  type Translate,
} from './scenario-filter-fields.mjs'
import { searchKey } from './search-key.mjs'
import { createUIElement, detachUIPanel } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  showScenarioFilterEmptyNotice,
} from './ui/mui-runtime.mjs'

export interface ScenarioEntry {
  readonly name: string
  readonly map?: ScenarioMap | undefined
  readonly row?: HTMLElement
  readonly showComposition?: (humans: number | undefined) => void
}

type Listed<Entry extends ScenarioEntry> = Entry & {
  readonly name: string
  readonly map: ScenarioMap
}

type ShowMatches<Entry extends ScenarioEntry> = (
  matches: readonly Listed<Entry>[],
) => void

interface FilterUpdate<Entry extends ScenarioEntry> {
  readonly french?: boolean
  readonly enabled?: boolean
  readonly show?: ShowMatches<Entry>
}

interface FilterSession {
  controls?: FilterPanel | undefined
  readonly translate: Translate
}

const elementIn = <Kind extends Element>(parent: Element, selector: string) =>
  required(parent.querySelector<Kind>(selector), `scenario ${selector}`)

function mountNativeRows(list: Element) {
  const owner = document.createComment('rows')
  list.after(owner)

  return {
    show(rows: readonly ScenarioEntry[], matches: readonly ScenarioEntry[]) {
      const visible = new Set(matches)
      let next = list.firstChild
      for (const entry of rows) {
        const row = required(entry.row, 'scenario row')
        if (row === next) next = row.nextSibling

        if (!visible.has(entry)) detachUIPanel(row, owner)
        else if (row.parentNode !== list) list.insertBefore(row, next)
      }
    },
    release() {
      owner.remove()
    },
  }
}

function createEmptyStatus(list: Element) {
  let status: HTMLElement | undefined

  function remove(): void {
    if (!status) {
      return
    }

    disposeMaterialRoot(status, false)
    status.remove()
    status = undefined
  }

  function show(message: string): void {
    if (!status) {
      status = document.createElement('div')
      list.after(status)
    }

    if (status.textContent !== message) {
      showScenarioFilterEmptyNotice(status, message)
    }
  }

  return { remove, show }
}

function createResetAction(nativeClick: boolean, onReset: () => void) {
  let button: HTMLButtonElement | null = null

  return {
    show(count: Element, label: string) {
      if (!button) {
        button = createUIElement('button')
        button.dataset.filterReset = ''
        if (nativeClick) button.dataset.nativeClick = ''

        button.addEventListener('click', onReset)
        required(count.parentElement, 'scenario status').append(button)
      }

      if (button.textContent !== label) button.textContent = label
    },
    remove() {
      if (!button) return

      button.removeEventListener('click', onReset)
      button.remove()
      button = null
    },
  }
}

function createRowView<Entry extends ScenarioEntry>(list: Element) {
  let rows: readonly Listed<Entry>[] = []
  let shown: readonly Listed<Entry>[] | undefined
  let showRows: ShowMatches<Entry> | undefined
  let nativeRows: ReturnType<typeof mountNativeRows> | undefined

  function showNativeRows(): ShowMatches<Entry> {
    const mounted = mountNativeRows(list)
    nativeRows = mounted

    return (matches) => mounted.show(rows, matches)
  }

  return {
    get rows() {
      return rows
    },
    replace(entries: readonly Entry[], show: ShowMatches<Entry> | undefined) {
      rows = entries.map((entry) => ({
        ...entry,
        map: entry.map ?? {},
        name: searchKey(entry.name),
      }))
      shown = undefined
      nativeRows?.release()
      nativeRows = undefined
      showRows = show ?? showNativeRows()
    },
    show(matches: readonly Listed<Entry>[]) {
      if (
        matches.length === shown?.length &&
        matches.every((entry, index) => entry === shown?.[index])
      )
        return

      shown = matches
      showRows?.(matches)
    },
  }
}

function createStatusView(
  list: Element,
  nativeClick: boolean,
  onReset: () => void,
) {
  const emptyStatus = createEmptyStatus(list)
  const reset = createResetAction(nativeClick, onReset)
  let visible: number | undefined
  let loading = false

  function showEmpty({ controls, translate }: FilterSession) {
    if (visible !== 0 || loading) emptyStatus.remove()
    else
      emptyStatus.show(
        controls
          ? translate(
              'No maps match your filters.',
              'Aucune carte ne correspond à ces filtres.',
            )
          : translate('No matching choices.', 'Aucun choix correspondant.'),
      )
  }

  return {
    removeReset: reset.remove,
    setLoading(session: FilterSession, next: boolean) {
      loading = next
      showEmpty(session)
    },
    show(session: FilterSession, query: string, count: number) {
      visible = count
      showEmpty(session)
      const { controls, translate } = session
      if (!controls) return

      if (showCount(controls, translate, count) || query)
        reset.show(controls.count, translate('Reset', 'Réinitialiser'))
      else reset.remove()
    },
  }
}

function matchingRows<Entry extends ScenarioEntry>(
  rows: readonly Listed<Entry>[],
  fields: FieldValues,
  query: string,
) {
  return rows.filter(({ name, map, showComposition }) => {
    const humanCount = humansFor(map, fields)
    const match = name.includes(query) && fitsFields(map, fields, humanCount)
    if (match) showComposition?.(humanCount)

    return match
  })
}

export function mountScenarioFilters<Entry extends ScenarioEntry>(
  root: Element,
  { nativeResetClick = false }: { readonly nativeResetClick?: boolean } = {},
) {
  const search = elementIn<HTMLInputElement>(root, 'input[type=search]')
  const list = elementIn(root, '.lobby-picker-grid,[data-online-scenarios]')
  const view = createRowView<Entry>(list)
  const status = createStatusView(list, nativeResetClick, resetFilters)
  let frenchLanguage = false
  const session: FilterSession = {
    translate: (english, french) => (frenchLanguage ? french : english),
  }

  const currentFields = () => session.controls?.fields ?? inactiveFields

  function apply() {
    session.controls?.selects.update()
    const query = searchKey(search.value.trim())
    const matches = matchingRows(view.rows, currentFields(), query)
    view.show(matches)
    status.show(session, query, matches.length)
  }

  function clear() {
    search.value = ''
    for (const field of Object.values(session.controls?.fields ?? {}))
      field.value = ''

    apply()
  }

  function resetFilters() {
    clear()
    const { summary } = required(session.controls, 'scenario filters')
    summary.focus({ preventScroll: true })
  }

  function closeControls() {
    const { controls } = session
    controls?.selects.close()
    controls?.panel.removeEventListener('change', apply)
    controls?.panel.remove()
    session.controls = undefined
    status.removeReset()
    clear()
  }

  search.addEventListener('input', apply)

  return {
    clear,
    matchingHumans: (map: ScenarioMap) => humansFor(map, currentFields()),
    get compositionFiltered() {
      const { humans, computers } = currentFields()

      return Boolean(humans.value || computers.value)
    },
    reset: resetFilters,
    setCatalogueLoading: (loading: boolean) =>
      status.setLoading(session, loading),
    update(
      entries: readonly Entry[],
      { french = false, enabled = true, show }: FilterUpdate<Entry> = {},
    ) {
      frenchLanguage = french
      view.replace(entries, show)
      if (!enabled) {
        closeControls()

        return
      }

      session.controls ??= createFilterPanel(search, apply)
      const maps = view.rows.map(({ map }) => map)
      fillFields(session.controls.fields, maps, session.translate)
      apply()
    },
  }
}
