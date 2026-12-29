interface DeathCloudSpell {
  levels: object
}

interface SorceressSource<Spell extends DeathCloudSpell> {
  consumedKeys: string[]
  abilities: {
    sourceSorceressCloud: { type: string; subtype: string }
  }
  spells: {
    sourceSorceressDeathCloud: Omit<Spell, 'name'> & { name: string }
  }
  featureSourceId: number
  source: {
    selector: string
    pool: string
    filters: string
    resistance: string
    cloud: string
  }
}

export function sourceSorceress316Services<Spell extends DeathCloudSpell>(
  cfg: string,
  options?: { deathCloudSpell?: Spell },
): SorceressSource<Spell>
