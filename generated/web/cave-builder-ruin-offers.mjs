const FIRST_GOONK_FACTION = 9
const NO_GOONK_FACTION = -1
function availableFactions(snapshot) {
  const { goonkFaction = NO_GOONK_FACTION, rebuildFactions } = snapshot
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
function ruinGhosts(snapshot) {
  if (!snapshot.ghosts) {
    return null
  }
  const count = snapshot.ghosts
  const needsArmySpace = snapshot.ghostArmySpace === false
  const recruitment = snapshot.ghostRecruitment ?? []
  return { count, needsArmySpace, recruitment }
}
export function ruinOffer(snapshot) {
  const rebuilding = snapshot.rebuildReady === true
  const readyDay = Number(snapshot.rebuildReadyDay)
  const reason = snapshot.rebuildReason
  const gold = Number(snapshot.rebuildGold)
  const minimumExperience = snapshot.rebuildMinimumExperience
  const minimumArmyHealth = snapshot.rebuildMinimumArmyHealth
  const factions = availableFactions(snapshot)
  const ghosts = ruinGhosts(snapshot)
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
