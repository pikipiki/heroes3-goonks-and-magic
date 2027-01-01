interface CampaignAsset {
  readonly key: string
  readonly path: string
  readonly sha256: string
  readonly size: number
}

interface CampaignImage extends CampaignAsset {
  readonly width: number
  readonly height: number
  readonly url: string
}

interface CampaignMediaManifest {
  readonly schemaVersion: 1
  readonly contract: 'source-campaign-media-v1'
  readonly source: {
    readonly packageUrl: string
    readonly packageSha256: string
    readonly member: string
    readonly cohortSha256: string
  }
  readonly images: readonly CampaignImage[]
  readonly movies: readonly CampaignAsset[]
}

export declare const mediaRoot: string
export declare const mediaManifest: string
export declare const mediaCohortSha256: string

export declare function collectCampaignMedia(
  cmpRoot: string,
  portraitRoot: string,
): {
  manifest: CampaignMediaManifest
  files: readonly { destination: string; bytes: Buffer }[]
}

export declare function importCampaignMedia(
  cmpRoot: string,
  portraitRoot: string,
): CampaignMediaManifest
