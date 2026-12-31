import { SCENE_HEADER } from '../../graphics/shaders/scene-shader.mjs'
import { FIELD_AIR } from '../../nature/shaders/field-air.mjs'
import { SUN_SHADE } from '../../nature/shaders/sun-shade.mjs'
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

const SKY_LIGHT = `
uniform sampler2D u_landscape;
uniform float u_land, u_siege;
#define SNOW (abs(u_land - 1.) < .5)
#define LAVA (abs(u_land - 2.) < .5)
#define CAVE (2.5 < u_land)

float cloudAt(vec2 place) {
  float large = texture(u_noise, place * .055 + TIME * vec2(.0022, .0009)).b;
  return large * .65 + texture(u_noise, place * .16 - TIME * .0016).b * .35;
}

vec3 starsAt(float turn, float rise, float cloud) {
  vec2 grid = vec2(turn, rise) * 90.;
  vec2 cell = floor(grid);
  float chance = fract(sin(dot(cell, vec2(12.98, 78.23))) * 43758.5);
  float spot = smoothstep(.13, .02, length(fract(grid) - .5));
  float shine = (.65 + .35 * sin(TIME * 2. + chance * 900.)) * fract(chance * 91.);
  float share = step(.955, chance) * spot * shine * max(NIGHT - .4, 0.) * (1. - cloud);
  return vec3(1.1, 1.25, 1.6) * share * 1.6 * smoothstep(.06, .2, rise);
}

vec3 hillsAt(vec3 colour, float turn, float rise) {
  vec3 field = textureLod(u_landscape, vec2(.5, .6), 6.).rgb;
  vec3 light = u_shadeColour.rgb * 1.2 + u_sunColour.rgb * .55;
  for (int row = 0; row < 3; row++) {
    float near = float(row) / 2.;
    float place = turn * mix(.34, .62, near) + near * .37;
    float swell = texture(u_noise, vec2(place, .21 + near * .3)).b;
    float woods = texture(u_noise, vec2(place * 9., .6)).g;
    float crest = mix(.052, -.012, near) + swell * .085 + woods * .006 * near;
    float inside = smoothstep(0., .004, crest - rise);
    float grain = texture(u_noise, vec2(turn * 3., rise * 14.)).b;
    vec3 slope = field * field * light * (.65 + .6 * grain);
    vec3 hill = mix(slope, u_hazeColour.rgb * .5, mix(.62, .22, near));
    float foot = smoothstep(crest, crest - .09, rise);
    colour = mix(colour, mix(hill, u_hazeColour.rgb * .55, foot * .45), inside);
  }
  return colour;
}

vec3 horizonAt(vec3 colour, float turn, float rise) {
  float foot = u_place.y / 3300.;
  float down = 1. - (rise + foot) * 7.4;
  if (down < 0.) return colour;
  float row = clamp(down, .02, .96) * 104.;
  float across = abs(mod(turn * 1.05, 2.) - 1.);
  vec3 paint = texture(u_landscape, vec2(across, row / 600.)).rgb;
  vec3 light = u_shadeColour.rgb * 1.2 + u_sunColour.rgb * .55;
  vec3 hills = mix(paint * paint * light, u_hazeColour.rgb * .5, .1 + .62 * smoothstep(.45, 1., down));
  return mix(colour, hills, smoothstep(0., .4, down));
}

vec3 skyAt(vec3 ray) {
  vec3 aim = normalize(ray);
  float rise = aim.y / length(aim.xz);
  float turn = atan(aim.x, -aim.z);
  vec3 smoke = LAVA ? vec3(.3, .05, .015) : vec3(0.);
  vec3 deep = mix(u_skyColour.rgb, u_skyColour.rgb * vec3(.55, .75, 1.05), .8 * step(NIGHT, .5));
  vec3 colour = mix(u_hazeColour.rgb * .8, deep, smoothstep(-.02, .24, rise)) * .85;
  colour += smoke * (1. - smoothstep(0., .5, rise)) * .9;
  vec2 place = aim.xz / max(rise + .06, .03);
  float cloud = cloudAt(place);
  float relief = clamp((cloud - cloudAt(place + u_sun.xz * 1.4)) * 3.2, -.1, .7);
  float share = smoothstep(.44, .72, cloud);
  vec3 light = u_sunColour.rgb * (.13 + relief) * mix(1., .4, NIGHT);
  vec3 clouds = (u_hazeColour.rgb * .42 + light + smoke * (1.2 + 2. * cloud)) * (LAVA ? .5 : 1.);
  colour = mix(colour, clouds, share * .85 * smoothstep(0., .08, rise));
  float sun = max(dot(aim, normalize(vec3(u_sun.x, .16, u_sun.z))), 0.);
  colour += u_sunColour.rgb * pow(sun, 24.) * .32 * (1. - NIGHT * .55) * (1. - share * .55);
  colour += starsAt(turn, rise, share);
  if (CAVE) {
    float stone = texture(u_noise, vec2(turn * .6, rise * .9)).b;
    vec3 roof = vec3(.03, .016, .01) * (.8 + .3 * stone);
    return mix(colour * .5, roof, smoothstep(.02, .32, rise));
  }
  return u_siege > .5 ? hillsAt(colour, turn, rise) : horizonAt(colour, turn, rise);
}
`

const GROUND_FRAGMENT = `${SCENE_HEADER}${FIELD_AIR}${SUN_SHADE}${SKY_LIGHT}
in vec3 v_ray;
out vec4 o_colour;
uniform sampler2D u_obstacles, u_marks;

vec3 paintAt(vec2 ground) {
  float down = 492. - abs(mod(ground.y - 108., 984.) - 492.);
  return texture(u_landscape, vec2(ground.x / 800., (108. + down) / 600.)).rgb;
}

float greyAt(vec2 ground) {
  return dot(paintAt(ground), vec3(.35, .5, .15));
}

float insideField(vec2 place) {
  vec2 inside = step(vec2(0.), place) * step(place, vec2(1.));
  return inside.x * inside.y;
}

vec4 obstacleAt(vec2 ground) {
  vec2 place = ground / vec2(800., 600.);
  return texture(u_obstacles, place) * insideField(place);
}

float obstacleShade(vec2 ground) {
  vec2 towards = u_sun.xz / max(u_sun.y, .3);
  float shade = 0.;
  for (int count = 1; count < 6; count++) {
    float height = float(count) * 5.;
    float solid = obstacleAt(ground + towards * height).a;
    shade = max(shade, solid * (1. - height / 40.));
  }
  return shade;
}

float glitter(vec2 ground, vec3 towardsEye) {
  float chance = fract(sin(dot(floor(ground * .9), vec2(12.98, 78.23))) * 43758.5);
  float turn = sin(chance * 900. + dot(towardsEye, vec3(41., 33., 37.)));
  return step(.988, chance) * pow(max(0., turn), 12.) * 1.6;
}

vec3 fieldAt(vec3 point) {
  vec2 ground = point.xz;
  vec4 obstacle = obstacleAt(ground);
  vec3 paint = paintAt(ground);
  vec3 raw = paint * paint;
  raw *= .72 + .56 * texture(u_noise, ground / 1300.).b;
  if (SNOW) raw *= (.35 + .65 * raw) * vec3(.66, .73, .84);
  float grey = greyAt(ground);
  vec2 slope = vec2(grey - greyAt(ground + vec2(1.3, 0.)), grey - greyAt(ground + vec2(0., 1.3)));
  vec3 facing = normalize(vec3(slope.x * 2.6, 1., slope.y * 2.6));
  vec3 object = obstacle.rgb / max(obstacle.a, .01);
  raw = mix(raw, object * object, obstacle.a);
  facing = normalize(mix(facing, vec3(0., 1., 0.), obstacle.a));
  float shade = obstacleShade(ground) * (1. - obstacle.a);
  float open = cloudShade(ground) * sunShade(vec3(ground.x, 0., ground.y)) * (1. - shade * .8);
  float sun = smoothstep(0., .9, dot(facing, u_sun.xyz)) * open;
  vec3 light = u_shadeColour.rgb * (1. - shade * .35) + u_sunColour.rgb * sun;
  vec3 colour = raw * (light + spellLight(point, facing, .45));
  vec3 towardsEye = normalize(u_place.xyz - point);
  if (SNOW) colour += (u_sunColour.rgb * open + u_skyColour.rgb * .2) * glitter(ground, towardsEye);
  if (LAVA) {
    float hot = smoothstep(.06, .34, paint.r - paint.g * 1.05);
    float flow = texture(u_noise, ground / 170. + TIME * .014).b;
    colour += vec3(3.4, .62, .05) * hot * (.45 + 1.5 * flow * flow);
    colour += raw * vec3(.9, .16, .03) * (.35 + flow);
  }
  return colour;
}

void main() {
  vec3 sky = skyAt(v_ray);
  if (-1e-3 < v_ray.y) {
    o_colour = vec4(sky, 1.);
    return;
  }
  float reach = -u_place.y / v_ray.y;
  vec3 point = u_place.xyz + v_ray * reach;
  float distance = dot(point - u_place.xyz, u_forward.xyz);
  float shown = 1. - smoothstep(2300., 3500., distance);
  vec3 colour = vec3(0.);
  if (0. < shown) colour = fieldAt(point);
  vec2 place = point.xz / vec2(800., 600.);
  vec4 marks = texture(u_marks, place) * insideField(place);
  vec3 mark = marks.rgb / max(marks.a, .01);
  float level = .55 + u_shadeColour.g * 1.1;
  colour = mix(colour, mark * mark * level * 1.4, marks.a * mix(.62, 1., marks.a));
  o_colour = vec4(mix(sky, fieldHaze(colour, distance), shown), 1.);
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
