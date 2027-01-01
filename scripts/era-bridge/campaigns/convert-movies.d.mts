interface MovieFile {
  readonly path: string
  readonly sha256: string
}

interface CheckedMovieManifest {
  readonly movies: readonly {
    readonly key: string
    readonly width: number
    readonly height: number
    readonly frameCount: number
    readonly nativeDefinition: MovieFile
    readonly browser: MovieFile & { readonly url: string }
    readonly frames: readonly (MovieFile & { readonly rgbaSha256: string })[]
  }[]
}

export declare const movieManifest: string

export declare function checkCampaignMovies(): CheckedMovieManifest

export declare function convertCampaignMovies(): CheckedMovieManifest
