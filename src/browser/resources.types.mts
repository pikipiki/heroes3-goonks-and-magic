export interface ModResourceIcon {
  readonly baseline: false
  readonly icon: string
  readonly scope?: string
}

export interface BaselineResourceIcon {
  readonly baseline: true
  readonly key: string
}

export interface ResourceListItem {
  readonly lastElementChild: { textContent: string | null } | null
  setAttribute(name: string, value: string): void
}

export interface ResourceList {
  readonly children: ArrayLike<ResourceListItem>
  readonly dataset: Record<string, string | undefined>
  readonly style: Pick<CSSStyleDeclaration, 'setProperty'>
  setAttribute(name: string, value: string): void
  replaceChildren(): void
  append(child: ResourceListItem): void
}
