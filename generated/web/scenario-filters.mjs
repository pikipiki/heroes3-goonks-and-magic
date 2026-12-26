import { required } from './required-value.mjs'
import {
  createFilterPanel,
  fillFields,
  fitsFields,
  humansFor,
  inactiveFields,
  showCount,
} from './scenario-filter-fields.mjs'
import { searchKey } from './search-key.mjs'
import { createUIElement, detachUIPanel } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  showScenarioFilterEmptyNotice,
} from './ui/mui-runtime.mjs'
const elementIn = (parent, selector) =>
  required(parent.querySelector(selector), `scenario ${selector}`)
function mountNativeRows(list) {
  const owner = document.createComment('rows')
  list.after(owner)
  return {
    show(rows, matches) {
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
function createEmptyStatus(list) {
  let status
  function remove() {
    if (!status) {
      return
    }
    disposeMaterialRoot(status, false)
    status.remove()
    status = undefined
  }
  function show(message) {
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
function createResetAction(nativeClick, onReset) {
  let button = null
  return {
    show(count, label) {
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
function createRowView(list) {
  let rows = []
  let shown
  let showRows
  let nativeRows
  function showNativeRows() {
    const mounted = mountNativeRows(list)
    nativeRows = mounted
    return (matches) => mounted.show(rows, matches)
  }
  return {
    get rows() {
      return rows
    },
    replace(entries, show) {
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
    show(matches) {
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
function createStatusView(list, nativeClick, onReset) {
  const emptyStatus = createEmptyStatus(list)
  const reset = createResetAction(nativeClick, onReset)
  let visible
  let loading = false
  function showEmpty({ controls, translate }) {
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
    setLoading(session, next) {
      loading = next
      showEmpty(session)
    },
    show(session, query, count) {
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
function matchingRows(rows, fields, query) {
  return rows.filter(({ name, map, showComposition }) => {
    const humanCount = humansFor(map, fields)
    const match = name.includes(query) && fitsFields(map, fields, humanCount)
    if (match) showComposition?.(humanCount)
    return match
  })
}
export function mountScenarioFilters(root, { nativeResetClick = false } = {}) {
  const search = elementIn(root, 'input[type=search]')
  const list = elementIn(root, '.lobby-picker-grid,[data-online-scenarios]')
  const view = createRowView(list)
  const status = createStatusView(list, nativeResetClick, resetFilters)
  let frenchLanguage = false
  const session = {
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
    matchingHumans: (map) => humansFor(map, currentFields()),
    get compositionFiltered() {
      const { humans, computers } = currentFields()
      return Boolean(humans.value || computers.value)
    },
    reset: resetFilters,
    setCatalogueLoading: (loading) => status.setLoading(session, loading),
    update(entries, { french = false, enabled = true, show } = {}) {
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
