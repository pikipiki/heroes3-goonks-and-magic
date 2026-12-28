export interface NativeNodeSnapshot {
  readonly parent: Element
  readonly children: readonly Node[]
}

export type ReactNodeProps = Record<
  string,
  string | boolean | Record<string, string>
>
