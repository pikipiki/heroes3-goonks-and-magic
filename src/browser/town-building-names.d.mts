export interface TownBuildingIdentity {
  readonly key?: unknown
  readonly name?: unknown
}

export interface LocalizedBuildingName {
  readonly en: string
  readonly fr: string
}

export declare const townBuildingNames: Readonly<
  Record<string, Readonly<Record<string, LocalizedBuildingName>>>
>

export declare function localizedTownBuildingName(
  building: TownBuildingIdentity,
  faction: string,
  language: string,
  translate?: (name: string, language: string) => string,
): string
