import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const CARD_VERTEX = `${SCENE_HEADER}${FIELD_AIR}
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_foot;
layout(location = 2) in vec4 a_size;
out vec2 v_place;
void main() {
  vec2 local = a_foot.zw + a_corner * a_size.xy;
  vec3 foot = vec3(a_foot.x, 0., a_foot.y);
  v_place = vec2(a_foot.x + local.x, a_foot.y - local.y) / vec2(800., 600.);
  vec3 point = foot + u_right.xyz * local.x + u_upward.xyz * local.y;
  gl_Position = toField(point - u_forward.xyz * 6.);
}`

const CARD_FRAGMENT = `${SCENE_HEADER}
in vec2 v_place;
out vec4 o_colour;
uniform sampler2D u_effects;
void main() {
  vec2 inside = step(vec2(0.), v_place) * step(v_place, vec2(1.));
  vec4 paint = texture(u_effects, v_place) * inside.x * inside.y;
  if (paint.a < .01) discard;
  vec3 colour = paint.rgb / paint.a;
  float strongest = max(colour.r, max(colour.g, colour.b));
  float glow = pow(strongest, 6.);
  o_colour = vec4(colour * colour * (.7 + 3.4 * glow) * paint.a, paint.a * (1. - .3 * glow));
}`

export const EFFECT_CARD_SHADER: ShaderSource = {
  vertex: CARD_VERTEX,
  fragment: CARD_FRAGMENT,
}
