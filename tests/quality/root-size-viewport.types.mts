import type { RootSizeTarget } from '../../src/browser/root-size.types.mts'

export interface MeasuredFixtureRoot extends RootSizeTarget {
  reads: number
  width: number
  height: number
}

export interface ResizeFixturePropertyWriter {
  defineProperty<Target extends object, Name extends PropertyKey, Value>(
    target: Target,
    key: Name,
    descriptor: { get(): Value },
  ): asserts target is Target & Record<Name, Value>
}
