export const MAP_WATER = `
float waterIn(vec3 paint) {
  return smoothstep(.02, .16, paint.b - paint.r) * (1. - smoothstep(.6, .78, paint.r));
}

vec3 swellAt(vec2 ground, vec2 warp) {
  vec2 place = ground + warp * 46.;
  vec3 swell = vec3(0.);
  float angle = .7;
  float pace = .042;
  float size = 1.;
  for (int count = 0; count < 4; count++) {
    vec2 towards = vec2(sin(angle), cos(angle));
    float phase = dot(place, towards) * pace + TIME * (.75 + 7. * pace);
    float lift = exp(sin(phase) - 1.) * size;
    swell += vec3(towards * lift * cos(phase) * pace, lift);
    angle += 2.13;
    pace *= 1.62;
    size *= .6;
  }
  return swell;
}

vec3 waterAt(vec2 ground, vec4 tiles, float sun, vec3 lamp) {
  float time = TIME;
  float deep = smoothstep(.5, 1., tiles.g);
  float shore = 1. - smoothstep(.3, .74, tiles.g);
  float height = u_window.w * (.16 + 1.5 * deep) * (.4 + .6 * tiles.b);
  vec3 broad = texture(u_noise, ground * vec2(.9, 1.3) / 420. + vec2(time * .013, time * .01)).rgb;
  vec3 small = texture(u_noise, ground * vec2(1., 1.4) / 71. + vec2(time * .035, -time * .045)).rgb;
  vec3 view = normalize(u_place.xyz - vec3(ground.x, 0., ground.y));
  vec3 swell = swellAt(ground, broad.rg - .5);
  swell = swellAt(ground - view.xz * swell.z * height * 3.2, broad.rg - .5);
  vec2 ripple = (broad.rg - .5) * .3 + (small.rg - .5) * .2 * (.6 + .4 * u_window.w);
  vec2 slope = swell.xy * height * 3.6 + ripple;
  vec3 facing = normalize(vec3(-slope.x, 1., -slope.y));
  vec3 bed = bedAt(ripple * 14. + swell.xy * 30.);
  float tone = dot(bed, vec3(.3, .5, .2));
  vec3 day = u_shadeColour.rgb * 1.3 + u_sunColour.rgb * (.35 + .65 * sun);
  vec3 tint = mix(vec3(.019, .085, .175), vec3(.007, .031, .105), deep);
  tint = mix(tint, vec3(.1, .2, .19), shore * .6 * tiles.b);
  vec3 body = tint * day * (.62 + tone * .75 + (swell.z - .75) * .34 * min(height, 1.6));
  float web = 1. - smoothstep(0., .13, abs(small.b - .5 + (broad.b - .5) * .4));
  body += day * vec3(.05, .09, .08) * web * (1. - deep) * (.25 + .75 * sun) * .5;
  float bend = .03 + .97 * pow(1. - max(dot(facing, view), 0.), 4.2);
  vec3 bounce = reflect(-view, facing);
  vec3 heaven = mix(u_hazeColour.rgb, u_skyColour.rgb, smoothstep(.05, .75, bounce.y));
  vec3 colour = mix(body, heaven, clamp(bend * 1.1, 0., .6));
  vec3 halfway = normalize(view + normalize(vec3(-.3, .86, -.62)));
  vec2 tilt = slope * 1.4 + (small.rg - .5) * .75;
  float spark = max(dot(normalize(vec3(-tilt.x, 1., -tilt.y)), halfway), 0.);
  colour += (u_sunColour.rgb + u_skyColour.rgb * .35) * (pow(spark, 700.) * .3 + pow(spark, 40.) * .03);
  float lace = broad.b * .3 + small.b * .7;
  float froth = 1. - smoothstep(.02, .16, abs(small.r - .5 + (broad.g - .5) * .3));
  float reach = tiles.g * 30. + time * .9 + broad.r * 5.;
  float line = pow(.5 + .5 * sin(reach), 9.) * (1. - smoothstep(.5, .72, tiles.g));
  float foam = max(line * smoothstep(.4, .6, lace), (1. - smoothstep(.33, .47, tiles.g)) * smoothstep(.36, .56, lace));
  foam += deep * smoothstep(1.2, 1.8, swell.z * (.5 + .3 * u_window.w)) * smoothstep(.48, .62, small.b) * .5;
  colour = mix(colour, day * .62, clamp(foam * (.22 + 1.1 * froth), 0., 1.) * tiles.b * .7);
  return colour + lamp * (.1 + .5 * pow(spark, 12.));
}

vec4 shoreTiles(vec2 ground) {
  vec4 tiles = tilesAt(ground);
  return vec4(tiles.r, tiles.gb / max(tiles.r, .01), tiles.a);
}
`
