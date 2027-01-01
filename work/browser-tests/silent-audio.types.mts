import type { Page } from 'playwright-core'
export type SetupPage = Pick<Page, 'addInitScript'>
export type Destination = AudioNode | AudioParam
export type Ports = [output?: number, input?: number]
export type Connected<Target extends Destination> = [Target] extends [AudioNode]
  ? AudioNode
  : AudioNode | void
export interface AudioConnection {
  call<Target extends Destination>(
    node: AudioNode,
    destination: Target,
    ...ports: Ports
  ): Connected<Target>
}
