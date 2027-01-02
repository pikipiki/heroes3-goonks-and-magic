import type { ResourceListItem } from '../../src/browser/resources.types.mts'

export interface ResourceElement extends ResourceListItem {
  tagName: string
  className: string
  hidden: boolean
  dataset: Record<string, string | undefined>
  textContent: string
  title: string
  alt: string
  src: string
  width: number
  height: number
  onerror: (() => void) | null
  children: ResourceElement[]
  style: {
    setProperty(name: string, value: string): Map<string, string>
    getPropertyValue(name: string): string
  }
  getAttribute(name: string): string | undefined
  replaceChildren(...nodes: ResourceElement[]): void
  replaceChild(next: ResourceElement, previous: ResourceElement): void
  append(...nodes: ResourceElement[]): void
  readonly lastElementChild: ResourceElement | null
}
