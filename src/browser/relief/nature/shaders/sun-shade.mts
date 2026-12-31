export const SUN_SHADE = `
uniform highp sampler2DShadow u_sunPicture;
uniform vec4 u_sunRows[3];

float sunShade(vec3 point) {
  vec4 full = vec4(point, 1.);
  vec3 place = vec3(dot(u_sunRows[0], full), dot(u_sunRows[1], full), dot(u_sunRows[2], full));
  place = place * .5 + .5;
  if (any(greaterThan(abs(place - .5), vec3(.498)))) return 1.;
  place.z -= .0011;
  const float EDGE = .00075;
  float light = texture(u_sunPicture, place + vec3(EDGE, .4 * EDGE, 0.));
  light += texture(u_sunPicture, place + vec3(-.4 * EDGE, EDGE, 0.));
  light += texture(u_sunPicture, place + vec3(-EDGE, -.4 * EDGE, 0.));
  light += texture(u_sunPicture, place + vec3(.4 * EDGE, -EDGE, 0.));
  return light * .25;
}
`
