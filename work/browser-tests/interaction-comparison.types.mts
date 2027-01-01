import type { ExchangeBridge } from './artifact-transfer-fixture.types.mts'
import type { CastleBridge } from './hosted-castles-proof-scenarios.types.mts'
import type { ScreenViewport } from './qualify-screen-capture.types.mts'

export type InteractionLocale = 'fr' | 'en'

export interface CastleSample {
  images: Readonly<Record<string, Buffer>>
  contract: Pick<CastleBridge, 'queries' | 'requests'> & { receipt: string }
}

export interface CaptureKey {
  kind: string
  engine: string
  locale: InteractionLocale
  viewport: ScreenViewport
  stage: string
}

export interface CaptureComparison extends CaptureKey {
  changedPixels: number
  expectedSha256: string
  actualSha256: string
}

export type TransferStage = 'deselected' | 'pending' | 'refused' | 'confirmed'
export type TransferSample = Record<TransferStage, Buffer> &
  Pick<ExchangeBridge, 'requests'>
