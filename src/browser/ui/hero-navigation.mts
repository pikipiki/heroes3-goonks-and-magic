import { createMaterialSelects } from '../material-select.mjs'
import { uiText } from './primitives.mjs'

interface HeroNavigationRecord {
  readonly select: HTMLSelectElement
  readonly fields: ReturnType<typeof createMaterialSelects>
  signature: string
}

const records = new WeakMap<HTMLElement, HeroNavigationRecord>()

function heroTabName(button: HTMLButtonElement): string {
  return (
    button.dataset.heroTab ||
    (button.hasAttribute('data-hero-classic') ? 'classic' : 'rebalance')
  )
}

function tabSelector(value: string): string {
  if (value === 'classic') return '[data-hero-classic]'

  return value === 'rebalance'
    ? '[data-hero-source-rebalance]'
    : `[data-hero-tab="${value}"]`
}

function createHeroNavigationRecord(nav: HTMLElement): HeroNavigationRecord {
  const label = document.createElement('label')
  const select = document.createElement('select')
  label.className = 'ui-hero-section-field'
  select.dataset.uiHeroSection = ''
  label.append(select)
  nav.prepend(label)
  const record: HeroNavigationRecord = {
    select,
    fields: createMaterialSelects(nav),
    signature: '',
  }
  records.set(nav, record)
  select.addEventListener('change', () => {
    const value = select.value
    nav.querySelector<HTMLElement>(tabSelector(value))?.click()
  })

  return record
}

export function useHeroNavigation(nav?: HTMLElement | null): void {
  if (!nav) return

  const record = records.get(nav) ?? createHeroNavigationRecord(nav)
  nav.classList.add('ui-hero-navigation')
  nav.classList.remove('ui-tabs', 'ui-action-dock')
  nav.removeAttribute('role')
  const buttons = [
    ...nav.querySelectorAll<HTMLButtonElement>(
      '[data-hero-tab],[data-hero-classic],[data-hero-source-rebalance]',
    ),
  ]
  const selected = buttons.find(
    (button) => button.getAttribute('aria-pressed') === 'true',
  )
  const signature = JSON.stringify(
    buttons.map((button) => [
      heroTabName(button),
      button.textContent,
      button.disabled,
    ]),
  )
  if (record.signature !== signature) {
    record.select.replaceChildren(
      ...buttons.map((button) => {
        const option = document.createElement('option')
        option.value = heroTabName(button)
        option.textContent = button.textContent.trim()
        option.disabled = button.disabled

        return option
      }),
    )
    record.signature = signature
  }

  if (selected) record.select.value = String(selected.dataset.heroTab)

  record.select.setAttribute(
    'aria-label',
    uiText('Hero sheet section', 'Rubrique de la fiche du héros'),
  )
  record.fields.update()
}
