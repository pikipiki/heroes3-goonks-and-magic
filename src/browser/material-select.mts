import {
  disposeMaterialRoot,
  renderMaterialSelect,
  type MaterialSelectOptions,
} from './ui/mui-runtime.mjs'

interface SelectRecord {
  readonly host: HTMLElement
  readonly sync: () => void
}

const sharedRecords = new WeakMap<HTMLSelectElement, SelectRecord>()
const labelControls = 'select,button,.MuiInputBase-root,.material-select-host'

function labelFor(select: HTMLSelectElement) {
  const label = select.labels[0]?.cloneNode(true)
  if (!(label instanceof Element))
    return select.getAttribute('aria-label') || select.name

  for (const node of label.querySelectorAll(labelControls)) node.remove()

  const text = (label.textContent || '').trim()

  return select.getAttribute('aria-label') || text || select.name
}

const isDisabled = (option: HTMLOptionElement) =>
  option.disabled || Boolean(option.closest('optgroup')?.disabled)

const directionOf = ({ dataset }: HTMLSelectElement) => {
  const { uiMenuDirection } = dataset

  return uiMenuDirection === 'up' || uiMenuDirection === 'down'
    ? uiMenuDirection
    : 'auto'
}

const describe = (
  select: HTMLSelectElement,
): Omit<MaterialSelectOptions, 'onChange' | 'select'> => ({
  label: labelFor(select),
  value: select.value,
  disabled: select.disabled,
  direction: directionOf(select),
  options: [...select.options]
    .filter((option) => !option.hidden)
    .map((option) => ({
      value: option.value,
      label: option.textContent,
      icon: option.dataset['icon'] || '',
      literal: option.getAttribute('translate') === 'no',
      disabled: isDisabled(option),
    })),
})

function createRecord(select: HTMLSelectElement): SelectRecord {
  const host = document.createElement('span')
  let painted = ''
  host.className = 'material-select-host'
  select.classList.add('material-select-source')
  select.tabIndex = -1
  select.setAttribute('aria-hidden', 'true')
  select.after(host)

  function onChange(value: string) {
    if (select.value === value) return

    select.value = value
    sync()
    select.dispatchEvent(new Event('input', { bubbles: true }))
    select.dispatchEvent(new Event('change', { bubbles: true }))
  }

  function sync() {
    const description = describe(select)
    const key = JSON.stringify(description)
    if (painted === key) return

    painted = key
    renderMaterialSelect(host, { ...description, select, onChange })
  }

  return { host, sync }
}

function closeMenu({ host }: SelectRecord) {
  const listId = host
    .querySelector('[role=combobox]')
    ?.getAttribute('aria-controls')
  if (!listId) return

  document
    .getElementById(listId)
    ?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
}

export function createMaterialSelects(root: Element) {
  const records = new Map<HTMLSelectElement, SelectRecord>()

  function release(select: HTMLSelectElement, { host }: SelectRecord) {
    records.delete(select)
    if (select.isConnected) return

    disposeMaterialRoot(host)
    host.remove()
    sharedRecords.delete(select)
  }

  function adopt(select: HTMLSelectElement) {
    const known = records.get(select) || sharedRecords.get(select)
    if (known) return known

    const record = createRecord(select)
    sharedRecords.set(select, record)
    select.addEventListener('change', record.sync)

    return record
  }

  return {
    update() {
      for (const [select, record] of records)
        if (!root.contains(select)) release(select, record)

      for (const select of root.querySelectorAll<HTMLSelectElement>(
        'select:not([multiple])',
      )) {
        if (select.size > 1) continue

        const record = adopt(select)
        records.set(select, record)
        record.sync()
      }
    },
    close() {
      for (const record of records.values()) closeMenu(record)
    },
  }
}
