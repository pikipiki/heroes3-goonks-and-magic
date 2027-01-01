import type { JSHandle } from 'playwright-core'
import type { PageFunction } from '../../tests/quality/node_modules/playwright-core/types/structs.js'

export type NativePredicate<Input> = PageFunction<Input, unknown>
export type NativeWaitResult = Promise<JSHandle<unknown>>

export interface NativeWait {
  (predicate: () => unknown, argument?: undefined): NativeWaitResult
  <Input>(predicate: NativePredicate<Input>, argument: Input): NativeWaitResult
}

export interface TimedNativeWait {
  (
    predicate: () => unknown,
    argument?: undefined,
    timeout?: number,
  ): NativeWaitResult
  <Input>(
    predicate: NativePredicate<Input>,
    argument: Input,
    timeout?: number,
  ): NativeWaitResult
}
