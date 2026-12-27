export type CommanderDockArtAtlasProps = {
  readonly kind: 'atlas'
  readonly index: number
}

export type CommanderDockArtFallbackProps = {
  readonly kind: 'fallback'
  readonly source: string
}

export type CommanderDockArtProps =
  CommanderDockArtAtlasProps | CommanderDockArtFallbackProps
