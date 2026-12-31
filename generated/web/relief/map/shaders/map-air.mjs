export const MAP_AIR = `
uniform sampler2D u_noise, u_tiles;
uniform vec4 u_window;

vec4 tilesAt(vec2 ground) {
  vec2 place = (ground / 32. - u_window.xy) / 64.;
  vec2 inside = step(vec2(0.), place) * step(place, vec2(1.));
  return texture(u_tiles, place) * inside.x * inside.y;
}

float seenAt(vec2 ground) {
  return smoothstep(.5, .92, tilesAt(ground).r);
}

float cloudShade(vec2 ground) {
  float cloud = texture(u_noise, ground / 1900. + vec2(TIME * .006, TIME * .002)).b;
  return 1. - .42 * smoothstep(.48, .7, cloud) * (1. - NIGHT * .6);
}
`
