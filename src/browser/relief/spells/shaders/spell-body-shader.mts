import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'
import { SPELL_BODY_VERTEX } from './spell-body-vertex.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const BODY_LOOKS = `
in vec3 v_point, v_normal;
in vec2 v_mesh;
flat in vec4 v_tone, v_state;
out vec4 o_colour;

vec4 solidLook(vec3 view) {
  vec3 facing = normalize(cross(dFdx(v_point), dFdy(v_point)));
  facing = dot(facing, view) < 0. ? -facing : facing;
  float sun = max(dot(facing, u_sun.xyz), 0.);
  bool isIce = 1.5 < v_state.x && .3 < max(v_tone.r, v_tone.b);
  vec3 paint = isIce ? v_tone.rgb * .07 + .02 : v_tone.rgb;
  vec3 light = u_sunColour.rgb * sun + u_shadeColour.rgb + spellLight(v_point, facing, .35) * .5;
  vec3 colour = paint * light;
  float rim = pow(1. - abs(dot(facing, view)), 2.);
  if (isIce) {
    colour += v_tone.rgb * (.02 + .26 * rim + .07 * v_mesh.y * v_mesh.y);
  } else if (v_state.x < .5) {
    float crack = texture(u_noise, v_mesh * vec2(1.4, .8) + v_state.z).b;
    float heat = smoothstep(.56, .4, crack) * (1. - smoothstep(.35, 1., v_state.y));
    colour += vec3(5., 1.5, .2) * heat * v_tone.a;
  }
  return vec4(fieldHaze(colour, length(u_place.xyz - v_point)), 1.);
}

vec4 flameLook(float front, float left) {
  vec2 place = vec2(v_mesh.x * 2. + v_state.z, v_mesh.y * .8 + v_state.y * .5);
  float cloud = texture(u_noise, place * .6).b * .65 + texture(u_noise, place * 1.7).b * .35;
  float body = smoothstep(v_state.y * .62 + .1, v_state.y * .62 + .3, cloud + front * .22);
  float solid = body * smoothstep(.05, .5, front) * left;
  float heart = smoothstep(.45, .8, cloud * .75 + front * .3) * (1. - v_state.y * .8);
  vec3 ember = v_tone.rgb * vec3(.2, .1, .08);
  vec3 colour = mix(ember, v_tone.rgb * .34, heart) + v_tone.rgb * v_tone.rgb * .07 * pow(heart, 3.);
  return vec4(colour * solid, solid * .88);
}

vec4 domeLook(float front, float left) {
  float rim = pow(1. - front, 2.2);
  vec2 cell = vec2(v_mesh.x * 14., v_mesh.y * 9.);
  cell.x += .5 * mod(floor(cell.y), 2.);
  vec2 inside = abs(fract(cell) - .5);
  float line = smoothstep(.4, .5, max(inside.x, inside.y));
  float sweep = smoothstep(.12, 0., abs(v_mesh.y - 1. + v_state.y * 1.5));
  float power = rim * .85 + line * (.1 + .3 * rim + .5 * sweep) + sweep * .16;
  return vec4(v_tone.rgb * power * left * .55, rim * .1 * left);
}

vec4 columnLook(float front, float left) {
  float turn = v_mesh.x + v_state.w * .16 + v_mesh.y * v_state.w * .02;
  float streak = texture(u_noise, vec2(turn * 2., v_mesh.y * .5 - TIME * .55)).b;
  float fine = texture(u_noise, vec2(turn * 5., v_mesh.y * .22 - TIME * .3)).g;
  float power = smoothstep(.38, .75, streak * .7 + fine * .35) * .9 + .16;
  float soft = pow(front, 1.4) * smoothstep(0., .04, v_mesh.y) * pow(1. - v_mesh.y, 1.5);
  return vec4(v_tone.rgb * power * soft * left * .5, 0.);
}

vec4 boltLook() {
  float side = abs(v_mesh.y - .5) * 2.;
  float core = smoothstep(.24, .1, side);
  float halo = pow(1. - side, 2.6) * .55;
  float beat = fract(sin(floor(TIME * 22.) * 12.9 + v_state.z) * 437.) < .25 ? .35 : 1.;
  float left = 1. - smoothstep(.55, 1., v_state.y);
  return vec4((v_tone.rgb * (halo + core) + core * 3.) * beat * left, core * .4 * left);
}

vec4 waveLook() {
  float ring = pow(sin(v_mesh.y * PI_LOOK), 2.);
  float rough = .6 + .7 * texture(u_noise, vec2(v_mesh.x * 3., v_mesh.y * .3 + v_state.y)).b;
  float left = pow(1. - v_state.y, 1.5);
  return vec4(v_tone.rgb * ring * rough * left * .55, 0.);
}

vec4 scorchLook() {
  float rough = texture(u_noise, v_point.xz * .007).b;
  float edge = smoothstep(1., .5, v_mesh.y + (rough - .5) * .9);
  float fading = smoothstep(0., .04, v_state.y) * (1. - smoothstep(.55, 1., v_state.y));
  float vein = smoothstep(.07, .0, abs(texture(u_noise, v_point.xz * .016).b - .5));
  float heat = exp(-v_state.y * 5.) * v_tone.a;
  bool isFrost = v_tone.a < .01 && 1. < v_tone.b;
  vec3 frost = vec3(.3, .42, .55) * (u_shadeColour.rgb + u_sunColour.rgb * .4);
  vec3 colour = isFrost ? frost : vec3(.012, .01, .008);
  colour += v_tone.rgb * heat * (vein * .8 + .08);
  float solid = edge * fading * (isFrost ? .55 : .8);
  return vec4(colour * solid, solid);
}

vec4 circleLook(float left) {
  float turn = v_mesh.x + v_state.w * .05;
  float round = v_mesh.y;
  float line = smoothstep(.022, .008, abs(round - .95)) + smoothstep(.018, .006, abs(round - .72));
  vec2 cell = vec2(fract(turn * 12.) - .5, (round - .835) * 7.);
  float chance = fract(sin(floor(turn * 12.) * 78.2) * 43.7);
  float rune = smoothstep(.1, .05, abs(length(cell * vec2(1.4, 1.)) - .2 - chance * .1));
  rune += smoothstep(.06, .03, abs(cell.x + cell.y * (chance - .5))) * step(abs(cell.y), .42);
  float star = smoothstep(.03, .012, abs(round - .68 * cos(PI_LOOK / 6.) / cos(mod(turn * 2. * PI_LOOK, PI_LOOK / 3.) - PI_LOOK / 6.)));
  float glow = exp(-abs(round - .84) * 9.) * .16;
  return vec4(v_tone.rgb * (line * .7 + rune * .55 + star * .4 + glow) * left * v_tone.a, 0.);
}

vec4 cometLook(float front) {
  float tail = smoothstep(.5, 1., v_mesh.y);
  float rough = texture(u_noise, vec2(v_mesh.x * 2., v_mesh.y * 1.2 - TIME * 2.4)).b;
  float power = pow(front, 1.3) * mix(1., rough * 1.3, tail) * (1. - tail * .92);
  float heart = (1. - tail) * pow(front, 3.);
  return vec4(v_tone.rgb * power * .42 + heart * (v_tone.rgb * .7 + .7), power * .5) * v_tone.a;
}
`

const BODY_CHOICE = `
uniform float u_solid;
void main() {
  vec3 view = normalize(u_place.xyz - v_point);
  float kind = v_state.x;
  if (.5 < u_solid) {
    o_colour = solidLook(view);
    return;
  }
  float front = abs(dot(normalize(v_normal), view));
  float left = smoothstep(0., .08, v_state.y) * (1. - smoothstep(.55, 1., v_state.y));
  if (kind < 1.5) o_colour = flameLook(front, left);
  else if (kind < 3.5) o_colour = domeLook(front, left);
  else if (kind < 4.5) o_colour = columnLook(front, left) * v_tone.a;
  else if (kind < 5.5) o_colour = boltLook();
  else if (kind < 6.5) o_colour = waveLook() * v_tone.a;
  else if (kind < 7.5) o_colour = scorchLook();
  else if (kind < 8.5) o_colour = circleLook(left);
  else o_colour = cometLook(front);
}`

const PRECISION = `
const float PI_LOOK = 3.14159265;
`

export const SPELL_BODY_SHADER: ShaderSource = {
  vertex: SPELL_BODY_VERTEX,
  fragment: `${SCENE_HEADER}${FIELD_AIR}${PRECISION}${BODY_LOOKS}${BODY_CHOICE}`,
}
