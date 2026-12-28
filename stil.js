// Stil: vier Stimmungen mit streng begrenzten Farbrampen (dunkel → hell) und das Werkzeug dafür.
// Alles wird als Helligkeitswert gezeichnet und erst zum Schluss mit Filmkorn auf die Rampe gerastert.

export const MOODS = [
  { id: 'glut', name: 'Blutabend',
    sky: ['#120709', '#2a0e12', '#4b161a', '#7d2020', '#b22e25', '#dc4a2b', '#ef7038', '#f69a54', '#f9cd8c'],
    stein: ['#040606', '#091110', '#10211c', '#1b3c2d', '#2f6a42', '#5aa75c', '#a6e08c'],
    akzent: ['#060407', '#110b14', '#211726', '#38273c', '#5b4058', '#8d6673', '#cf9f92'],
    fels: ['#040606', '#081010', '#0e1d1a', '#17342a', '#28573b', '#488650', '#86c274'],
    nebel: ['#3a2430', '#6d4a52', '#b08a74', '#ecd7a2'], licht: ['#7d2a14', '#f08a2e', '#ffe08a'], herz: ['#5f1fae', '#b062ff', '#f0dcff'], ui: '#ef7038' },
  { id: 'mond', name: 'Türkisnacht',
    sky: ['#05131a', '#08232b', '#0b3942', '#0f525b', '#187076', '#3a918f', '#77b3a4', '#b5cdb1', '#eae7c6'],
    stein: ['#0a161a', '#15292e', '#2a474b', '#4e706e', '#879f93', '#c1cbb4', '#f3efd6'],
    akzent: ['#1b0d0b', '#3a1810', '#6c2a15', '#a4431b', '#d66328', '#f08c47', '#fcca8e'],
    fels: ['#03090b', '#071518', '#0e272a', '#1b4040', '#335f58', '#618b74', '#a8b88d'],
    nebel: ['#0f3f47', '#2f7577', '#7bab9f', '#d3dfc3'], licht: ['#6c2a15', '#e8792f', '#ffd98c'], herz: ['#7a1230', '#ff4a6a', '#ffd3cc'], ui: '#f08c47' },
  { id: 'nebula', name: 'Sternennebel',
    sky: ['#05040a', '#0c0914', '#180e27', '#321440', '#5e1a5a', '#98266f', '#cb3f78', '#e8738a', '#f6bba2'],
    stein: ['#060405', '#130e0d', '#261e1b', '#42342d', '#6a5645', '#9a8065', '#d6bc92'],
    akzent: ['#05060e', '#0e1323', '#1a2440', '#2d3e68', '#4d6698', '#839cc2', '#c8dae4'],
    fels: ['#040306', '#0c090f', '#19131a', '#2e2529', '#4e3f3b', '#7a6450', '#b49b75'],
    nebel: ['#161a3a', '#2c3767', '#54679c', '#9db1c8'], licht: ['#1c4a86', '#4fa8e0', '#d6f6ff'], herz: ['#8a4a08', '#ffae2b', '#fff0b8'], ui: '#e8738a' },
  { id: 'sturm', name: 'Gewitter',
    sky: ['#09070d', '#140e19', '#241a29', '#3a2a3f', '#57435c', '#7b6481', '#a38da8', '#c9bacb', '#f0e8ea'],
    stein: ['#070506', '#151010', '#29201d', '#45372a', '#6a5638', '#98814f', '#d3bd80'],
    akzent: ['#07080e', '#131622', '#252b3a', '#404a62', '#667289', '#98a4b2', '#dbe0dd'],
    fels: ['#050507', '#0f1015', '#1c1e28', '#323846', '#545c6e', '#858ea0', '#cdd4d9'],
    nebel: ['#241c2e', '#45384f', '#786884', '#b4a5b8'], licht: ['#7a4a16', '#e8b040', '#fff2b0'], herz: ['#0d6a5a', '#39e0b0', '#dcfff0'], ui: '#e8b040' },
];
export const FEST = {                     // in jeder Stimmung gleich
  eisen: ['#06080a', '#11171b', '#212c32', '#3a4b52', '#61777c', '#97adac', '#dbe6df'],
  holz: ['#080405', '#170c0b', '#2c1712', '#4a281b', '#6d3f27', '#956038', '#c28d57'],
  robe: ['#100405', '#260709', '#470c0f', '#761717', '#a82a20', '#d2503a', '#f0906a'],
  bronze: ['#0b0705', '#241409', '#4a2c12', '#7d4f1f', '#b07c35', '#dcb163', '#fbe6a8'],
  ranke: ['#050c07', '#0d2113', '#1c4220', '#34702e', '#62a544', '#a4d86a', '#e4f7a4'],
  arkan: ['#06101a', '#0d2a3c', '#17566c', '#2f94a4', '#7bd6d2', '#e4fff4'],
  reich: ['#e8792f', '#5fb4e8', '#9fb0b4', '#7cc455', '#e6dcc0', '#dcb163'],   // Pulver, Arkan, Stein, Wildwuchs, Gebein, Uhrwerk
  nacht: '#040406', knochen: '#e6dcc0',
};

export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const pack = h => { const [r, g, b] = hex(h); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };
export const hash = (x, y, k = 0) => { let n = (x * 374761393 + y * 668265263 + k * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// Kachelbares Wolkenrauschen, 256 × 256, Werte 0…1
const N = 256, field = new Float32Array(N * N);
{
  let amp = 1; const smooth = t => t * t * (3 - 2 * t);
  for (const cells of [4, 8, 16, 32, 64]) {
    const s = N / cells;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y);
      const h = (a, b) => hash(a % cells, b % cells, cells);
      field[y * N + x] += amp * ((h(X, Y) * (1 - u) + h(X + 1, Y) * u) * (1 - v) + (h(X, Y + 1) * (1 - u) + h(X + 1, Y + 1) * u) * v);
    }
    amp *= 0.52;
  }
  let lo = 9, hi = -9; for (const v of field) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < field.length; i++) field[i] = (field[i] - lo) / (hi - lo);
}
export const noise = (x, y) => field[((y | 0) & 255) * N + ((x | 0) & 255)];

// Filmkorn: Zufall ohne grobe Klumpen, −0,5…0,5
const GR = 128, grainTile = new Float32Array(GR * GR);
{
  const raw = Array.from({ length: GR * GR }, (_, i) => hash(i % GR, Math.floor(i / GR), 77));
  const hp = raw.map((v, i) => {
    const x = i % GR, y = Math.floor(i / GR); let s = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s += raw[((y + b + GR) % GR) * GR + (x + a + GR) % GR];
    return v - s / 4;
  });
  hp.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).forEach(([, i], rank) => { grainTile[i] = rank / (GR * GR) - 0.5; });
}
export const grain = (x, y) => grainTile[(y & 127) * GR + (x & 127)];

// Zeichenplatte: je Pixel Rampe + Helligkeit
export class Plate {
  constructor(w, h) { this.w = w; this.h = h; this.tone = new Float32Array(w * h); this.ramp = new Int8Array(w * h).fill(-1); this.x0 = 0; this.x1 = w; }
  wipe(x0, x1) { this.x0 = Math.max(0, x0); this.x1 = Math.min(this.w, x1); for (let y = 0; y < this.h; y++) this.ramp.fill(-1, y * this.w + this.x0, y * this.w + this.x1); }   // Streifen neu zeichnen
  put(x, y, ramp, tone) { if (x < this.x0 || y < 0 || x >= this.x1 || y >= this.h) return; const i = y * this.w + x; this.ramp[i] = ramp; this.tone[i] = tone; }
  add(x, y, d) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.tone[y * this.w + x] += d; }
  clear(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.ramp[y * this.w + x] = -1; }
  rect(x, y, w, h, ramp, tone) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(Math.round(x) + i, Math.round(y) + j, ramp, tone); }
  // Laubballen oder Kugel, von links oben beleuchtet
  ball(cx, cy, r, ramp, dark, light, rough = 0) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.sqrt(x * x + y * y) / r + (rough ? (hash(cx + x, cy + y, 3) - 0.5) * rough : 0);
      if (d > 1) continue;
      this.put(Math.round(cx + x), Math.round(cy + y), ramp, dark + (light - dark) * Math.max(0, Math.min(1, 0.45 - (x * 0.55 + y * 0.75) / r)));
    }
  }
  bake(ramps, canvas) {                   // nur der Streifen x0…x1 wird übertragen
    const c = canvas || document.createElement('canvas'); if (c.width !== this.w || c.height !== this.h) { c.width = this.w; c.height = this.h; }
    const w = this.x1 - this.x0; if (w <= 0) return c;
    const ctx = c.getContext('2d'), img = ctx.createImageData(w, this.h), out = new Uint32Array(img.data.buffer), R = ramps.map(r => r.map(pack));
    for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) {
      const i = y * this.w + x + this.x0, r = this.ramp[i]; if (r < 0) continue;
      const k = R[r], v = Math.floor(this.tone[i] + 0.5 + grain(x + this.x0, y) * 0.95);
      out[y * w + x] = k[v < 0 ? 0 : v >= k.length ? k.length - 1 : v];
    }
    ctx.putImageData(img, this.x0, 0);
    return c;
  }
}
// 8 × 8-Zeichen aus 16 Hexziffern
export function glyph(ctx, code, x, y, q, c) {
  ctx.fillStyle = c;
  for (let j = 0; j < 8; j++) { const b = parseInt(code.substr(j * 2, 2), 16); for (let i = 0; i < 8; i++) if (b >> (7 - i) & 1) ctx.fillRect(x + i * q, y + j * q, q, q); }
}
