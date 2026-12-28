// Darstellung: 3D in grober Auflösung. Alles schreibt nur Helligkeit und Farbrampe in ein Zwischenbild,
// der letzte Durchgang rastert mit Filmkorn auf die Farben der Stimmung (stil.js) und malt Himmel, Dunst und Konturen.
import * as T from './lib/three.js';
import * as W from './welt.js';
import { MOODS, FEST, hex, grain, noise } from './stil.js';

const { M, CH, NX, NY, NZ, X0, Y0, Z0, NF, FELD, RAND } = W, { sin, cos, max, min, floor, abs, hypot, PI } = Math;
const RAMPEN = ['sky', 'stein', 'akzent', 'fels', 'nebel', 'licht', 'herz', 'eisen', 'holz', 'robe', 'bronze', 'ranke', 'arkan'];
export const R = Object.fromEntries(RAMPEN.map((n, i) => [n, i]));
const RAMPE = { [M.stein]: 1, [M.hell]: 1, [M.dunkel]: 1, [M.schutt]: 1, [M.dach]: 2, [M.licht]: 5, [M.herz]: 6, [M.holz]: 8, [M.eisen]: 7, [M.quader]: 1, [M.pulver]: 8, [M.schluss]: 10, [M.platte]: 7, [M.schwebe]: 12, [M.glocke]: 10, [M.ranke]: 11, [M.fels]: 3, [M.prunk]: 2, [M.stoff]: 9, [M.gold]: 10, [M.laub]: 11, [M.feuer]: 5 };

export let BW = 1, BH = 1, PX = 1;
const gl = document.getElementById('bild'); let ren, ziel, schirm, schattenZiel, welt = null, stimmung = 0;
export const kamera = new T.PerspectiveCamera(40, 1, 1, 1400);
const szene = new T.Scene(), boeden = new T.Group(), burg = new T.Group(), stuecke = new T.Group(), lager = new T.Group();
const lichtKam = new T.OrthographicCamera(-150, 150, 120, -120, 10, 620);

// ---- Gemeinsame Werte aller Materialien -------------------------------------------
const U = { zeit: { value: 0 }, licht: { value: new T.Vector3(0.5, 0.6, 0.6) }, schatten: { value: null }, zuLicht: { value: new T.Matrix4() }, karte: { value: 0 }, felder: { value: null }, lagerort: { value: new T.Vector3(0, -99, 0) }, blitz: { value: 0 } };
const LICHT = `
uniform vec3 licht; uniform sampler2D schatten; uniform mat4 zuLicht; uniform float zeit, karte, blitz;
float h1(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float imLicht(vec3 p, vec3 n){
  vec4 q = zuLicht * vec4(p + n * .9, 1.); vec3 s = q.xyz * .5 + .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.;
  float a = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i / 2) - .5, float(i - i / 2 * 2) - .5) / 1400.; a += step(s.z - .0016, texture2D(schatten, s.xy + o).r); } return a * .25;
}
float hell(vec3 p, vec3 n){ float d = max(dot(n, licht), 0.), s = d > 0. ? imLicht(p, n) : 0.; return .3 + n.y * .07 + max(dot(n, normalize(vec3(-licht.x, .15, -licht.z))), 0.) * .16 + d * s * .58 + blitz * .3; }
`;
const mat = (vs, fs, uni = {}, o = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...uni }, vertexShader: vs, fragmentShader: LICHT + fs, blending: T.NoBlending, ...o });

const steinMat = mat(`
attribute vec4 d; varying vec3 lok, nor, wo, eig; varying float ao; flat varying float art; flat varying vec3 off;
void main(){
  int f = int(d.x); vec3 n = f == 0 ? vec3(1,0,0) : f == 1 ? vec3(-1,0,0) : f == 2 ? vec3(0,1,0) : f == 3 ? vec3(0,-1,0) : f == 4 ? vec3(0,0,1) : vec3(0,0,-1);
  eig = n; off = vec3(mod(d.w, 4.), mod(floor(d.w / 4.), 4.), floor(d.w / 16.)); lok = position - n * .01; nor = mat3(modelMatrix) * n; vec4 w = modelMatrix * vec4(position, 1.); wo = w.xyz; ao = d.y / 3.; art = d.z; gl_Position = projectionMatrix * viewMatrix * w;
}`, `
uniform vec4 herzen[3]; varying vec3 lok, nor, wo, eig; varying float ao; flat varying float art; flat varying vec3 off;
void main(){
  vec3 b = floor(lok), n = normalize(nor); float r = h1(b), t = hell(wo, n) * (.5 + .5 * ao), ramp = 1., glut = 0.;
  float nah = 1. - smoothstep(.12, .5, max(length(dFdx(lok)), length(dFdy(lok))));
  vec3 a = abs(eig); vec2 uv = a.y > .6 ? lok.xz : a.x > a.z ? lok.zy : lok.xy;
  int k = int(art + .5);
  if (k == ${M.licht} || k == ${M.herz}) {
    ramp = k == ${M.licht} ? 5. : 6.; glut = 1.; vec2 q = fract(uv); float z = floor(uv.y / 8.);
    t = (k == ${M.herz} ? .72 + .28 * sin(zeit * 3.) : .5 + .3 * h1(vec3(floor(lok.xz / 5.), z)) + .1 * sin(zeit * (2. + r) + r * 40.)) - nah * .45 * step(.84, max(q.x, q.y)); 
    if (a.y > .6) { ramp = 1.; glut = 0.; t = hell(wo, n); }
  } else if (k == ${M.dunkel}) t = .02 + .1 * t;
  else if (k == ${M.dach}) { ramp = 2.; t = t * .92 + (r - .5) * .09 - .09 * step(.6, fract(lok.y)) * (1. - a.y) ; }
  else if (k == ${M.eisen}) { ramp = 7.; t = t * 1.1; }
  else if (k == ${M.quader} || k == ${M.pulver} || k == ${M.schluss} || k == ${M.platte} || k == ${M.schwebe}) {      // Sonderbausteine: Muster über den ganzen großen Stein
    float S = k == ${M.platte} || k == ${M.schwebe} ? 3. : 2.; vec3 g = (lok - b + off) / S; vec2 q = a.y > .6 ? g.xz : a.x > a.z ? g.zy : g.xy, m = abs(q - .5); float rand = max(m.x, m.y), licht1 = step(.4, q.y - .5) - step(.4, .5 - q.y);
    if (k == ${M.quader}) t += .07 + licht1 * .06 - step(.46, rand) * .16 + (h1(b - off) - .5) * .1;
    else if (k == ${M.pulver}) { ramp = 8.; t += .06 - step(.8, fract(q.x * 5.)) * .1; if (m.y > .27 && m.y < .39) { ramp = 7.; t = t * .8 + .12; } if (length(q - .5) < .2) { ramp = 9.; glut = 1.; t = .7 + .25 * sin(zeit * 6. + wo.x); } t -= step(.46, rand) * .15; }
    else if (k == ${M.schluss}) { ramp = 10.; t += .1 + licht1 * .1 - step(.45, rand) * .2; if (m.x + m.y < .27) { ramp = 5.; glut = 1.; t = .75 + .2 * sin(zeit * 3.); } }
    else if (k == ${M.platte}) { ramp = 7.; t = t * .85 + .12 + licht1 * .08 - step(.47, rand) * .2 - step(abs(m.x - m.y), .035) * .1; if (length(m - .38) < .06) t += .3; }
    else { ramp = 12.; glut = 1.; t = .42 + .2 * sin(zeit * 2. + q.y * 7. + q.x * 3.) + step(.44, rand) * .3 + step(abs(m.x - m.y), .05) * .2; }
  }
  else if (k == ${M.stoff}) { ramp = 9.; t = t * .8 + .16 - step(.7, fract(uv.x * .5 + .15)) * .12; }
  else if (k == ${M.gold}) { ramp = 10.; t += .16; }
  else if (k == ${M.laub}) { ramp = 11.; t = t * .85 + (h1(floor(lok * 1.5)) - .4) * .35; }
  else if (k == ${M.feuer}) { ramp = 5.; glut = 1.; t = .62 + .3 * sin(zeit * (7. + r * 4.) + r * 40. + uv.y * 3.); }
  else if (k == ${M.glocke}) { ramp = 10.; t += .12 - step(.8, fract(lok.y * .5)) * .12; }
  else if (k == ${M.ranke}) { ramp = 11.; t = t * .8 + (h1(floor(lok * 2.)) - .4) * .3; }
  else if (k == ${M.fels}) { ramp = 3.; t += (h1(floor(lok / 2.)) - .5) * .14; }
  else if (k == ${M.holz}) { ramp = 8.; t += .06 - .12 * step(.75, fract(uv.x)); }
  else {
    if (k == ${M.prunk}) ramp = 2.; if (k == ${M.hell}) t += .13; if (k == ${M.schutt}) t = t * .85 + (r - .5) * .16;
    float reihe = floor(uv.y * 1.), fuge = max(step(.86, fract(uv.y)), step(.88, fract(uv.x * .5 + .5 * mod(reihe, 2.))));
    t += (r - .5) * .1 - fuge * nah * .13 + (h1(floor(lok / 4.)) - .5) * .06;
  }
  for (int i = 0; i < 3; i++) if (herzen[i].w > 0.) {      // Schimmer der freigelegten Herzen auf den Wänden ihrer Kammer
    vec3 v = herzen[i].xyz - wo; float l = length(v), g = herzen[i].w * (1. - l / 10.) * (.35 + .65 * max(0., dot(n, v / l))) * step(0., dot(n, v)) * (.85 + .25 * sin(zeit * 3. + l * 1.4));
    vec2 q = floor(gl_FragCoord.xy); if (g > .12 + .4 * fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715))))) { ramp = 6.; glut = 1.; t = clamp(.15 + g * .75, 0., .8); }
  }
  gl_FragColor = vec4(clamp(t, 0., 1.), ramp / 15., glut, 1.);
}`, { herzen: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] } });

const bodenMat = mat(`varying vec3 wo; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wo = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `
uniform sampler2D felder; varying vec3 wo;
void main(){
  vec3 n = normalize(cross(dFdx(wo), dFdy(wo))); if (n.y < 0.) n = -n; vec2 uv = (wo.xz + ${RAND.toFixed(1)}) / ${FELD.toFixed(1)} + .5; vec4 f = texture2D(felder, uv / ${NF.toFixed(1)});
  float r = h1(floor(wo * 1.4)), g = h1(floor(vec3(wo.xz * .5, 3.))), flach = smoothstep(.72, .93, n.y), t = hell(wo, n), ramp = 3.;
  t = t * .86 + (r - .5) * .07 * flach - (1. - flach) * (.07 * step(.7, fract(wo.y * .28 + g * .3)) + .02);
  t += smoothstep(62., 105., wo.y) * flach * .3;
  if (f.r > .45) { ramp = 8.; t = t * .85 + .12 + (r - .5) * .1; }
  if (karte > .5) { t += .07; if (f.g > .3) { float s = f.g > .8 ? 1. : .5; vec2 q = fract(wo.xz / 3.); if (s > .9 ? (q.x < .8 && q.y < .8) : (q.x < .3 && q.y < .3)) { ramp = 10.; t = max(t, .42) + .16 * s; } } }
  if (karte > .5) { float d = length(wo.xz); if (d > 183.) discard; if (d > 181.) t = .9; }
  if (abs(wo.x) > 237. || abs(wo.z) > 237.) t = 0.;
  gl_FragColor = vec4(clamp(t, 0., 1.), ramp / 15., 0., 1.);
}`, {}, { side: T.DoubleSide });

// Dinge: Bäume, Trümmer, Kanone, Zelte. Rampe und Grundhelligkeit je Instanz oder Objekt.
const dingVs = `
attribute vec2 rampe; uniform vec3 lagerort; uniform float weich, karte; varying vec3 wo, nor; varying vec2 rm; uniform vec2 fest;
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix; rm = rampe;
  #else
  rm = fest;
  #endif
  vec4 w = m * vec4(position, 1.); if (weich > .5) { vec3 o = m[3].xyz; float a = distance(o.xz, lagerort.xz); if (a < 22. || karte > .5 && length(o.xz) > 181.) w.xyz = o - vec3(0., 30., 0.); }
  wo = w.xyz; nor = normalize(mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * w;
}`, dingFs = `varying vec3 wo, nor; varying vec2 rm; uniform float weich;
void main(){ vec3 n = normalize(nor); float t = hell(wo, n) * (weich > .5 ? .8 : 1.) + rm.y; if (weich > .5) t += (h1(floor(wo * 1.6)) - .5) * .16; float glut = rm.x > 4.5 && rm.x < 6.5 ? 1. : 0.; if (glut > .5) t = rm.y; gl_FragColor = vec4(clamp(t, 0., 1.), rm.x / 15., glut, 1.); }`;
const ding = (rampe = 0, plus = 0, weich = 0) => mat(dingVs, dingFs, { fest: { value: new T.Vector2(rampe, plus) }, weich: { value: weich } });

// Rauch: gerasterte Kugeln statt Durchsichtigkeit
const rauchMat = mat(`attribute vec4 q; varying vec2 uv2; varying vec4 z; void main(){ z = q; uv2 = position.xy; vec4 w = viewMatrix * modelMatrix * vec4(instanceMatrix[3].xyz, 1.); w.xy += position.xy * q.x; gl_Position = projectionMatrix * w; }`, `
varying vec2 uv2; varying vec4 z;
void main(){ float l = length(uv2); vec2 p = floor(gl_FragCoord.xy); float b = fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); float d = (1. - l * l) * z.y * 1.5 + (h1(vec3(floor(uv2 * 5.), z.x)) - .5) * .5; if (l > 1. || d < b) discard;
  gl_FragColor = vec4(clamp(z.z + uv2.y * .22 + uv2.x * licht.x * .1, 0., 1.), z.w / 15., z.w > 4.5 && z.w < 5.5 ? 1. : 0., 1.); }`);
const nebelMat = mat(`varying vec3 wo; void main(){ vec4 w = modelMatrix * vec4(position, 1.); wo = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `
varying vec3 wo; uniform sampler2D wolken; uniform float dichte;
void main(){ vec2 p = floor(gl_FragCoord.xy); float b = fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))), n = texture2D(wolken, wo.xz * .0045 + vec2(zeit * .0022, zeit * .0013)).r * .65 + texture2D(wolken, wo.zx * .011 - zeit * .003).r * .35;
  float d = smoothstep(.42, .75, n) * dichte * (1. - karte * .75) * (1. - smoothstep(170., 235., length(wo.xz))); if (d < b) discard; if (karte > .5 && length(wo.xz) > 183.) discard; gl_FragColor = vec4(.18 + n * .5, 4. / 15., 0., 1.); }`, { wolken: { value: null }, dichte: { value: 0.5 } }, { side: T.DoubleSide });
const fahnenMat = mat(`attribute vec3 wind; uniform float zeit; varying float s; varying vec3 wo;
void main(){ vec3 o = instanceMatrix[3].xyz; float k = length(wind.xz), l = position.x * (2.5 + 7. * k), haengt = 1. - smoothstep(0., .55, k); vec2 r = wind.xz / max(k, .001); float w = sin(position.x * 7. - zeit * (5. + 9. * k) + o.x) * position.x;
  vec3 p = o + vec3(r.x * l * (1. - haengt * .7), position.y - haengt * l * .8 * position.x + w * .3, r.y * l * (1. - haengt * .7)) + vec3(-r.y, 0., r.x) * w * .9; s = w; vec4 v = modelMatrix * vec4(p, 1.); wo = v.xyz; gl_Position = projectionMatrix * viewMatrix * v; }`,
`varying float s; varying vec3 wo; void main(){ gl_FragColor = vec4(clamp(.62 + s * .28, 0., 1.), 9. / 15., 0., 1.); }`, {}, { side: T.DoubleSide });
const schattenMat = new T.ShaderMaterial({ vertexShader: `void main(){ vec4 w = vec4(position, 1.);
#ifdef USE_INSTANCING
 w = instanceMatrix * w;
#endif
 gl_Position = projectionMatrix * modelViewMatrix * w; }`, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', side: T.DoubleSide });

// ---- Letzter Durchgang -----------------------------------------------------------------
const FINAL = `
uniform sampler2D bild, tiefe, palette, korn, wolken; uniform vec2 gr; uniform float laenge[13]; uniform mat4 zurueck; uniform vec3 auge, licht, blick, mond; uniform float zeit, nah, fern, karte, dunst, blitz, schuss, hatSterne; varying vec2 bu;
float lin(float d){ float z = d * 2. - 1.; return 2. * nah * fern / (fern + nah - z * (fern - nah)); }
vec3 farbe(float ramp, float t, float k){ float n = laenge[int(ramp + .5)]; float i = clamp(floor(t * (n - .02) + k), 0., n - 1.); return texture2D(palette, vec2((i + .5) / 16., (ramp + .5) / 16.)).rgb; }
float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float himmel(vec3 d, float k, out float hart){
  hart = 0.; float h = max(d.y, 0.), w = atan(d.x, d.z), nahL = dot(d, mond);
  float t = .8 - pow(h, .55) * .95 + pow(max(nahL, 0.), 6.) * .2; vec2 c = vec2(w * .75, h * 2.6 + .1);
  float n = texture2D(wolken, c * vec2(.6, 1.7) + vec2(zeit * .0018, 0.)).r * .65 + texture2D(wolken, c * vec2(1.7, 4.6) - vec2(zeit * .003, 0.)).r * .35; t += (n - .52) * .42 * smoothstep(.0, .16, h);
  if (hatSterne > .5 && h > .12) { vec2 z = floor(vec2(w * 150., d.y * 190.)); float s = h2(z); if (s > .9925 && t < .4) { t = .65 + .35 * sin(zeit * 2. + s * 900.); hart = 1.; } }
  float m = acos(clamp(nahL, -1., 1.)); if (m < .115) { t = .9 - .16 * step(.6, texture2D(wolken, d.xy * 3.).r) + .1 * step(m, .1); hart = 1.; } else if (m < .16) t += .08;
  return t + blitz * .3;
}
void main(){
  vec2 p = floor(bu * gr); float k = texture2D(korn, (p + .5) / 128.).r - .5, by = fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))) - .5; k = mix(k, by, .3);
  vec4 b = texture2D(bild, bu); float z = texture2D(tiefe, bu).r, d = lin(z); vec4 f = zurueck * vec4(bu * 2. - 1., 1., 1.); vec3 st = normalize(f.xyz / f.w - auge); float strecke = d / max(dot(st, blick), .05), hart; vec3 c;
  if (z > .99999) { float t = karte > .5 ? .12 : himmel(st, k, hart); c = farbe(0., t, hart > .5 ? 0. : k * .95); }
  else {
    float ramp = floor(b.g * 15. + .5), t = b.r; vec2 e = 1. / gr; float l = lin(texture2D(tiefe, bu + vec2(e.x, 0.)).r), o = lin(texture2D(tiefe, bu + vec2(0., e.y)).r), l2 = lin(texture2D(tiefe, bu - vec2(e.x, 0.)).r), o2 = lin(texture2D(tiefe, bu - vec2(0., e.y)).r);
    if (b.b < .5) { float spr = max(max(l, o), max(l2, o2)) - d, vor = d - min(min(l, o), min(l2, o2)); float s = 1.4 + d * .018; if (vor > s) t -= .16; else if (spr > s * 1.6) t += .05; }
    c = farbe(ramp, t, k * .85);
    float y = auge.y + st.y * strecke, w = 1. - exp(-max(strecke - 45., 0.) * dunst * (1. + 1.6 * smoothstep(70., 0., y))); w *= (1. - karte) * (b.b > .5 ? .45 : 1.); w = clamp(floor(w * 7. + k + .5) / 7., 0., .82);
    float ht = himmel(normalize(vec3(st.x, .05, st.z)), k, hart); c = mix(c, farbe(0., min(ht, .72), k * .7), w);
  }
  vec2 v = bu - .5; float vig = dot(v, v); if (vig * 1.25 + k * .16 > .52) c *= .6; c = mix(c, vec3(1., .96, .86), clamp(schuss, 0., 1.) * .6);
  gl_FragColor = vec4(c, 1.);
}`;
const schirmU = { bild: { value: null }, tiefe: { value: null }, palette: { value: null }, korn: { value: null }, wolken: { value: null }, gr: { value: new T.Vector2() }, laenge: { value: new Array(13).fill(7) }, zurueck: { value: new T.Matrix4() }, auge: { value: new T.Vector3() }, blick: { value: new T.Vector3() }, licht: U.licht, mond: { value: new T.Vector3() }, zeit: U.zeit, nah: { value: 1 }, fern: { value: 1400 }, karte: U.karte, dunst: { value: 0.0022 }, blitz: U.blitz, schuss: { value: 0 }, hatSterne: { value: 1 } };
const schirmSz = new T.Scene(), schirmKam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const tex = (data, w, h, f = T.RedFormat, art = T.UnsignedByteType, filter = T.NearestFilter, wrap = true) => { const t = new T.DataTexture(data, w, h, f, art); t.magFilter = t.minFilter = filter; if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
let palTex = null; const felder = new Uint8Array(NF * NF * 4), felderTex = tex(felder, NF, NF, T.RGBAFormat, T.UnsignedByteType, T.NearestFilter, false); U.felder.value = felderTex;

export function start() {
  ren = new T.WebGLRenderer({ canvas: gl, antialias: false, powerPreference: 'high-performance', stencil: false }); ren.outputColorSpace = T.LinearSRGBColorSpace; ren.autoClear = false;
  schirm = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: schirmU, vertexShader: 'varying vec2 bu; void main(){ bu = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FINAL, depthTest: false, depthWrite: false })); schirm.frustumCulled = false; schirmSz.add(schirm);
  schattenZiel = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter }); U.schatten.value = schattenZiel.depthTexture;
  const k = new Uint8Array(128 * 128); for (let i = 0; i < k.length; i++) k[i] = (grain(i & 127, i >> 7) + 0.5) * 255; schirmU.korn.value = tex(k, 128, 128);
  const w = new Uint8Array(256 * 256); for (let i = 0; i < w.length; i++) w[i] = noise(i & 255, i >> 8) * 255; const wt = tex(w, 256, 256, T.RedFormat, T.UnsignedByteType, T.LinearFilter); schirmU.wolken.value = wt; nebelMat.uniforms.wolken.value = wt;
  szene.add(boeden, burg, stuecke, lager); for (const [y, dichte] of [[13, 0.75], [19, 0.5], [27, 0.28]]) { const m = nebelMat.clone(); m.uniforms = { ...nebelMat.uniforms, ...U, dichte: { value: dichte } }; const p = new T.Mesh(new T.PlaneGeometry(480, 480), m); p.rotation.x = -PI / 2; p.position.y = y; p.userData.ohneSchatten = true; szene.add(p); }
  baueLager(); szene.add(truemmer, rauch);
}
export function groesse(cw, ch, feinheit = 1) {
  const dpr = min(3, window.devicePixelRatio || 1), pw = cw * dpr, ph = ch * dpr; PX = max(1, Math.round(Math.sqrt(pw * ph / (300000 * feinheit)))); BW = Math.ceil(pw / PX); BH = Math.ceil(ph / PX);
  ren.setPixelRatio(1); ren.setSize(BW, BH, false); gl.style.width = BW * PX / dpr + 'px'; gl.style.height = BH * PX / dpr + 'px'; ziel?.dispose();
  ziel = new T.WebGLRenderTarget(BW, BH, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthTexture: new T.DepthTexture(BW, BH, T.UnsignedIntType) }); schirmU.bild.value = ziel.texture; schirmU.tiefe.value = ziel.depthTexture; schirmU.gr.value.set(BW, BH); return PX / dpr;
}
const SONNE = [[1.05, 0.5, 2.55], [-1, 0.62, -2.6], [0.95, 0.6, 2.75], [-1.1, 0.6, -2.5]];      // Azimut und Höhe des Lichts, Azimut des Monds (0 = Süden)
export function setzeStimmung(i) {
  stimmung = i; const m = MOODS[i], d = new Uint8Array(16 * 16 * 4);
  RAMPEN.forEach((n, y) => { const r = m[n] || FEST[n]; schirmU.laenge.value[y] = r.length; r.forEach((h, x) => d.set([...hex(h), 255], (y * 16 + x) * 4)); });
  palTex?.dispose(); palTex = tex(d, 16, 16, T.RGBAFormat); schirmU.palette.value = palTex; const [a, h, mo] = SONNE[i]; schirmU.mond.value.set(sin(mo) * 0.93, 0.36, cos(mo) * 0.93).normalize(); U.licht.value.set(sin(a) * cos(h), sin(h), cos(a) * cos(h)); schirmU.hatSterne.value = i === 1 || i === 2 ? 1 : 0; schirmU.dunst.value = [0.0018, 0.0016, 0.0017, 0.0026][i]; schattenAlt = true;
}

// ---- Blöcke zu Netzen ---------------------------------------------------------------------
const ECK = [[[1, 0, 1], [1, 0, 0], [1, 1, 1], [1, 1, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]], [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]], [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]]];
const NORM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
let quadIdx = null; const quads = n => { if (!quadIdx || quadIdx.count < n * 6) { const m = max(n, 30000), a = new Uint32Array(m * 6); for (let i = 0; i < m; i++) a.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); quadIdx = new T.BufferAttribute(a, 1); } return quadIdx; };
function flaechen(P, D, x, y, z, k, da, off = 0) {
  for (let f = 0; f < 6; f++) {
    const [a, b, c] = NORM[f]; if (da(x + a, y + b, z + c)) continue;
    for (const [u, v, w] of ECK[f]) {      // Ecken dunkler, wo Nachbarn stehen
      const ax = a || (u ? 1 : -1), ay = b || (v ? 1 : -1), az = c || (w ? 1 : -1);
      const s1 = a ? da(x + a, y + ay, z) : b ? da(x + ax, y + b, z) : da(x + ax, y, z + c), s2 = a ? da(x + a, y, z + az) : b ? da(x, y + b, z + az) : da(x, y + ay, z + c), e = da(x + ax, y + ay, z + az);
      P.push(x + u, y + v, z + w); D.push(f, s1 && s2 ? 0 : 3 - s1 - s2 - e, k, off);
    }
  }
}
function netz(P, D) { const g = new T.BufferGeometry(), n = P.length / 12; g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('d', new T.BufferAttribute(new Uint8Array(D), 4)); g.setIndex(quads(n)); g.setDrawRange(0, n * 6); g.computeBoundingSphere(); return g; }
let grund = null; const stein = (x, y, z) => { const i = x - X0, j = y - Y0, k = z - Z0; return i >= 0 && j >= 0 && k >= 0 && i < NX && j < NY && k < NZ && welt.m[(j * NZ + k) * NX + i] > 0 ? 1 : 0; };
const bloecke = new Map();
function baueBlock(id) {
  const cy = id >> 12, cz = id >> 6 & 63, cx = id & 63, P = [], D = [], x0 = cx * CH + X0, y0 = cy * CH + Y0, z0 = cz * CH + Z0;
  for (let y = y0; y < min(y0 + CH, Y0 + NY); y++) for (let z = z0; z < min(z0 + CH, Z0 + NZ); z++) for (let x = x0; x < min(x0 + CH, X0 + NX); x++) { const k = welt.m[((y - Y0) * NZ + z - Z0) * NX + x - X0]; if (k && y + 1 > grund[(z - Z0) * NX + x - X0]) { const i = ((y - Y0) * NZ + z - Z0) * NX + x - X0; flaechen(P, D, x, y, z, k, stein, welt.s[i] ? W.versatz(welt, i) : 0); } }
  let m = bloecke.get(id); if (!P.length) { if (m) { m.geometry.dispose(); burg.remove(m); bloecke.delete(id); } return; }
  if (!m) { m = new T.Mesh(undefined, steinMat); m.matrixAutoUpdate = false; burg.add(m); bloecke.set(id, m); } else m.geometry.dispose(); m.geometry = netz(P, D);
}
let schattenAlt = true, dreiecke = 0;
export function auffrischen() { if (!welt.schmutz.size) return; for (const id of welt.schmutz) baueBlock(id); welt.schmutz.clear(); schattenAlt = true; }

// ---- Welt aufbauen ---------------------------------------------------------------------------
let fahnen = null, baeume = null;
export function zeige(w) {
  welt = w; for (const m of bloecke.values()) { m.geometry.dispose(); burg.remove(m); } bloecke.clear(); stuecke.clear(); boeden.clear(); koerper.clear(); tr.length = 0; ra.length = 0;
  grund = new Float32Array(NX * NZ); for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) grund[z * NX + x] = min(W.boden(w, x + X0, z + Z0), W.boden(w, x + X0 + 1, z + Z0), W.boden(w, x + X0, z + Z0 + 1), W.boden(w, x + X0 + 1, z + Z0 + 1));
  const g = new T.BufferGeometry(), P = new Float32Array(NF * NF * 3), I = new Uint32Array((NF - 1) ** 2 * 6); let q = 0;
  for (let j = 0; j < NF; j++) for (let i = 0; i < NF; i++) { const k = j * NF + i; P.set([i * FELD - RAND, w.h[k], j * FELD - RAND], k * 3); if (i < NF - 1 && j < NF - 1) { if ((i + j) & 1) I.set([k, k + NF, k + 1, k + 1, k + NF, k + NF + 1], q); else I.set([k, k + NF, k + NF + 1, k, k + NF + 1, k + 1], q); q += 6; } }
  g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(new T.BufferAttribute(I, 1)); boeden.add(new T.Mesh(g, bodenMat));
  // Wald auf Hängen und Wiesen, Wege und Aussichtspunkte bleiben frei
  const orte = []; for (let i = 0; i < 9000 && orte.length < 1500; i++) {
    const a = W.hash(i, 1, 3) * 2 * PI, d = 60 + W.hash(i, 2, 3) * 170, x = sin(a) * d, z = cos(a) * d, y = W.boden(w, x, z), s = max(abs(W.boden(w, x + 2, z) - y), abs(W.boden(w, x, z + 2) - y)); if (s > 2.4 || abs(x) > 232 || abs(z) > 232 || noise(x + 128, z + 128) < 0.47) continue;
    const k = W.knotenBei(x, z); if (w.pfad[k] || w.pfad[k + 1] || w.pfad[k - 1] || w.pfad[k + NF] || w.pfad[k - NF] || w.plaetze.some(p => hypot(x - sin(p.a * PI / 180) * p.d, z + cos(p.a * PI / 180) * p.d) < 21) || W.fest(w, x, y + 1, z)) continue;
    orte.push([x, y, z, 0.7 + W.hash(i, 4) * 0.9]);
  }
  const kegel = new T.ConeGeometry(2, 5, 6, 1), b = baeume = new T.InstancedMesh(kegel, ding(0, 0, 1), orte.length * 2), rm = new Float32Array(orte.length * 4), m4 = new T.Matrix4(), qu = new T.Quaternion();
  orte.forEach(([x, y, z, s], i) => { for (let e = 0; e < 2; e++) { m4.compose(new T.Vector3(x, y + s * (e ? 5.2 : 2.6), z), qu.setFromAxisAngle(new T.Vector3(0, 1, 0), i), new T.Vector3(s * (e ? 0.72 : 1), s * (e ? 0.95 : 1.1), s * (e ? 0.72 : 1))); b.setMatrixAt(i * 2 + e, m4); rm.set([3, (W.hash(i, 9) - 0.6) * 0.14], (i * 2 + e) * 2); } });
  kegel.setAttribute('rampe', new T.InstancedBufferAttribute(rm, 2)); b.frustumCulled = false; boeden.add(b);
  // Fahnen auf den Turmspitzen
  const fg = new T.PlaneGeometry(1, 1.9, 6, 1); fg.translate(0.5, -1, 0); fahnen = new T.InstancedMesh(fg, fahnenMat, w.fahnen.length + 1); fg.setAttribute('wind', new T.InstancedBufferAttribute(new Float32Array((w.fahnen.length + 1) * 3), 3)); fahnen.frustumCulled = false; fahnen.userData.ohneSchatten = true; boeden.add(fahnen);
  for (let i = 0; i < w.m.length; i++) if (w.m[i]) { const x = i % NX, z = floor(i / NX) % NZ, y = floor(i / (NX * NZ)); w.schmutz.add((y >> 4) << 12 | (z >> 4) << 6 | x >> 4); }
  setzeFahnen(); auffrischen();
}
export function setzeFahnen() {
  const m = new T.Matrix4(), a = fahnen.geometry.attributes.wind;
  welt.fahnen.forEach((f, i) => { const da = W.fest(welt, f.x, f.y - 3, f.z), w = W.windBei(welt, f.y); m.makeTranslation(f.x, da ? f.y : -200, f.z); fahnen.setMatrixAt(i, m); a.setXYZ(i, w.x, 0, w.z); });
  const o = lager.position, w = W.windBei(welt, o.y + 9), n = welt.fahnen.length; m.makeTranslation(o.x + fuss.x, o.y + 10.2, o.z + fuss.z); fahnen.setMatrixAt(n, m); a.setXYZ(n, w.x, 0, w.z); fahnen.instanceMatrix.needsUpdate = a.needsUpdate = true;
}
export function setzeFelder(kosten, weit) {
  for (let k = 0; k < NF * NF; k++) { felder[k * 4] = welt.pfad[k] * 255; felder[k * 4 + 1] = kosten && kosten[k] <= weit && welt.weg[k] === 2 ? 255 : kosten && kosten[k] < 1e9 && welt.weg[k] === 2 ? 110 : 0; felder[k * 4 + 3] = 255; } felderTex.needsUpdate = true;
}

// ---- Lager: Kanone, Schanzkörbe, Zelt, Fahne ---------------------------------------------------
export const rohr = new T.Group(), lafette = new T.Group(), geist = new T.Group(); const fuss = { x: 0, z: 0 };
const teil = (g, r, p, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(g, ding(r, p)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
function baueRohr() {
  const g = new T.Group(), q = [[0, -2.9], [0.5, -2.8], [0.55, -2.4], [0.3, -2.2], [1.15, -1.9], [1.22, -1.2], [1.12, -1.1], [1.02, 1.2], [0.94, 1.3], [0.82, 4.2], [1.02, 4.5], [1.05, 4.9], [0.6, 5], [0.55, 4]].map(([a, b]) => new T.Vector2(a, b));
  g.add(teil(new T.LatheGeometry(q, 14), R.eisen, 0.05, 0, 0, 0, -PI / 2)); for (const [z, r] of [[1.5, 1.2], [-1.3, 1.12], [-3.4, 0.95], [-4.6, 1.08]]) g.add(teil(new T.TorusGeometry(r, 0.13, 6, 14), R.bronze, 0.12, 0, 0, z)); g.add(teil(new T.CylinderGeometry(0.4, 0.4, 3.4, 8), R.eisen, 0, 0, 0, 0, 0, 0, PI / 2)); return g;
}
function baueLafette() {
  const g = new T.Group(); for (const s of [-1, 1]) { g.add(teil(new T.BoxGeometry(0.5, 1.4, 6), R.holz, 0.05, s * 1.35, 1.35, 1.2, -0.12)); const rad = new T.Group(); rad.position.set(s * 2.05, 1.7, 0); rad.add(teil(new T.TorusGeometry(1.5, 0.24, 6, 16), R.holz, 0.1, 0, 0, 0, 0, PI / 2)); for (let i = 0; i < 4; i++) rad.add(teil(new T.BoxGeometry(0.2, 3, 0.24), R.holz, 0.02, 0, 0, 0, i * PI / 4)); rad.add(teil(new T.CylinderGeometry(0.4, 0.4, 0.7, 8), R.bronze, 0.1, 0, 0, 0, 0, 0, PI / 2)); g.add(rad); } return g;
}
function baueLager() {
  rohr.add(baueRohr()); rohr.position.y = W.ACHSE; lafette.add(baueLafette(), rohr); lager.add(lafette);
  geist.add(baueLafette()); const r = baueRohr(); r.position.y = W.ACHSE; r.rotation.x = 0.4; geist.add(r); geist.scale.setScalar(2.6); geist.visible = false; geist.userData.ohneSchatten = true; szene.add(geist);
}
const deko = new T.Group();
export function setzeLager(s, yaw) {       // Zelt und Körbe hinter der Kanone, Blick zur Burg bleibt frei
  lager.position.set(s.x, s.y, s.z); U.lagerort.value.set(s.x, s.y, s.z); lager.remove(deko); deko.clear(); const f = sin(yaw), c = -cos(yaw), rx = -c, rz = f, ort = (v, r) => { const x = f * v + rx * r, z = c * v + rz * r; return [x, W.boden(welt, s.x + x, s.z + z) - s.y, z]; };
  for (const [v, r] of [[4, -5], [4.5, -7.4], [4, 5], [4.5, 7.4]]) { const [x, y, z] = ort(v, r); deko.add(teil(new T.CylinderGeometry(1.15, 1, 2.4, 8), R.holz, 0.02, x, y + 1.1, z), teil(new T.CylinderGeometry(0.95, 0.95, 0.4, 8), R.fels, 0.05, x, y + 2.3, z)); }
  for (const [v, r] of [[-1.5, 4.4], [-2.6, 5.2], [-1, 5.6]]) { const [x, y, z] = ort(v, r); deko.add(teil(new T.CylinderGeometry(0.7, 0.7, 1.7, 8), R.holz, 0.08, x, y + 0.8, z)); }
  for (const [v, r] of [[-1.5, -4], [-1.5, -5], [-0.6, -4.5]]) { const [x, y, z] = ort(v, r); deko.add(teil(new T.TorusGeometry(0.3, 0.3, 5, 8), R.eisen, 0.05, x, y + 0.4, z)); }
  { const [x, y, z] = ort(-10, -8); deko.add(teil(new T.ConeGeometry(4.2, 5.4, 6), R.robe, 0.08, x, y + 2.6, z)); } { const [x, y, z] = ort(9, -10); fuss.x = x; fuss.z = z; deko.add(teil(new T.CylinderGeometry(0.13, 0.16, 10.6 - y, 5), R.holz, 0.1, x, (10.6 + y) / 2, z)); }
  lager.add(deko); setzeFahnen(); schattenAlt = true;
}

// ---- Fallende Türme, Trümmer, Rauch ---------------------------------------------------------------
const koerper = new Map(), achse = new T.Vector3();
export function neuerKoerper(k) {
  const s = new Set(), key = (x, y, z) => (y + 200) * 1048576 + (z + 400) * 1024 + x + 400; for (const v of k.vox) s.add(key(v[0], v[1], v[2])); const da = (x, y, z) => (s.has(key(x, y, z)) ? 1 : 0), P = [], D = []; for (const v of k.vox) flaechen(P, D, v[0], v[1], v[2], v[3], da, v[4]);
  const g = netz(P, D); g.translate(-k.px, -k.py, -k.pz); const m = new T.Mesh(g, steinMat); m.frustumCulled = false; stuecke.add(m); koerper.set(k.id, { m, k, o: [k.px, k.py, k.pz] }); lageKoerper();
}
export function wegKoerper(k) { const q = koerper.get(k.id); if (q) { stuecke.remove(q.m); q.m.geometry.dispose(); koerper.delete(k.id); } }
function lageKoerper() { for (const { m, k, o } of koerper.values()) { m.position.set(...W.lage(k, ...o)); m.quaternion.setFromAxisAngle(achse.set(k.dz, 0, -k.dx), k.th); } }
const TRN = 1500, RAN = 420, tr = [], ra = [], wuerfel = new T.BoxGeometry(1, 1, 1); wuerfel.setAttribute('rampe', new T.InstancedBufferAttribute(new Float32Array(TRN * 2), 2));
const truemmer = new T.InstancedMesh(wuerfel, ding(), TRN); truemmer.frustumCulled = false; truemmer.count = 0; truemmer.userData.ohneSchatten = true;
const scheibe = new T.PlaneGeometry(2, 2); scheibe.setAttribute('q', new T.InstancedBufferAttribute(new Float32Array(RAN * 4), 4)); const rauch = new T.InstancedMesh(scheibe, rauchMat, RAN); rauch.frustumCulled = false; rauch.count = 0; rauch.userData.ohneSchatten = true;
const zuf = (a, b) => a + Math.random() * (b - a);
export function stueck(x, y, z, vx, vy, vz, k, g = 1, leben = 5) { if (tr.length >= TRN) tr.splice(floor(Math.random() * 300), 1); tr.push({ x, y, z, vx, vy, vz, r: RAMPE[k] ?? k, p: k === M.licht || k === M.herz ? 0.8 : zuf(-0.05, 0.12), g, l: zuf(0.5, 1) * leben, a: zuf(0, 6), w: zuf(-7, 7), ax: zuf(-1, 1), az: zuf(-1, 1) }); }
export function qualm(x, y, z, r, leben, ton = 0.5, ramp = R.nebel, vx = 0, vy = 2, vz = 0, wachs = 1.2) { if (ra.length >= RAN) ra.shift(); ra.push({ x, y, z, r, l: leben, L: leben, ton, ramp, vx, vy, vz, wachs }); }
const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
export function teilchen(dt) {
  for (let i = tr.length - 1; i >= 0; i--) { const p = tr[i]; p.l -= dt; p.vy -= 26 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.w * dt; const g = W.boden(welt, p.x, p.z) + p.g * 0.4; if (p.y < g) { p.y = g; if (p.vy < -6) { p.vy *= -0.28; p.vx *= 0.55; p.vz *= 0.55; p.w *= 0.5; } else { p.vx = p.vz = p.vy = p.w = 0; } } if (p.l < 0) { tr[i] = tr.at(-1); tr.pop(); } }
  const a = wuerfel.attributes.rampe; tr.forEach((p, i) => { _q.setFromAxisAngle(_p.set(p.ax, 0.5, p.az).normalize(), p.a); _m.compose(_p.set(p.x, p.y, p.z), _q, _s.setScalar(p.g * min(1, p.l * 2.5))); truemmer.setMatrixAt(i, _m); a.setXY(i, p.r, p.p); }); truemmer.count = tr.length; truemmer.instanceMatrix.needsUpdate = a.needsUpdate = true;
  for (let i = ra.length - 1; i >= 0; i--) { const p = ra[i], w = W.windBei(welt, p.y); p.l -= dt; p.x += (p.vx + w.x * 9) * dt; p.y += p.vy * dt; p.z += (p.vz + w.z * 9) * dt; p.vx *= 1 - dt * 1.6; p.vz *= 1 - dt * 1.6; p.vy *= 1 - dt * 0.9; if (p.l < 0) ra.splice(i, 1); }
  const q = scheibe.attributes.q; ra.forEach((p, i) => { const t = 1 - p.l / p.L; _m.makeTranslation(p.x, p.y, p.z); rauch.setMatrixAt(i, _m); q.setXYZW(i, p.r * (0.5 + p.wachs * Math.sqrt(t)), min(1, (1 - t) * 1.6), p.ton * (1 - t * 0.35), p.ramp); }); rauch.count = ra.length; rauch.instanceMatrix.needsUpdate = q.needsUpdate = true;
}
// Herzen: schweben pochend in ihrer Kammer. Zu sehen sind sie erst, wenn die Mauer offen ist.
const herzNetze = [];
function baueHerz() { const g = new T.Group(), u = 0.44, bau = (r, h, s, d) => { const m = new T.Mesh(new T.BoxGeometry(s * u, u, d), ding(R.herz, 0.5)); m.material.uniforms.fest.value.y = h; m.position.set(r[0] * u, r[1] * u, 0); g.add(m); };
  for (const [x, y, n, h] of [[-1.5, 2, 2, 0.95], [1.5, 2, 2, 0.7], [0, 1, 7, 0.78], [0, 0, 7, 0.7], [0, -1, 5, 0.6], [0, -2, 3, 0.5], [0, -3, 1, 0.4]]) bau([x, y], h, n, 1.1); bau([-2, 1], 1, 1, 1.24); g.userData.ohneSchatten = true; return g; }
export function setzeHerzen(zeit) {
  while (herzNetze.length < 3) { const g = baueHerz(); szene.add(g); herzNetze.push(g); }
  const L = steinMat.uniforms.herzen.value; herzNetze.forEach((g, i) => {
    const h = welt.herzen[i], k = h?.k && welt.koerper.find(k => k.id === h.k), an = h && h.hp > 0 && (!h.k || k); g.visible = !!an; L[i].w = 0; if (!an) return; const [x, y, z] = k ? W.lage(k, h.x, h.y, h.z) : [h.x, h.y, h.z], p = 1 + 0.14 * Math.max(0, sin(zeit * 5.2)) ** 3;
    g.position.set(x, y + sin(zeit * 1.7 + i) * 0.25, z); g.rotation.y = Math.atan2(kamera.position.x - x, kamera.position.z - z) + sin(zeit * 0.9 + i) * 0.4; g.scale.setScalar(p * (0.8 + 0.07 * h.hp)); if (h.entdeckt) L[i].set(x, y, z, p);
  });
}
export const kugel = new T.Group(); const formen = {};
export function kugelAn() {
  if (kugel.parent) return; szene.add(kugel); kugel.visible = false; const rund = (r, n = 10) => new T.LatheGeometry(Array.from({ length: 7 }, (_, i) => new T.Vector2(sin(i / 6 * PI) * r, -cos(i / 6 * PI) * r)), n), form = (n, ...m) => { const g = formen[n] = new T.Group(); g.add(...m); g.visible = false; kugel.add(g); };
  form('kugel', teil(rund(0.8), R.eisen, 0.12)); form('bombe', teil(rund(1.35), R.eisen, 0.04), teil(new T.CylinderGeometry(0.3, 0.3, 0.9, 6), R.licht, 0.8, 0, 1.4, 0)); form('ranke', teil(rund(0.9, 6), R.ranke, 0.1), teil(new T.TorusGeometry(0.95, 0.16, 5, 9), R.ranke, 0.3, 0, 0, 0, 0.5));
  form('kette', teil(rund(0.75), R.eisen, 0.15, -2, 0, 0), teil(rund(0.75), R.eisen, 0.15, 2, 0, 0), teil(new T.BoxGeometry(4, 0.22, 0.22), R.bronze, 0.2)); form('bohrer', teil(new T.ConeGeometry(0.9, 3, 7), R.bronze, 0.15, 0, 0, -1, -PI / 2), teil(new T.CylinderGeometry(0.9, 0.9, 1.2, 7), R.eisen, 0.1, 0, 0, 1.1, PI / 2)); form('lanze', teil(new T.ConeGeometry(0.5, 16, 5), R.licht, 0.9, 0, 0, 0, -PI / 2));
  const fl = s => { const g = new T.Group(); g.add(teil(new T.BoxGeometry(3, 0.16, 1.5), R.robe, 0.15, s * 1.6, 0, 0)); g.name = s < 0 ? 'l' : 'r'; return g; }; form('kraehe', teil(rund(0.8, 6), R.nebel, 0.5), teil(new T.ConeGeometry(0.4, 1.4, 5), R.bronze, 0.2, 0, 0, -1.2, -PI / 2), fl(-1), fl(1));
}
export function setzeKugel(b, zeit) {      // Form und Flugrichtung des Geschosses
  for (const n in formen) formen[n].visible = n === b.art; kugel.position.set(b.x, b.y, b.z); kugel.rotation.set(0, 0, 0); kugel.rotation.order = 'YXZ'; kugel.rotation.y = Math.atan2(-b.vx, -b.vz); kugel.rotation.x = Math.atan2(b.vy, hypot(b.vx, b.vz)); if (b.art === 'kette') kugel.rotation.z = zeit * 9; if (b.art === 'bohrer') kugel.rotation.z = zeit * 25;
  if (b.art === 'kraehe') for (const f of formen.kraehe.children) if (f.name) f.rotation.z = sin(zeit * 13) * 0.7 * (f.name === 'l' ? -1 : 1);
}

// ---- Zeichnen ----------------------------------------------------------------------------------------
const _v = new T.Vector3(); let schattenT = 0;
export const auf2D = (x, y, z) => { _v.set(x, y, z).project(kamera); return { x: (_v.x * 0.5 + 0.5) * BW, y: (0.5 - _v.y * 0.5) * BH, vorn: _v.z < 1 }; };
export const strahl = (nx, ny) => { _v.set(nx, ny, 0.5).unproject(kamera).sub(kamera.position).normalize(); return [_v.x, _v.y, _v.z]; };
export function setze({ zeit, karte, blitz = 0, hell = 0 }) { U.zeit.value = zeit; U.karte.value = karte; U.blitz.value = blitz; schirmU.schuss.value = hell; }
export function zeichne(dt) {
  lageKoerper(); schattenT -= dt;
  if (schattenAlt || (koerper.size && schattenT < 0)) {
    schattenAlt = false; schattenT = 0.05; const l = U.licht.value; lichtKam.position.set(l.x * 300, 40 + l.y * 300, l.z * 300); lichtKam.lookAt(0, 40, 0); lichtKam.updateMatrixWorld(); lichtKam.updateProjectionMatrix(); U.zuLicht.value.multiplyMatrices(lichtKam.projectionMatrix, lichtKam.matrixWorldInverse);
    const aus = szene.children.concat(boeden.children).filter(o => o.userData.ohneSchatten && o.visible); aus.forEach(o => { o.visible = false; }); U.schatten.value = null; szene.overrideMaterial = schattenMat; ren.setRenderTarget(schattenZiel); ren.clear(); ren.render(szene, lichtKam); szene.overrideMaterial = null; U.schatten.value = schattenZiel.depthTexture; aus.forEach(o => { o.visible = true; });
  }
  kamera.updateMatrixWorld(); schirmU.auge.value.copy(kamera.position); kamera.getWorldDirection(schirmU.blick.value); schirmU.zurueck.value.multiplyMatrices(kamera.matrixWorld, kamera.projectionMatrixInverse); schirmU.nah.value = kamera.near; schirmU.fern.value = kamera.far;
  ren.setRenderTarget(ziel); ren.clear(); ren.render(szene, kamera); dreiecke = ren.info.render.triangles; ren.setRenderTarget(null); ren.render(schirmSz, schirmKam);
}
export const info = () => ({ dreiecke, bloecke: bloecke.size, teile: tr.length, rauch: ra.length });
