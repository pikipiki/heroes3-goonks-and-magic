const SHIP_FIELDS = ['ship', 'ship_to_ship']
const LAND_FIELDS = {
  sand_shore: 'sand',
  sand_mesas: 'sand',
  dirt_birches: 'dirt',
  dirt_hills: 'dirt',
  dirt_pines: 'dirt',
  snow_mountains: 'snow',
  snow_trees: 'snow',
  swamp_trees: 'swamp',
  evil_fog: 'swamp',
  rough: 'rough',
  rocklands: 'rough',
  cursed_ground: 'rough',
  subterranean: 'cave',
  lava: 'lava',
  fiery_fields: 'lava',
}
export function landKindOf(field = '') {
  const name = field.slice(field.lastIndexOf(':') + 1)
  if (SHIP_FIELDS.includes(name)) {
    return undefined
  }
  return LAND_FIELDS[name] ?? 'grass'
}
