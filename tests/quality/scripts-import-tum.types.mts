interface ImportOptions {
  cfg?: string
  xpBon?: string
}

export interface BehemothOptions extends ImportOptions {
  snd?: Buffer
  townCfg?: string
}

export interface PhoenixOptions extends ImportOptions {
  existingExperience?: boolean
  name?: { singular: string; plural?: string }
  modJson?: { creatures: string[]; factions: string[] }
  xpMod?: string
}
