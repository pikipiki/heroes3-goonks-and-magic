import { createArtPass } from './art/art-pass.mjs'
import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { readPicture } from '../graphics/textures.mjs'
import { NUMBERS_PER_CARD } from './effect-cards.mjs'
import { EFFECT_CARD_SHADER } from './shaders/effect-card-shader.mjs'
import { SPELL_BODY_SHADER } from './shaders/spell-body-shader.mjs'
import { SPELL_GRAIN_SHADER } from './shaders/spell-grain-shader.mjs'
import { NUMBERS_PER_BODY } from './spell-bodies.mjs'
import { NUMBERS_PER_GRAIN } from './spell-grains.mjs'
import { spellMesh } from './spell-mesh.mjs'
import type { SpellPack, SpellPasses, SpellScene } from './spells.types.mjs'

const NOISE_UNIT = 0
const EFFECT_UNIT = 1
const UNSEEN_MOMENT = -1

export function createSpellPasses(
  context: WebGL2RenderingContext,
  noise: WebGLTexture,
): SpellPasses {
  const body = createProgram(context, SPELL_BODY_SHADER)
  const grain = createProgram(context, SPELL_GRAIN_SHADER)
  const card = createProgram(context, EFFECT_CARD_SHADER)
  const drawArts = createArtPass(context, noise, globalThis.Module?.FS)
  const mesh = spellMesh()
  const solids = createSpriteList(context, NUMBERS_PER_BODY, mesh)
  const glows = createSpriteList(context, NUMBERS_PER_BODY, mesh)
  const grains = createSpriteList(context, NUMBERS_PER_GRAIN)
  const cards = createSpriteList(context, NUMBERS_PER_CARD)
  let sent: SpellPack | undefined
  let sentCards: Float32Array | undefined

  function send(pack: SpellPack): void {
    if (pack !== sent) {
      solids.fill(pack.solids)
      glows.fill(pack.glows)
      grains.fill(pack.grains)
      sent = pack
    }
  }

  function draw({ pack, moment, arts }: SpellScene): void {
    send(pack)
    context.useProgram(body.program)
    readPicture(context, body, 'u_noise', NOISE_UNIT, noise)
    context.uniform1f(body.locate('u_moment'), moment)
    context.uniform1f(body.locate('u_solid'), 1)
    context.depthMask(true)
    solids.draw()
    context.depthMask(false)
    drawArts(arts)
    context.useProgram(body.program)
    context.uniform1f(body.locate('u_solid'), 0)
    glows.draw()
    context.useProgram(grain.program)
    readPicture(context, grain, 'u_noise', NOISE_UNIT, noise)
    context.uniform1f(grain.locate('u_moment'), moment)
    grains.draw()
  }

  function warm(): void {
    const solid = new Float32Array(NUMBERS_PER_BODY)
    const single = new Float32Array(NUMBERS_PER_GRAIN)
    const pack = { solids: solid, glows: solid, grains: single }

    draw({ pack, moment: UNSEEN_MOMENT, arts: [] })
  }

  function drawCards(numbers: Float32Array, effects: WebGLTexture): void {
    if (numbers !== sentCards) {
      cards.fill(numbers)
      sentCards = numbers
    }

    context.useProgram(card.program)
    readPicture(context, card, 'u_effects', EFFECT_UNIT, effects)
    cards.draw()
  }

  return { warm, draw, drawCards }
}
