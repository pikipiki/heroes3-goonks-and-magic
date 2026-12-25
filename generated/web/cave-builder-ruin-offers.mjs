const FIRST_GOONK_FACTION = 9
const NO_GOONK_FACTION = -1
function availableFactions(data) {
  const { goonkFaction = NO_GOONK_FACTION, rebuildFactions } = data
  const available = Array.isArray(rebuildFactions) ? rebuildFactions : null
  const choices = Array.from(
    { length: FIRST_GOONK_FACTION },
    (_entry, faction) => faction,
  )
  const goonksExist =
    Number.isInteger(goonkFaction) && goonkFaction >= FIRST_GOONK_FACTION
  if (goonksExist) {
    choices.push(goonkFaction)
  }
  return choices.filter(
    (faction) => available === null || available.includes(faction),
  )
}
function ruinGhosts(data) {
  if (!data.ghosts) {
    return null
  }
  const count = data.ghosts
  const needsArmySpace = data.ghostArmySpace === false
  const recruitment = data.ghostRecruitment ?? []
  return { count, needsArmySpace, recruitment }
}
export function ruinOffer(data) {
  const rebuilding = data.rebuildReady === true
  const readyDay = Number(data.rebuildReadyDay)
  const reason = data.rebuildReason
  const gold = Number(data.rebuildGold)
  const minimumExperience = data.rebuildMinimumExperience
  const minimumArmyHealth = data.rebuildMinimumArmyHealth
  const factions = availableFactions(data)
  const ghosts = ruinGhosts(data)
  return {
    rebuilding,
    readyDay,
    reason,
    gold,
    minimumExperience,
    minimumArmyHealth,
    factions,
    ghosts,
  }
}
