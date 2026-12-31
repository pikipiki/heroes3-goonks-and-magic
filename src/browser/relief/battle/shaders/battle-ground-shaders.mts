import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { BATTLE_AIR } from './battle-air.mjs'
import type { ShaderSource } from '../../contracts/graphics.types.mjs'

const VIEW_VERTEX = `${SCENE_HEADER}
layout(location = 0) in vec2 a_corner;
out vec3 v_ray;
void main() {
  vec2 corner = a_corner * 2. - 1.;
  vec2 view = (corner - u_lens.zw) / u_lens.xy;
  v_ray = u_forward.xyz + u_right.xyz * view.x + u_upward.xyz * view.y;
  gl_Position = vec4(corner, 0., 1.);
}`

const GROUND_FRAGMENT = `${SCENE_HEADER}${BATTLE_AIR}
in vec3 v_ray;
out vec4 o_colour;
uniform sampler2D u_landscape, u_obstacles, u_marks;

const float FAR_EDGE = 838.;
const float HILL_ROWS = 92.;
const float HILL_HEIGHT = 176.;
const float HILL_BREADTH = 1.45;

vec2 turned(vec2 ground) {
  float sideways = step(abs(u_forward.x), abs(u_forward.z));
  return mix(ground, vec2(930. - ground.y, ground.x - 88.), sideways);
}

vec3 paintAt(vec2 field) {
  vec2 ground = turned(field);
  float down = FAR_EDGE - ground.x;
  float fold = abs(mod(down, 840.) - 420.);
  vec2 place = vec2((ground.y - 312.) / 800. + .5, (108. + 420. - fold) / 600.);
  return texture(u_landscape, place).rgb;
}

float greyAt(vec2 ground) {
  return dot(paintAt(ground), vec3(.35, .5, .15));
}

float solidAt(vec2 ground) {
  vec2 place = ground / vec2(800., 600.);
  vec2 inside = step(vec2(0.), place) * step(place, vec2(1.));
  return texture(u_obstacles, place).a * inside.x * inside.y;
}

vec4 obstacleAt(vec2 ground) {
  vec2 place = ground / vec2(800., 600.);
  vec2 inside = step(vec2(0.), place) * step(place, vec2(1.));
  return texture(u_obstacles, place) * inside.x * inside.y;
}

float obstacleShade(vec2 ground) {
  vec2 towards = u_sun.xz / max(u_sun.y, .3);
  float shade = 0.;
  for (int count = 1; count < 6; count++) {
    float height = float(count) * 5.;
    shade = max(shade, solidAt(ground + towards * height) * (1. - height / 40.));
  }
  return shade;
}

vec3 hills() {
  vec2 origin = turned(u_place.xz);
  vec2 aim = turned(u_place.xz + v_ray.xz) - origin;
  float reach = (FAR_EDGE - origin.x) / max(aim.x, 1e-3);
  vec3 point = vec3(FAR_EDGE, u_place.y + v_ray.y * reach, origin.y + aim.y * reach);
  float row = clamp(HILL_ROWS * (1. - point.y / HILL_HEIGHT), 1., 170.);
  vec2 place = vec2((point.z - 312.) / (800. * HILL_BREADTH) + .5, row / 600.);
  vec3 paint = texture(u_landscape, place).rgb;
  vec3 light = u_shadeColour.rgb * 1.5 + u_sunColour.rgb * .3;
  float height = point.y / HILL_HEIGHT;
  vec3 colour = paint * paint * light * 1.3;
  float cloud = texture(u_noise, vec2(point.z, point.y * 2.2) / 900. + TIME * .004).b;
  vec3 sky = u_skyColour.rgb * .62 + u_sunColour.rgb * .1 * smoothstep(.45, .75, cloud);
  colour = mix(colour, u_skyColour.rgb * .5, smoothstep(.2, 1., height) * .3);
  return mix(colour, sky, smoothstep(.84, .97, height));
}

vec3 field(vec2 ground, vec3 point) {
  vec4 obstacle = obstacleAt(ground);
  vec3 paint = paintAt(ground);
  vec3 raw = paint * paint;
  float grain = texture(u_noise, ground / 46.).b - .5;
  raw *= .84 + .4 * texture(u_noise, ground / 900.).b + grain * .3;
  float grey = greyAt(ground);
  vec2 slope = vec2(grey - greyAt(ground + vec2(2., 0.)), grey - greyAt(ground + vec2(0., 2.)));
  vec3 facing = normalize(vec3(slope.x * 2.2, 1., slope.y * 2.2));
  vec3 object = obstacle.rgb / max(obstacle.a, .01);
  raw = mix(raw, object * object, obstacle.a);
  facing = normalize(mix(facing, vec3(0., 1., 0.), obstacle.a));
  float shade = obstacleShade(ground) * (1. - obstacle.a);
  float sun = max(dot(facing, u_sun.xyz), 0.) * cloudShade(ground) * (1. - shade * .8);
  vec3 light = u_shadeColour.rgb * (1. - shade * .35) + u_sunColour.rgb * sun;
  return raw * (light + spellLight(point, facing, .4));
}

void main() {
  float reach = -u_place.y / min(v_ray.y, -1e-3);
  vec3 point = u_place.xyz + v_ray * reach;
  float away = turned(point.xz).x;
  float beyond = smoothstep(FAR_EDGE - 60., FAR_EDGE, away);
  beyond = v_ray.y > -1e-3 ? 1. : beyond;
  vec3 colour = 1. > beyond ? field(point.xz, point) : vec3(0.);
  vec4 marks = texture(u_marks, point.xz / vec2(800., 600.));
  vec2 inside = step(vec2(0.), point.xz) * step(point.xz, vec2(800., 600.));
  marks *= inside.x * inside.y;
  vec3 mark = marks.rgb / max(marks.a, .01);
  float level = .55 + u_shadeColour.g * 1.1;
  colour = mix(colour, mark * mark * level * 1.4, marks.a * mix(.62, 1., marks.a));
  float mist = smoothstep(560., 860., away) * .2;
  colour = mix(colour, u_hazeColour.rgb * .4, mist);
  o_colour = vec4(beyond > 0. ? mix(colour, hills(), beyond) : colour, 1.);
}`

const EFFECT_FRAGMENT = `${SCENE_HEADER}
in vec3 v_ray;
out vec4 o_colour;
uniform sampler2D u_effects;
void main() {
  if (v_ray.y > -1e-3) discard;
  vec3 point = u_place.xyz - v_ray * u_place.y / v_ray.y;
  vec2 place = point.xz / vec2(800., 600.);
  vec2 inside = step(vec2(0.), place) * step(place, vec2(1.));
  vec4 paint = texture(u_effects, place) * inside.x * inside.y;
  if (.01 > paint.a) discard;
  vec3 colour = paint.rgb / paint.a;
  float strongest = max(colour.r, max(colour.g, colour.b));
  float glow = pow(strongest, 6.);
  o_colour = vec4(colour * colour * (.7 + 3.4 * glow) * paint.a, paint.a * (1. - .3 * glow));
}`

export const BATTLE_GROUND_SHADER: ShaderSource = {
  vertex: VIEW_VERTEX,
  fragment: GROUND_FRAGMENT,
}

export const BATTLE_EFFECT_SHADER: ShaderSource = {
  vertex: VIEW_VERTEX,
  fragment: EFFECT_FRAGMENT,
}
