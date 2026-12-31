export const FINE_PAINT = `
struct FineLook {
  vec4 paint;
  vec2 slope;
};

const vec2 STEPS[12] = vec2[](
  vec2(0., -1.), vec2(1., -1.), vec2(-1., 0.), vec2(0.), vec2(1., 0.), vec2(2., 0.),
  vec2(-1., 1.), vec2(0., 1.), vec2(1.), vec2(2., 1.), vec2(0., 2.), vec2(1., 2.)
);

void followEdge(
  inout vec2 direction, inout float strength, float weight,
  float above, float left, float middle, float right, float below
) {
  vec2 slope = vec2(right - left, below - above);
  vec2 largest = max(abs(vec2(right, below) - middle), abs(middle - vec2(left, above)));
  vec2 share = clamp(abs(slope) / max(max(largest.x, largest.y), 1e-4), 0., 1.);
  direction += slope * weight;
  strength += dot(share * share, vec2(weight));
}

FineLook finePaint(vec2 point, bool isWhole) {
  vec2 corner = floor(point - .5);
  vec2 inner = point - .5 - corner;
  vec4 colours[12];
  float lights[12];
  for (int index = 0; index < 12; index++) {
    colours[index] = drawnPaint(corner + STEPS[index], isWhole);
    lights[index] = dot(colours[index], vec4(.3, .6, .1, .5));
  }
  vec2 direction = vec2(0.);
  float strength = 0.;
  followEdge(direction, strength, (1. - inner.x) * (1. - inner.y),
    lights[0], lights[2], lights[3], lights[4], lights[7]);
  followEdge(direction, strength, inner.x * (1. - inner.y),
    lights[1], lights[3], lights[4], lights[5], lights[8]);
  followEdge(direction, strength, (1. - inner.x) * inner.y,
    lights[3], lights[6], lights[7], lights[8], lights[10]);
  followEdge(direction, strength, inner.x * inner.y,
    lights[4], lights[7], lights[8], lights[9], lights[11]);
  vec2 slope = vec2(-direction.x, direction.y);
  float force = dot(direction, direction);
  direction = force < 3e-5 ? vec2(1., 0.) : direction * inversesqrt(force);
  strength *= .5;
  strength *= strength;
  float stretch = 1. / max(abs(direction.x), abs(direction.y));
  vec2 scale = vec2(1. + (stretch - 1.) * strength, 1. - .5 * strength);
  float lobe = .5 - .29 * strength;
  vec4 total = vec4(0.);
  float weights = 0.;
  for (int index = 0; index < 12; index++) {
    vec2 offset = STEPS[index] - inner;
    vec2 turned = vec2(dot(offset, direction), dot(offset, vec2(-direction.y, direction.x)));
    turned *= scale;
    float distance = min(dot(turned, turned), 1. / lobe);
    float first = .4 * distance - 1.;
    float second = lobe * distance - 1.;
    float weight = (1.5625 * first * first - .5625) * second * second;
    total += colours[index] * weight;
    weights += weight;
  }
  vec4 least = min(min(colours[3], colours[4]), min(colours[7], colours[8]));
  vec4 most = max(max(colours[3], colours[4]), max(colours[7], colours[8]));
  return FineLook(clamp(total / weights, least, most), slope * smoothstep(.8, 1., least.a));
}
`
