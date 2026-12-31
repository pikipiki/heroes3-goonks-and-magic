export const OPEN_FIELD = {
  x: 416,
  y: 330,
  width: 535,
  facing: 72,
  pitch: 25,
}
export const SIEGE_FIELD = {
  x: 449,
  y: 326,
  width: 610,
  facing: 74,
  pitch: 28,
}
const CHOICE = {
  open: { width: 520, pitch: 41 },
  siege: { width: 600, pitch: 40 },
  share: { x: 0.15, y: 0.12 },
  shift: -24,
}
const TACTICS = { x: 254, y: 326, width: 500, pitch: 38 }
const SPELL_AIM = { width: 610, pitch: 44 }
const STRIKE_AIM = { shift: -8, width: 285, pitch: 47 }
const SHOT_AIM = { shift: -20, width: 400, pitch: 42 }
const TURN_SHARE = 0.3
const STRIKE = {
  width: 300,
  margin: 190,
  share: 0.95,
  pitch: { open: 13, siege: 27 },
}
const SHOOTING = { share: 0.42, width: 470, facing: 66, pitch: 18 }
const SPELL = { width: 380, facing: 66, pitch: 17 }
const PROFILE = { lowest: -20, highest: 160 }
const FACINGS = { lowest: 18, highest: 122 }
const HALF_TURN = 180
function between(first, second, share) {
  const across = first.x + (second.x - first.x) * share
  const away = first.y + (second.y - first.y) * share
  return { x: across, y: away }
}
function profileOf(first, second, turn) {
  const radians = Math.atan2(second.y - first.y, second.x - first.x)
  let facing = (radians * HALF_TURN) / Math.PI - turn
  while (facing < PROFILE.lowest) {
    facing += HALF_TURN
  }
  while (facing > PROFILE.highest) {
    facing -= HALF_TURN
  }
  return Math.min(FACINGS.highest, Math.max(FACINGS.lowest, facing))
}
export function fieldShot(isSiege) {
  return isSiege ? SIEGE_FIELD : OPEN_FIELD
}
export function restPlace(isSiege, isPlacing) {
  return isPlacing ? TACTICS : fieldShot(isSiege)
}
function aimShot(field, { kind, target }) {
  const { shift, ...framing } = kind === 'shot' ? SHOT_AIM : STRIKE_AIM
  const across = target.x + shift
  return { ...field, ...framing, x: across, y: target.y }
}
function strikeShot(field, actor, target, { isSiege, turn }) {
  const distance = Math.hypot(target.x - actor.x, target.y - actor.y)
  const wanted = distance * STRIKE.share + STRIKE.margin
  const width = Math.max(STRIKE.width, wanted)
  const facing = profileOf(actor, target, turn)
  const pitch = isSiege ? STRIKE.pitch.siege : STRIKE.pitch.open
  const middle = between(actor, target, 1 / 2)
  return { ...field, ...middle, width, facing, pitch }
}
function spellShot(field, { targets = [], destination }) {
  const [first = destination] = targets
  const last = targets.at(-1) ?? first
  if (!first || !last) {
    return field
  }
  const middle = between(first, last, 1 / 2)
  return { ...field, ...SPELL, ...middle }
}
function actionShot(field, action, scene) {
  const { kind, actor, targets, isRanged } = action
  const [target] = targets ?? []
  if (kind === 'spell') {
    return spellShot(field, action)
  }
  const place = scene.placeOf(actor?.stackId) ?? actor
  if (!place) {
    return field
  }
  if (!target) {
    const { x: across, y: away } = place
    return { ...field, x: across, y: away }
  }
  if (isRanged) {
    const { share, ...framing } = SHOOTING
    const middle = between(place, target, share)
    return { ...field, ...framing, ...middle }
  }
  return strikeShot(field, place, target, scene)
}
function choiceShot(field, active, isSiege) {
  const { share, shift } = CHOICE
  const framing = isSiege ? CHOICE.siege : CHOICE.open
  const across = field.x + (active.x - field.x) * share.x + shift
  const away = field.y + (active.y - field.y) * share.y
  return { ...field, ...framing, x: across, y: away }
}
export function shotFor(scene) {
  const { state, duel, action, isSiege, placeOf } = scene
  const field = fieldShot(isSiege)
  const active = placeOf(state.activeStack)
  if (duel) {
    return aimShot(field, duel)
  }
  if (action) {
    return actionShot(field, action, scene)
  }
  if (state.tacticsMode) {
    return { ...field, ...TACTICS }
  }
  if (state.spellTargeting) {
    return { ...field, ...SPELL_AIM }
  }
  if (!active) {
    return field
  }
  return state.canAct
    ? choiceShot(field, active, isSiege)
    : { ...field, ...between(field, active, TURN_SHARE) }
}
