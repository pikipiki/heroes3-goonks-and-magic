import type { ScreenComponents } from './components.types.mjs'

export declare function applyScreenComponents(root: Element): void

export declare function useScreenComponents(root: Element): {
  readonly refresh: () => void
}

export declare function refreshScreenComponents(scope?: ParentNode): void

export declare function installScreenComponents(
  scope?: ParentNode,
): ScreenComponents & {
  readonly refresh: () => void
}
