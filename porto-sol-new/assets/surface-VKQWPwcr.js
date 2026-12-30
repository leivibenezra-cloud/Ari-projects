import{t as e}from"./rolldown-runtime-P3Pd_6ND.js";import{Js as t,c as n,dt as r,oi as i,s as a}from"./meshopt_decoder.module-B-SE3s9C.js";var o=e({installSurface:()=>h}),s={night:0,wet:0,puddle:0,rain:0,time:0,spec:1,shop:0,beam:0,lampCol:new r(`#ffc58a`),shopCol:new r(`#ffd9a8`),cars:new Float32Array(24)},c={uReflT:{value:null},uReflM:{value:new i},uReflK:{value:0},uRoofT:{value:null},uRoof:{value:new t(0,0,1,0)}},l={medianX0:-775,medianStep:42,medianY:9,promX0:-223,promStep:16,promY:3.75,promZ:19.7,backX0:-250,backStep:18,backY:4.55},u=`
struct PsEnv { float night, wet, puddle, rain, time, spec, shop, beam; vec3 lampCol, shopCol; vec4 cars[6]; };
uniform PsEnv psE;
#ifdef PS_GROUND
  uniform sampler2D uReflT; uniform mat4 uReflM; uniform float uReflK;
  uniform sampler2D uRoofT; uniform vec4 uRoof;
#endif

float pg_h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float pg_n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pg_h(i), pg_h(i + vec2(1, 0)), u.x), mix(pg_h(i + vec2(0, 1)), pg_h(i + vec2(1, 1)), u.x), u.y); }

// one drop ring per cell: returns the slope it adds to a flat water surface
vec2 pg_ripple(vec2 p, float t, float seed) {
  vec2 c = floor(p); float h = pg_h(c + seed), k = fract(t + h), n = floor(t + h);
  vec2 o = p - c - 0.5 - (vec2(pg_h(c + n * 1.7 + seed), pg_h(c + n * 2.3 + seed + 9.0)) - 0.5) * 0.45;
  float d = length(o) + 1e-4, w = d - k * 0.42;
  return o / d * sin(w * 44.0) * exp(-abs(w) * 20.0) * (1.0 - k) * step(d, 0.5);
}
// one local light: P world position, down = lamp heads throw their light downwards
void pg_light(vec3 P, vec3 col, float range, float down, vec3 W, vec3 N, vec3 viewN, vec3 viewV, PhysicalMaterial m, inout ReflectedLight r) {
  vec3 L = P - W; float d2 = dot(L, L);
  float win = max(0.0, 1.0 - d2 / (range * range)); if (win <= 0.0) return;
  vec3 l = L * inversesqrt(d2);
  float e = max(0.0, dot(N, l)) * win * win / (d2 + 1.5) * mix(1.0, smoothstep(0.1, 0.7, l.y), down);
  if (e <= 0.0) return;
  vec3 irr = col * e;
  r.directDiffuse += irr * RECIPROCAL_PI * m.diffuseContribution;
  if (psE.spec > 0.5) r.directSpecular += min(irr * BRDF_GGX((viewMatrix * vec4(l, 0.0)).xyz, viewV, viewN, m), vec3(6.0));
}
`,d=`
vec3 pgW = cameraPosition - vViewPosition * mat3(viewMatrix);
vec3 pgG = nonPerturbedNormal * mat3(viewMatrix);
float pgPud = 0.0;
if (psE.wet > 0.004) {
  float up = smoothstep(0.55, 0.95, pgG.y), open = 1.0;
  #ifdef PS_GROUND
    if (uRoof.w > 0.5) { // dry (only damp) under awnings, canopies and roofs
      vec2 ruv = (pgW.xz - uRoof.xy) * uRoof.z + 0.5;
      if (all(greaterThan(ruv, vec2(0.01))) && all(lessThan(ruv, vec2(0.99)))) open = 1.0 - 0.8 * smoothstep(0.6, 1.4, texture2D(uRoofT, ruv).r - pgW.y);
    }
  #endif
  float w = psE.wet * mix(0.4, 1.0, up) * open;
  float porous = (1.0 - metalnessFactor) * smoothstep(0.2, 0.65, roughnessFactor);
  diffuseColor.rgb *= 1.0 - 0.45 * w * porous;
  roughnessFactor = mix(roughnessFactor, min(roughnessFactor, mix(0.6, 0.3 + 0.12 * pg_n(pgW.xz * 3.1), up)), w);
  #ifdef PS_GROUND
    bool bed = pgW.z > -3.72 && pgW.z < -0.28 && pgW.y > 0.1; // the planted median drains
    if (pgG.y > 0.9 && pgW.z < 21.0 && psE.puddle > 0.004 && !bed) {
      vec2 p = pgW.xz;
      float z = p.y, g = min(min(abs(z + 10.9), abs(z + 4.1)), min(abs(z - 0.1), abs(z - 6.9)));
      float n = 0.62 * pg_n(p * vec2(0.17, 0.3)) + 0.26 * pg_n(p * 0.9 + 7.0) + 0.12 * pg_n(p * 3.7) + 0.13 * exp(-g * 1.5) * step(pgW.y, 0.1);
      float th = mix(0.86, 0.565, psE.puddle);
      pgPud = smoothstep(th, th + 0.05, n) * open;
      vec2 s = vec2(pg_n(p * 5.0 + psE.time * 0.5), pg_n(p * 5.0 - psE.time * 0.45 + 31.0)) * 0.03 - 0.015;
      if (psE.rain > 0.02) s += (pg_ripple(p * 2.2, psE.time * 1.3, 3.0) + pg_ripple(p * 3.1 + 0.37, psE.time * 1.6, 17.0)) * 0.22 * psE.rain;
      vec3 wn = normalize(vec3(s.x, 1.0, s.y));
      normal = normalize(mix(normal, (viewMatrix * vec4(wn, 0.0)).xyz, max(pgPud, 0.45 * w)));
      diffuseColor.rgb *= 1.0 - 0.45 * pgPud;
      roughnessFactor = mix(roughnessFactor, 0.05, pgPud);
    }
  #endif
}
`,f=l,p=`
if (psE.night > 0.004) {
  vec3 N = normalize(normal * mat3(viewMatrix)), V = geometryViewDir;
  vec3 lc = psE.lampCol * psE.night;
  #define PG(P, c, r, d) pg_light(P, c, r, d, pgW, N, normal, V, material, reflectedLight)
  // avenue: double-arm lamps on the median
  float az = pgW.z + 2.0;
  if (abs(az) < 26.0) {
    float k = (pgW.x + ${(-f.medianX0).toFixed(1)}) / ${f.medianStep.toFixed(1)}, k0 = floor(k);
    for (int i = 0; i < 2; i++) {
      float kk = k0 + float(i);
      if (kk == 17.0) continue; // no lamp in the west junction
      float lx = kk * ${f.medianStep.toFixed(1)} - ${(-f.medianX0).toFixed(1)}, near = az < 0.0 ? -5.4 : 1.4;
      PG(vec3(lx, ${f.medianY.toFixed(2)}, near), lc * 560.0, 34.0, 1.0);
      PG(vec3(lx, ${f.medianY.toFixed(2)}, -4.0 - near), lc * 560.0, 34.0, 1.0);
    }
  }
  // promenade lanterns
  if (pgW.z > 4.0 && pgW.z < 36.0 && pgW.x > -236.0 && pgW.x < 152.0) {
    float k0 = floor((pgW.x + ${(-f.promX0).toFixed(1)}) / ${f.promStep.toFixed(1)});
    for (int i = 0; i < 2; i++) PG(vec3((k0 + float(i)) * ${f.promStep.toFixed(1)} - ${(-f.promX0).toFixed(1)}, ${f.promY.toFixed(2)}, ${f.promZ.toFixed(1)}), lc * vec3(1.0, 0.9, 0.76) * 62.0, 15.0, 0.0);
  }
  // back street: wall lamps, alternating sides
  if (pgW.z < -52.0 && pgW.z > -82.0) {
    float k0 = floor((pgW.x + ${(-f.backX0).toFixed(1)}) / ${f.backStep.toFixed(1)});
    for (int i = 0; i < 2; i++) {
      float kk = k0 + float(i), lx = kk * ${f.backStep.toFixed(1)} - ${(-f.backX0).toFixed(1)};
      if (min(min(abs(lx + 150.0), abs(lx + 60.0)), min(abs(lx - 40.0), abs(lx - 120.0))) < 7.0 || lx < -255.0 || lx > 325.0) continue;
      PG(vec3(lx, ${f.backY.toFixed(2)}, mod(kk, 2.0) < 0.5 ? -71.0 : -61.0), lc * vec3(1.05, 0.92, 0.72) * 115.0, 20.0, 0.6);
    }
  }
  // shop windows spill onto the north sidewalk (a soft strip, varied per shop)
  float sd = pgW.z + 15.9;
  if (sd > 0.0 && sd < 9.0 && pgW.y < 4.2 && pgW.x > -260.0 && pgW.x < 330.0) {
    float c = pgW.x / 9.0, a = pg_h(vec2(floor(c), 5.0)), b = pg_h(vec2(floor(c) + 1.0, 5.0));
    float s = mix(a, b, smoothstep(0.35, 0.65, fract(c)));
    float f = max(0.0, 0.62 * -N.z + 0.4 * N.y + 0.12) * exp(-sd * 0.42) * (1.0 - smoothstep(2.4, 4.2, pgW.y));
    reflectedLight.directDiffuse += psE.shopCol * psE.shop * (0.25 + 1.1 * s) * f * RECIPROCAL_PI * material.diffuseContribution;
  }
  // headlights: a long flat pool in front of each nearby car
  for (int i = 0; i < 6; i++) {
    vec4 c = psE.cars[i];
    if (c.z == 0.0 && c.w == 0.0) continue;
    vec2 d = pgW.xz - c.xy; float along = dot(d, c.zw);
    if (along < 0.1 || along > 42.0) continue;
    float lat = abs(dot(d, vec2(c.w, -c.z))), wide = 0.75 + along * 0.27;
    float cut = 1.0 - smoothstep(0.55, 1.3 + along * 0.05, pgW.y); // low beam cut-off
    vec3 l = normalize(vec3(-d.x, 0.66 - pgW.y, -d.y));
    float e = exp(-lat * lat / (wide * wide)) * smoothstep(0.1, 3.0, along) * (1.0 - smoothstep(18.0, 42.0, along)) * cut / (1.0 + along * 0.09);
    reflectedLight.directDiffuse += vec3(1.0, 0.93, 0.8) * psE.beam * e * (0.28 + max(0.0, dot(N, l))) * RECIPROCAL_PI * material.diffuseContribution;
  }
}
#ifdef PS_GROUND
if (uReflK > 0.0 && psE.wet > 0.02 && pgG.y > 0.9) {
  // planar mirror image: only as strong as the water film, the view angle (Fresnel) and the
  // smoothness allow; rough wet asphalt gets a blurred, vertically stretched version
  vec4 rc = uReflM * vec4(pgW, 1.0); vec2 ruv = rc.xy / rc.w;
  vec3 rn = normal * mat3(viewMatrix);
  ruv += rn.xz * vec2(0.09, 0.14);
  float ro = material.roughness, lod = clamp(ro * 11.0 - 0.6, 0.0, 5.0), st = ro * 0.10;
  vec3 im = textureLod(uReflT, ruv, lod).rgb * 0.4 + textureLod(uReflT, ruv + vec2(0.0, st), lod + 0.6).rgb * 0.3 + textureLod(uReflT, ruv - vec2(0.0, st), lod + 0.6).rgb * 0.3;
  float ndv = saturate(dot(normal, geometryViewDir));
  float F = 0.02 + 0.98 * pow(1.0 - ndv, 5.0);
  float k = psE.wet * max(pgPud, 0.75 * (1.0 - smoothstep(0.2, 0.6, ro))) * uReflK;
  reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, min(im, vec3(5.0)) * F, k);
}
#endif
`,m=!1;function h(){if(m)return;m=!0;let e=a;e.lights_physical_pars_fragment+=u,e.lights_physical_fragment=d+e.lights_physical_fragment,e.lights_fragment_end+=p;let t=n;t.physical.uniforms.psE={value:s},t.standard.uniforms.psE={value:s}}export{o as i,c as n,l as r,s as t};