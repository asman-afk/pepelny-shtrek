/* Пепельный штрек · generated from js/ by node build.mjs */
(function () {
"use strict";
const modules = Object.create(null);
modules["world-legacy"] = (() => {
// One logical pixel per cell. Rendering uses lazily rebuilt 48-cell chunks;
// the material update is separate from rendering and only visits the active view.

const TILE = 1;
const MAT = Object.freeze({
  AIR: 0, DIRT: 1, ROCK: 2, BEDROCK: 3, SAND: 4, WATER: 5, LAVA: 6,
  FIRE: 7, STEAM: 8, COPPER: 9, SILVER: 10, EMBER: 11, RELIC: 12,
  OBSIDIAN: 13, TIMBER: 14, COAL: 15, BASALT: 16, ASH: 17,
});

const {
  AIR, DIRT, ROCK, BEDROCK, SAND, WATER, LAVA, FIRE, STEAM, COPPER,
  SILVER, EMBER, RELIC, OBSIDIAN, TIMBER, COAL, BASALT, ASH,
} = MAT;

const HARDNESS = Object.freeze([
  Infinity, 1, 1, Infinity, 1, Infinity, Infinity, Infinity, Infinity,
  1, 2, 3, 3, 2, 1, 1, 2, 1,
]);
const MATERIAL_NAME = Object.freeze([
  'Воздух', 'Грунт', 'Сланец', 'Коренная порода', 'Песок', 'Вода', 'Лава',
  'Огонь', 'Пар', 'Медь', 'Серебро', 'Жар-руда', 'Реликт', 'Обсидиан',
  'Дерево', 'Уголь', 'Базальт', 'Пепел',
]);

const RESOURCE = { [COPPER]: 'copper', [SILVER]: 'silver', [EMBER]: 'ember', [RELIC]: 'relic' };
const SOLID = new Uint8Array([0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
const MOBILE = new Uint8Array([0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1]);
const OPEN = new Uint8Array([1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const FUEL = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0]);

const CHUNK = 48;
const MAX_SAVED_EDITS = 32768;
const LIFE = { [FIRE]: 29, [STEAM]: 109 };
const PALETTE = [
  ['00000000'],                                                    // AIR
  ['483940','554047','5b4447','654b49','5b4748','79574c','87634f','976e51'],
  ['30303c','36343d','3b3a45','403d46','42404a','494551','54515d','635866'],
  ['171922','1c1e27','20212b','252632','272737','2d2d38','303042','373749'],
  ['8b6149','9a684c','a36e4d','a57451','b17d57','bd865c','c58a61','d29b6c'],
  ['124461de','18546fe7','1b647ef0','20718df0','1e7997ec','2d88a2ed','46a9c4ec','7cded2f0'],
  ['aa253b','b72d3d','c83a40','de4b40','eb5a40','f47148','ff9c55','ffcf70'],
  ['fc7038a0','ff7633bb','ff8940c9','ff9e3cde','ffb546e6','ffd15af2','ffe273f7','fff6c1ff'],
  ['8099aa4a','7f9ab757','87aac66c','a4bbc879','b7c2c282','bbd0d291','cad8dba5','cfe0e1bd'],
  ['6d4246','8d5146','aa5c47','c06d4d','ce7951','dd9060','efaf72','ffd290'],
  ['51616d','5d707f','6e8596','859eac','9bb3c1','b2cad5','ccdce1','edf2e8'],
  ['722a44','8a3247','a0394f','bd424e','d24f4d','ee6151','fc8459','ffc171'],
  ['97c3a9','bed591','e6ecac','fff8cd','ffd591','a2e2c2','dfffe4','ffffed'],
  ['382c43','41324c','483654','53415f','65506a','786486','9c81ae','bca2c7'],
  ['4b323b','67423e','794d46','8a5446','9a654f','a97052','c3865d','d59f6c'],
  ['211e29','28242e','2b262e','2c2733','302a35','37303b','413947','4b4352'],
  ['2f2533','352a36','3b2d3c','3f3242','443343','4d394a','564353','685168'],
  ['504551','655461','6a5865','78616e','816975','8a737a','9e8490','b5959e'],
];
const RGBA = PALETTE.map(colors => colors.map(hex => {
  const n = Number.parseInt(hex + (hex.length === 6 ? 'ff' : ''), 16) >>> 0;
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
}));
const CSS = RGBA.map(colors => colors.map(([r, g, b, a]) => 'rgba(' + r + ',' + g + ',' + b + ',' + a / 255 + ')'));

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const finite = (n, fallback) => Number.isFinite(n) ? n : fallback;
const dimension = (n, fallback) => clamp(Math.floor(finite(n, fallback)), 64, 1536);
function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
function seedBits(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return mix(seed | 0);
  let n = 2166136261;
  for (const char of String(seed ?? 'ash-shaft')) n = Math.imul(n ^ char.codePointAt(0), 16777619);
  return mix(n);
}
function newChunkCanvas() {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(CHUNK, CHUNK);
  if (typeof document !== 'undefined' && document.createElement) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = CHUNK;
    return canvas;
  }
  return null;
}

class World {
  constructor(seed, options = {}) {
    this.seed = seed ?? 'ash-shaft';
    this.width = dimension(options.width, 768);
    this.height = dimension(options.height, 560);
    this.level = clamp(Math.floor(finite(options.level, 0)), 0, 999);
    this.surfaceY = Math.min(52, Math.max(20, Math.floor(this.height * 0.22)));
    this._seed = seedBits(this.seed);
    this._rng = this._seed;
    const count = this.width * this.height;
    this._cells = new Uint8Array(count);
    this._style = new Uint8Array(count);
    this._life = new Uint8Array(count);
    this._seen = new Uint32Array(count);
    this._activeRows = new Uint16Array(this.height);
    this._floor = new Int16Array(this.width).fill(-1);
    this._chunkW = Math.ceil(this.width / CHUNK);
    this._chunks = Array(this._chunkW * Math.ceil(this.height / CHUNK));
    this._dirty = new Uint8Array(this._chunks.length).fill(1);
    this._tick = 0;
    this._mined = new Set();
    this.rooms = [];

    this.spawn = {
      x: Math.max(6, Math.round(28 * Math.min(1, this.width / 768))),
      y: this.surfaceY - 12,
    };
    this.shop = { x: Math.max(this.spawn.x + 18, Math.round(53 * Math.min(1, this.width / 768))), y: this.surfaceY - 6 };
    this._generate();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const i = y * this.width + x;
        const m = this._cells[i];
        if (MOBILE[m]) {
          this._activeRows[y]++;
          if (LIFE[m]) this._life[i] = LIFE[m];
        }
      }
    }
  }

  _next() {
    this._rng = (this._rng + 0x9e3779b9) >>> 0;
    return mix(this._rng) / 4294967296;
  }
  _int(a, b) { return a + Math.floor(this._next() * (b - a + 1)); }
  _in(x, y) { return x >= 0 && y >= 0 && x < this.width && y < this.height; }
  _interior(x, y) { return x >= 3 && x < this.width - 3 && y >= 0 && y < this.height - 4; }

  get(x, y) {
    x = Math.floor(x); y = Math.floor(y);
    return this._in(x, y) ? this._cells[y * this.width + x] : BEDROCK;
  }
  isSolid(x, y) { return !!SOLID[this.get(x, y)]; }

  // For gameplay effects and test chambers; never change the outer shell.
  set(x, y, material) {
    x = Math.floor(x); y = Math.floor(y);
    if (!this._interior(x, y) || !Number.isInteger(material) || material < 0 || material > ASH) return false;
    this._replace(y * this.width + x, material);
    return true;
  }

  mine(x, y, power = 1) {
    x = Math.floor(x); y = Math.floor(y);
    if (!this._interior(x, y)) return null;
    const i = y * this.width + x;
    const material = this._cells[i];
    const hardness = HARDNESS[material];
    if (!Number.isFinite(hardness) || !(power >= hardness)) return null;
    this._replace(i, AIR);
    if (this._mined.size < MAX_SAVED_EDITS) this._mined.add(i);
    return RESOURCE[material] ? { material, resource: RESOURCE[material] } : { material };
  }

  serializeMined() { return Array.from(this._mined).sort((a, b) => a - b); }
  restoreMined(edits) {
    if (!Array.isArray(edits)) return 0;
    let n = 0;
    for (let k = 0; k < Math.min(edits.length, MAX_SAVED_EDITS * 2) && this._mined.size < MAX_SAVED_EDITS; k++) {
      const i = edits[k];
      if (!Number.isSafeInteger(i) || i < 0 || i >= this._cells.length || this._mined.has(i)) continue;
      const y = Math.floor(i / this.width);
      const m = this._cells[i];
      if (!this._interior(i % this.width, y) || (m !== AIR && !Number.isFinite(HARDNESS[m]))) continue;
      this._replace(i, AIR);
      this._mined.add(i);
      n++;
    }
    return n;
  }

  _base(x, y, m) {
    if (this._interior(x, y)) this._cells[y * this.width + x] = m;
  }

  _ellipse(cx, cy, rx, ry, callback) {
    for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(this.height - 5, Math.ceil(cy + ry)); y++) {
      const yy = ((y - cy) / ry) ** 2;
      for (let x = Math.max(3, Math.floor(cx - rx)); x <= Math.min(this.width - 4, Math.ceil(cx + rx)); x++) {
        const d = ((x - cx) / rx) ** 2 + yy;
        if (d <= 1) callback(x, y, d);
      }
    }
  }

  _grotto(cx, cy, rx, ry) {
    this._ellipse(cx, cy, rx, ry, (x, y, d) => {
      const jagged = (mix(this._seed ^ (x * 123093) ^ (y * 719)) & 255) / 2600;
      if (d < 0.94 + jagged) this._base(x, y, AIR);
    });
  }

  _vein(cx, cy, rx, ry, material, density = 0.9) {
    this._ellipse(cx, cy, rx, ry, (x, y, d) => {
      const i = y * this.width + x;
      const m = this._cells[i];
      const coin = this._next();
      if ((m === DIRT || m === ROCK || m === COAL || m === BASALT || m === OBSIDIAN) && coin < density - d * 0.21) this._base(x, y, material);
    });
  }

  _reservoir(cx, cy, rx, ry, liquid, casing = ROCK) {
    if (cx - rx < 4 || cx + rx >= this.width - 4 || cy - ry <= this.surfaceY + 4 || cy + ry >= this.height - 5) return false;
    // Don't let a small custom-sized world squeeze a tank into the runway.
    for (let x = cx - rx; x <= cx + rx; x++) {
      const floor = this._floor[x];
      if (floor < 0) continue;
      const room = this.rooms.find(r => x >= r.x && x < r.x + r.w);
      if (cy - ry <= floor + 3 && cy + ry >= floor - Math.max(25, room ? room.h + 1 : 0)) return false;
    }
    const poolline = cy - Math.round(ry * (liquid === LAVA ? 0.12 : 0.27));
    this._ellipse(cx, cy, rx, ry, (x, y, d) => {
      if (d > 0.66) this._base(x, y, casing);
      else this._base(x, y, y >= poolline ? liquid : AIR);
    });
    return true;
  }

  _generate() {
    const w = this.width, h = this.height, sy = this.surfaceY;
    const phase = (this._seed % 1024) * 0.03125;
    const levelHot = Math.min(this.level, 10);
    const terrain = new Int16Array(w);
    const stratumByX = new Int8Array(w);
    const seamByX = new Float32Array(w);
    const xScale = w / 768;
    const dScale = Math.min(1.42, xScale, (h - sy - 12) / 496);
    const compact = w < 384 || h < 254;
    const fullEntry = Math.round(86 * Math.min(1.5, xScale));
    const entry = clamp(Math.max(this.shop.x + 11, fullEntry), 30, w - 26);
    const end = Math.max(entry + 11, Math.round(741 * w / 768));
    const mapX = ref => Math.max(entry, Math.min(w - 6, entry + Math.round((end - entry) * (ref - 86) / 655)));
    const depth = n => sy + Math.max(0, Math.round((n - 52) * dScale));
    for (let x = 0; x < w; x++) {
      const undulation = 4 * Math.sin(x * 0.047 + phase) + 2 * Math.sin(x * 0.12 - phase);
      terrain[x] = x <= entry + 2 ? sy : sy + Math.round(undulation);
      stratumByX[x] = Math.floor(5 * Math.sin(x * 0.036 + phase));
      seamByX[x] = 6 * Math.sin(x * 0.027 - phase);
    }
    for (let y = 0; y < h; y++) {
      const geological = 7 * Math.sin(y * 0.055 + phase);
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const hash = mix(this._seed ^ Math.imul(i + 1, 0x9e3779b9));
        const strata = (y + stratumByX[x] + 23) % 23;
        this._style[i] = hash % 23 < 2 ? 5 + ((hash >>> 7) % 3) : Math.min(6, ((hash >>> 11) & 3) + (strata < 3 ? 2 : 0));
        if (x < 3 || x >= w - 3 || y >= h - 4) { this._cells[i] = BEDROCK; continue; }
        const d = y - terrain[x];
        if (d < 0) continue;
        const band = geological + seamByX[x];
        if (d < 13 + band * 0.4) this._cells[i] = DIRT;
        else if (d > (214 - levelHot * 3) * dScale && (strata < 15 || d > 302 * dScale)) this._cells[i] = BASALT;
        else this._cells[i] = strata < 2 && d > 32 && (hash % 19) < 14 ? COAL : ROCK;
      }
    }

    // Organic off-route chambers, visible in the cutaway or reachable by drilling.
    const grottoCount = compact ? 4 : 19 + Math.min(levelHot, 5);
    for (let i = 0; i < grottoCount; i++) {
      const rx = Math.max(7, Math.round(this._int(12, 31) * Math.min(1.3, xScale)));
      const ry = Math.max(5, Math.round(this._int(7, 18) * Math.min(1.3, Math.max(0.5, dScale))));
      const x = this._int(rx + 9, Math.max(rx + 9, w - rx - 10));
      const minY = Math.min(h - 15, sy + ry + 20);
      const y = this._int(minY, Math.max(minY, h - ry - 12));
      this._grotto(x, y, rx, ry);
    }

    // Preserve a continuous runway: at most one cell of height per column in
    // the default-size routes. The slab beneath it is ordinary mineable rock.
    const specs = compact
      ? [{ id: 'coal-gallery', name: 'Угольная галерея', biome: 'coal', a: 310, b: 580, d: 173, roof: 27 }]
      : [
        { id: 'coal-gallery', name: 'Угольная галерея', biome: 'coal', a: 165, b: 211, d: 106, roof: 34 },
        { id: 'glass-cistern', name: 'Стеклянная цистерна', biome: 'water', a: 312, b: 365, d: 181, roof: 39 },
        { id: 'ember-vault', name: 'Огненный свод', biome: 'lava', a: 462, b: 521, d: 252, roof: 44 },
        { id: 'relic-foundry', name: 'Забытая литейная', biome: 'relic', a: 631, b: 704, d: 331, roof: 47 },
      ];

    const anchors = [[entry, sy]];
    for (const spec of specs) {
      const jitterX = compact ? 0 : Math.round(this._int(-5, 5) * Math.min(1.3, xScale));
      const jitterY = compact ? 0 : Math.round(this._int(-3, 3) * Math.min(1.3, dScale));
      const a = mapX(spec.a) + jitterX;
      const b = mapX(spec.b) + jitterX;
      const previous = anchors[anchors.length - 1];
      const floorY = clamp(depth(spec.d) + jitterY, previous[1], Math.min(h - 15, previous[1] + Math.max(0, a - previous[0] - 3)));
      const tall = clamp(Math.round(spec.roof * Math.min(1.13, Math.max(0.72, dScale))), 22, floorY - 1);
      const middle = Math.floor((a + b) * 0.5);
      const spawnX = clamp(middle + this._int(-3, 3) - 4, a, Math.max(a, b - 9));
      const room = { id: spec.id, name: spec.name, biome: spec.biome, x: a, y: floorY - tall, w: Math.max(1, b - a + 1),
        h: tall, floorY, spawnX, spawnY: floorY - 12 };
      this.rooms.push(room);
      anchors.push([a, floorY], [b, floorY]);
    }
    const last = anchors[anchors.length - 1];
    anchors.push([mapX(741), clamp(depth(354), last[1], Math.min(h - 10, last[1] + Math.max(0, mapX(741) - last[0] - 2)))]);

    for (let j = 0; j + 1 < anchors.length; j++) {
      const [a, f0] = anchors[j];
      const [b, f1] = anchors[j + 1];
      for (let x = a; x <= b; x++) this._floor[x] = Math.round(f0 + (f1 - f0) * ((x - a) / Math.max(1, b - a)));
    }
    // Clean surface apron and the first few cells of the tunnel.
    for (let x = 4; x < entry; x++) {
      for (let dy = 0; dy < 3; dy++) this._base(x, sy + dy, DIRT);
    }
    for (let x = entry, j = 0; x <= anchors[anchors.length - 1][0]; x++) {
      const floor = this._floor[x];
      if (floor < 0) continue;
      while (j < this.rooms.length && x >= this.rooms[j].x + this.rooms[j].w) j++;
      const room = this.rooms[j];
      const bumps = Math.max(0, Math.round(2 * Math.sin(x * 0.37 + phase) + 1.5 * Math.sin(x * 0.11 - phase)));
      let ceiling = floor - 21 - bumps;
      if (room && x >= room.x) {
        const t = (x - room.x) / Math.max(1, room.w - 1);
        const arc = Math.sin(Math.PI * t) ** 0.48;
        ceiling = Math.min(ceiling, Math.round(floor - 21 - (room.h - 21) * arc + (bumps > 0 ? 0 : 1)));
      }
      for (let y = Math.max(0, ceiling); y < floor; y++) this._base(x, y, AIR);
      for (let dy = 0; dy < 4; dy++) {
        // No high hardness material is ever required to traverse any runway.
        this._base(x, floor + dy, floor - sy < 21 ? DIRT : ROCK);
      }
    }

    // Isolated tanks expose their contents in the cutaway. Drilling a wall
    // releases the cells into the actual tunnel; nothing is an effect-only sprite.
    if (!compact) {
      const [coal, cistern, kiln, foundry] = this.rooms;
      const near = (room, offset) => room.x + Math.floor(room.w / 2) + Math.round(offset * Math.min(1.4, xScale));
      this._reservoir(near(coal, 7), coal.floorY + 17, 15, 10, SAND);
      this._reservoir(near(cistern, -3), cistern.y - 16, 17, 10, WATER);
      this._reservoir(near(cistern, 15), cistern.floorY + 16, 16, 10, WATER);
      this._reservoir(near(kiln, 7), kiln.floorY + 22, 22, 13, LAVA, BASALT);
      const ovenX = near(kiln, 4), ovenY = kiln.y - 16;
      if (this._reservoir(ovenX, ovenY, 14, 10, LAVA, BASALT)) {
        // A timber frame on the molten ledge actually burns as the camera
        // approaches. The sealed headroom keeps the first visit survivable.
        for (let x = ovenX - 3; x <= ovenX + 3; x++) this._base(x, ovenY - 2, TIMBER);
        this._base(ovenX + 4, ovenY - 2, FIRE);
      }
      this._reservoir(near(foundry, 7), foundry.floorY + 20, 20, 12, LAVA, OBSIDIAN);
      this._reservoir(near(foundry, -17), foundry.y - 16, 13, 10, ASH, ROCK);

      for (let n = 0; n < 6 + levelHot; n++) {
        const x = this._int(24, w - 26);
        const pad = this._floor[x] >= 0 ? this._floor[x] : sy;
        const y0 = Math.max(pad + 36, depth(206));
        if (y0 >= h - 24) continue;
        const y = this._int(y0, h - 24);
        const fluid = y > depth(265) - levelHot * 3 && this._next() < 0.58 + levelHot * 0.025 ? LAVA : this._next() < 0.56 ? WATER : ASH;
        // Check all columns, so a seeded tank off a ramp cannot block that ramp.
        let clear = true;
        for (let c = x - 14; c <= x + 14; c++) if (this._floor[c] >= 0 && y - 11 <= this._floor[c] + 8) clear = false;
        if (clear) this._reservoir(x, y, this._int(9, 14), this._int(7, 11), fluid, fluid === LAVA ? BASALT : ROCK);
      }

      // Timber braces live high in the arches, above the running clearance.
      for (const room of [coal, cistern, foundry]) {
        const cy = room.floorY - Math.max(24, Math.round(room.h * 0.7));
        const cx = room.x + Math.floor(room.w / 2);
        for (let x = cx - 8; x <= cx + 8; x++) {
          if (this.get(x, cy) === AIR) this._base(x, cy, TIMBER);
        }
        for (const x of [cx - 8, cx + 8]) {
          for (let y = cy + 1; y <= Math.min(cy + 4, room.floorY - 20); y++) {
            if (this.get(x, y) === AIR) this._base(x, y, TIMBER);
          }
        }
      }

      // No room requires digging for its first visible seam. Ore remains a row
      // or two beneath the path, so drilling it is a choice and not a blocker.
      this._vein(near(coal, -8), coal.floorY + 3, 12, 3, COPPER);
      this._vein(near(coal, 12), coal.floorY + 5, 10, 3, COPPER);
      this._vein(near(cistern, -10), cistern.floorY + 3, 12, 3, SILVER);
      this._vein(near(cistern, 13), cistern.floorY + 4, 8, 3, SILVER);
      this._vein(near(kiln, -12), kiln.floorY + 3, 11, 3, EMBER);
      this._vein(near(kiln, 12), kiln.floorY + 6, 8, 3, EMBER);
      this._base(near(foundry, 9), foundry.floorY + 1, RELIC);
      this._vein(near(foundry, -10), foundry.floorY + 4, 10, 4, EMBER);
    }

    const surfaceStreak = Math.min(entry - 6, this.shop.x + Math.round(14 * Math.min(1, xScale)));
    this._vein(surfaceStreak, sy + 2, Math.max(3, Math.min(13, Math.floor((entry - this.shop.x) * 0.43))), 2, COPPER, 0.96);
    if (!compact) {
      for (const ref of [113, 135, 243, 280, 400, 430, 562, 587, 734]) {
        const x = mapX(ref);
        const floor = this._floor[x];
        const material = ref < 250 ? COPPER : ref < 465 ? SILVER : EMBER;
        this._vein(x, floor + this._int(3, 7), this._int(8, 12), this._int(2, 4), material, 0.78);
      }
    }

    const veins = compact ? 22 : 76 + levelHot * 2;
    for (let n = 0; n < veins; n++) {
      const x = this._int(12, w - 13);
      const y0 = Math.min(h - 10, sy + 16);
      const y = this._int(y0, h - 10);
      const roll = this._next();
      const material = y < depth(170) || roll < 0.16 ? COPPER
        : y < depth(252) || roll < 0.48 ? SILVER : EMBER;
      this._vein(x, y, this._int(3, 11), this._int(2, 5), material, 0.62);
    }
    if (!compact) this._base(this._int(100, w - 35), h - 29 - this._int(0, 21), RELIC);
  }

  _replace(i, m, life = LIFE[m] || 0) {
    const was = this._cells[i];
    this._life[i] = life;
    if (was === m) return;
    const w = this.width;
    const y = Math.floor(i / w), x = i % w;
    this._cells[i] = m;
    this._activeRows[y] += MOBILE[m] - MOBILE[was];
    const cx = Math.floor(x / CHUNK), cy = Math.floor(y / CHUNK);
    const c = cy * this._chunkW + cx;
    this._dirty[c] = 1;
    // The renderer shades the cell underneath an exposed edge.
    if (y % CHUNK === CHUNK - 1 && c + this._chunkW < this._dirty.length) this._dirty[c + this._chunkW] = 1;
  }

  _swap(i, j, tick) {
    const a = this._cells[i], b = this._cells[j];
    const ageA = this._life[i], ageB = this._life[j];
    this._replace(i, b, ageB);
    this._replace(j, a, ageA);
    this._seen[i] = this._seen[j] = tick;
  }

  _change(i, m, tick, life = LIFE[m] || 0) {
    this._replace(i, m, life);
    this._seen[i] = tick;
  }

  step(area = {}) {
    const W = this.width, H = this.height;
    const left = finite(area.x, 0), top = finite(area.y, 0);
    const x0 = Math.max(3, Math.floor(left)), y0 = Math.max(0, Math.floor(top));
    const x1 = Math.min(W - 4, Math.ceil(left + finite(area.w, W)) - 1);
    const y1 = Math.min(H - 5, Math.ceil(top + finite(area.h, H)) - 1);
    if (x1 < x0 || y1 < y0) return;
    let tick = (this._tick + 1) >>> 0;
    if (!tick) { this._seen.fill(0); tick = 1; }
    this._tick = tick;
    const cells = this._cells, seen = this._seen;

    for (let y = y1; y >= y0; y--) {
      if (!this._activeRows[y]) continue;
      const flip = ((tick + y) & 1) === 0;
      for (let x = flip ? x0 : x1; flip ? x <= x1 : x >= x0; x += flip ? 1 : -1) {
        const i = y * W + x;
        const m = cells[i];
        if (!MOBILE[m] || seen[i] === tick) continue;
        const coin = mix(this._seed ^ Math.imul(i + 1, 0x846ca68b) ^ Math.imul(tick, 0x7feb352d));
        const sign = coin & 1 ? 1 : -1;
        const sideA = x + sign >= x0 && x + sign <= x1 ? i + sign : -1;
        const sideB = x - sign >= x0 && x - sign <= x1 ? i - sign : -1;
        const below = y < y1 ? i + W : -1;
        const above = y > y0 ? i - W : -1;
        const waterish = m === WATER || m === LAVA;
        if (waterish) {
          const other = m === WATER ? LAVA : WATER;
          let partner = -1;
          if (cells[below] === other) partner = below;
          else if (cells[above] === other) partner = above;
          else if (cells[sideA] === other) partner = sideA;
          else if (cells[sideB] === other) partner = sideB;
          if (partner !== -1) {
            this._change(m === LAVA ? i : partner, OBSIDIAN, tick);
            this._change(m === WATER ? i : partner, STEAM, tick, 115);
            continue;
          }
          if (m === LAVA) {
            const dry = FUEL[cells[above]] ? above : FUEL[cells[sideA]] ? sideA : FUEL[cells[sideB]] ? sideB : FUEL[cells[below]] ? below : -1;
            if (dry !== -1 && ((coin >>> 6) & 7) < 4) this._change(dry, FIRE, tick, 34);
            if ((coin >>> 10) % 3 !== 0) continue;
          }
          if (OPEN[cells[below]]) { this._liquidMove(i, below, m, tick); continue; }
          let target = -1;
          if (below >= 0 && sideA >= 0 && !SOLID[cells[sideA]] && OPEN[cells[below + sign]]) target = below + sign;
          else if (below >= 0 && sideB >= 0 && !SOLID[cells[sideB]] && OPEN[cells[below - sign]]) target = below - sign;
          if (target !== -1) { this._liquidMove(i, target, m, tick); continue; }
          const span = m === WATER ? 4 : 2;
          for (let d = 1; d <= span && x + d * sign >= x0 && x + d * sign <= x1 && OPEN[cells[i + d * sign]]; d++) target = i + d * sign;
          if (target === -1) {
            for (let d = 1; d <= span && x - d * sign >= x0 && x - d * sign <= x1 && OPEN[cells[i - d * sign]]; d++) target = i - d * sign;
          }
          if (target !== -1) this._liquidMove(i, target, m, tick);
          continue;
        }

        if (m === SAND || m === ASH) {
          if (OPEN[cells[below]] || cells[below] === WATER) { this._swap(i, below, tick); continue; }
          if (m === SAND && cells[below] === LAVA) {
            this._change(i, OBSIDIAN, tick);
            continue;
          }
          if (below >= 0 && sideA >= 0 && !SOLID[cells[sideA]] && (OPEN[cells[below + sign]] || cells[below + sign] === WATER)) {
            this._swap(i, below + sign, tick);
          } else if (below >= 0 && sideB >= 0 && !SOLID[cells[sideB]] && (OPEN[cells[below - sign]] || cells[below - sign] === WATER)) {
            this._swap(i, below - sign, tick);
          }
          continue;
        }

        // Buoyant gases wake once per step, even if they rise across the scan.
        if (m === FIRE) {
          if (cells[above] === WATER || cells[below] === WATER || cells[sideA] === WATER || cells[sideB] === WATER) {
            this._change(i, STEAM, tick, 48);
            continue;
          }
          if ((coin >>> 7) % 4 === 0) {
            const fuel = FUEL[cells[above]] ? above : FUEL[cells[sideA]] ? sideA : FUEL[cells[sideB]] ? sideB : FUEL[cells[below]] ? below : -1;
            if (fuel !== -1) this._change(fuel, FIRE, tick, 28 + ((coin >>> 9) & 7));
          }
        }
        if (this._life[i] <= 1) {
          const canCondense = m === STEAM && y > this.surfaceY + 4 && above >= 0 && SOLID[cells[above]] && (coin >>> 4) % 7 === 0;
          this._change(i, canCondense ? WATER : AIR, tick);
          continue;
        }
        this._life[i]--;
        if (m === FIRE && (coin >>> 5) % 3 !== 0) continue;
        if (cells[above] === AIR) this._swap(i, above, tick);
        else if (above >= 0 && sideA >= 0 && !SOLID[cells[sideA]] && cells[above + sign] === AIR) this._swap(i, above + sign, tick);
        else if (above >= 0 && sideB >= 0 && !SOLID[cells[sideB]] && cells[above - sign] === AIR) this._swap(i, above - sign, tick);
        else if (cells[sideA] === AIR) this._swap(i, sideA, tick);
        else if (cells[sideB] === AIR) this._swap(i, sideB, tick);
      }
    }
  }

  _liquidMove(i, j, m, tick) {
    if (m === WATER && this._cells[j] === FIRE) {
      this._change(i, STEAM, tick, 53);
      this._change(j, WATER, tick);
    } else this._swap(i, j, tick);
  }

  _shade(x, y, i, m) {
    const base = this._style[i];
    if (m === WATER && y > 0 && this._cells[i - this.width] !== WATER) return Math.min(7, base + 3);
    if (m === LAVA && y > 0 && this._cells[i - this.width] !== LAVA) return Math.min(7, base + 2);
    if (SOLID[m] && m !== BEDROCK && y > 0 && !SOLID[this._cells[i - this.width]]) return Math.min(7, base + (y <= this.surfaceY + 3 ? 3 : 1));
    if (m === RELIC) return (base + x + y) & 7;
    return base;
  }

  _refreshChunk(cx, cy, index) {
    let entry = this._chunks[index];
    if (!entry) {
      const canvas = newChunkCanvas();
      const painter = canvas?.getContext('2d', { alpha: true });
      if (!painter) return null;
      entry = { canvas, painter, bitmap: painter.createImageData(CHUNK, CHUNK) };
      this._chunks[index] = entry;
    }
    const pixels = entry.bitmap.data;
    for (let dy = 0; dy < CHUNK; dy++) {
      const y = cy * CHUNK + dy;
      for (let dx = 0; dx < CHUNK; dx++) {
        const x = cx * CHUNK + dx;
        const p = (dy * CHUNK + dx) * 4;
        const i = y * this.width + x;
        const m = y < this.height && x < this.width ? this._cells[i] : AIR;
        if (m === AIR) { pixels[p] = pixels[p + 1] = pixels[p + 2] = pixels[p + 3] = 0; continue; }
        const colors = RGBA[m];
        const shade = this._shade(x, y, i, m);
        const color = colors[Math.min(colors.length - 1, shade)];
        pixels[p] = color[0]; pixels[p + 1] = color[1]; pixels[p + 2] = color[2]; pixels[p + 3] = color[3];
      }
    }
    entry.painter.putImageData(entry.bitmap, 0, 0);
    this._dirty[index] = 0;
    return entry;
  }

  draw(ctx, view = {}) {
    const vx = Math.floor(finite(view.x, 0)), vy = Math.floor(finite(view.y, 0));
    const x0 = Math.max(0, vx), y0 = Math.max(0, vy);
    const x1 = Math.min(this.width, vx + Math.ceil(finite(view.w, ctx.canvas?.width ?? this.width)));
    const y1 = Math.min(this.height, vy + Math.ceil(finite(view.h, ctx.canvas?.height ?? this.height)));
    if (x1 <= x0 || y1 <= y0) return;
    const direct = typeof ctx.drawImage !== 'function' || (typeof OffscreenCanvas !== 'function' && typeof document === 'undefined');
    if (direct) {
      ctx.save?.();
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * this.width + x, m = this._cells[i];
          if (!m) continue;
          const colors = CSS[m];
          ctx.fillStyle = colors[Math.min(colors.length - 1, this._shade(x, y, i, m))];
          ctx.fillRect(x - vx, y - vy, 1, 1);
        }
      }
      ctx.restore?.();
      return;
    }
    for (let cy = Math.floor(y0 / CHUNK); cy <= Math.floor((y1 - 1) / CHUNK); cy++) {
      for (let cx = Math.floor(x0 / CHUNK); cx <= Math.floor((x1 - 1) / CHUNK); cx++) {
        const index = cy * this._chunkW + cx;
        const entry = this._dirty[index] ? this._refreshChunk(cx, cy, index) : this._chunks[index];
        if (!entry) continue;
        const bx = cx * CHUNK, by = cy * CHUNK;
        const left = Math.max(x0, bx), top = Math.max(y0, by);
        const w = Math.min(x1, bx + CHUNK) - left, h = Math.min(y1, by + CHUNK) - top;
        ctx.drawImage(entry.canvas, left - bx, top - by, w, h, left - vx, top - vy, w, h);
      }
    }
  }
}

return { TILE, MAT, HARDNESS, MATERIAL_NAME, World };
})();
modules["planet-layout"] = (() => {
const { MAT } = modules["world-legacy"];

const PLANET_WIDTH = 65536;
const PLANET_HEIGHT = 16384;
const PLANET_SURFACE = 52;
const CHUNK_SIZE = 64;
const HOME_ID = 'lift-town';
const HOME_WIDTH = 768;
const HOME_HEIGHT = 560;

const COLUMNS = 4, ROWS = 3;
const C = CHUNK_SIZE;
const PLANET_CHUNK_COLS = PLANET_WIDTH / C;
const M = MAT;

// The atlas cells cover the whole planet. Physical districts are deliberately
// much smaller than their sectors, and their topology is independently seeded.
const RECORDS = [
  ['lift-town','Посёлок Подъёмный','coal','shift-board',0,0, 'Угольная мастерская','Доска смен','coal', 'water', '#bb8267'],
  ['ash-steppe','Пепельная степь','ash','wind-seal',18432,320, 'Гребень наносов','Ветряной коллектор','coal','coal','#d3a16f'],
  ['glass-cistern','Стеклянная цистерна','glass','pressure-drum',35328,1760, 'Затвор песколовки','Стеклянный резервуар','water','water','#6bced6'],
  ['echo-quarry','Эховый карьер','echo','voice-reel',53184,3440, 'Карьерные уступы','Эхо-камера','coal','water','#a995df'],
  ['root-fault','Разлом корней','root','blue-trace',2816,6000, 'Корневой затвор','Камера синего следа','water','lava','#9cbf79'],
  ['iron-ridge','Железный хребет','iron','control-tape',19584,7328, 'Буровой излом','Диспетчерская печей','lava','lava','#df8863'],
  ['frost-depot','Склад инейников','frost','cold-ledger',35456,8320, 'Морозная галерея','Холодная кладовая','water','relic','#a2d7f3'],
  ['brine-docks','Соляные причалы','brine','barge-manifest',52992,9536, 'Соляной эллинг','Отсек причальщиков','water','lava','#94bd97'],
  ['shaft-six','Шестой штрек','shaft','mira-whistle',4480,11136, 'Красная перемычка','Укрытие шестой смены','lava','relic','#ed8579'],
  ['archive-ring','Кольцо архива','archive','archive-mirror',20224,12544, 'Архивные кольца','Зеркальная палата','relic','relic','#c5a9e3'],
  ['council-spire','Башня общин','council','sealed-vote',37120,14080, 'Общий вестибюль','Зал запечатанного голоса','relic','relic','#e0be72'],
  ['blind-edge','Слепая окраина','shaft',null,0,0, '', '', 'lava','lava','#897287'],
];

const SOLID_BASE = new Set([M.DIRT,M.ROCK,M.BASALT,M.COAL,M.OBSIDIAN]);
const RELAY_NAMES = ['Журнал первой смены','Опора ветромера','Рычаг слива','Съёмник эха','Охлаждающий затвор','Пульт блокировки','Холодная опора','Шлюз причала','Перемычка связи','Узел сверки','Пульт кворума'];
const EXIT_NAMES = ['Площадка доставки','Подветренный карман','Смотровая площадка','Обратный уступ','Корневой обход','Обход печей','Грузовая эстакада','Высокий причал','Верхняя перемычка','Служебное кольцо','Перрон общин'];
const PAIR = [
  [M.COPPER,M.SILVER],[M.COPPER,M.COPPER],[M.SILVER,M.SILVER],[M.SILVER,M.COPPER],
  [M.SILVER,M.EMBER],[M.EMBER,M.COPPER],[M.SILVER,M.EMBER],[M.SILVER,M.EMBER],
  [M.EMBER,M.EMBER],[M.SILVER,M.EMBER],[M.EMBER,M.SILVER],
];
const FLUID = [M.SAND,M.ASH,M.WATER,M.SAND,M.WATER,M.LAVA,M.ASH,M.WATER,M.LAVA,M.STEAM,M.SAND];
const HEIGHT_STYLE = [0, 28, 6, 41, -13, 36, -29, -24, 67, 8, -16];

function planetMix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
const seedAt = (seed,x,y) => planetMix(seed ^ Math.imul(x+1,0x9e3779b9) ^ Math.imul(y+7,0x846ca68b));
const clamp = (n, a, b) => Math.min(b, Math.max(a,n));
const planetChunkKey = (cx,cy) => cy * PLANET_CHUNK_COLS + cx;
function sectorIndexAt(x,y) {
  const col = clamp(Math.floor(x / (PLANET_WIDTH / COLUMNS)),0,COLUMNS-1);
  const row = clamp(Math.floor((y * ROWS) / PLANET_HEIGHT),0,ROWS-1);
  return row * COLUMNS + col;
}
function station(id,sectorId,biome,spawn,shop) {
  return {id,type:'station',name:'Транзитная станция',siteId:id,sectorId,biome,x:shop.x,y:shop.y,radius:27,spawn};
}
function point(id, siteId, biome, room, x, name) {
  return {id,type:'storyPoint',name,siteId,sectorId:siteId,biome,x,y:room.floorY-6,radius:20,roomId:room.id};
}
function room(id, name, siteId, biome, x, floorY, w, h) {
  return {id,name,siteId,biome,x,y:floorY-h,w,h,floorY,spawnX:x+Math.floor(w*0.53)-4,spawnY:floorY-12};
}
function homeLayout(home, sector) {
  const id=HOME_ID, biome=sector.biome;
  const rooms=home.rooms.map((r,i)=>({
    ...r, id:i===0?id+'-approach':i===1?id+'-deep':id+'-'+r.id,
    name:i===0?RECORDS[0][6]:i===1?RECORDS[0][7]:r.name,
    siteId:id, legacyId:r.id,
  }));
  const approach = rooms[0], deep = rooms[1] ?? approach, exit=rooms[2] ?? deep;
  // Keep the old home rooms, save indexing and all interior landmarks.
  const a=point('shift-board',id,biome,deep,deep.spawnX+11,'Доска смен');
  const b=point(id+'-relay',id,biome,approach,approach.spawnX+8,RELAY_NAMES[0]);
  const c=point(id+'-exit',id,biome,exit,exit.spawnX+8,EXIT_NAMES[0]);
  const s=station(id,id,biome,home.spawn,home.shop);
  return { id,sectorId:id, name:sector.name,biome,accent:sector.accent,x:s.x,y:s.y,
    bounds:{x:0,y:0,w:HOME_WIDTH,h:HOME_HEIGHT},surfaceY:home.surfaceY,
    spawn:home.spawn,shop:home.shop,station:s,rooms,storyPoint:a,storySites:[a,b,c],
  };
}

function authoredLayout(n, seed, level, sector) {
  const [id,name,biome,storyId,ox,oy,nameA,nameB,enemyA,enemyB,accent] = RECORDS[n];
  const stagger = seedAt(seed,ox,oy) % 63 - 31;
  const w=1740+n*76, h=575+n*17;
  const sy=oy+57, xa=ox+Math.floor(w*(n===3?0.18:0.23))+stagger;
  const xb=ox+Math.floor(w*(n===10?0.66:0.64))-stagger;
  const xe=ox+Math.floor(w*0.885);
  const aW=92+((n*13)%46), bW=119+((n*19)%50), eW=84+((n*11)%60);
  const av=sy+74+((n*13)%35)+Math.floor(HEIGHT_STYLE[n]/3);
  const bv=sy+193+n*8+HEIGHT_STYLE[n];
  const ev=bv-(n>=5?83:46)+((n*7)%29);
  const mh=sy+135+((n*11)%85)+HEIGHT_STYLE[n];
  const rA=room(id+'-approach',nameA,id,enemyA,xa-Math.floor(aW/2),av,aW,39+(n%4)*7);
  const rB=room(id+'-deep',nameB,id,enemyB,xb-Math.floor(bW/2),bv,bW,55+(n%4)*8);
  const rE=room(id+'-egress',EXIT_NAMES[n],id,n>=7?'relic':'coal',xe-Math.floor(eW/2),ev,eW,40+(n%5)*4);
  const spawn={x:ox+35,y:sy-12},shop={x:ox+60,y:sy-6};
  const st=station(id,id,biome,spawn,shop);
  const a=point(storyId,id,biome,rB,Math.floor(rB.x+rB.w*0.61),nameB);
  const b=point(id+'-relay',id,biome,rA,Math.floor(rA.x+rA.w*0.55),RELAY_NAMES[n]);
  const c=point(id+'-exit',id,biome,rE,Math.floor(rE.x+rE.w*0.58),EXIT_NAMES[n]);
  const bounds={x:ox,y:oy,w,h};
  const site={id,sectorId:id,name,biome,accent,x:st.x,y:st.y,bounds,surfaceY:sy,spawn,shop,station:st,rooms:[rA,rB,rE],storyPoint:a,storySites:[a,b,c]};
  const floor=new Int16Array(w), ceiling=new Int16Array(w), branchF=new Int16Array(w), branchC=new Int16Array(w);
  floor.fill(-1); ceiling.fill(-1); branchF.fill(-1); branchC.fill(-1);
  const anchors = [[ox+7,sy],[ox+147,sy],[rA.x,av],[rA.x+rA.w-1,av],
    [Math.floor((rA.x+rA.w+rB.x)/2),mh],[rB.x,bv],[rB.x+rB.w-1,bv],
    [rE.x,ev],[rE.x+rE.w-1,ev],[ox+w-23,ev+((n%3)-1)*16]];
  let prior = sy;
  for (let i=0;i+1<anchors.length;i++) {
    const [x0,y0]=anchors[i], [x1,y1]=anchors[i+1];
    for (let x=x0;x<=x1;x++) {
      const j=x-ox, t=(x-x0)/Math.max(1,x1-x0);
      const roomHere=site.rooms.find(q=>x>=q.x&&x<q.x+q.w);
      const ripple = roomHere || x<=ox+147 ? 0 : Math.sin(t*Math.PI) * Math.sin(x*0.046+stagger) * (n===3?3:2);
      const fy=clamp(Math.round(y0+(y1-y0)*t+ripple),prior-1,prior+1);
      prior=fy;
      floor[j]=fy-oy;
      const roof=roomHere ? 23+(roomHere.h-23)*Math.sin(Math.PI*(x-roomHere.x)/Math.max(1,roomHere.w-1))**0.65
        : x<ox+147 ? 35+(n%4)*3 : 23+Math.max(0,Math.sin(x*0.011+stagger))*6;
      ceiling[j]=floor[j]-Math.round(roof);
    }
  }
  // Continuous secondary roof vein. It rejoins from overhead at either end and
  // never steals any of the buried main runway's headroom.
  const forkA=rA.x+rA.w+22, forkB=rB.x+Math.floor(rB.w*0.7);
  for(let x=forkA;x<=forkB;x++){
    const j=x-ox, t=(x-forkA)/Math.max(1,forkB-forkA);
    const rise=(48+((n*17)%52))*Math.sin(Math.PI*t)**1.26;
    branchF[j]=floor[j]-Math.round(rise);
    branchC[j]=branchF[j]-17-((n%3)*2);
  }

  const features=[];
  function add(type,x,y,w,h,props={}){features.push({type,x,y,w,h,...props});}
  // Side chambers with steep natural cave walls and branching reward veins;
  // an unmined lip cannot accidentally release any hot material on the road.
  const offsets=[-46,45,65];
  for(const [i,r] of [rA,rB,rE].entries()){
    const cx=Math.floor(r.x+r.w/2)+offsets[i]+(stagger%9);
    const rx=19+(n*3+i*11)%29, ry=12+(n*7+i*5)%15;
    const below=r.floorY+ry+20;
    const body=FLUID[n];
    add('pocket',cx-rx,below-ry,rx*2+1,ry*2+1,
      {cx,cy:below,rx,ry,material:i===2&&n<8?M.SAND:body,casing:body===M.LAVA?M.BASALT:M.ROCK});
    add('vein',r.x+18,r.floorY+1,32+(n*5+i*7)%26,9,
      {material:PAIR[n][i%2],density:i<2?0.9:0.75});
    add('vein',r.x+Math.floor(r.w*0.62),r.floorY+8,22,8,
      {material:PAIR[n][(i+1)%2],density:0.74});
  }
  const dCenters=[0.13,0.32,0.51,0.74,0.93];
  for(const [k,frac] of dCenters.entries()){
    const x=ox+Math.floor(w*frac);
    const fy=floor[x-ox]+oy;
    const rx=24+(n*7+k*19)%35, ry=14+(k*17+n*9)%19;
    const down=fy+58+((k*31+n*7)%94);
    add('pocket',x-rx,down-ry,rx*2+1,ry*2+1,
      {cx:x,cy:down,rx,ry,material:k%2 ? FLUID[n] : null,casing:k%2&&FLUID[n]===M.LAVA?M.BASALT:M.ROCK});
    add('vein',x-10,down+ry+5,25,11,{material:PAIR[n][k%2],density:0.8});
  }

  // Authored mechanisms live below solid safe balconies, so the player can
  // choose to bore or actuate the gate without being dragged into the outlet.
  if(n===2){
    const px=b.x-16, py=rA.floorY+6;
    add('box',px-2,py-2,59,43,{material:M.BEDROCK});
    add('box',px,py,17,8,{material:M.WATER});
    add('box',px+19,py,35,37,{material:M.AIR});
    add('box',px+17,py+4,2,4,{material:M.ROCK});
    b.sensorRect={x:px,y:py,w:17,h:8};
    b.gateRect={x:px+17,y:py+4,w:2,h:4};
    b.sensor={material:M.WATER,max:6};
  } else if(n===4){
    const px=b.x-15, py=rA.floorY+6;
    add('box',px-2,py-2,35,26,{material:M.BEDROCK});
    add('box',px,py,31,6,{material:M.WATER});
    add('box',px,py+6,31,1,{material:M.ROCK});
    add('box',px,py+7,31,9,{material:M.LAVA});
    b.sensorRect={x:px,y:py+7,w:31,h:2};
    b.gateRect={x:px,y:py+6,w:31,h:1};
    b.sensor={material:M.OBSIDIAN,min:12};
  }
  b.gateId=b.gateRect ? b.id : null;
  if(n===5||n>=8) {
    add('box',rB.x+Math.floor(rB.w/2)+7,rB.floorY+3,2,2,{material:M.RELIC});
  }
  // Solid pieces above the road create different silhouettes at human scale.
  // Sparse fake geometry is never an obstacle in the player's 8×12 envelope.
  for (const [i,r] of site.rooms.entries()) {
    const bar=r.floorY-Math.floor(r.h*0.74), mid=r.x+Math.floor(r.w/2);
    const motif=n===4?M.TIMBER:n===2||n===7?M.OBSIDIAN:n===9?M.COAL:n===10?M.SAND:M.BASALT;
    add('beam',mid-20-(i%2)*3,bar,41,2,{material:motif});
    if(n===4||n===9||n===10){
      for(const d of [-16,16])add('beam',mid+d,bar+2,2,5,{material:n===4?M.TIMBER:motif});
    }
  }
  return {site,floor,ceiling,branchF,branchC,features,bounds,seed,level,number:n};
}

const ROAD_EDGES = [
  ['lift-town','ash-steppe'], ['ash-steppe','glass-cistern'], ['glass-cistern','echo-quarry'],
  ['root-fault','iron-ridge'], ['iron-ridge','frost-depot'], ['frost-depot','brine-docks'],
  ['shaft-six','archive-ring'], ['archive-ring','council-spire'],
  ['root-fault','ash-steppe'], ['archive-ring','frost-depot'],
];
const FORK_CLEARANCE = 22;

function districtTail(home,plan) {
  if(!plan){
    let x=HOME_WIDTH-1;
    while(x>3&&home._floor[x]<0)x--;
    return {x,y:home._floor[x]};
  }
  let i=plan.floor.length-1;
  while(i>0&&plan.floor[i]<0)i--;
  return {x:plan.bounds.x+i,y:plan.bounds.y+plan.floor[i]};
}
function districtPortal(site,side,home,plan) {
  const p=side==='east'?districtTail(home,plan):{x:site.bounds.x+7,y:site.surfaceY};
  return {...p,side,siteId:site.id};
}
function buildRoads(seed,home,sites,plans) {
  const bySite=new Map(sites.map(s=>[s.id,s])), byChunk=new Map(), geometry=new Map(), roads=[];
  for(const s of sites)s.entries=[];
  for(const [a,b] of ROAD_EDGES){
    const from=bySite.get(a),to=bySite.get(b),pa=districtPortal(from,'east',home,plans.get(a)),pb=districtPortal(to,'west',home,plans.get(b));
    const x0=pa.x, x1=pb.x, n=x1-x0+1, id=a+'--'+b;
    const phase=(seedAt(seed,x0,pb.y)&255)/31, floor=new Int16Array(n), roof=new Int16Array(n);
    let previous=pa.y, distance=0;
    const points=[];
    for(let j=0;j<n;j++){
      const x=x0+j, t=j/Math.max(1,n-1), lift=Math.min(1,j/125,(n-1-j)/125);
      const curve=lift*(7*Math.sin(x*.0049+phase)+3*Math.sin(x*.017+phase));
      const f=clamp(Math.round(pa.y+(pb.y-pa.y)*t+curve),previous-1,previous+1);
      floor[j]=f;
      // Brief vaulted sections and cracks break up the transit tunnel without
      // changing its footpath or flattening the terrain even a screen away.
      const dome=Math.max(0,Math.sin(x*.0083+phase))**8;
      roof[j]=f-(29+Math.round(5*Math.sin(x*.023+phase)**2+dome*15));
      if(j>0)distance+=Math.hypot(1,f-previous);
      if(j===0||j===n-1||j%384===0)points.push({x,y:f});
      previous=f;
    }
    const endpoints=[pa,pb], route={id,from:a,to:b,distance:Math.round(distance),path:points,points,endpoints,egress:endpoints};
    for(const [site,p] of [[from,pa],[to,pb]]){
      let entry=site.entries.find(e=>e.side===p.side);
      if(!entry){entry={...p,id:site.id+'-'+p.side,routes:[]};site.entries.push(entry);}
      entry.routes.push(id);
    }
    const strip={route,x0,x1,floor,roof};
    geometry.set(id,strip);roads.push(route);
    for(let cx=Math.floor(x0/C);cx<=Math.floor(x1/C);cx++){
      let lo=PLANET_HEIGHT,hi=0;
      for(let x=Math.max(x0,cx*C);x<=Math.min(x1,(cx+1)*C-1);x++){
        lo=Math.min(lo,roof[x-x0]-3);hi=Math.max(hi,floor[x-x0]+4);
      }
      for(let cy=Math.floor(lo/C);cy<=Math.floor(hi/C);cy++){
        const key=planetChunkKey(cx,cy), row=byChunk.get(key);
        if(row)row.push(strip);else byChunk.set(key,[strip]);
      }
    }
  }
  return {roads,byChunk,geometry};
}

function softenHomeSeams(home,route) {
  // Global left and top remain world edges. The old right and bottom walls
  // are internal now: make them ordinary rock, not invisibly unmineable.
  home._interior=(x,y)=>x>=3&&x<HOME_WIDTH&&y>=0&&y<HOME_HEIGHT;
  for(let y=0;y<HOME_HEIGHT;y++){
    const from=y>=HOME_HEIGHT-4?3:HOME_WIDTH-3;
    for(let x=from;x<HOME_WIDTH;x++){
      const i=y*HOME_WIDTH+x;
      if(home._cells[i]===M.BEDROCK){
        const adjacent=home._cells[Math.min(HOME_HEIGHT-5,y)*HOME_WIDTH+Math.min(HOME_WIDTH-4,x)];
        home._replace(i,adjacent===M.AIR||adjacent===M.DIRT?adjacent:M.ROCK);
      }
    }
  }
  if(!route)return;
  for(let x=route.x0+1;x<HOME_WIDTH;x++){
    const j=x-route.x0,f=route.floor[j], r=route.roof[j];
    for(let y=r;y<f;y++)home._replace(y*HOME_WIDTH+x,M.AIR);
    for(let y=f;y<f+4;y++)home._replace(y*HOME_WIDTH+x,M.ROCK);
    home._floor[x]=f;
  }
}

function carveRoadChunk(x0,y0,cell,strips) {
  if(!strips?.length)return;
  const samples=[], lanes=[];
  for(let dx=0;dx<C;dx++){
    const x=x0+dx; samples.length=lanes.length=0;
    for(const s of strips){
      if(x<s.x0||x>s.x1)continue;
      const j=x-s.x0;
      samples.push([s.floor[j],s.roof[j]]);
    }
    if(!samples.length)continue;
    samples.sort((a,b)=>a[0]-b[0]);
    for(const [floor,roof] of samples){
      const top=lanes[lanes.length-1];
      if(top&&floor-top[0]<FORK_CLEARANCE){
        top[0]=floor;top[1]=Math.min(top[1],roof);
      }else lanes.push([floor,top?Math.max(roof,top[0]+3):roof]);
    }
    for(const [floor,roof] of lanes) {
      for(let y=Math.max(roof,y0);y<Math.min(floor,y0+C);y++){
        if(x<HOME_WIDTH&&y<HOME_HEIGHT)continue;
        const i=(y-y0)*C+dx;
        if(cell[i]!==M.BEDROCK)cell[i]=M.AIR;
      }
      // Natural slabs are still mineable. Leave liquids/cavities beside the
      // track intact; only the walkable route and the narrow retaining lip are authored.
      for(let y=Math.max(floor,y0);y<Math.min(floor+3,y0+C);y++){
        if(x<HOME_WIDTH&&y<HOME_HEIGHT)continue;
        const i=(y-y0)*C+dx;
        if(cell[i]!==M.BEDROCK)cell[i]=M.ROCK;
      }
      for(let y=Math.max(roof-2,y0);y<Math.min(roof,y0+C);y++){
        if(x<HOME_WIDTH&&y<HOME_HEIGHT)continue;
        const i=(y-y0)*C+dx,m=cell[i];
        if(m===M.WATER||m===M.LAVA||m===M.SAND||m===M.ASH)cell[i]=M.ROCK;
      }
    }
  }
}

function planPlanet(seed, level, home) {
  const sectors=[], sites=[], layoutByChunk=new Map(), plans=new Map();
  for(const [n,record] of RECORDS.entries()){
    const [id,name,biome,story]=record;
    const x=(n%COLUMNS)*(PLANET_WIDTH/COLUMNS), colW=PLANET_WIDTH/COLUMNS;
    const y=Math.ceil(Math.floor(n/COLUMNS)*PLANET_HEIGHT/ROWS);
    const bottom=Math.ceil((Math.floor(n/COLUMNS)+1)*PLANET_HEIGHT/ROWS);
    const sector={id,name,biome,x,y,w:colW,h:bottom-y,siteIds:story?[id]:[],accent:record[10], index:n};
    sectors.push(sector);
    if(!story) continue;
    if(n===0){sites.push(homeLayout(home,sector));continue;}
    const plan=authoredLayout(n,seed,level,sector);
    const p=plan.bounds;
    for(let cy=Math.floor(p.y/C);cy<=Math.floor((p.y+p.h-1)/C);cy++){
      for(let cx=Math.floor(p.x/C);cx<=Math.floor((p.x+p.w-1)/C);cx++){
        layoutByChunk.set(planetChunkKey(cx,cy),plan);
      }
    }
    sites.push(plan.site);plans.set(plan.site.id,plan);
  }
  const {roads,byChunk,geometry}=buildRoads(seed,home,sites,plans);
  softenHomeSeams(home,geometry.get('lift-town--ash-steppe'));
  return {atlas:{width:PLANET_WIDTH,height:PLANET_HEIGHT,planetSurfaceY:PLANET_SURFACE,sectors,sites,routes:roads},
    layoutByChunk, roadByChunk:byChunk, roadGeometry:geometry};
}

function regionalStone(x,y,sector,seed,tape,featureHash){
  if(x<3||x>=PLANET_WIDTH-3||y>=PLANET_HEIGHT-4) return M.BEDROCK;
  const surface=PLANET_SURFACE+Math.round(5*Math.sin(x*0.011)+2*Math.sin(x*0.039));
  if(y<surface) return M.AIR;
  if(y<surface+11) return M.DIRT;
  const number=sector.index;
  // Lateral seam lines stay coherent across every chunk boundary.
  const strata=(y+tape+30000)%37;
  if(number===1&&(strata===2||strata===3))return M.SAND;
  if(number===4&&strata===27&&(featureHash&15)<9)return M.COAL;
  if(number===6&&strata<2&&(featureHash&15)<7)return M.ASH;
  if(number===8&&strata>32)return M.OBSIDIAN;
  if(strata<2&&(featureHash%9===1))return y>3400?M.SILVER:M.COPPER;
  if(y>11500&&strata===8&&(featureHash&15)===3)return M.EMBER;
  if((number>=5&&strata<23)||strata>27)return M.BASALT;
  return (featureHash&255)<4 ? M.COAL : M.ROCK;
}

function generatePlanetChunk(cx,cy,cell,style,seed,level,sectors,plan,strips=null) {
  const x0=cx*C, y0=cy*C, sec=sectors[sectorIndexAt(x0+C/2,y0+C/2)];
  const geo=seedAt(seed^planetMix(Math.min(999,level)*31337),cx,cy);
  const ambient=(geo&15)===7 && y0>128;
  const rx=14+(geo>>>11)%16, ry=7+(geo>>>15)%13;
  const cavernX=30+((geo>>>6)%7), cavernY=25+((geo>>>20)%14);
  const pore = geo % 7 === 2 ? M.WATER : geo % 7 === 3&&sec.index>=4 ? M.LAVA : null;
  const hplan=plan?.bounds;
  const tapes=new Int16Array(C);
  for(let dx=0;dx<C;dx++)tapes[dx]=Math.round(10*Math.sin((x0+dx)*0.012)+4*Math.sin((x0+dx)*0.046));
  for(let dy=0;dy<C;dy++){
    const y=y0+dy;
    const yl=hplan?y-hplan.y:-1;
    for(let dx=0;dx<C;dx++){
      const x=x0+dx,i=dy*C+dx,hp=seedAt(seed,x,y);
      style[i]=(hp%41<3) ? 7 : ((hp>>>15)&3)+(((y+tapes[dx]+30000)%23<3)?2:0);
      if(x<HOME_WIDTH&&y<HOME_HEIGHT){cell[i]=M.AIR;continue;}
      let m=regionalStone(x,y,sec,seed,tapes[dx],hp);
      if(ambient&&((dx-cavernX)/rx)**2+((dy-cavernY)/ry)**2<0.93) {
        m=pore&&dy>=cavernY+4 ? pore : M.AIR;
      }
      if(hplan&&yl>=0&&yl<hplan.h){
        const j=x-hplan.x;
        if(j>=0&&j<hplan.w){
          const f=plan.floor[j], roof=plan.ceiling[j], bf=plan.branchF[j], br=plan.branchC[j];
          if (f>=0) {
            if(bf>=0&&yl>=br&&yl<bf)m=M.AIR;
            if(bf>=0&&bf<roof-3&&yl>=bf&&yl<bf+3)m=M.ROCK;
            if(yl>=Math.max(0,roof)&&yl<f)m=M.AIR;
            if(yl>=f&&yl<f+4)m=j>=16&&j<=87 ? M.BEDROCK : (j<147||plan.number===1)?M.DIRT:M.ROCK;
          }
        }
      }
      cell[i]=m;
    }
  }
  for(const q of plan?.features??[]){
    if(q.x+q.w<=x0||q.x>=x0+C||q.y+q.h<=y0||q.y>=y0+C)continue;
    for(let y=Math.max(y0,q.y);y<Math.min(y0+C,q.y+q.h);y++){
      for(let x=Math.max(x0,q.x);x<Math.min(x0+C,q.x+q.w);x++){
        const i=(y-y0)*C+x-x0;
        const lx=x-hplan.x, fy=plan.floor[lx]+hplan.y, roof=plan.ceiling[lx]+hplan.y;
        if(q.type==='box')cell[i]=q.material;
        else if(q.type==='beam'){
          if(cell[i]===M.AIR&&y<=fy-18)cell[i]=q.material;
        } else if(q.type==='vein'){
          const d=((x-(q.x+q.w*0.5))/(q.w*0.5))**2+((y-(q.y+q.h*0.5))/(q.h*0.5))**2;
          if(d<1&&SOLID_BASE.has(cell[i])&&(seedAt(seed^83,x,y)%100)/100<q.density-d*0.25)cell[i]=q.material;
        } else if(q.type==='pocket'){
          // Several natural pockets span multiple chunks without visible seams.
          const d=((x-q.cx)/q.rx)**2+((y-q.cy)/q.ry)**2;
          if(d>=1||y<fy+7&&y>=roof-5)continue;
          cell[i]=d>0.74?q.casing:q.material!=null&&y>q.cy-Math.round(q.ry*0.23)?q.material:M.AIR;
        }
      }
    }
  }
  carveRoadChunk(x0,y0,cell,strips);
}

return { PLANET_WIDTH, PLANET_HEIGHT, PLANET_SURFACE, CHUNK_SIZE, HOME_ID, HOME_WIDTH, HOME_HEIGHT, planetMix, planetChunkKey, sectorIndexAt, planPlanet, generatePlanetChunk };
})();
modules["terrain-art"] = (() => {
const { MAT } = modules["world-legacy"];

// Macro colours are hand-tuned for the cutaway: solids sit a deliberate step
// above the cavern backdrop. Quartz, copper and signal ores keep their own
// profiles even as the host rock changes colour.
const TERRAIN_BIOMES = Object.freeze([
  {id:'coal',    mode:0, interval:13, span:17, dirt:0x64483e, rock:0x453c46, basalt:0x3b303e, deep:0x2a2735, band:0x745d56, rim:0xc8a587, sand:0xb68b59, ash:0xa293a3},
  {id:'ash',     mode:1, interval:10, span:21, dirt:0x80583e, rock:0x62504f, basalt:0x513744, deep:0x372a36, band:0x94654d, rim:0xe4b67a, sand:0xd29d62, ash:0xb59a9e},
  {id:'glass',   mode:2, interval:15, span:19, dirt:0x45606a, rock:0x384f5b, basalt:0x303c50, deep:0x24323b, band:0x689291, rim:0x9cd3d1, sand:0xbca47b, ash:0x94aab2},
  {id:'echo',    mode:3, interval:16, span:24, dirt:0x65536b, rock:0x503e64, basalt:0x443751, deep:0x33293d, band:0x8e789e, rim:0xb9a4d9, sand:0xb18d72, ash:0xa89eae},
  {id:'root',    mode:4, interval:13, span:21, dirt:0x67503f, rock:0x495a4a, basalt:0x3b483c, deep:0x29342e, band:0x7c9067, rim:0xa9c28d, sand:0xb89964, ash:0x98a78e},
  {id:'iron',    mode:5, interval:12, span:20, dirt:0x805447, rock:0x605056, basalt:0x4f3d44, deep:0x342c36, band:0x98604d, rim:0xc98b68, sand:0xbd8a55, ash:0xa99192},
  {id:'frost',   mode:2, interval:18, span:16, dirt:0x576b7c, rock:0x425992, basalt:0x34445d, deep:0x283447, band:0x668cb1, rim:0xc4e1ee, sand:0xb7a987, ash:0xacb7c4},
  {id:'brine',   mode:1, interval:11, span:15, dirt:0x576351, rock:0x415b56, basalt:0x344845, deep:0x2a3b38, band:0x7b9a7a, rim:0xb8c7a0, sand:0xc1ad76, ash:0x99aaa4},
  {id:'shaft',   mode:3, interval:14, span:17, dirt:0x784b46, rock:0x52353e, basalt:0x432d3d, deep:0x302635, band:0x8b5656, rim:0xd58b73, sand:0xc69465, ash:0x9c808c},
  {id:'archive', mode:5, interval:15, span:18, dirt:0x65566b, rock:0x53506b, basalt:0x40384f, deep:0x302a3e, band:0x876c9d, rim:0xc3aacd, sand:0xb3a183, ash:0xb2a5bc},
  {id:'council', mode:5, interval:17, span:26, dirt:0x816a50, rock:0x65574c, basalt:0x4a4246, deep:0x352e36, band:0x9d855d, rim:0xe1c285, sand:0xcfa46c, ash:0xaea19b},
  {id:'fringe',  mode:3, interval:19, span:23, dirt:0x594a5c, rock:0x463c55, basalt:0x332b48, deep:0x232033, band:0x706080, rim:0xad90ba, sand:0xae8b74, ash:0xa395a9},
]);

const M=MAT, VARIANTS=8, TONES=16, MAT_COUNT=18;
const B=VARIANTS*TONES, SECTOR_SIZE=MAT_COUNT*B;
const IS_SOLID=new Uint8Array([0,1,1,1,1,0,0,0,0,1,1,1,1,1,1,1,1,1]);
const FACE=16, SEAM=32, FRACTURE=64, PORE=128, GLINT=256, CORE=512, TICK=1024;
const NATIVE_LE=new Uint8Array(new Uint32Array([0x12345678]).buffer)[0]===0x78;

const clamp8=n=>Math.max(0,Math.min(255,n|0));
const rgb=h=>[(h>>>16)&255,(h>>>8)&255,h&255];
const lerp=(a,b,u)=>a+(b-a)*u;
const blend=(h1,h2,u)=>{
  const a=rgb(h1),b=rgb(h2);
  return (clamp8(lerp(a[0],b[0],u))<<16)|(clamp8(lerp(a[1],b[1],u))<<8)|clamp8(lerp(a[2],b[2],u));
};
const packed=(r,g,b,a)=>NATIVE_LE?((a<<24)|(b<<16)|(g<<8)|r)>>>0:((r<<24)|(g<<16)|(b<<8)|a)>>>0;
const fixed=[
  null,null,null,null,null,
  [0x21617b,0x2c8090,0x316c91,0x154761,0x5caeb8,0x8cdec6,0xb9f1d9,0x183d5a,214],
  [0xbd3b36,0xde4d36,0xf0773e,0x99303b,0xfeb052,0xffb75d,0xffe193,0xcf4735,250],
  [0xe6572f,0xf87837,0xfbab44,0xc7432b,0xffd05d,0xffbe60,0xfff2a1,0xf98a37,224],
  [0x92b0c1,0xacc5ca,0x98aec8,0x718ca3,0xcce2db,0xc4dddb,0xe2f1ec,0x7fa0bc,106],
  [0xb8764c,0xca8559,0xde925c,0x85503c,0xffb479,0xf4c091,0xffd29b,0xa46b58,255],
  [0x92afb9,0xb1c9d1,0x7f9daa,0x5d7b8c,0xe8f5eb,0xdaf1ea,0xfdfff1,0xa2c0c6,255],
  [0xb44f54,0xca5150,0xee7256,0x73394b,0xffab6c,0xe78068,0xffcb7d,0xaa474d,255],
  [0xc9d8a4,0xe4db9c,0x9cc7ae,0x688d80,0xffeea7,0xd9ead1,0xfffadb,0xa9c2ad,255],
];
const palette=new Uint32Array(TERRAIN_BIOMES.length*SECTOR_SIZE);

function swatches(t,m){
  if(fixed[m])return fixed[m];
  let base,face,band,deep,glint,rim,mark,alt;
  switch(m){
    case M.DIRT:
      base=t.dirt;face=blend(base,t.band,.28);band=blend(base,t.band,.55);deep=blend(base,t.deep,.43);
      glint=blend(base,t.rim,.43);rim=blend(base,t.rim,.48);mark=blend(base,t.sand,.69);alt=blend(base,t.rock,.39);break;
    case M.ROCK:
      base=t.rock;face=blend(base,t.band,.19);band=blend(base,t.band,.44);deep=blend(base,t.deep,.52);
      glint=blend(base,t.rim,.36);rim=blend(base,t.rim,.33);mark=blend(base,t.band,.64);alt=blend(base,t.basalt,.51);break;
    case M.BASALT:
      base=t.basalt;face=blend(base,t.rock,.43);band=blend(base,t.band,.34);deep=blend(base,t.deep,.59);
      glint=blend(base,t.rim,.29);rim=blend(base,t.rim,.34);mark=blend(base,t.band,.49);alt=blend(base,t.deep,.44);break;
    case M.BEDROCK:
      base=blend(t.deep,0x252c3a,.55);face=blend(base,t.rock,.35);band=blend(base,0x69798f,.28);
      deep=blend(base,0x0c1421,.36);glint=blend(base,0xa5adb9,.37);rim=blend(base,0x98a4ba,.41);
      mark=blend(base,0x8f8f96,.47);alt=blend(base,0x29293a,.56);break;
    case M.SAND:
      base=t.sand;face=blend(base,0xd0a66d,.29);band=blend(base,t.rim,.33);deep=blend(base,t.dirt,.32);
      glint=blend(base,0xffdf9e,.52);rim=blend(base,0xf2cf86,.49);mark=blend(base,0xf6d6a6,.52);alt=blend(base,t.dirt,.19);break;
    case M.ASH:
      base=t.ash;face=blend(base,t.rim,.24);band=blend(base,0xddcfd2,.31);deep=blend(base,t.rock,.39);
      glint=blend(base,0xe6e2e0,.42);rim=blend(base,0xe1dde3,.55);mark=blend(base,t.rim,.43);alt=blend(base,t.ash,.11);break;
    case M.COAL:
      base=blend(t.deep,0x17171d,.39);face=blend(base,0x515261,.24);band=blend(base,t.rock,.41);
      deep=blend(base,0x0a0a11,.46);glint=blend(base,0x8c929a,.29);rim=blend(base,t.rim,.24);
      mark=blend(base,0x9a9197,.26);alt=blend(base,t.rock,.16);break;
    case M.OBSIDIAN:
      base=blend(t.deep,0x5d3f74,.62);face=blend(base,0x8c67a0,.33);band=blend(base,0xa584b7,.4);
      deep=blend(base,0x251b35,.43);glint=blend(base,0xb79bce,.53);rim=blend(base,0xbca4d2,.42);
      mark=blend(base,0xe3c5e9,.48);alt=blend(base,0x67466f,.27);break;
    case M.TIMBER:
      base=blend(t.dirt,0x9e6948,.78);face=0xad7a56;band=0xbd9364;deep=0x624537;
      glint=0xdaa679;rim=0xcf985f;mark=0x93938a;alt=0x845439;break;
    default:return [0,0,0,0,0,0,0,0,0];
  }
  return [base,face,band,deep,glint,rim,mark,alt,255];
}

for(const [index,theme] of TERRAIN_BIOMES.entries()){
  for(let m=1;m<MAT_COUNT;m++){
    const colors=swatches(theme,m);
    for(let v=0;v<VARIANTS;v++){
      const [r,g,b]=rgb(colors[v]), alpha=colors[8];
      for(let n=0;n<TONES;n++){
        const delta=(n-7)*3;
        let a=alpha;
        if(m===M.STEAM)a=Math.round(alpha*.76+n*5+(v===4?18:0));
        else if(m===M.FIRE)a=alpha+(v===5?-36:v===6?15:-9);
        else if(m===M.WATER)a=alpha+(v===5?32:v===3?-19:5);
        palette[index*SECTOR_SIZE+m*B+v*TONES+n]=packed(
          clamp8(r+delta),clamp8(g+delta*.94),clamp8(b+delta*.86),clamp8(a));
      }
    }
  }
}

function mix(n){
  n=Math.imul(n^(n>>>16),0x7feb352d);
  n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
const rand=(seed,x,y)=>mix(seed^Math.imul(x+812,0x9e3779b9)^Math.imul(y+2521,0x846ca68b));
const mod=(a,b)=>((a%b)+b)%b;

/**
 * Independent absolute-coordinate print blocks: tilted bedding, split faces,
 * low-frequency erosion, grains and a few directional incisions. This is built
 * once per visible chunk and never reads or writes a physical cell.
 */
function createTerrainField(x0,y0,size,sector,seed=0){
  const out=new Uint16Array(size*size),t=TERRAIN_BIOMES[sector]||TERRAIN_BIOMES[0];
  const xx=new Int16Array(size), yy=new Int16Array(size);
  const phase=(seed&255)*0.025;
  for(let i=0;i<size;i++){
    const x=x0+i,y=y0+i;
    xx[i]=Math.round(3*Math.sin(x*.085+phase)+2*Math.sin(x*.031-phase)+Math.sin(x*.27)*1.4);
    yy[i]=Math.round(3*Math.sin(y*.078+phase)+1.5*Math.sin(y*.21-phase));
  }
  for(let dy=0;dy<size;dy++){
    const y=y0+dy;
    for(let dx=0;dx<size;dx++){
      const x=x0+dx, i=dy*size+dx;
      const h=rand(seed,x,y), large=rand(seed^73510,x>>4,y>>3);
      const wave=xx[dx], tilt=yy[dy];
      let tone=6+((large>>>14)&3)-1+((h>>>23)&3)-1, bits=0;
      const bed=y+wave+(t.mode===2?x>>4:t.mode===3?x>>3:0);
      const row=mod(bed,t.interval), lamina=Math.floor(bed/t.interval);
      const lead=mod(x+tilt+(lamina&3)*6+Math.floor(y*.18),t.span);
      if(t.mode===0||t.mode===1){
        if(row>t.interval*.53)bits|=FACE;
        if(row===1 && ((large>>>8)&7)>2)bits|=SEAM;
        if(t.mode===1&&row===4&&(h&31)<10)bits|=TICK;
        if(lead===0&&row>3&&row<t.interval-2&&((large>>>9)&3)===0)bits|=FRACTURE;
      }else if(t.mode===2||t.mode===3){
        const fac=mod(x+(t.mode===2?(y<<1):y)+tilt+wave,t.span+3);
        if(fac<Math.floor(t.span*.51))bits|=FACE;
        if((fac===0||row===2)&&((large>>>7)&7)>2)bits|=SEAM;
        if(fac===1&&row>4&&row<t.interval-2)bits|=FRACTURE;
      }else if(t.mode===4){
        const root=mod(x+Math.round(2*wave)+5*tilt+Math.floor(y*.27),t.span);
        if(row>4&&row<9)bits|=FACE;
        if(root===2&&((large>>>4)&3)!==0)bits|=SEAM;
        if(root===3||(root===11&&row===3))bits|=FRACTURE;
        if(root===0&&(row<3||row>8))bits|=TICK;
      }else{
        if(row<t.interval*.51)bits|=FACE;
        if(row===1)bits|=SEAM;
        if(lead===0&&row!==0)bits|=FRACTURE;
        if(lead===1&&row===3)bits|=TICK;
      }
      if((h&31)<3)bits|=PORE;
      if((h&127)===7 || ((x+2*y+wave)%17===2&&(h&15)<5))bits|=GLINT;
      if(mod(2*x+3*y+((large>>>10)&7),13)<3)bits|=CORE;
      if(mod(x+2*y,19)===8&&((large>>>11)&3)!==0) bits|=TICK;
      if((bits&SEAM)&&((h>>>3)&7)<3)tone++;
      out[i]=bits|Math.max(0,Math.min(15,tone));
    }
  }
  return out;
}

function paint(m, flags, above, below, left, right, p){
  let n=flags&15,v=0;
  const face=!!(flags&FACE), seam=!!(flags&SEAM), joint=!!(flags&FRACTURE), pore=!!(flags&PORE);
  const star=!!(flags&GLINT), core=!!(flags&CORE), tick=!!(flags&TICK);
  if(m===M.WATER){
    v=above!==m?(core?6:5):below!==m&&IS_SOLID[below]?7:face?1:0;
    if(v===0&&star)v=2;
  }else if(m===M.LAVA){
    v=above!==m?(core?6:5):joint?3:core?2:face?1:0;
    if(tick&&above===m)v=4;
  }else if(m===M.FIRE){
    v=IS_SOLID[below]||below===M.LAVA?(core?6:2):above===M.AIR&&!face?3:tick?4:face?5:1;
  }else if(m===M.STEAM){
    v=core?4:face?1:pore?3:0;if(!core&&above!==m)n-=2;
  }else if(m===M.COPPER){
    v=core?2:pore?3:face?1:0;
    if(star||core&&tick)v=6;
    if(above!==m&&(IS_SOLID[above]||above===M.AIR))n+=1;
  }else if(m===M.SILVER){
    v=joint?3:seam||tick?6:core?4:face?1:0;
    if(star)v=6;
    if(left===m&&above!==m)n++;
  }else if(m===M.EMBER){
    v=joint||pore?3:core?(tick||seam?6:4):face?1:0;
    if(star)v=6;
  }else if(m===M.RELIC){
    v=star||core?6:tick?4:face?1:0;n+=2;
  }else if(m===M.SAND||m===M.ASH){
    v=pore?3:star?4:seam||tick?2:face?1:0;
    if(!IS_SOLID[above]){v=core?4:5;n+=1;}
  }else if(m===M.TIMBER){
    v=tick&&seam?6:joint?3:seam?2:face?1:0;
    if(!IS_SOLID[above]){v=5;n++;}
    if(!IS_SOLID[below]&&IS_SOLID[above])n-=2;
  }else if(m===M.OBSIDIAN){
    v=joint?3:seam||core&&tick?4:face?1:0;
    if(star)v=6;
    if(!IS_SOLID[above]){v=5;n++;}
  }else if(m===M.BEDROCK){
    v=joint?3:seam?2:tick&&face?6:face?1:0;
    if(!IS_SOLID[above]||!IS_SOLID[left]){v=5;n-=2;}
  }else if(m===M.COAL){
    v=pore||joint?3:star?4:face?1:seam?2:0;
    if(!IS_SOLID[above]){v=5;n-=1;}
  }else{
    v=joint?3:seam?2:star?4:pore?7:face?1:0;
    if(!IS_SOLID[above]){
      v=above===M.LAVA?6:core&&above===M.AIR?5:2;
      n+=above===M.WATER?0:2;
    }else if(!IS_SOLID[below]){n-=3;if(!star)v=3;}
    else if(!IS_SOLID[left])n+=2;
    else if(!IS_SOLID[right])n-=2;
    else if(above!==m&&above===M.DIRT&&m===M.ROCK)n+=1;
  }
  return palette[p+m*B+v*TONES+Math.max(0,Math.min(15,n))];
}

/** One premultiplier-friendly RGBA image; arrays never escape the render cache. */
function paintTerrainChunk(target,cell,field,size,sector,borders=null,rect=null){
  const result=new Uint32Array(target.buffer,target.byteOffset,size*size);
  const p=(TERRAIN_BIOMES[sector]?sector:0)*SECTOR_SIZE;
  const {top,bottom,left,right}=borders||{};
  const x0=rect?.x0??0,y0=rect?.y0??0,x1=rect?.x1??size,y1=rect?.y1??size;
  for(let y=y0;y<y1;y++){
    const row=y*size;
    for(let x=x0;x<x1;x++){
      const i=row+x,m=cell[i];
      if(m===0){result[i]=0;continue;}
      const a=y>0?cell[i-size]:top?.[x]??m;
      const b=y<size-1?cell[i+size]:bottom?.[x]??m;
      const l=x>0?cell[i-1]:left?.[y]??m;
      const r=x<size-1?cell[i+1]:right?.[y]??m;
      result[i]=paint(m,field[i],a,b,l,r,p);
    }
  }
  return result;
}

function terrainPixelCSS(word){
  if(NATIVE_LE)return 'rgba('+(word&255)+','+((word>>>8)&255)+','+((word>>>16)&255)+','+(word>>>24)/255+')';
  return 'rgba('+(word>>>24)+','+((word>>>16)&255)+','+((word>>>8)&255)+','+(word&255)/255+')';
}

return { TERRAIN_BIOMES, createTerrainField, paintTerrainChunk, terrainPixelCSS };
})();
modules["world"] = (() => {
const { World: LegacyWorld, MAT, TILE, HARDNESS, MATERIAL_NAME } = modules["world-legacy"];
const { PLANET_WIDTH, PLANET_HEIGHT, PLANET_SURFACE, CHUNK_SIZE, HOME_ID, HOME_WIDTH, HOME_HEIGHT, planetMix, planetChunkKey, sectorIndexAt, planPlanet, generatePlanetChunk } = modules["planet-layout"];

const { createTerrainField, paintTerrainChunk, terrainPixelCSS } = modules["terrain-art"];


const PLANET_SIZE = Object.freeze({width: PLANET_WIDTH, height: PLANET_HEIGHT, surfaceY: PLANET_SURFACE});

const C = CHUNK_SIZE, NC = C*C, HOME_ART_CACHE = 48;
const M = MAT;
const SOLID = new Uint8Array([0,1,1,1,1,0,0,0,0,1,1,1,1,1,1,1,1,1]);
const MOBILE = new Uint8Array([0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1]);
const LIFE = { [M.FIRE]:29, [M.STEAM]:109 };
const RES = { [M.COPPER]:'copper',[M.SILVER]:'silver',[M.EMBER]:'ember',[M.RELIC]:'relic' };
const MAX_EDITS = 131072, MAX_SIM_W = 704, MAX_SIM_H = 448;
const finite=(a,b)=>Number.isFinite(a)?a:b;
const clamp=(a,min,max)=>Math.max(min,Math.min(max,a));
function seedOf(seed) {
  if(typeof seed==='number'&&Number.isFinite(seed))return planetMix(seed|0);
  let s=2166136261;
  for(const ch of String(seed??'ash-planet'))s=Math.imul(s^ch.codePointAt(0),16777619);
  return planetMix(s);
}
function newCanvas(){
  if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(C,C);
  if(typeof document!=='undefined' && document.createElement){
    const cv=document.createElement('canvas');cv.width=cv.height=C;return cv;
  }
  return null;
}
function intersectsRect(a,b) {
  return b.x<a.x+a.w && a.x<b.x+b.w && a.y<b.y+b.h && b.y<a.y+a.h;
}
function withinRect(x,y,r){
  return x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
}
function closestRect(x,y,r,rad){
  const nx=clamp(x,r.x,r.x+r.w),ny=clamp(y,r.y,r.y+r.h);
  return (x-nx)**2+(y-ny)**2<=rad**2;
}

/**
 * Sparse planetary grid. The original home delegates to LegacyWorld, preserving
 * all old locations and 768-wide save indices; only its internal seams open.
 * For tiny physics fixtures prefer LegacyWorld or pass width/height explicitly.
 */
class World{
  constructor(seed, options={}){
    if(options.legacy||options.mode==='legacy'||Number.isFinite(options.width)||Number.isFinite(options.height)){
      return new LegacyWorld(seed,options);
    }
    this.seed=seed??'ash-planet';
    this._seed=seedOf(this.seed);
    this.width=PLANET_WIDTH;this.height=PLANET_HEIGHT;
    this.level=clamp(Math.floor(finite(options.level,0)),0,999);
    this.surfaceY=PLANET_SURFACE;this.planetSurfaceY=PLANET_SURFACE;
    this.chunkSize=C;
    this.chunkLimit=clamp(Math.floor(finite(options.chunkLimit,finite(options.maxChunks,128))),8,512);
    this.coldLimit=clamp(Math.floor(finite(options.coldLimit,192)),0,512);
    this._chunks=new Map();
    this._cold=new Map(); // recently evicted physical changes; never all memory
    this._mined=new Set();
    this._mineByChunk=new Map();
    this._generated=0;this._evicted=0;this._pin=0;this._hot=null;this._tick=0;
    this._droppedEdits=0;this._sensorStable=new Map();
    this._legacy=new LegacyWorld(this.seed,{level:this.level});
    this._homeArt=new Map();
    // The old simulation owns all cells and continues to use its exact rules.
    // Listen only to material transitions so a single edited home pixel doesn't
    // trigger a repaint of every 64-tile chunk touched by an old 48-tile grid.
    const home=this._legacy;
    const replace=home._replace.bind(home);
    home._replace=(i,m,age)=>{
      const before=home._cells[i];
      replace(i,m,age);
      if(before!==m&&(this._homeArt.size||this._chunks.size))this._noteHomeArt(i,m);
    };
    const {atlas,layoutByChunk,roadByChunk,roadGeometry}=planPlanet(this._seed,this.level,this._legacy);
    this.atlas=atlas;this.sites=atlas.sites;this.sectors=atlas.sectors;
    this._layout=layoutByChunk;
    this._roads=roadByChunk;this._roadGeometry=roadGeometry;
    this._siteById=new Map(this.sites.map(s=>[s.id,s]));
    this.storyPoints=this.sites.flatMap(s=>s.storySites);
    this.points=this.sites.flatMap(s=>[s.station,...s.storySites]);
    this._points=new Map(this.points.map(p=>[p.id,p]));
    this._rooms=this.sites.flatMap(s=>s.rooms);
    this.activateSite(options.siteId??HOME_ID)||this.activateSite(HOME_ID);
  }

  site(id){return this._siteById.get(id)||null;}
  getSite(id){return this.site(id);}
  getPoint(id){return this._points.get(id)||null;}
  getStation(id=this.activeSiteId){return this.site(id)?.station??null;}
  getZoneAt(x,y){return this.sectors[sectorIndexAt(finite(x,0),finite(y,0))];}
  getBiomeAt(x,y){return this.getZoneAt(x,y).biome;}
  siteAt(x,y){return this.sites.find(s=>withinRect(x,y,s.bounds))||null;}
  getPhysicalSiteAt(x,y){return this.siteAt(x,y);}
  getStationAt(x,y,radius=28){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!(radius>=0))return null;
    let best=null,d2=radius*radius;
    for(const s of this.sites){
      const t=s.station, d=(t.x-x)**2+(t.y-y)**2;
      if(d<=d2){best=t;d2=d;}
    }
    return best;
  }
  getRouteFloor(id,x){
    const s=this._roadGeometry.get(id);
    if(!s||!Number.isFinite(x))return null;
    const j=Math.round(x)-s.x0;
    return j>=0&&j<s.floor.length?s.floor[j]:null;
  }
  getRouteAt(x,y,radius=45){
    if(!this._valid(x,y))return null;
    let best=null, gap=radius;
    const refs=this._roads.get(planetChunkKey(Math.floor(x/C),Math.floor(y/C)))??[];
    for(const ref of refs){
      const j=Math.floor(x)-ref.x0;
      if(j<0||j>=ref.floor.length)continue;
      const d=Math.abs(ref.floor[j]-y);
      if(d<=gap){best=ref.route;gap=d;}
    }
    return best;
  }
  getRoomsNear(x,y,radius=180){return this._rooms.filter(r=>closestRect(x,y,r,radius));}
  getSitesNear(x,y,radius=48){return this.points.filter(p=>(x-p.x)**2+(y-p.y)**2<=radius**2);}
  activateSite(id){
    const s=this.site(id);
    if(!s)return null;
    this.activeSite=s;this.activeSiteId=s.id;this.localSurfaceY=s.surfaceY;
    this.spawn=s.spawn;this.shop=s.shop;this.rooms=s.rooms;
    return s;
  }
  debugStats(){
    return {
      virtualCells:this.width*this.height,
      chunkSize:C, residentChunks:this._chunks.size, chunkLimit:this.chunkLimit,
      coldChunks:this._cold.size, coldLimit:this.coldLimit, generatedChunks:this._generated,
      evictedChunks:this._evicted, minedCells:this._mined.size, editLimit:MAX_EDITS,
      droppedEdits:this._droppedEdits,
      scratchCells:this._sim?.width*this._sim?.height||0,
      homeArtChunks:this._homeArt.size, corridorIndexChunks:this._roads.size,
    };
  }
  get stats(){return this.debugStats();}

  _valid(x,y){return x>=0&&y>=0&&x<this.width&&y<this.height;}
  _interior(x,y){return x>=3&&y>=0&&x<this.width-3&&y<this.height-4;}
  _home(x,y){return x<HOME_WIDTH&&y<HOME_HEIGHT;}
  _idx(x,y){return (y%C)*C+(x%C);}

  _chunk(cx,cy) {
    const key=planetChunkKey(cx,cy);
    if(this._hot?.key===key)return this._hot;
    let q=this._chunks.get(key);
    if(q){
      this._chunks.delete(key);this._chunks.set(key,q);
      this._hot=q;return q;
    }
    const a=new Uint8Array(NC),style=new Uint8Array(NC);
    const sector=sectorIndexAt(cx*C+C/2,cy*C+C/2);
    generatePlanetChunk(cx,cy,a,style,this._seed,this.level,this.sectors,this._layout.get(key),this._roads.get(key));
    const initial=a.slice(),life=new Uint8Array(NC);
    for(let i=0;i<NC;i++)life[i]=LIFE[a[i]]||0;
    const mined=this._mineByChunk.get(key);
    if(mined)for(const i of mined)if(Number.isFinite(HARDNESS[a[i]])){a[i]=M.AIR;life[i]=0;}
    const saved=this._cold.get(key);
    if(saved) {
      this._cold.delete(key);
      for(const s of saved){const i=s>>>12;a[i]=(s>>>7)&31;life[i]=s&127;}
    }
    let mobile=0;
    for(let i=0;i<NC;i++)mobile+=MOBILE[a[i]];
    q={key,cx,cy,sector,cell:a,style,initial,life,mobile,dirty:true,changed:!!saved,canvas:null};
    this._generated++;
    this._chunks.set(key,q);this._hot=q;
    if(!this._pin)this._evict();
    return q;
  }
  _evict(){
    while(this._chunks.size>this.chunkLimit){
      const [key,q]=this._chunks.entries().next().value;
      this._chunks.delete(key);this._evicted++;
      if(this._hot===q)this._hot=null;
      if(!q.changed||!this.coldLimit)continue;
      const s=[], mined=this._mineByChunk.get(key);
      for(let i=0;i<NC;i++){
        const m=q.cell[i], a=q.life[i], before=q.initial[i];
        if(mined?.has(i)&&m===M.AIR)continue;
        if(m!==before||a!==(LIFE[before]||0))s.push((i<<12)|(m<<7)|a);
      }
      if(!s.length)continue;
      this._cold.set(key,Uint32Array.from(s));
      while(this._cold.size>this.coldLimit)this._cold.delete(this._cold.keys().next().value);
    }
  }
  _write(q,i,m,age=LIFE[m]||0){
    const before=q.cell[i];
    if(before!==m){
      q.cell[i]=m;q.mobile+=MOBILE[m]-MOBILE[before];q.changed=true;
      const x=i%C,y=Math.floor(i/C);
      this._artRect(q,x,y,1);
      if(x===0&&q.cx>0)this._artDirty(q.cx-1,q.cy,C-1,y);
      else if(x===C-1&&q.cx<this.width/C-1)this._artDirty(q.cx+1,q.cy,0,y);
      if(y===0&&q.cy>0)this._artDirty(q.cx,q.cy-1,x,C-1);
      else if(y===C-1&&q.cy<this.height/C-1)this._artDirty(q.cx,q.cy+1,x,0);
    }
    if(q.life[i]!==age){q.life[i]=age;q.changed=true;}
  }
  get(x,y){
    x=Math.floor(x);y=Math.floor(y);
    if(!this._valid(x,y))return M.BEDROCK;
    if(this._home(x,y))return this._legacy.get(x,y);
    return this._chunk(Math.floor(x/C),Math.floor(y/C)).cell[this._idx(x,y)];
  }
  isSolid(x,y){return !!SOLID[this.get(x,y)];}
  set(x,y,m){
    x=Math.floor(x);y=Math.floor(y);
    if(!this._interior(x,y)||!Number.isInteger(m)||m<0||m>M.ASH)return false;
    if(this._home(x,y))return this._legacy.set(x,y,m);
    this._write(this._chunk(Math.floor(x/C),Math.floor(y/C)),this._idx(x,y),m);
    return true;
  }
  _remember(x,y,q,i){
    const gid=y*this.width+x;
    if(this._mined.has(gid))return 0;
    if(this._mined.size>=MAX_EDITS){this._droppedEdits++;return 0;}
    this._mined.add(gid);
    const key=q?.key??planetChunkKey(Math.floor(x/C),Math.floor(y/C));
    let set=this._mineByChunk.get(key);
    if(!set){set=new Set();this._mineByChunk.set(key,set);}
    set.add(i??this._idx(x,y));
    return 1;
  }
  mine(x,y,power=1){
    x=Math.floor(x);y=Math.floor(y);
    if(!this._interior(x,y))return null;
    if(this._home(x,y))return this._legacy.mine(x,y,power);
    const q=this._chunk(Math.floor(x/C),Math.floor(y/C)),i=this._idx(x,y),m=q.cell[i];
    if(!Number.isFinite(HARDNESS[m])||!(power>=HARDNESS[m]))return null;
    this._write(q,i,M.AIR);this._remember(x,y,q,i);
    return RES[m]?{material:m,resource:RES[m]}:{material:m};
  }
  serializeMined(){
    return {v:2,home:this._legacy.serializeMined(),cells:Array.from(this._mined).sort((a,b)=>a-b)};
  }
  restoreMined(edits){
    if(Array.isArray(edits))return this._legacy.restoreMined(edits);
    if(!edits||edits.v!==2)return 0;
    let restored=this._legacy.restoreMined(edits.home);
    if(!Array.isArray(edits.cells))return restored;
    for(let k=0;k<Math.min(edits.cells.length,MAX_EDITS*2)&&this._mined.size<MAX_EDITS;k++){
      const i=edits.cells[k];
      if(!Number.isSafeInteger(i)||i<0||i>=this.width*this.height)continue;
      const y=Math.floor(i/this.width), x=i%this.width;
      if(!this._interior(x,y)||this._home(x,y)||this._mined.has(i))continue;
      const key=planetChunkKey(Math.floor(x/C),Math.floor(y/C)), q=this._chunks.get(key);
      const cell=this._idx(x,y);
      restored+=this._remember(x,y,q,cell);
      if(q&&Number.isFinite(HARDNESS[q.cell[cell]]))this._write(q,cell,M.AIR);
    }
    return restored;
  }
  openGate(id){
    const p=this.getPoint(id),r=p?.gateRect;
    if(!r)return false;
    for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)this.mine(x,y,99);
    return true;
  }
  readSensor(id){
    const p=this.getPoint(id),r=p?.sensorRect;
    if(!r||!p.sensor)return null;
    let count=0;
    for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(this.get(x,y)===p.sensor.material)count++;
    const spec=p.sensor, raw=(spec.min==null||count>=spec.min)&&(spec.max==null||count<=spec.max);
    return {count,ready:raw,stableSteps:this._sensorStable.get(p.id)||0};
  }

  _parts(x0,y0,x1,y1){
    const parts=[];
    for(let cy=Math.floor(y0/C);cy<=Math.floor((y1-1)/C);cy++){
      for(let cx=Math.floor(x0/C);cx<=Math.floor((x1-1)/C);cx++){
        const bx=cx*C,by=cy*C;
        const left=Math.max(x0,bx),top=Math.max(y0,by),right=Math.min(x1,bx+C),bottom=Math.min(y1,by+C);
        if(right<=HOME_WIDTH&&bottom<=HOME_HEIGHT)continue;
        parts.push({q:this._chunk(cx,cy),bx,by,left,top,right,bottom});
      }
    }
    return parts;
  }
  _scratch(w,h){
    const W=w+7,H=h+4,N=W*H;
    let a=this._sim;
    if(!a||a.width!==W||a.height!==H){
      // Run the original verified per-cell simulation on a small composite
      // window. Distant chunks are not scanned and seams have no fake walls.
      a=Object.create(LegacyWorld.prototype);
      Object.assign(a,{width:W,height:H,_cells:new Uint8Array(N),_life:new Uint8Array(N),
        _seen:new Uint32Array(N),_activeRows:new Uint16Array(H),_chunkW:Math.ceil(W/48),
        _dirty:new Uint8Array(Math.ceil(W/48)*Math.ceil(H/48))});
      this._sim=a;
    }
    a._cells.fill(M.BEDROCK);a._life.fill(0);a._activeRows.fill(0);
    return a;
  }
  step(area={}){
    const x=finite(area.x,this.spawn.x-110),y=finite(area.y,this.spawn.y-90);
    const w=Math.min(MAX_SIM_W,finite(area.w,320)),h=Math.min(MAX_SIM_H,finite(area.h,210));
    const x0=Math.max(0,Math.floor(x)),y0=Math.max(0,Math.floor(y));
    const x1=Math.min(this.width,Math.ceil(x+w)),y1=Math.min(this.height,Math.ceil(y+h));
    if(x1<=x0||y1<=y0)return [];
    // Only use the fast old-world routine wholly inside its old simulation
    // boundary. Mix silt/water across both open seams in the same tick.
    const home=this._legacy, homeX1=Math.min(x1,HOME_WIDTH), homeY1=Math.min(y1,HOME_HEIGHT);
    const includesHome=x0<homeX1&&y0<homeY1;
    if(includesHome&&x1<=HOME_WIDTH-3&&y1<=HOME_HEIGHT-4){
      home.step({x:x0,y:y0,w:x1-x0,h:y1-y0});
      return [];
    }
    this._pin++;
    const events=[];
    try{
      const parts=this._parts(x0,y0,x1,y1);
      let mobileHome=false;
      if(includesHome)for(let ry=y0;ry<homeY1&&!mobileHome;ry++)mobileHome=home._activeRows[ry]>0;
      if(!mobileHome&&!parts.some(p=>p.q.mobile))return events;
      const a=this._scratch(x1-x0,y1-y0);
      const W=a.width,N=a._cells;
      if(includesHome)for(let ry=y0;ry<homeY1;ry++){
        const from=ry*HOME_WIDTH+x0,end=from+homeX1-x0,to=(ry-y0)*W+3;
        N.set(home._cells.subarray(from,end),to);
        if(home._activeRows[ry]){
          a._life.set(home._life.subarray(from,end),to);
          for(let i=from;i<end;i++)a._activeRows[ry-y0]+=MOBILE[home._cells[i]];
        }
      }
      for(const p of parts) {
        const {q,bx,by,left,top,right,bottom}=p;
        for(let ry=top;ry<bottom;ry++){
          const lx=ry<HOME_HEIGHT?Math.max(left,HOME_WIDTH):left;
          if(lx>=right)continue;
          const from=(ry-by)*C+lx-bx,to=(ry-y0)*W+lx-x0+3;
          N.set(q.cell.subarray(from,from+right-lx),to);
          if(q.mobile){
            a._life.set(q.life.subarray(from,from+right-lx),to);
            let tally=0;
            for(let i=from;i<from+right-lx;i++)tally+=MOBILE[q.cell[i]];
            a._activeRows[ry-y0]+=tally;
          }
        }
      }
      a._seed=planetMix(this._seed ^ Math.imul(x0,91771) ^ Math.imul(y0,66973));
      a._tick=this._tick; a.surfaceY=PLANET_SURFACE-y0;
      a.step({x:3,y:0,w:x1-x0,h:y1-y0});
      this._tick=a._tick;
      if(includesHome)for(let ry=y0;ry<homeY1;ry++){
        let from=(ry-y0)*W+3,to=ry*HOME_WIDTH+x0;
        const end=from+homeX1-x0;
        for(;from<end;from++,to++){
          const m=N[from],age=a._life[from];
          if(m!==home._cells[to]||age!==home._life[to])home._replace(to,m,age);
        }
      }
      for(const p of parts) {
        const {q,bx,by,left,top,right,bottom}=p;
        for(let ry=top;ry<bottom;ry++){
          const lx=ry<HOME_HEIGHT?Math.max(left,HOME_WIDTH):left;
          if(lx>=right)continue;
          let from=(ry-y0)*W+lx-x0+3,to=(ry-by)*C+lx-bx;
          const end=from+right-lx;
          for(;from<end;from++,to++){
            const m=N[from],age=a._life[from];
            if(m!==q.cell[to]||age!==q.life[to])this._write(q,to,m,age);
          }
        }
      }
      for(const p of this.storyPoints){
        if(!p.sensorRect||!intersectsRect(p.sensorRect,{x:x0,y:y0,w:x1-x0,h:y1-y0}))continue;
        const data=this.readSensor(p.id),prev=this._sensorStable.get(p.id)||0;
        const n=data.ready?Math.min(255,prev+1):0;
        this._sensorStable.set(p.id,n);
        if(n===12)events.push({type:'sensor_ready',id:p.id,siteId:p.siteId,count:data.count});
      }
    }finally{
      this._pin--;
      if(!this._pin)this._evict();
    }
    return events;
  }

  _artRect(q,x,y,pad){
    q.dirty=true;
    // Existing image data is retained. Mine edits usually touch only one
    // narrow strip instead of the entire 4096-pixel bitmap.
    if(!q.canvas&&!q.fallback)return;
    const r=q.artBox??(q.artBox={x0:C,y0:C,x1:0,y1:0});
    r.x0=Math.max(0,Math.min(r.x0,x-pad));r.y0=Math.max(0,Math.min(r.y0,y-pad));
    r.x1=Math.min(C,Math.max(r.x1,x+pad+1));r.y1=Math.min(C,Math.max(r.y1,y+pad+1));
  }
  _artDirty(cx,cy,x,y) {
    const key=planetChunkKey(cx,cy);
    const p=this._chunks.get(key),home=this._homeArt.get(key);
    if(p){p.edgeDirty=true;this._artRect(p,x,y,0);}
    if(home){home.edgeDirty=true;this._artRect(home,x,y,0);}
  }
  _noteHomeArt(i,m){
    const y=Math.floor(i/HOME_WIDTH),x=i-y*HOME_WIDTH,cx=Math.floor(x/C),cy=Math.floor(y/C);
    const dx=x-cx*C,dy=y-cy*C;
    const q=this._homeArt.get(planetChunkKey(cx,cy));
    if(q){
      if(!q.copyDirty)q.cell[dy*C+dx]=m;
      this._artRect(q,dx,dy,1);
    }
    if(dx===0&&cx>0)this._dirtyHome(cx-1,cy,C-1,dy);
    else if(dx===C-1&&x+1<HOME_WIDTH)this._dirtyHome(cx+1,cy,0,dy);
    else if(x===HOME_WIDTH-1)this._artDirty(cx+1,cy,0,dy);
    if(dy===0&&cy>0)this._dirtyHome(cx,cy-1,dx,C-1);
    else if(dy===C-1&&y+1<HOME_HEIGHT)this._dirtyHome(cx,cy+1,dx,0);
  }
  _dirtyHome(cx,cy,x,y){
    const q=this._homeArt.get(planetChunkKey(cx,cy));
    if(q){q.edgeDirty=true;this._artRect(q,x,y,0);}
  }
  _homeChunk(cx,cy){
    const key=planetChunkKey(cx,cy);
    let q=this._homeArt.get(key);
    if(q)this._homeArt.delete(key);
    else q={cx,cy,sector:0,cell:new Uint8Array(NC),copyDirty:true,dirty:true,home:true};
    this._homeArt.set(key,q);
    if(this._homeArt.size>HOME_ART_CACHE)this._homeArt.delete(this._homeArt.keys().next().value);
    return q;
  }
  _homeParts(x0,y0,x1,y1){
    const parts=[],ex=Math.min(x1,HOME_WIDTH),ey=Math.min(y1,HOME_HEIGHT);
    if(x0>=ex||y0>=ey)return parts;
    for(let cy=Math.floor(y0/C);cy<=Math.floor((ey-1)/C);cy++){
      for(let cx=Math.floor(x0/C);cx<=Math.floor((ex-1)/C);cx++){
        const bx=cx*C,by=cy*C;
        parts.push({q:this._homeChunk(cx,cy),bx,by,left:Math.max(x0,bx),top:Math.max(y0,by),
          right:Math.min(ex,bx+C),bottom:Math.min(ey,by+C)});
      }
    }
    return parts;
  }
  _painter(q,target,rect=null){
    const bx=q.cx*C,by=q.cy*C;
    if(q.copyDirty){
      const base=this._legacy._cells;
      for(let row=0;row<C&&by+row<HOME_HEIGHT;row++){
        const index=(by+row)*HOME_WIDTH+bx;
        q.cell.set(base.subarray(index,index+C),row*C);
      }
      q.copyDirty=false;
    }
    if(!q.artField)q.artField=createTerrainField(bx,by,C,q.sector,this._seed);
    if(!q.artEdges||q.edgeDirty){
      const e=q.artEdges??(q.artEdges={top:new Uint8Array(C), bottom:new Uint8Array(C),
        left:new Uint8Array(C), right:new Uint8Array(C)});
      for(let i=0;i<C;i++)e.top[i]=this.get(bx+i,by-1);
      for(let i=0;i<C;i++)e.bottom[i]=this.get(bx+i,by+C);
      for(let i=0;i<C;i++)e.left[i]=this.get(bx-1,by+i);
      for(let i=0;i<C;i++)e.right[i]=this.get(bx+C,by+i);
      q.edgeDirty=false;
    }
    return paintTerrainChunk(target,q.cell,q.artField,C,q.sector,q.artEdges,rect);
  }
  _renderChunk(q){
    if(!q.canvas){
      const cv=newCanvas(),ctx=cv?.getContext('2d',{alpha:true});
      if(!ctx)return null;
      q.canvas={cv,ctx,pixels:ctx.createImageData(C,C)};
      q.dirty=true;q.artBox=null;
    }
    if(!q.dirty)return q.canvas.cv;
    const {cv,ctx,pixels}=q.canvas, r=q.artBox;
    this._painter(q,pixels.data,r);
    if(r)ctx.putImageData(pixels,0,0,r.x0,r.y0,r.x1-r.x0,r.y1-r.y0);
    else ctx.putImageData(pixels,0,0);
    q.dirty=false;q.artBox=null;q.fallback=null;return cv;
  }
  _directChunk(ctx,p,vx,vy){
    const {q,bx,by,left,top,right,bottom}=p;
    if(q.dirty||!q.fallback){
      const bytes=q.fallbackBytes??new Uint8ClampedArray(NC*4);
      const r=q.fallback?q.artBox:null;
      q.fallback=this._painter(q,bytes,r);q.fallbackBytes=bytes;
      if(!q.canvas){q.dirty=false;q.artBox=null;}
    }
    for(let y=top;y<bottom;y++){
      for(let x=left;x<right;x++){
        const i=(y-by)*C+x-bx,word=q.fallback[i];
        if(!word)continue;
        ctx.fillStyle=terrainPixelCSS(word);ctx.fillRect(x-vx,y-vy,1,1);
      }
    }
  }
  draw(ctx,area={},_motion={}){
    const vx=Math.floor(finite(area.x,0)),vy=Math.floor(finite(area.y,0));
    // Neither the raster bounds nor a changed camera can pin the whole planet.
    const W=clamp(finite(area.w,ctx.canvas?.width??320),0,2048);
    const H=clamp(finite(area.h,ctx.canvas?.height??210),0,1200);
    const x0=Math.max(0,vx),y0=Math.max(0,vy),x1=Math.min(this.width,vx+Math.ceil(W)),y1=Math.min(this.height,vy+Math.ceil(H));
    if(x1<=x0||y1<=y0)return;
    const raster=typeof ctx.drawImage==='function'&&(typeof OffscreenCanvas==='function'||typeof document!=='undefined');
    this._pin++;
    try {
      const parts=this._homeParts(x0,y0,x1,y1);
      if(x1>HOME_WIDTH||y1>HOME_HEIGHT)parts.push(...this._parts(x0,y0,x1,y1));
      if(!raster)ctx.save?.();
      for(const p of parts){
        const {q,bx,by,left,top,right,bottom}=p;
        const cv=raster?this._renderChunk(q):null;
        if(cv){
          ctx.drawImage(cv,left-bx,top-by,right-left,bottom-top,left-vx,top-vy,right-left,bottom-top);
        }else if(typeof ctx.fillRect==='function')this._directChunk(ctx,p,vx,vy);
      }
      if(!raster)ctx.restore?.();
    }finally{
      this._pin--;
      if(!this._pin)this._evict();
    }
  }
}

return { PLANET_SIZE, World, LegacyWorld, MAT, TILE, HARDNESS, MATERIAL_NAME };
})();
modules["engine"] = (() => {
const { HARDNESS, MAT } = modules["world"];

const W = 8, H = 12;
const EPS = 0.001;
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const toward = (x, target, delta) => x + clamp(target - x, -delta, delta);
const finite = (x, fallback) => Number.isFinite(x) ? x : fallback;
const overlap = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const ore = (m) =>
  m === MAT.COPPER || m === MAT.SILVER || m === MAT.EMBER || m === MAT.RELIC;
const DRILL_POWER_STEPS = [1, 2, 3, 5, 7, 8, 9, 10, 11, 12];
const ORE_RATE_STEPS = [4.8, 5.2, 5.6, 6.1, 6.8, 7.0, 7.2, 7.4, 7.6, 7.8];
const spaceForOre = (stats) => Number.isFinite(stats.bagFree) ? Math.max(0, Math.floor(stats.bagFree)) : Infinity;
function defaultOreRate(power) {
  let index = 0;
  for (let i = 1; i < DRILL_POWER_STEPS.length && power >= DRILL_POWER_STEPS[i]; i++) index = i;
  return ORE_RATE_STEPS[index];
}

const ENEMIES = {
  crawler: { w: 10, h: 6, hp: 3, speed: 33, hit: 12, color: "#d5a361" },
  wisp: { w: 8, h: 8, hp: 3, speed: 38, hit: 12, color: "#87e8df" },
  brute: { w: 13, h: 12, hp: 8, speed: 22, hit: 17, color: "#ed8b57" },
};
const ROOM_ROSTERS = {
  coal: ["crawler", "crawler"],
  water: ["wisp", "crawler", "wisp"],
  lava: ["brute", "wisp", "crawler"],
  relic: ["brute", "wisp", "brute", "crawler"],
};
const ROOM_BIOME = {
  "coal-gallery": "coal",
  "glass-cistern": "water",
  "ember-vault": "lava",
  "relic-foundry": "relic",
};
const CHIP_COLORS = new Map([
  [MAT.COPPER, "#f3a55c"], [MAT.SILVER, "#caeff7"], [MAT.EMBER, "#ffa45a"],
  [MAT.RELIC, "#dfadff"], [MAT.DIRT, "#bb8962"], [MAT.ROCK, "#a2a0ab"],
  [MAT.SAND, "#d7b770"], [MAT.OBSIDIAN, "#bd79c3"], [MAT.COAL, "#736b7f"],
  [MAT.TIMBER, "#c59369"], [MAT.BASALT, "#a48c85"], [MAT.ASH, "#b9a4aa"],
]);

class Engine {
  constructor(world) {
    this.world = world;
    this.player = { kind: "player", w: W, h: H };
    this.enemies = [];
    this.particles = [];
    this.roomsSeen = new Set();
    this._roomEnemies = new Map();
    this._localRooms = [];
    this._roomBucket = "";
    this.checkpoint = null;
    this.tick = 0;
    this.time = 0;
    this.fxSeed = 0x3bc2bded;
    this.shake = 0;
    this.pulseDuration = 0;
    this.pulseRemaining = 0;
    this.pulse = null;
    this.drillTarget = null;
    this.drillClock = 0;
    this.respawn();
  }

  // Player and camera coordinates are logical pixels. Each terrain cell is 1×1.
  _collides(body, x = body.x, y = body.y) {
    const left = Math.floor(x + EPS), right = Math.floor(x + body.w - EPS);
    const top = Math.floor(y + EPS), bottom = Math.floor(y + body.h - EPS);
    for (let cy = top; cy <= bottom; cy++) {
      for (let cx = left; cx <= right; cx++) {
        if (this.world.isSolid(cx, cy)) return true;
      }
    }
    return false;
  }

  _grounded(body) {
    return this._collides(body, body.x, body.y + 0.26);
  }

  _axis(body, amount, axis, canStep = false) {
    // Sweep in at most one-cell increments to prevent tunneling through pixel walls.
    const direction = Math.sign(amount);
    let remain = Math.abs(amount);
    const horizontal = axis === "x";
    const collide = (v) => horizontal
      ? this._collides(body, v, body.y) : this._collides(body, body.x, v);
    while (remain > EPS) {
      const slice = Math.min(1, remain);
      const target = body[axis] + direction * slice;
      if (!collide(target)) {
        body[axis] = target;
        remain -= slice;
        continue;
      }
      if (horizontal && canStep) {
        let stepped = false;
        for (let rise = 1; rise <= 2; rise++) {
          if (this._collides(body, body.x, body.y - rise)) break;
          if (this._collides(body, target, body.y - rise)) continue;
          body.x = target;
          body.y -= rise;
          remain -= slice;
          stepped = true;
          break;
        }
        if (stepped) continue;
      }
      // Finish close to the actual boundary rather than leaving an air gap.
      let lo = 0, hi = slice;
      for (let i = 0; i < 8; i++) {
        const middle = (lo + hi) / 2;
        if (collide(body[axis] + direction * middle)) hi = middle;
        else lo = middle;
      }
      body[axis] += direction * lo;
      return true;
    }
    return false;
  }

  _move(body, dt, canStep = body.grounded) {
    const wall = this._axis(body, body.vx * dt, "x", canStep);
    if (wall) body.vx = 0;
    const fall = body.vy;
    const ceilingOrFloor = this._axis(body, fall * dt, "y");
    body.grounded = fall >= 0 && (ceilingOrFloor || this._grounded(body));
    if (ceilingOrFloor) body.vy = 0;
    return { wall, fall };
  }

  _liquids(body) {
    let water = 0, lava = 0, fire = 0, steam = 0;
    for (const fy of [0.18, 0.53, 0.94]) {
      for (const fx of [0.22, 0.5, 0.78]) {
        const m = this.world.get(Math.floor(body.x + body.w * fx), Math.floor(body.y + body.h * fy));
        if (m === MAT.WATER) water++;
        else if (m === MAT.LAVA) lava++;
        else if (m === MAT.FIRE) fire++;
        else if (m === MAT.STEAM) steam++;
      }
    }
    return { water, lava, fire, steam };
  }

  _spawnPoint() {
    const p = this.player;
    const { x, y } = this.checkpoint || this.world.spawn;
    let firstSafe = null;
    for (let radius = 0; radius <= 24; radius++) {
      for (const [dx, dy] of radius
        ? [[0, -radius], [-radius, 0], [radius, 0], [-radius, -radius], [radius, -radius]]
        : [[0, 0]]) {
        const spot = { x: x + dx, y: y + dy };
        if (!this._withinWorld(spot) || this._collides(p, spot.x, spot.y)) continue;
        const zone = this._liquids({ ...spot, w: W, h: H });
        if (zone.fire || zone.lava || zone.steam >= 5) continue;
        if (this._collides(p, spot.x, spot.y + 0.26)) return spot;
        firstSafe ??= spot;
      }
    }
    // A player may mine the floor directly below a station. Prefer the
    // nearest dry supported edge, without repairing or consuming any tiles.
    return firstSafe || { x, y };
  }

  _positionAtStation() {
    const p = this.player;
    Object.assign(p, this._spawnPoint(), {
      vx: 0, vy: 0, facing: 1, drilling: false, inWater: false, inLava: false,
      coyote: 0, jumpBuffer: 0, swimTimer: 0,
      drillX: 1, drillY: 0, drillMode: "extract",
    });
    p.grounded = this._grounded(p);
    this.drillClock = 0;
    this.drillTarget = null;
    this.drillX = 1;
    this.drillY = 0;
    this._oreCandidates = [];
    this._oreContact = null;
    this._oreTail = null;
    this._oreProgress = 0;
    this._setExtraction("idle", "extract");
    this.pulse = null;
    this.particles.length = 0;
    this.shake = 0;
  }

  setCheckpoint(station) {
    const at = station?.spawn || station;
    if (!this._withinWorld(at)) return false;
    this.checkpoint = { x: at.x, y: at.y };
    return true;
  }

  _withinWorld(at) {
    return Number.isFinite(at?.x) && Number.isFinite(at?.y) && at.x >= 0 && at.y >= 0
      && at.x + this.player.w <= this.world.width && at.y + this.player.h <= this.world.height;
  }

  restorePosition(saved, stats = {}) {
    // Terrain edits and gates are restored by the caller first. An invalid
    // pose leaves the miner at the checkpoint, but does not heal away damage.
    if (!saved || typeof saved !== "object") return false;
    const p = this.player;
    p.maxHp = Math.max(1, finite(stats.maxHp, p.maxHp));
    if (Number.isFinite(saved.hp) && saved.hp > 0) p.hp = clamp(saved.hp, 1, p.maxHp);
    if (!this._withinWorld(saved) || this._collides(p, saved.x, saved.y)) return false;
    const sample = this._liquids({ x: saved.x, y: saved.y, w: p.w, h: p.h });
    if (sample.lava || sample.fire || sample.steam >= 5) return false;
    Object.assign(p, { x: saved.x, y: saved.y, vx: 0, vy: 0, drilling: false, dead: false,
      coyote: 0, jumpBuffer: 0, swimTimer: 0, hurtFlash: 0, inWater: sample.water > 2, inLava: false });
    p.grounded = this._grounded(p);
    this.drillTarget = null;
    this._oreCandidates = [];
    this._resetOreContact();
    this._setExtraction("idle", p.drillMode);
    this._syncRooms(true);
    return true;
  }

  respawn(stats = {}) {
    const p = this.player;
    this._positionAtStation();
    p.maxHp = Math.max(1, finite(stats.maxHp, finite(p.maxHp, 100)));
    p.hp = p.maxHp;
    p.invulnerable = 0.6;
    p.hurtFlash = 0;
    p.dead = false;
    this.pulseRemaining = 0;
    this.pulseDuration = 0;
    this._syncRooms(true);
    return p;
  }

  enterSite(stats = {}) {
    // Only an explicit station transfer moves the actor. Changing World
    // location during a walk leaves both the pose and the checkpoint alone.
    this.setCheckpoint(this.world.getStation?.() || this.world.spawn);
    const p = this.player;
    if (p.dead) return this.respawn(stats);
    const maxHp = Math.max(1, finite(stats.maxHp, p.maxHp));
    p.hp = clamp(p.hp + maxHp - p.maxHp, 1, maxHp);
    p.maxHp = maxHp;
    this._positionAtStation();
    p.invulnerable = Math.max(p.invulnerable, 0.4);
    p.hurtFlash = 0;
    this._syncRooms(true);
    return p;
  }

  recall() {
    const p = this.player;
    if (p.dead) return false;
    this._positionAtStation();
    this._syncRooms(true);
    p.hurtFlash = 0;
    p.invulnerable = Math.max(p.invulnerable, 0.35);
    this._burst(p.x + p.w / 2, p.y + p.h / 2, "#c1f8f2", 15, 30, 4);
    return true;
  }

  _zone(x, y) {
    return this.world.getPhysicalSiteAt?.(x, y)?.id ?? this.world.siteAt?.(x, y)?.id ??
      this.world.getZoneAt?.(x, y)?.id ?? this.world.activeSiteId ?? undefined;
  }

  _actorZone() {
    const p = this.player, x = p.x + p.w / 2, y = p.y + p.h / 2;
    return this.world.getPhysicalSiteAt?.(x, y)?.id ?? this.world.siteAt?.(x, y)?.id ?? null;
  }

  _syncRooms(force = false) {
    const p = this.player;
    const x = p.x + p.w / 2, y = p.y + p.h / 2;
    const bucket = Math.floor(x / 48) + ":" + Math.floor(y / 48);
    if (!force && bucket === this._roomBucket) return;
    this._roomBucket = bucket;
    this._localRooms = this.world.getRoomsNear?.(x, y, 195) || this.world.rooms || [];
    this._populateRooms(this._localRooms);
    this.enemies = this._localRooms.flatMap((room) => this._roomEnemies.get(room.id) || []);
  }

  nearStation(station) {
    const p = this.player, x = p.x + p.w / 2, y = p.y + p.h / 2;
    return !p.dead && Number.isFinite(station?.x) && Number.isFinite(station?.y) &&
      Math.abs(x - station.x) <= 25 && Math.abs(y - station.y) <= 12 &&
      this._lineClear(x, y, station.x, station.y);
  }

  getNearbyStorySite(allowed) {
    const p = this.player;
    if (p.dead) return null;
    const ids = Array.isArray(allowed) ? allowed : allowed?.sites || (allowed?.site ? [allowed.site] : []);
    if (!ids.length) return null;
    const x = p.x + p.w / 2, y = p.y + p.h / 2;
    let best = null, distance = Infinity;
    for (const point of this.world.getSitesNear?.(x, y, 40) || []) {
      if (point.type !== "storyPoint" || !ids.includes(point.id)) continue;
      if (allowed?.zone && allowed.zone !== "*" && point.siteId !== allowed.zone) continue;
      const d = Math.hypot(point.x - x, point.y - y);
      if (d > clamp(finite(point.radius, 16), 10, 27) || d >= distance) continue;
      if (!this._lineClear(x, y, point.x, point.y)) continue;
      best = point;
      distance = d;
    }
    return best;
  }

  interact(request) {
    const point = this.getNearbyStorySite(request);
    if (!point) return null;
    const type = request?.event || "interaction";
    const sensorId = request?.sensor === true ? point.id : request?.sensor;
    let sensorReady;
    if (sensorId) {
      const reading = this.world.readSensor?.(sensorId);
      sensorReady = Boolean(reading?.ready && (reading.stableSteps == null || reading.stableSteps >= 12));
      if (!sensorReady) {
        const signal = reading ? " Показание: " + reading.count + "." : "";
        return { ok: false, message: "Датчик ещё не готов. Попробуй проверить его чуть позже." + signal };
      }
    }
    return { type, zone: point.siteId || this._zone(point.x, point.y), id: point.id, site: point.id,
      kind: request?.kind, item: request?.item, sensorReady };
  }

  _populateRooms(rooms) {
    // Only prepare encounters near the current simulation view, not the planet.
    const difficulty = Math.log2(1 + clamp(finite(this.world.level, 0), 0, 999));
    for (const [roomIndex, room] of rooms.entries()) {
      if (this._roomEnemies.has(room.id)) continue;
      const locals = [];
      this._roomEnemies.set(room.id, locals);
      const biome = room.biome || ROOM_BIOME[room.id];
      const zone = room.siteId || room.zone || this._zone(room.spawnX, room.spawnY);
      const planetRoom = Boolean(room.siteId);
      const deepRoom = planetRoom && room.id.endsWith("-deep");
      const roster = [...(ROOM_ROSTERS[biome] || ["crawler", "wisp"])];
      if (deepRoom && zone !== "lift-town" && !roster.includes("brute")) roster.push("brute");
      const bossIndex = deepRoom ? roster.indexOf("brute") : -1;
      for (const [i, kind] of roster.entries()) {
        const spec = ENEMIES[kind];
        const phase = (1 + i * 1.37 + roomIndex * 0.73) % TAU;
        const preferences = [0, 20, -21, 35];
        const midX = finite(room.spawnX, room.x + room.w * 0.55);
        const floorY = finite(room.spawnY, room.y + room.h * 0.65) + H;
        const startX = Math.round(clamp(midX + preferences[i], room.x + 1, room.x + room.w - spec.w - 1));
        const startY = Math.round(clamp(floorY - spec.h - (kind === "wisp" ? 8 : 0), room.y + 1, room.y + room.h - spec.h - 1));
        const heavy = kind === "brute";
        const extraHp = Math.min(heavy ? 7 : 4, Math.ceil(difficulty * (heavy ? 1.3 : 0.75)));
        const extraHit = Math.min(9, Math.ceil(difficulty * 2));
        const body = { kind, ...spec, hp: spec.hp + extraHp, hit: spec.hit + extraHit };
        let found = false;
        const searchX = Math.ceil(Math.min(room.w, 96));
        const searchY = Math.ceil(Math.min(room.h, 50));
        for (let dx = 0; dx <= searchX && !found; dx += 2) {
          for (const x of dx === 0 ? [startX] : [startX + dx, startX - dx]) {
            if (x < room.x || x + spec.w > room.x + room.w) continue;
            for (let dy = 0; dy <= searchY && !found; dy++) {
              for (const y of dy === 0 ? [startY] : [startY - dy, startY + dy]) {
                if (y < room.y || y + spec.h > room.y + room.h) continue;
                if (this._collides(body, x, y)) continue;
                if (kind !== "wisp" && !this.world.isSolid(x + spec.w * 0.5, y + spec.h)) continue;
                Object.assign(body, { x, y });
                if (locals.some((other) => overlap(body, other))) continue;
                const fluid = this._liquids(body);
                if (fluid.lava || fluid.fire) continue;
                found = true;
                break;
              }
            }
            if (found) break;
          }
        }
        if (!found) continue;
        const storyBoss = i === bossIndex;
        locals.push({
          ...body, homeX: body.x, homeY: body.y, vx: 0, vy: 0, room: room.id, zone,
          enemyId: room.id + (storyBoss ? ":sentinel" : ":" + i), storyBoss,
          biome: this.world.site?.(zone)?.biome || biome,
          facing: i % 2 === 0 ? -1 : 1, grounded: false,
          phase, state: "roam", timer: 0, ready: 0.6 + i * 0.32, windup: 0,
          maxHp: body.hp, stun: 0, flash: 0, bar: 0, knockX: 0, dead: false,
        });
      }
    }
  }

  _rand() {
    let x = this.fxSeed;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.fxSeed = x;
    return (x >>> 0) / 4294967296;
  }

  _burst(x, y, color, n, speed, lift = 18) {
    for (let i = 0; i < n && this.particles.length < 132; i++) {
      const angle = this._rand() * TAU;
      const mag = speed * (0.38 + this._rand() * 0.62);
      const life = 0.17 + this._rand() * 0.25;
      this.particles.push({
        x, y, color, life, maxLife: life, size: this._rand() < 0.18 ? 2 : 1,
        vx: Math.cos(angle) * mag, vy: Math.sin(angle) * mag - lift,
      });
    }
  }

  _advanceEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 116 * dt;
    }
    if (this.pulse) {
      this.pulse.age += dt;
      if (this.pulse.age >= 0.36) this.pulse = null;
    }
    this.shake = Math.max(0, this.shake - 10 * dt);
  }

  _aim(input) {
    const p = this.player;
    let x = p.facing, y = 0;
    if (input.aimDown) {
      x = 0; y = 1;
    } else if (Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
      const dx = input.aimX - p.x - p.w / 2, dy = input.aimY - p.y - p.h / 2;
      const m = Math.hypot(dx, dy);
      if (m > 1.5) {
        x = dx / m; y = dy / m;
        if (Math.abs(y) < 0.12) { x = Math.sign(x); y = 0; }
        else if (Math.abs(x) < 0.12) { y = Math.sign(y); x = 0; }
      }
    }
    this.drillX = p.drillX = x;
    this.drillY = p.drillY = y;
    if (input.drill && Math.abs(x) > 0.2) p.facing = Math.sign(x);
  }

  _unbury(body) {
    if (!this._collides(body)) return;
    for (let r = 1; r <= 4; r++) {
      for (const [dx, dy] of [[0, -r], [-r, 0], [r, 0], [0, r], [-r, -r], [r, -r]]) {
        if (this._collides(body, body.x + dx, body.y + dy)) continue;
        body.x += dx; body.y += dy;
        return;
      }
    }
  }

  _stepPlayer(dt, input, move, fluid, stats) {
    const p = this.player;
    const wasGrounded = p.grounded;
    p.inWater = fluid.water > 2;
    p.inLava = fluid.lava > 2;
    const swimming = p.inWater || p.inLava;
    const drySpeed = p.drilling ? 68 : 86;
    const wetSpeed = p.inLava ? 38 : 52 + (drySpeed - 52) * clamp(finite(stats.waterMobility, 0), 0, 0.70);
    const speed = (swimming ? wetSpeed : drySpeed) * clamp(finite(stats.loadSpeed, 1), 0.65, 1)
      * clamp(finite(stats.carrySpeed, 1), 0.45, 1);
    const accel = swimming ? 410 : move ? (p.grounded ? 950 : 575) : (p.grounded ? 1020 : 375);
    p.vx = toward(p.vx, move * speed, accel * dt * (p.hurtFlash > 0.10 ? 0.34 : 1));
    p.coyote = p.grounded ? 0.10 : Math.max(0, p.coyote - dt);
    p.jumpBuffer = input.jumpPressed ? 0.13 : Math.max(0, p.jumpBuffer - dt);
    p.swimTimer = Math.max(0, p.swimTimer - dt);
    if (swimming && (input.jump || input.jumpPressed) && p.swimTimer <= 0) {
      p.vy = Math.min(p.vy, -95);
      p.swimTimer = 0.22;
      p.jumpBuffer = 0;
      p.coyote = 0;
      p.grounded = false;
      this._burst(p.x + p.w / 2, p.y + p.h - 1, p.inLava ? "#ffad67" : "#88dedf", 4, 19, 10);
    } else if (p.coyote > 0 && p.jumpBuffer > 0) {
      p.vy = -169;
      p.jumpBuffer = 0;
      p.coyote = 0;
      p.grounded = false;
      this._burst(p.x + p.w / 2, p.y + p.h - 1, "#afa0a0", 4, 22, 5);
    }
    if (!swimming && !input.jump && !input.jumpPressed && p.vy < -69) p.vy = -69;
    const weight = swimming ? 155 : 456;
    p.vy = Math.min(p.vy + weight * dt, swimming ? 60 : 206);
    const { fall } = this._move(p, dt);
    if (p.grounded && !wasGrounded && fall > 102) {
      this._burst(p.x + p.w / 2, p.y + p.h - 1, "#a3969b", fall > 173 ? 9 : 5, 26, 8);
      if (fall > 173) this.shake = Math.max(this.shake, 0.65);
    } else if (p.grounded && Math.abs(p.vx) > 50 && this.tick % 13 === 0) {
      this._burst(p.x + p.w / 2 - p.facing * 3, p.y + p.h - 1, "#7a6e77", 2, 15, 5);
    }
  }

  _lineClear(x, y, toX, toY) {
    const dx = toX - x, dy = toY - y;
    const steps = Math.ceil(Math.hypot(dx, dy) * 1.15);
    for (let i = 1; i < steps; i++) {
      if (this.world.isSolid(Math.floor(x + dx * i / steps), Math.floor(y + dy * i / steps))) return false;
    }
    return true;
  }

  _ensurePulseTarget(stats) {
    // A player may clear a district before its pulse objective. Its sentinel
    // can reappear at home after a pause; stable identity blocks duplicate rewards.
    const zone = stats.pulseQuestZone;
    if (!zone || this.tick % 60 !== 0) return;
    const locals = this.enemies.filter((e) => e.zone === zone);
    if (!locals.length || locals.some((e) => !e.dead)) return;
    const p = this.player;
    for (const e of locals) {
      if (Math.hypot(p.x - e.homeX, p.y - e.homeY) < 23 || this._collides(e, e.homeX, e.homeY)) continue;
      Object.assign(e, { x: e.homeX, y: e.homeY, hp: e.maxHp, dead: false, vx: 0, vy: 0,
        state: "roam", timer: 0, ready: 0.6, windup: 0, stun: 0, flash: 0, knockX: 0, bar: 0 });
      this._burst(e.x + e.w / 2, e.y + e.h / 2, e.color, 8, 32, 12);
      break;
    }
  }

  _enemyEvent(type, enemy) {
    return { type, kind: enemy.kind, role: enemy.storyBoss ? "sentinel" : enemy.kind,
      zone: enemy.zone, actorZone: this._actorZone(), site: enemy.room, id: enemy.enemyId, enemyId: enemy.enemyId };
  }

  _strike(enemy, amount, knock, stun, events) {
    if (enemy.dead) return;
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.knockX += knock;
    enemy.stun = Math.max(enemy.stun, stun);
    enemy.flash = 0.11;
    enemy.bar = 1.75;
    const x = enemy.x + enemy.w / 2, y = enemy.y + enemy.h / 2;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      this._burst(x, y, enemy.color, 16, 68, 22);
      this._burst(x, y, "#fff0d7", 5, 45, 38);
      this.shake = Math.max(this.shake, 1.5);
      events.push(this._enemyEvent("enemy_defeated", enemy));
    } else {
      this._burst(x, y, enemy.color, 5, 45, 16);
    }
  }

  _setExtraction(state, mode, target = null, rate = 0, progress = 0, yielded = false) {
    this.extraction = {
      active: this.player.drilling, state, mode, progress: clamp(progress, 0, 1), rate, yielded,
      material: target?.material ?? null,
      targetX: target ? target.x + 0.5 : null,
      targetY: target ? target.y + 0.5 : null,
    };
  }

  _resetOreContact() {
    this._oreContact = null;
    this._oreTail = null;
    this._oreProgress = 0;
  }

  _drillShape(stats, mode) {
    const p = this.player, dx = this.drillX, dy = this.drillY;
    const power = clamp(finite(stats.drillPower, 1), 1, 20);
    const width = Math.abs(dy) * p.w + Math.abs(dx) * p.h;
    const reach = Math.min(17, 11.8 + 0.72 * (power - 1)) + clamp(finite(stats.drillReachBonus, 0), 0, 8);
    const thick = Math.min(4.6, 1.85 + 0.44 * (power - 1));
    return {
      x: p.x + p.w / 2, y: p.y + p.h / 2, dx, dy, power, width, reach, mode,
      sweepWidth: width + 2 * clamp(finite(stats.drillBoreBonus, 0), 0, 3) + (mode === "clear" ? 3.5 : 0),
      thick: mode === "clear" ? thick * 1.42 + 0.3 : thick,
    };
  }

  _oreReachable(cell, shape) {
    if (!cell || this.world.get(cell.x, cell.y) !== cell.material || !(shape.power >= HARDNESS[cell.material])) return false;
    const { x, y, dx, dy, reach, width } = shape;
    const rx = cell.x + 0.5 - x, ry = cell.y + 0.5 - y;
    const forward = rx * dx + ry * dy, side = -rx * dy + ry * dx;
    if (forward < 1.2 || forward > reach + 0.8 || Math.abs(side) > width / 2 + 0.43) return false;
    // The focused cutter has to continue touching a visible cell in its lane.
    // Credit cannot be earned in air or behind a new rock edge after turning.
    for (let d = 2; d < forward; d += 0.66) {
      const wx = Math.floor(x + dx * d - dy * side);
      const wy = Math.floor(y + dy * d + dx * side);
      if (wx === cell.x && wy === cell.y) return true;
      if (this.world.isSolid(wx, wy)) return false;
    }
    return true;
  }

  _advanceOre(dt, stats, shape, events) {
    const { mode, power } = shape;
    const rate = clamp(finite(stats.oreUnitsPerSecond, defaultOreRate(power)), 1.5, 8);
    const available = spaceForOre(stats);
    const first = this.drillTarget;
    if (mode === "clear" || available <= 0) {
      this._resetOreContact();
      const state = first?.reason === "hard" ? "hard" : mode === "clear" ? "clearing"
        : first?.reason === "bag" || this._oreCandidates.length ? "full" : first ? "clearing" : "idle";
      this._setExtraction(state, mode, first, rate);
      return;
    }
    const previous = this._oreContact;
    const target = this._oreReachable(previous, shape) ? previous
      : this._oreCandidates.find((cell) => this._oreReachable(cell, shape));
    if (!target) {
      this._resetOreContact();
      this._setExtraction(first?.reason === "hard" ? "hard" : first ? "clearing" : "idle", mode, first, rate);
      return;
    }
    if (previous !== target) {
      // Only the fractional remainder follows into a neighboring cell of the
      // same vein; changing aim or leaving the seam forfeits unfinished work.
      const tail = this._oreTail;
      const adjacent = !previous && tail && tail.material === target.material
        && Math.abs(tail.x - target.x) + Math.abs(tail.y - target.y) <= 3;
      if (!adjacent && !(previous && previous.x === target.x && previous.y === target.y)) this._oreProgress = 0;
      this._oreTail = null;
      this._oreContact = target;
    }
    this._oreProgress += dt * rate;
    if (this._oreProgress < 1 - 1e-8) {
      const state = this._oreProgress < 0.34 ? "sampling" : "cutting";
      this._setExtraction(state, mode, target, rate, this._oreProgress);
      if (state === "cutting" && this.tick % 7 === 0) {
        this._burst(target.x + 0.5, target.y + 0.5, CHIP_COLORS.get(target.material) || "#ebc093", 1, 20, 6);
      }
      return;
    }
    // The only ore removal path. A stroke on ordinary rock or a combat hit
    // cannot consume this cell or mint a second resource in the same frame.
    const resource = this.world.mine(target.x, target.y, power);
    this._oreContact = null;
    if (!resource?.resource) {
      this._resetOreContact();
      this._setExtraction("hard", mode, target, rate);
      return;
    }
    this._oreProgress = Math.max(0, this._oreProgress - 1);
    this._oreTail = target;
    const id = resource.resource;
    const token = String(this.world.seed ?? "").slice(0, 64) + ":" + target.x + ":" + target.y;
    events.push({ type: "resource", id, kind: id, count: 1, token,
      zone: this._zone(target.x, target.y), actorZone: this._actorZone() });
    this._burst(target.x + 0.5, target.y + 0.5, CHIP_COLORS.get(resource.material) || "#ebc093", 5, 46, 14);
    this.shake = Math.max(this.shake, 0.55);
    this._setExtraction(available === 1 ? "full" : "cutting", mode, target, rate, 1, true);
  }

  _drill(stats, events, shape) {
    const { x, y, dx, dy, power, width, sweepWidth, reach, thick, mode } = shape;
    const available = spaceForOre(stats);
    const lanes = Math.ceil(sweepWidth / 0.85);
    const mined = new Set(), sample = new Map();
    let first = null, firstScore = Infinity, chips = 0;
    // A broad horizontal bore adds headroom instead of removing the floor.
    const offset = dy === 0 ? -Math.sign(dx) * (sweepWidth - width) / 2 : 0;
    for (let lane = 0; lane < lanes; lane++) {
      const side = ((lane + 0.5) / lanes - 0.5) * sweepWidth + offset;
      let prevKey = null, front = Infinity;
      for (let d = 2; d <= reach && d <= front + thick; d += 0.58) {
        const wx = Math.floor(x + dx * d - dy * side);
        const wy = Math.floor(y + dy * d + dx * side);
        const key = wx + wy * 65536;
        if (key === prevKey) continue;
        prevKey = key;
        if (mined.has(key)) {
          front = Math.min(front, d);
          continue;
        }
        if (!this.world.isSolid(wx, wy)) continue;
        const material = this.world.get(wx, wy);
        const score = d + Math.abs(side) * 1.3;
        if (ore(material)) {
          const reason = mode === "clear" ? "preserved" : available === 0 ? "bag"
            : power < HARDNESS[material] ? "hard" : null;
          const cell = { x: wx, y: wy, material, reason, blocked: Boolean(reason), score };
          if (!reason && Math.abs(side) <= width / 2 + 0.43 && (!sample.has(key) || sample.get(key).score > score)) {
            sample.set(key, cell);
          }
          if (score < firstScore) {
            first = cell; firstScore = score;
          }
          break;
        }
        const result = this.world.mine(wx, wy, power);
        if (score < firstScore) {
          firstScore = score;
          first = { x: wx, y: wy, material, blocked: !result, reason: result ? null : "hard" };
        }
        if (!result) break;
        front = Math.min(front, d);
        mined.add(key);
        if (chips < 12 && this._rand() < 0.22) {
          this._burst(wx + 0.5, wy + 0.5, CHIP_COLORS.get(result.material) || "#b7a6a4", 2, 44, 11);
          chips += 2;
        }
      }
    }
    this._oreCandidates = [...sample.values()].sort((a, b) => a.score - b.score);
    this.drillTarget = first;
    if (first?.blocked && first.reason === "hard") {
      this._burst(first.x + 0.5, first.y + 0.5, "#ffd18b", 3, 50, 10);
    } else if (first?.reason === "bag" && this.tick % 3 === 0) {
      this._burst(first.x + 0.5, first.y + 0.5, "#ffe3a0", 1, 27, 6);
    }
    if (mined.size) this.shake = Math.max(this.shake, mode === "clear" ? 0.66 : 0.42);
    // Combat keeps the same cadence, hitbox and power regardless of ore phase.
    for (const e of this.enemies) {
      if (e.dead) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      const rx = ex - x, ry = ey - y;
      const forward = rx * dx + ry * dy;
      if (forward < -1 || forward > reach + e.w * 0.42) continue;
      if (Math.abs(rx * dy - ry * dx) > width * 0.43 + Math.min(e.w, e.h) * 0.38) continue;
      if (!this._lineClear(x, y, ex, ey)) continue;
      const heavy = e.kind === "brute";
      this._strike(e, 1 + Math.floor((power - 1) * 0.66), (heavy ? 15 : 54) * dx, heavy ? 0 : 0.16, events);
    }
  }

  _firePulse(stats, events) {
    const level = clamp(finite(stats.pulseLevel, 0), 0, 8);
    if (level <= 0 || this.pulseRemaining > EPS) return;
    const p = this.player;
    const x = p.x + p.w / 2, y = p.y + p.h / 2;
    const radius = clamp(finite(stats.pulseRadius, 27 + Math.min(level, 3) * 10), 6, 135);
    const damage = clamp(finite(stats.pulseDamage, 2 + Math.min(level, 3)), 1, 24);
    const stun = clamp(finite(stats.pulseStun, 0.28 + Math.min(level, 3) * 0.12), 0, 1.6);
    this.pulseDuration = Math.max(0.2, finite(stats.pulseCooldown, 12));
    this.pulseRemaining = this.pulseDuration;
    this.pulse = { x, y, radius, age: 0 };
    this.shake = Math.max(this.shake, 2);
    this._burst(x, y, "#a0fbee", 22, 100, 14);
    events.push({ type: "pulse" });
    for (const e of this.enemies) {
      if (e.dead) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      const dist = Math.hypot(ex - x, ey - y);
      if (dist > radius + e.w / 4 || !this._lineClear(x, y, ex, ey)) continue;
      events.push(this._enemyEvent("pulse_hit", e));
      this._strike(e, damage, Math.sign(ex - x) * (72 + Math.min(level, 4) * 9), stun, events);
      e.state = "recover"; e.timer = 0.55; e.windup = 0;
    }
  }

  _hurt(amount, push, events) {
    const p = this.player;
    if (p.dead || p.invulnerable > 0) return;
    p.hp = Math.max(0, p.hp - amount);
    p.invulnerable = 0.65;
    p.hurtFlash = 0.19;
    p.vx = push;
    p.vy = p.inWater || p.inLava ? -70 : -86;
    p.grounded = false;
    p.coyote = 0;
    this.shake = Math.max(this.shake, 2.25);
    this._burst(p.x + p.w / 2, p.y + p.h / 2, "#ff7964", 10, 50, 14);
    events.push({ type: "damage" });
    if (p.hp === 0) {
      p.dead = true;
      p.drilling = false;
      this._resetOreContact();
      this._setExtraction("idle", p.drillMode);
      this._burst(p.x + p.w / 2, p.y + p.h / 2, "#ffc89f", 18, 66, 16);
      events.push({ type: "death" });
    }
  }

  _stepEnemies(dt, events) {
    const p = this.player;
    const px = p.x + p.w / 2, py = p.y + p.h / 2;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      const dx = px - ex, dy = py - ey;
      if (Math.abs(dx) > 150 || Math.abs(dy) > 106) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.bar = Math.max(0, e.bar - dt);
      e.stun = Math.max(0, e.stun - dt);
      e.ready = Math.max(0, e.ready - dt);
      e.timer = Math.max(0, e.timer - dt);
      e.knockX = toward(e.knockX, 0, 180 * dt);
      this._unbury(e);
      const sight = Math.abs(dx) < (e.kind === "wisp" ? 87 : 78) && Math.abs(dy) < (e.kind === "wisp" ? 71 : 31)
        && this._lineClear(ex, ey, px, py);
      const facingPlayer = Math.sign(dx) || e.facing;
      const light = e.kind === "wisp";
      let speed = 0;
      let flyingY = 0;
      if (e.state === "windup" && e.timer <= EPS) {
        e.state = "charge"; e.timer = light ? 0.29 : 0.42; e.windup = 0;
        this._burst(ex, ey, e.color, 6, 29, 12);
      } else if (e.state === "charge" && e.timer <= EPS) {
        e.state = "recover"; e.timer = 0.5; e.ready = light ? 0.84 : 1.2;
      } else if (e.state === "recover" && e.timer <= EPS) {
        e.state = "roam";
      }
      if (e.stun <= EPS) {
        if (e.state === "charge") {
          speed = light ? finite(e.lungeX, e.facing) * 78 : e.facing * 104;
          flyingY = light ? finite(e.lungeY, 0) * 78 : 0;
        } else if (e.state === "windup") {
          e.windup = 1 - e.timer / (light ? 0.39 : 0.50);
          flyingY = light ? -9 : 0;
        } else if (e.state === "roam" && e.kind !== "crawler" && e.ready <= EPS && sight
          && (light ? Math.hypot(dx, dy) < 47 : Math.abs(dx) < 53 && Math.abs(dy) < 20)) {
          e.state = "windup"; e.timer = light ? 0.39 : 0.50; e.windup = 0.02;
          e.facing = facingPlayer;
          const dist = Math.max(1, Math.hypot(dx, dy));
          e.lungeX = dx / dist; e.lungeY = dy / dist;
        } else if (e.state === "roam") {
          if (sight) {
            e.facing = facingPlayer;
            speed = e.facing * e.speed;
            flyingY = clamp((dy - 5) * 2.2, -e.speed, e.speed);
          } else if (light) {
            const t = this.time * 1.17 + e.phase;
            speed = clamp((e.homeX + Math.sin(t) * 12 - e.x) * 2.0, -25, 25);
            flyingY = clamp((e.homeY + Math.cos(t * 1.16) * 4 - e.y) * 2.3, -23, 23);
            if (Math.abs(speed) > 4) e.facing = Math.sign(speed);
          } else {
            const ledgeX = Math.floor(e.facing > 0 ? e.x + e.w + 1 : e.x - 2);
            const foot = Math.floor(e.y + e.h + 1);
            if (Math.abs(e.x - e.homeX) > 21 && Math.sign(e.x - e.homeX) === e.facing
              || e.grounded && !this.world.isSolid(ledgeX, foot)) e.facing *= -1;
            speed = e.facing * e.speed * 0.55;
          }
        }
      }
      e.vx = toward(e.vx, speed + e.knockX, (e.state === "charge" ? 1250 : 420) * dt);
      if (light) e.vy = toward(e.vy, flyingY, 430 * dt);
      else e.vy = Math.min(176, e.vy + 440 * dt);
      const result = this._move(e, dt, !light && e.grounded);
      if (result.wall) {
        if (e.state === "charge") {
          e.state = "recover"; e.timer = 0.58; e.ready = 0.9;
          this._burst(e.x + e.w / 2, e.y + e.h / 2, e.color, 8, 37, 10);
        } else if (e.kind === "crawler" && sight && e.grounded) {
          e.vy = -92;
        } else if (!sight && !light) e.facing *= -1;
      }
      if (!p.dead && e.stun <= EPS && overlap(e, p)) {
        const push = (Math.sign(px - (e.x + e.w / 2)) || -e.facing) * (e.kind === "brute" ? 115 : 83);
        this._hurt(e.hit + (e.state === "charge" ? 8 : 0), push, events);
      }
    }
  }

  step(dt, input = {}, stats = {}) {
    const events = [];
    if (!(dt > 0)) return events;
    dt = Math.min(dt, 1 / 30);
    this.tick++;
    this.time += dt;
    this._advanceEffects(dt);
    const p = this.player;
    if (p.dead) return events;
    const maxHp = Math.max(1, finite(stats.maxHp, p.maxHp));
    if (maxHp !== p.maxHp) {
      p.hp = clamp(p.hp + maxHp - p.maxHp, 1, maxHp);
      p.maxHp = maxHp;
    }
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    this.pulseRemaining = Math.max(0, this.pulseRemaining - dt);
    this.drillClock = Math.max(0, this.drillClock - dt);
    this._unbury(p);
    this._syncRooms();
    this._ensurePulseTarget(stats);
    // Existing desktop input retains priority; a touch stick can supply an
    // independent proportional axis without changing facing or physics units.
    const move = clamp(finite(input.move, 0) || finite(input.moveX, 0), -1, 1);
    if (move) p.facing = Math.sign(move);
    p.drilling = Boolean(input.drill);
    const oldMode = p.drillMode;
    p.drillMode = input.drillClear ? "clear" : "extract";
    this._aim(input);
    if (oldMode !== p.drillMode || !p.drilling) {
      this._resetOreContact();
      this._oreCandidates = [];
      this.drillTarget = null;
    }
    if (p.drilling) {
      const shape = this._drillShape(stats, p.drillMode);
      if (this.drillClock <= EPS) {
        this._drill(stats, events, shape);
        this.drillClock = Math.max(0.050, 0.082 - (shape.power - 1) * 0.005);
      }
      this._advanceOre(dt, stats, shape, events);
    } else {
      this._setExtraction("idle", p.drillMode);
    }
    if (input.pulsePressed) this._firePulse(stats, events);
    const fluid = this._liquids(p);
    this._stepPlayer(dt, input, move, fluid, stats);
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (const room of this._localRooms) {
      if (!this.roomsSeen.has(room.id) && cx >= room.x && cx < room.x + room.w && cy >= room.y && cy < room.y + room.h) {
        this.roomsSeen.add(room.id);
        events.push({ type: "room", id: room.id, site: room.id,
          zone: room.siteId || room.zone || this._zone(cx, cy), actorZone: this._actorZone(), kind: room.biome });
      }
    }
    const after = this._liquids(p);
    const heat = 1 - clamp(finite(stats.heatResistance, 0), 0, 0.80);
    if (after.lava) this._hurt(Math.max(1, Math.round(28 * heat)), -Math.sign(p.vx) * 55, events);
    else if (after.fire) this._hurt(Math.max(1, Math.round(14 * heat)), -Math.sign(p.vx) * 36, events);
    else if (after.steam >= 5) this._hurt(8, -Math.sign(p.vx) * 23, events);
    if (!p.dead) this._stepEnemies(dt, events);
    return events;
  }

  draw(ctx, camera, drawSprite, { reducedMotion = false } = {}) {
    const { x, y, w, h } = camera;
    const visible = (e) => e.x + e.w + 12 >= x && e.y + e.h + 12 >= y && e.x - 12 < x + w && e.y - 12 < y + h;
    const sprite = (e) => {
      const sx = Math.round(e.x - x), sy = Math.round(e.y - y);
      if (typeof drawSprite === "function") drawSprite(ctx, e, sx, sy, this.tick);
      else {
        ctx.fillStyle = e.color || "#e4ae64";
        ctx.fillRect(sx, sy, e.w, e.h);
      }
    };
    ctx.save();
    if (this.pulse) {
      const wave = this.pulse;
      const u = clamp(wave.age / 0.36, 0, 1);
      const radius = 2 + (wave.radius - 2) * (1 - (1 - u) ** 1.8);
      const sx = Math.round(wave.x - x), sy = Math.round(wave.y - y);
      ctx.strokeStyle = "#8ffbe9";
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.9 * (1 - u);
      ctx.beginPath(); ctx.arc(sx, sy, radius, 0, TAU); ctx.stroke();
      if (radius > 8) {
        ctx.globalAlpha = 0.32 * (1 - u);
        ctx.beginPath(); ctx.arc(sx, sy, radius - 4, 0, TAU); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (const e of this.enemies) {
      if (e.dead || !visible(e)) continue;
      const sx = Math.round(e.x - x), sy = Math.round(e.y - y);
      if (e.state === "windup") {
        // The growing floor mark makes the charge readable without a HUD warning.
        const size = Math.round(3 + clamp(e.windup, 0, 1) * (e.w + 3));
        ctx.globalAlpha = reducedMotion ? 0.82 : 0.55 + 0.38 * ((this.tick >> 2) & 1);
        ctx.fillStyle = e.kind === "wisp" ? "#bafcef" : "#ff9e5c";
        ctx.fillRect(sx + Math.floor((e.w - size) / 2), sy + e.h + 2, size, 1);
        ctx.fillRect(sx + Math.floor(e.w / 2), sy - 4, 1, 2);
        ctx.globalAlpha = 1;
      }
      sprite(e);
      if (e.flash > 0) {
        ctx.globalAlpha = 0.35 * e.flash / 0.11;
        ctx.fillStyle = "#fff2da";
        ctx.fillRect(sx + 1, sy + 1, e.w - 2, e.h - 2);
        ctx.globalAlpha = 1;
      }
      if (e.bar > 0 && e.hp < e.maxHp) {
        ctx.fillStyle = "#2b202c"; ctx.fillRect(sx, sy - 3, e.w, 1);
        ctx.fillStyle = e.color; ctx.fillRect(sx, sy - 3, Math.max(1, Math.round(e.w * e.hp / e.maxHp)), 1);
      }
    }
    const p = this.player;
    if (!p.dead && visible(p)) {
      ctx.globalAlpha = !reducedMotion && p.hurtFlash > 0 && ((this.tick >> 1) & 1) ? 0.46 : 1;
      sprite(p);
      ctx.globalAlpha = 1;
      if (p.drilling && typeof drawSprite !== "function") {
        const cx = p.x + p.w / 2 - x, cy = p.y + p.h / 2 - y;
        const nose = 4 + Math.abs(this.drillY) * 1.45;
        const toolLength = 4.0 + ((this.tick >> 1) & 1);
        for (let s = 0; s < toolLength; s++) {
          const xx = Math.round(cx + this.drillX * (nose + s));
          const yy = Math.round(cy + this.drillY * (nose + s));
          ctx.fillStyle = (this.tick + s) % 3 === 0 ? "#ffd392" : "#876771";
          ctx.fillRect(xx, yy, s < 3 ? 2 : 1, s < 3 ? 2 : 1);
        }
      }
    }
    for (const c of this.particles) {
      if (c.x < x - 2 || c.y < y - 2 || c.x >= x + w + 2 || c.y >= y + h + 2) continue;
      ctx.globalAlpha = Math.min(1, c.life / c.maxLife * 1.5);
      ctx.fillStyle = c.color;
      ctx.fillRect(Math.round(c.x - x), Math.round(c.y - y), c.size, c.size);
    }
    ctx.restore();
  }
}

return { Engine };
})();
modules["dossier-data"] = (() => {
// Cards are listed in solution order. The player sees them shuffled.
// Clues are intentionally not listed in solution order; every case has one solution.

const card = (id, label) => ({ id, label });
const clue = (before, after, text) => ({ before, after, text });

const DOSSIERS = {
  'town-board': {
    title: 'Доска смен и чистый список',
    intro: 'У Иды восемь обрывков записей. Восстанови события от первого предупреждения до графитового оттиска. Старая доска смен и лист, выданный после обвала, не одно и то же.',
    cards: [
      card('warning', 'Мира подала заявку на проверку тяги'),
      card('whistle', 'Оррик затянул ремешок Мириного свистка'),
      card('token', 'Мира вставила жетон в нижнюю строку'),
      card('cage', 'Бригада спустилась в клети'),
      card('alarm', 'Сигнальщик поднял тревогу на подъёмнике'),
      card('scrape', 'Нижнюю строку стёрли с доски смен'),
      card('blank', 'Дежурный предъявил чистый список'),
      card('print', 'Оттиск показал бороздки под краской'),
    ],
    clues: [
      clue('scrape','blank','Дежурный протянул чистый список. На старой доске к тому времени уже блестела полоса на месте нижней строки.'),
      clue('token','cage','Клеть удерживали у площадки, пока Мира не вставила жетон. Только тогда бригада ушла вниз.'),
      clue('warning','whistle','Заявку Миры о тяге зарегистрировали накануне. Ремешок свистка Оррик затягивал уже перед утренним спуском.'),
      clue('cage','alarm','Сигнальщик дождался, пока клеть вернётся без бригады, и ударил в тревожный колокол.'),
      clue('blank','print','Чистый список показали в день аварии. Графитовый оттиск с доски Оррик снимает только теперь.'),
      clue('alarm','scrape','При первом ударе колокола имя Миры ещё читалось на доске. Свежие следы напильника заметили позже.'),
      clue('whistle','token','Когда Мира отмечалась у проходной, свисток уже висел у неё на новом ремешке.'),
      clue('warning','alarm','К тревожному сигналу заявку Миры о тяге успели не только принять, но и закрыть.'),
    ],
  },

  'echo-reel': {
    title: 'Пауза на катушке',
    intro: 'Сверь ленту аварийной связи со служебной сводкой. Каменная стена может повторить удар. Выждать паузу и ответить на вызов она не может.',
    cards: [
      card('check','Дежурный проверил канал связи'),
      card('pressure','По радио предупредили о давлении'),
      card('impact','На ленту попал грохот завала'),
      card('hold','Тарен вызвал шестой штрек по рации'),
      card('answer','Из штрека донеслись два коротких удара'),
      card('docks','Тарен связался с грузовым причалом'),
      card('cut','Из сводки убрали запись того, что было после завала'),
      card('echo','Оррик отличил ответ из штрека от эха'),
    ],
    clues: [
      clue('answer','docks','После двух коротких ударов на ленте слышна пауза. Потом Тарен выходит на связь с грузовым причалом.'),
      clue('cut','echo','В старой сводке этого отрезка уже не было. Теперь Оррик сверяет замеры в трёх точках на месте, не полагаясь на монтаж.'),
      clue('check','pressure','При контрольном вызове фон ровный. Предупреждение о давлении слышно дальше, на той же стороне ленты.'),
      clue('impact','hold','Тарен говорит «держитесь», когда грохот завала уже стихает. Это вызов, не предупреждение.'),
      clue('docks','cut','На причале приняли вызов в ту же смену. Сводку смонтировали позже и упоминание о вызове в неё не включили.'),
      clue('hold','answer','Тарен вызвал шестой штрек и замолчал. Из забоя ответили двумя ударами.'),
      clue('pressure','impact','Предупреждение о давлении успели повторить. Следующую реплику оборвал протяжный грохот.'),
      clue('impact','answer','На ленте грохот завала, затем пауза и два коротких удара. Ответ слышен отдельно от первого удара.'),
    ],
  },

  'frost-ledger': {
    title: 'Журнал без графы «Возврат»',
    intro: 'По этим бумагам можно проследить, куда увезли книгу. Выдача жетона, спуск бригады и возврат оставили в журнале разные отметки.',
    cards: [
      card('issue','Шестерым работникам выдали жетоны'),
      card('sign','Мира поставила подпись в основной графе'),
      card('send','Отправку бригады вниз отметили штампом'),
      card('mark','В журнале отметили аварию'),
      card('annex','Графу «Возврат» перенесли в приложение'),
      card('seal','Книгу опечатали вместе с приложением'),
      card('shelf','Ящик убрали на полку холодного склада'),
      card('refusal','Заявление семьи вернули без отметки'),
      card('check','Оррик проверил уцелевшую печать'),
    ],
    clues: [
      clue('annex','seal','На бирке ящика чернилами повторили номер приложения. К моменту упаковки приложение уже было готово.'),
      clue('seal','shelf','В складскую опись номер переписали с печати на ящике, а не с отдельного листа.'),
      clue('refusal','check','Оррик принёс на склад бумагу с отказом, который получила семья. Печать он ещё не сверял.'),
      clue('issue','sign','Мира расписалась и в той же строке переписала номер жетона, который ей уже выдали.'),
      clue('mark','annex','Приписка о переносе графы огибает красный штемпель. Отметка об аварии уже стояла на корешке.'),
      clue('sign','send','Без подписей бригадир не имел права ставить штамп отправки. Строка Миры уже была заполнена.'),
      clue('shelf','refusal','В ответе семье сослались на холодное хранение: книгу уже убрали на склад и в контору её не выдадут.'),
      clue('send','mark','Штамп отправки остался в основной графе. Отметку об аварии внесли позже, отдельной строкой.'),
      clue('mark','refusal','Семья пришла после аварии, не за допуском к смене. Когда заявление вернули, красная отметка уже стояла в журнале.'),
    ],
  },

  'docks-testimony': {
    title: 'Два поступка Тарена',
    intro: 'Сверь показания Тарена с грузовой ведомостью. Оба поступка должны остаться в протоколе: помощь горнякам не оправдывает ложную сводку.',
    cards: [
      card('signal','Тарен услышал ответ из-под завала'),
      card('call','Тарен передал вызов на грузовой причал'),
      card('barge','Горняков приняли на борт баржи'),
      card('cargo','В грузовой ведомости отметили приём горняков'),
      card('lie','Тарен поставил подпись под переписанной сводкой'),
      card('gate','У ворот Тарен отдал Оррику лампу'),
      card('query','На причале Оррик назвал номер катушки'),
      card('confession','Тарен согласился дать показания о двух поступках'),
    ],
    clues: [
      clue('gate','query','Лампу без стекла Тарен отдал Оррику в ночь аварии. Номер катушки Оррик узнал гораздо позже и назвал его уже на причале.'),
      clue('barge','cargo','Отметку в ведомости поставили, когда горняки уже были на барже, а не ждали у воды.'),
      clue('signal','call','Вызов на причал был не проверкой связи. Тарен передал его, услышав два коротких удара из штрека.'),
      clue('lie','gate','Тарен вышел к воротам с лампой, когда в конторе уже лежала сводка с его подписью.'),
      clue('query','confession','Когда Оррик назвал номер катушки, Тарен понял: на записи услышали ответ после паузы. Тогда он согласился рассказать и о спасении, и о лжи.'),
      clue('cargo','lie','Тарен вернулся подписывать переписанную сводку, только когда получил ведомость с отметкой о приёме.'),
      clue('call','barge','Баржа вышла за горняками по вызову Тарена. Это не был случайный рейс.'),
      clue('signal','lie','Когда Тарен подписывал сводку об обрыве связи, он уже знал, что из штрека ответили.'),
    ],
  },

  'ring-index': {
    title: 'Три регистра',
    intro: 'По внешним меткам видно, когда появились документы. Подлинники всё ещё за закрытой дверью. Найди место журнала исправлений в этой цепочке.',
    cards: [
      card('request','Мира подала письменное предупреждение о тяге'),
      card('external','Заявку занесли во внешний реестр под номером'),
      card('pressure','Барабан записал рост давления'),
      card('key','Ручной режим удержали именным ключом'),
      card('barge','На причале заверили отметку о приёме горняков'),
      card('report','Отчёт компании вышел без имён'),
      card('revision','Регистратор записал поправки в закрытой описи'),
      card('compare','К Нисе поступили три независимые метки'),
    ],
    clues: [
      clue('pressure','key','Давление начало расти ещё при автоматике. Оттиск именного ключа виден дальше, на полосе ручного режима.'),
      clue('report','revision','В закрытой описи поправку привязали к уже выпущенному отчёту. Это исправление, не черновик.'),
      clue('external','pressure','У входящего номера заявки дата до смены. Рост давления барабан записал уже в аварийную смену.'),
      clue('barge','report','Когда компания разослала отчёт без имён, грузовую ведомость с отметкой о приёме горняков уже приняли.'),
      clue('revision','compare','Когда Ниса получила три метки для сверки, среди них уже был номер журнала, куда внесли поправку.'),
      clue('request','external','На копии поданной заявки сначала был только почерк Миры. Номер внешнего реестра на ней появился намного позже.'),
      clue('key','barge','Ручной режим удержали, и выйти обычным подъёмником стало невозможно. Приём спасшихся записали на причале позже.'),
      clue('external','revision','В исправленной описи ссылаются на входящий номер заявки. К моменту правки заявку уже зарегистрировали.'),
    ],
  },

  'spire-lodge': {
    title: 'Мандат, а не тишина',
    intro: 'Проследи путь мандата до открытого поста. Общины согласовали условия передачи, но подписи под самой сделкой ещё нет.',
    cards: [
      card('copies','Из Кольца архива передали сверенные метки'),
      card('families','Семьи потребовали личного доступа к своим записям'),
      card('offer','Варн предложил одну запись в обмен на молчание'),
      card('refuse','Оррик отказался от тайного обмена'),
      card('conditions','Ниса внесла публичные условия в протокол'),
      card('vote','Общины проголосовали за публичные условия'),
      card('seal','Пакет с мандатом скрепили печатью'),
      card('counter','Оррик принёс пакет с мандатом на открытый пост'),
    ],
    clues: [
      clue('refuse','conditions','Ниса внесла публичные условия в протокол только после того, как Оррик отверг тайный обмен.'),
      clue('vote','seal','Печать удостоверяет, что голоса уже собрали, а не что их соберут позже.'),
      clue('families','offer','Варн заговорил об одной записи только после того, как семьи потребовали доступ к своим листам.'),
      clue('seal','counter','Когда Оррик дошёл до открытого поста, пакет с мандатом уже был запечатан.'),
      clue('copies','families','Сверенные метки подтвердили, что подлинники сохранились. Узнав это, семьи согласовали условие о доступе к своим записям.'),
      clue('conditions','vote','К голосованию условия уже записали. Одно из них требовало независимого разбирательства.'),
      clue('offer','refuse','Варн предложил отдать одну запись без огласки. Оррик ответил, что на такой обмен не пойдёт.'),
      clue('families','vote','Вопрос, который вынесли на голосование, уже включал право семей на доступ к своим записям.'),
    ],
  },
};

return { DOSSIERS };
})();
modules["investigation"] = (() => {
const { DOSSIERS } = modules["dossier-data"];

// Each investigation is deterministic, actively solved, and has no time gate.
// The panel proof is checked against the immutable case definition in Campaign.
const CIRCUITS = Object.freeze({
  'steppe-seal': { size:5, seed:0x47a135, title:'Цепь держателя пломбы', intro:'Пломбу держит электромагнит. Чтобы освободить её, восстанови цепь от источника в левом верхнем углу. Ни один провод не должен уходить за край поля.' },
  'cistern-drain': { size:5, seed:0x25ff34, title:'Клапаны обходного слива', intro:'Без питания клапаны обходного слива не откроются. Собери цепь без разрывов, чтобы вода ушла из цистерны.' },
  'root-coolant': { size:6, seed:0x83dd92, title:'Обратный контур разлома', intro:'На схеме обе ветки идут от насоса в углу. Соедини их без разрывов. Сработало ли охлаждение, покажет датчик у разлома.' },
  'ridge-tape': { size:6, seed:0xa03cc1, title:'Регистр именного ключа', intro:'Чтобы снять копию ленты с оттиском ключа, соедини все плитки с контрольной лампой. Ни один провод не должен упираться в пустое место.' },
  'six-whistle': { size:6, seed:0xf976eb, title:'Резервная линия шестого штрека', intro:'После обвала погас индикатор на ручке спасательной кассеты. Восстанови все ветки резервной линии. Источник отмечен золотой рамкой.' },
});
const DIRECTIONS = [{dx:0,dy:-1,bit:1,opposite:4},{dx:1,dy:0,bit:2,opposite:8},
  {dx:0,dy:1,bit:4,opposite:1},{dx:-1,dy:0,bit:8,opposite:2}];
const inBounds = (x,y,size) => x >= 0 && y >= 0 && x < size && y < size;

function rng(seed) {
  let state = seed >>> 0 || 1;
  return n => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) % n;
  };
}
function stringSeed(s) {
  let n = 2166136261;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 0x01000193);
  return n >>> 0;
}

function rotateMask(mask, turns) {
  const n = turns & 3;
  return ((mask << n) | (mask >>> (4 - n))) & 15;
}

const completedMasks = new Map();
function makeCircuit(id, config) {
  if (completedMasks.has(id)) return completedMasks.get(id);
  const { size, seed } = config, random = rng(seed);
  const n = size * size;
  const masks = Array(n).fill(0), touched = Array(n).fill(false), frontier = [];
  function visit(index) {
    touched[index] = true;
    const x = index % size, y = Math.floor(index / size);
    for (const direction of DIRECTIONS) {
      const xx = x + direction.dx, yy = y + direction.dy;
      if (!inBounds(xx, yy, size)) continue;
      const next = yy * size + xx;
      if (!touched[next]) frontier.push({ next, index, direction });
    }
  }
  visit(0);
  while (frontier.length) {
    const i = random(frontier.length), edge = frontier[i];
    frontier[i] = frontier[frontier.length - 1];
    frontier.pop();
    if (touched[edge.next]) continue;
    masks[edge.index] |= edge.direction.bit;
    masks[edge.next] |= edge.direction.opposite;
    visit(edge.next);
  }
  const frozen = Object.freeze(masks);
  completedMasks.set(id, frozen);
  return frozen;
}

function dossierFor(id) {
  return Object.hasOwn(DOSSIERS, id) ? DOSSIERS[id] : null;
}
function panelForObjective(id) {
  if (typeof id !== 'string') return null;
  if (Object.hasOwn(CIRCUITS, id)) {
    const { size, title, intro } = CIRCUITS[id];
    return { id,type:'circuit',size,title,intro };
  }
  const dossier = dossierFor(id);
  return dossier ? { id,type:'dossier',title:dossier.title,intro:dossier.intro } : null;
}
const INVESTIGATION_IDS = Object.freeze([...Object.keys(CIRCUITS), ...Object.keys(DOSSIERS)]);

function beginInvestigation(id) {
  const panel = panelForObjective(id);
  if (!panel) return null;
  const random = rng(stringSeed(id) ^ 0xbb7a75af);
  if (panel.type === 'circuit') {
    const tiles = makeCircuit(id,CIRCUITS[id]), source = 0;
    const turns = tiles.map((_, i) => i === source ? 0 : random(4));
    const state = { ...panel, tiles, turns, source };
    if (inspectInvestigation(state).solved) state.turns[1] = (state.turns[1] + 1) & 3;
    return state;
  }
  const source = dossierFor(id);
  const cards = source.cards.slice(), clues = source.clues.slice();
  const order = cards.map(card => card.id);
  for (let i=order.length-1; i>0; i--) {
    const k = random(i+1); [order[i],order[k]] = [order[k],order[i]];
  }
  const state = { ...panel, cards, clues, order };
  if (inspectInvestigation(state).solved) state.order.push(state.order.shift());
  return state;
}

function inspectCircuit(state) {
  const { size, tiles, turns, source } = state;
  const n = size * size, energized = Array(n).fill(false);
  if (!Array.isArray(turns) || turns.length !== n || turns[source] !== 0 ||
      !turns.every(turn => Number.isInteger(turn) && turn >= 0 && turn <= 3)) {
    return { solved:false,total:n,valid:0,energized };
  }
  const masks = tiles.map((mask, i) => rotateMask(mask,turns[i]));
  let valid = 0, links = 0, matchingLinks = 0;
  const neighbours = Array.from({ length:n }, () => []);
  for (let i=0;i<n;i++) {
    const x = i % size, y = Math.floor(i / size);
    let fits = true;
    for (const d of DIRECTIONS) {
      if (!(masks[i] & d.bit)) continue;
      links++;
      const xx = x + d.dx, yy = y + d.dy;
      if (!inBounds(xx,yy,size)) { fits=false; continue; }
      const j = yy * size + xx;
      if (!(masks[j] & d.opposite)) { fits=false; continue; }
      matchingLinks++;
      neighbours[i].push(j);
    }
    if (fits) valid++;
  }
  const queue = [source];
  energized[source] = true;
  for (let i=0;i<queue.length;i++) {
    for (const j of neighbours[queue[i]]) if (!energized[j]) { energized[j]=true; queue.push(j); }
  }
  return { solved:valid === n && queue.length === n,total:n,valid,energized,
    connected:queue.length,links,matchingLinks };
}

function inspectDossier(state) {
  const total = state.clues.length, order = state.order;
  if (!Array.isArray(order) || order.length !== state.cards.length ||
      new Set(order).size !== order.length || order.some(id => !state.cards.some(card => card.id === id))) {
    return { solved:false,total,valid:0,energized:[] };
  }
  const rank = new Map(order.map((id,i) => [id,i]));
  const matches = state.clues.map(clue => rank.get(clue.before) < rank.get(clue.after));
  const valid = matches.filter(Boolean).length;
  return { solved:total > 0 && valid === total,total,valid,energized:[],matches };
}

function inspectInvestigation(state) {
  if (state?.type === 'circuit') return inspectCircuit(state);
  if (state?.type === 'dossier') return inspectDossier(state);
  return { solved:false,total:0,valid:0,energized:[] };
}

function hintInvestigation(state) {
  if (state?.type === 'circuit') {
    const status = inspectCircuit(state);
    const incorrect = state.turns.map((turn,i) => ({ i, incorrect:rotateMask(state.tiles[i],turn) !== state.tiles[i] }))
      .filter(entry => entry.incorrect);
    const choice = incorrect.find(({i}) => status.energized[i]) ?? incorrect[0];
    if (choice) state.turns[choice.i] = 0;
    return state;
  }
  if (state?.type === 'dossier') {
    const wanted = state.cards.map(card => card.id);
    const i = wanted.findIndex((id,k) => state.order[k] !== id);
    if (i >= 0) {
      const j = state.order.indexOf(wanted[i]);
      if (j >= 0) state.order.splice(i,0,state.order.splice(j,1)[0]);
    }
  }
  return state;
}

function validateInvestigation(id, proof) {
  if (!proof || proof.id !== id) return false;
  const state = beginInvestigation(id);
  if (!state) return false;
  if (state.type === 'circuit') state.turns = proof.turns;
  else state.order = proof.order;
  return inspectInvestigation(state).solved;
}

// Deterministic test/reference walk. The browser gets the scrambled work order.
function referenceSolution(id) {
  const panel = panelForObjective(id);
  if (!panel) return null;
  return panel.type === 'circuit'
    ? { id,turns:Array(panel.size * panel.size).fill(0) }
    : { id,order:dossierFor(id).cards.map(card => card.id) };
}

return { rotateMask, panelForObjective, INVESTIGATION_IDS, beginInvestigation, inspectInvestigation, hintInvestigation, validateInvestigation, referenceSolution };
})();
modules["economy-data"] = (() => {
// Price and gear tables. Indices are the permanent save-file steps (not UI levels).
// Keep the first five drill/bag steps and first old steps of other gear compatible.

const RESOURCES = [
  { id: 'copper', label: 'Медь', price: 10 },
  { id: 'silver', label: 'Серебро', price: 24 },
  { id: 'ember', label: 'Жар-руда', price: 42 },
  { id: 'relic', label: 'Реликт', price: 85 },
];

const num = value => value.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
const percent = value => num(Math.round(value * 100)) + '%';
const change = (name, from, to, formatter = num) => name + ': ' + formatter(from) +
  (from !== to ? ' → ' + formatter(to) : '') + '.';

function gear(id, label, category, base, columns, rows, describe) {
  const stages = rows.map(([name, cost, ...values]) => Object.freeze({
    name, cost, ...Object.fromEntries(columns.map((key, index) => [key, values[index]])),
  }));
  return Object.freeze({
    id, label, category, base, stages: Object.freeze(stages),
    costs: Object.freeze(stages.slice(1).map(stage => stage.cost)),
    describe(step) { return describe(stages[step], stages[step + 1] || stages[step], step); },
  });
}

const UPGRADES = Object.freeze([
  gear('drill', 'Бур', 'excavation', 1,
    ['power','oreRate','reach','bore'], [
      ['Клёпаный шнек',          0,  1, 4.8, 0, 0],
      ['Серебряная насечка',    320,  2, 5.2, 0, 0],
      ['Жаростойкая головка',  680,  3, 5.6, 0, 0],
      ['Усиленный привод',    1150,  5, 6.1, 0, 0],
      ['Гранитный привод',    1780,  7, 6.8, 0, 0],
      ['Длинное жало',        3200,  8, 7.0, 2, 0],
      ['Двойной шнек',        4800,  9, 7.2, 3, 1],
      ['Дальняя коронка',     7200, 10, 7.4, 4, 1],
      ['Широкая коронка',         10500, 11, 7.6, 5, 2],
      ['Тектонический резец',15200, 12, 7.8, 6, 2],
    ], (from, to, step) => [
      change('Мощность', from.power, to.power),
      change('Скорость добычи, ед/с', from.oreRate, to.oreRate),
      step === 0 ? 'Позволяет добывать серебро и бурить базальт.' : step === 1 ? 'Позволяет добывать жар-руду и реликты.' : '',
      to.reach ? change('Прибавка к дальности, клетки', from.reach, to.reach) : '',
      to.bore ? change('Прибавка к ширине прохода, клетки', from.bore * 2, to.bore * 2) : '',
    ].filter(Boolean).join(' ')),
  gear('bag', 'Рюкзак', 'equipment', 1,
    ['capacity','slowAtFull'], [
      ['Заплечный мешок',          0,  16, 0],
      ['Боковые карманы',         280, 24, 0],
      ['Расширенный рюкзак',         580, 36, 0],
      ['Парные отсеки',           980, 54, 0],
      ['Шахтёрская рама',        1510, 80, 0],
      ['Навесные сумки',         2680,104, 0.06],
      ['Промышленный короб',     3900,134, 0.11],
      ['Разгрузочная рама',      5650,168, 0.07],
      ['Глубинный контейнер',    8400,210, 0.10],
      ['Подвес с противовесом',12500,260, 0.08],
    ], (from, to) => [
      change('Места для руды', from.capacity, to.capacity),
      to.slowAtFull ? change('Замедление при полном грузе', from.slowAtFull, to.slowAtFull, percent) +
        ' Груз замедляет ход только после 60% заполнения.' : '',
    ].filter(Boolean).join(' ')),
  gear('armor', 'Защита', 'equipment', 1,
    ['hp','heat','water'], [
      ['Рабочая куртка',           0,100, 0,    0],
      ['Подбитая куртка',         320,125, 0,    0],
      ['Плечевые щитки',          660,155, 0,    0],
      ['Теплозащитная подкладка',1080,190, 0.08, 0.04],
      ['Огнеупорные накладки',      1660,215, 0.17, 0.08],
      ['Каналы охлаждения',       2470,235, 0.26, 0.14],
      ['Гибкий гидрокостюм',  4100,248, 0.32, 0.22],
      ['Базальтовые чешуйки',    6100,260, 0.40, 0.28],
      ['Термопанцирь',          8700,270, 0.48, 0.34],
    ], (from, to) => [
      change('Запас здоровья', from.hp, to.hp),
      to.heat ? change('Защита от огня и лавы', from.heat, to.heat, percent) : '',
      to.water ? change('Защита от замедления в воде', from.water, to.water, percent) : '',
    ].filter(Boolean).join(' ')),
  gear('pulse', 'Импульс', 'devices', 0,
    ['cooldown','radius','damage','stun'], [
      ['Пустое гнездо',           0,12,   0,0,0],
      ['Ударная катушка',        360,12,  37,3,0.40],
      ['Быстрый накопитель',     700,9,   47,4,0.52],
      ['Медная волна',          1140,6.5, 57,5,0.64],
      ['Широкая дуга',          1710,6.3, 68,5,0.84],
      ['Настроенный конденсатор',2780,5.7,71,6,0.94],
      ['Резонансный контур',     4200,5.4, 75,6,1.12],
      ['Гул пласта',            6400,4.9, 80,7,1.28],
      ['Кольцо разлома',        9300,4.6, 86,8,1.55],
    ], (from, to, step) => [
      step === 0 ? 'Создаёт ударную волну, которая бьёт и оглушает врагов рядом.' : '',
      change('Перезарядка, с', from.cooldown, to.cooldown),
      change('Радиус волны, клетки', from.radius, to.radius),
      change('Урон', from.damage, to.damage),
      change('Оглушение, с', from.stun, to.stun),
    ].filter(Boolean).join(' ')),
  gear('recall', 'Маяк', 'devices', 0,
    ['delay','loss'], [
      ['Дежурный маяк',           0,2.8, 0.40],
      ['Усилитель сигнала',      420,1.4, 0.40],
      ['Прямая линия',           830,0.7, 0.40],
      ['Мгновенный вызов',      1380,0.4, 0.40],
      ['Страховочная петля',    2050,0.4, 0.33],
      ['Боковые захваты',       3400,0.36,0.29],
      ['Амортизирующий трос',        5150,0.32,0.24],
      ['Складной подвес',       7500,0.30,0.20],
      ['Спасательная скоба',    10800,0.28,0.16],
    ], (from, to) => [
      change('Время до возврата, с', from.delay, to.delay),
      change('Потеря руды при гибели', from.loss, to.loss, percent),
      'Если вернуться маяком, весь груз останется у тебя.',
    ].join(' ')),
]);

const EQUIPMENT_BY_ID = new Map(UPGRADES.map(group => [group.id, group]));
const equipment = (id, step) => EQUIPMENT_BY_ID.get(id).stages[step];

function upgradeView(group, step, coins) {
  const here = group.stages[step], next = group.stages[step + 1];
  const cost = next?.cost ?? 0, affordable = !!next && coins >= cost;
  return {
    id: group.id, label: group.label, category: group.category,
    level: group.base + step, max: group.base + group.costs.length,
    currentName: here.name, nextName: next?.name ?? null, cost,
    canBuy: affordable, affordable, shortfall: Math.max(0, cost - coins),
    description: group.describe(step),
  };
}

function ladenSpeed(bag, held) {
  const fraction = held / bag.capacity;
  const burden = Math.max(0, Math.min(1, (fraction - 0.60) / 0.40));
  return 1 - bag.slowAtFull * burden;
}

const ASSAY = Object.freeze({ minUnits: 10, minTypes: 2, minEach: 3, cap: 1400 });
function assayValue(inventory, level, paidLevel) {
  const base = RESOURCES.reduce((total, item) => total + inventory[item.id] * item.price, 0);
  const count = RESOURCES.reduce((total, item) => total + inventory[item.id], 0);
  const qualifiedTypes = RESOURCES.filter(item => inventory[item.id] >= ASSAY.minEach).length;
  const available = level > 0 && paidLevel < level;
  const ready = available && count >= ASSAY.minUnits && qualifiedTypes >= ASSAY.minTypes;
  const bonus = ready ? Math.min(ASSAY.cap,
    150 + 35 * Math.min(7, Math.floor(Math.log2(level + 1))) + Math.floor(base * 0.14)) : 0;
  return { available, qualifiedTypes, count, base, bonus };
}

return { RESOURCES, UPGRADES, equipment, upgradeView, ladenSpeed, ASSAY, assayValue };
})();
modules["story-data"] = (() => {
// Author-owned campaign content. Objectives describe real events consumed by Campaign.
// Named evidence is not sellable ore. Coins buy tools; escrow is committed to the buyout.

const line = (speaker, text) => ({ speaker, text });
const mood = (text) => line('', text);

function block(id, title, lines, meta = {}) {
  return {
    id, title, ...meta, lines,
    text: lines.map(({ speaker, text }) => speaker ? speaker + ': ' + text : text).join('\n\n'),
  };
}

const radio = (id, title, when, lines) => block(id, title, lines, { when, required: false });
const memory = (id, title, lines) => block(id, title, lines, { required: true });

const goal = (id, event, label, hint, details = {}) => ({
  id, event, label, hint, target: 1, ...details,
});
const arrive = (id, room, label, hint) => goal(id, 'room', label, hint, { site: room });
const point = (id, event, site, label, hint, details = {}) => goal(id, event, label, hint, { site, ...details });
const sample = (id, item, target, label, hint) => goal(id, 'resource', label, hint, { kind: item, item, target });
const deposit = (id, site, item, amount, label, hint) => point(id, 'deposit', site, label, hint, { item, amount });
const survey = (id, sites, label, hint) => goal(id, 'survey', label, hint, { sites, target: sites.length, uniqueBy: 'site' });
const combat = (id, target, label, hint, details = {}) => goal(id, 'combat', label, hint, { target, uniqueBy: 'enemyId', ...details });
const tagged = (id, label, pace = 0.65) => ({ id, label, pace });

function chapter(id, act, region, title, summary, unlockZone, reward, objectives, scenes, flashback) {
  return {
    id, zone: id, act, region, title, summary, unlockZone, reward,
    objectives: objectives.map((objective) => ({ zone: id, ...objective })),
    scenes, flashback,
  };
}

const BUYOUT_PRICE = 18_000;

const STORY = [
  chapter(
    'lift-town', 1, 'Посёлок Подъёмный', 'Смена, которой не было',
    "Сдай Иде пробы меди и восстанови запись на Доске смен. Она подскажет, где искать след Миры.",
    'ash-steppe', { coins: 160, escrow: 600 },
    [
      arrive('town-gallery', 'lift-town-approach', "Войди в выработку «Угольная мастерская»", "В Посёлке Подъёмном иди вправо от подъёмника по основному тоннелю. Угольная мастерская находится в первой выработке. Шаг зачтётся при входе."),
      sample('town-copper', 'copper', 6, 'Добудь шесть проб меди', "Рыжие жилы есть у подъёмника и вдоль первой галереи. Добывай медь «Буром» и оставь шесть единиц в рюкзаке для Иды."),
      deposit('town-workorder', 'lift-town-relay', 'copper', 6, "Сдай Иде шесть проб меди", "Подойди к Журналу первой смены в Угольной мастерской. Нажми E или кнопку у отметки. Не продавай пробы у подъёмника."),
      arrive('town-deep', 'lift-town-deep', "Доберись до Доски смен", "От Угольной мастерской иди дальше вправо по основному тоннелю до следующей выработки. Шаг зачтётся при входе."),
      point('town-board', 'survey', 'shift-board', "Сними оттиск с Доски смен", "У доски открой «Разобрать улику» клавишей E или кнопкой на экране. Расставь записи по порядку, сверяясь с уликами."),
    ],
    [
      radio('town-ida', 'Первый заказ', 'zone-enter', [
        line('Ида', "Нужно шесть проб меди. Сдашь их у моего верстака, получишь монеты на бур или броню. А фонд выкупа отдельно: общины вносят туда деньги за каждое проверенное дело. В лавке ими не расплатишься."),
        line('Оррик', "С медью разберусь. А потом покажи старую доску. В новой ведомости Миры нет."),
      ]),
      radio('town-graphite', 'Графит и бумага', 'objective:town-workorder', [
        line('Ида', "Шесть проб на месте. Возьми бумагу и графит. Имена с доски спилили, но под краской ещё можно нащупать бороздки."),
        line('Оррик', "Знаю, в какой строке искать. Я видел, куда Мира вставила жетон."),
      ]),
    ],
    memory('ash-memory-01', 'Два коротких', [
      mood("Перед спуском Мира, как всегда, прижала пальцем колпачок лампы. Ремешок на свистке разболтался, а в перчатках она не могла затянуть узел. Оррик отдал ей свой ремешок и затянул узел зубами."),
      line('Мира', "Если меня не видишь, слушай. Два коротких. Это «я здесь», а не «работай дальше»."),
      mood("У проходной Оррик видел сквозь дождь, как она вставила жетон в нижнюю строку. После обвала на том месте блестела свежая полоса от напильника."),
      line('Дежурный', "В ведомости её нет. Значит, Мира не спускалась."),
      mood("Спустя годы на графитовом оттиске проступают четыре буквы: МИРА. Рядом под краской читается «Ветровая пломба. Степь». Теперь Оррик может показать, где стоял её жетон."),
    ]),
  ),

  chapter(
    'ash-steppe', 1, 'Пепельная степь', 'След против ветра',
    "Пересядь в Пепельную степь через атлас. Сверь следы на двух щитах и отнеси кассету с пломбой в Подветренный карман.",
    'glass-cistern', { coins: 210, escrow: 800, tools: { drill: 1 } },
    [
      arrive('steppe-entry', 'ash-steppe-approach', "Доберись до Гребня наносов", "В Пепельной степи от подъёмника иди вправо по основному тоннелю до первой выработки. Шаг зачтётся при входе."),
      survey('steppe-baffles', ['ash-steppe-relay', 'ash-steppe-exit'], "Осмотри два ветрозащитных щита", "Первый щит у Опоры ветромера на Гребне наносов, второй в Подветренном кармане дальше по тоннелю. У каждого нажми E или кнопку у отметки."),
      combat('steppe-scavengers', 2, "Победи двух падальщиков", "Нужно победить двух разных падальщиков в Пепельной степи. Направь бур на противника, а от рывка уходи прыжком."),
      arrive('steppe-vault', 'ash-steppe-deep', "Доберись до Ветряного коллектора", "Ищи коллектор в основном тоннеле между Гребнем наносов и Подветренным карманом. Шаг зачтётся при входе."),
      point('steppe-seal', 'recovery', 'wind-seal', 'Освободи ветровую пломбу', "В Ветряном коллекторе открой «Разобрать улику» и собери цепь держателя. Пломбу понесёшь в кассете. С ней шаг замедлится.", { carry: tagged('wind-seal-crate', "Кассета с ветровой пломбой", 0.68) }),
      point('steppe-deliver', 'deposit', 'ash-steppe-exit', "Отнеси пломбу в Подветренный карман", "От Ветряного коллектора иди дальше вправо до Подветренного кармана. У отметки нажми E или кнопку на экране, чтобы сдать кассету.", { deliver: 'wind-seal-crate' }),
    ],
    [
      radio('steppe-branch', 'Куда лёг пепел', 'zone-enter', [
        line('Ида', "Проверь оба щита. Если всё началось с обвала, пепел должно было выдуть наружу. А тут он набился во внутренние швы."),
        line('Оррик', "В отчёте стрелку нарисовали наружу. Я взял его с собой, сверю у второго щита."),
      ]),
      radio('steppe-proof', "Номер канала", 'objective:steppe-baffles', [
        line('Ида', "Оба щита показывают одно: воздух пошёл обратно, к шестому штреку. Освободи ветровую пломбу из гнезда, уложи в кассету и неси к укрытию. Номер канала прочтём с пломбы уже на посту."),
      ]),
    ],
    memory('ash-memory-02', 'Красная метка', [
      mood("Мира положила на верстак полоску жести из воздуховода. Красная краска была свежая: её оставил флажок, когда повернулся в обратную сторону. На рукаве Миры остался мазок."),
      line('Мира', "Погляди, куда краску потянуло. Тяга пошла назад. Я подала заявку, а мне ответили: «Просто царапина»."),
      line('Оррик', "Я смену сдам и загляну."),
      mood("Он так и не заглянул. Теперь на пломбе читается номер того же канала. Полоса краски и пепел на щитах указывают в одну сторону. Оррик откладывает оттиск и снова ловит себя на слове «потом»."),
      line('Оррик', "Нет, сейчас. Поднимем её заявку и узнаем, почему её закрыли."),
    ]),
  ),

  chapter(
    'glass-cistern', 1, 'Стеклянная цистерна', "Отметка уровня",
    "Открой слив в Стеклянной цистерне и проверь датчик. Сравни пробы серебра с записью барабана давления.",
    'echo-quarry', { coins: 250, escrow: 1000 },
    [
      arrive('cistern-entry', 'glass-cistern-approach', "Доберись до Затвора песколовки", "В Стеклянной цистерне иди вправо от подъёмника по основному тоннелю до первой выработки. Шаг зачтётся при входе."),
      point('cistern-drain', 'power', 'glass-cistern-relay', 'Открой обходной слив', "Подойди к Рычагу слива у Затвора песколовки. Открой «Разобрать улику» и собери цепь клапанов, чтобы вода пошла на сброс.", { gate: 'glass-cistern-relay' }),
      sample('cistern-alloy', 'silver', 4, "Добудь четыре пробы серебра", "Ищи светлые жилы в породе у тоннеля Стеклянной цистерны. Используй бур II. Четыре пробы опечатаются отдельно."),
      point('cistern-deep', 'survey', 'glass-cistern-relay', "Проверь уровень воды после слива", "Вернись к тому же Рычагу слива и нажми E или кнопку у отметки. Если уровень ещё высок, подожди и проверь датчик снова.", { sensor: 'glass-cistern-relay' }),
      point('cistern-drum', 'recovery', 'pressure-drum', "Забери барабан давления", "Иди дальше по основному тоннелю до Стеклянного резервуара. Подойди к отметке барабана и нажми E или кнопку на экране."),
      deposit('cistern-compare', 'glass-cistern-exit', 'silver', 4, "Сдай четыре пробы серебра для сверки", "От резервуара иди дальше до Смотровой площадки. У отметки нажми E или кнопку на экране, чтобы сдать опечатанные пробы."),
    ],
    [
      radio('cistern-level', "Отметка на стекле", 'zone-enter', [
        line('Ида', "Запомни, до какой черты доходит вода. После слива возьми пробы и вернись к рычагу проверить датчик. Мне нужен уровень воды, не галочка в журнале."),
      ]),
      radio('cistern-rhythm', "Клеть ещё ходила", 'objective:cistern-drum', [
        line('Оррик', "На барабане всплеск ещё до завала. Клеть в этот момент ходила. Сигнал могли увидеть, пока людей ещё можно было поднять."),
        line('Ида', "Принеси четыре пробы на пост. Они помогут проверить след на стенке. Тогда будет ясно, сходится ли он с показанием барабана."),
      ]),
    ],
    memory('ash-memory-03', "Пустой патрон", [
      mood("В нарядной на схеме у каждого датчика была лампочка. Горела красным — бригадир проверял линию. Не горела — ставил галочку и давал отмашку на спуск. Мира принесла Оррику лампочку с двумя обрывками провода."),
      line('Мира', "Датчик передал красный. Галочка появилась, когда лампы уже не было."),
      line('Оррик', "Видела, кто её вынул?"),
      line('Мира', "Видела, что патрон пустой. Кто вынул, не знаю. Так и пиши."),
      mood("Оррик ведёт пальцем по борозде на барабане. Пробы подтверждают: давление подскочило ещё до того, как, по сводке, встал подъёмник. Кто вынул лампу, он не знает. Эту графу он оставляет пустой."),
    ]),
  ),

  chapter(
    'echo-quarry', 2, 'Эховый карьер', "Голос за завалом",
    "Сравни звук в трёх точках Эхового карьера. Затем разбери запись с катушки аварийной связи.",
    'root-fault', { coins: 290, escrow: 1200, tools: { pulse: 1 } },
    [
      arrive('echo-entry', 'echo-quarry-approach', "Доберись до Карьерных уступов", "В Эховом карьере иди вправо от подъёмника до первой выработки. Шаг зачтётся при входе."),
      survey('echo-triangulate', ['echo-quarry-relay', 'echo-quarry-exit', 'voice-reel'], "Сними три записи эха", "Проверь Съёмник эха, Эхо-камеру и Обратный уступ. У каждой из трёх отметок нажми E или кнопку на экране."),
      combat('echo-clearance', 2, "Победи двух дозорных в Эховом карьере", "Засчитываются два разных побеждённых противника. Направь бур на врага и оставь себе место для отступления."),
      arrive('echo-deep', 'echo-quarry-deep', "Доберись до Эхо-камеры", "Эхо-камера находится в основном тоннеле между Карьерными уступами и Обратным уступом. Шаг зачтётся при входе."),
      point('echo-reel', 'recovery', 'voice-reel', "Забери катушку аварийной связи", "У отметки в Эхо-камере открой «Разобрать улику». Сверь записи с уликами и восстанови их порядок."),
    ],
    [
      radio('echo-guide', 'Где настоящий голос', 'zone-enter', [
        line('Ида', "Сними звук у плиты, на уступе и в дальней нише. От стен он вернётся с разной задержкой. По трём записям смогу отличить эхо от ответа."),
        line('Оррик', "После обвала любой стук казался мне ответом. Давай сперва сравним записи."),
      ]),
      radio('echo-sound', 'Дежурный в эфире', 'objective:echo-reel', [
        line('Запись', "Шестой, это Тарен. Держитесь. Одиннадцать человек у развилки. Нижнее укрытие ещё открыто. Приём."),
        line('Ида', "Тарен теперь на Соляных причалах. Сохрани ленту. Когда доберёмся туда, спросишь его, что было дальше."),
      ]),
    ],
    memory('ash-memory-04', "Пауза на ленте", [
      mood("В детстве у эстакады Оррик выкрикивал своё имя и делал шаг на каждый отголосок. Мира считала секунды между ними. Когда он попросил её крикнуть в ответ, она нарочно переждала все отголоски."),
      line('Мира', "Слышишь, как тихо? Я могу ответить хоть сейчас. Эхо ждать не умеет."),
      mood("На катушке Тарен дважды говорит «держитесь», потом ждёт. Через несколько секунд сквозь шум пробиваются два коротких удара. Диспетчер слышал ответ. В сводке сказано, что связь пропала сразу после завала."),
      line('Оррик', "Два коротких. Я знаю этот сигнал. В сводке его нет."),
    ]),
  ),

  chapter(
    'root-fault', 2, 'Разлом корней', "Следы спасателей",
    "Запусти охлаждение в Разломе корней и проверь датчик. Отпечатки покажут, кто прошёл по спасательной ветке и кто повернул обратно.",
    'iron-ridge', { coins: 335, escrow: 1400, tools: { drill: 2 } },
    [
      arrive('root-entry', 'root-fault-approach', "Доберись до Корневого затвора", "В Разломе корней иди вправо от подъёмника по основному тоннелю. Шаг зачтётся при входе в первую выработку."),
      point('root-coolant', 'power', 'root-fault-relay', "Запусти охлаждение у Корневого затвора", "У Охлаждающего затвора открой «Разобрать улику» и соедини обе ветки схемы. Затем датчик покажет, сработало ли охлаждение.", { gate: 'root-fault-relay' }),
      goal('root-pulse', 'pulse_hit', "Попади по противнику импульсом", "Подойди к противнику в Разломе корней и нажми Q или «Импульс». Засчитывается попадание волной, а не нажатие само по себе."),
      point('root-deep', 'survey', 'root-fault-relay', "Проверь, сработало ли охлаждение", "Вернись к Охлаждающему затвору и нажми E или кнопку у отметки. Если датчик ещё не видит обсидиан, подожди и проверь снова.", { sensor: 'root-fault-relay' }),
      point('root-trace', 'recovery', 'blue-trace', "Сними отпечаток следов спасателей", "Доберись до Камеры синего следа. У её отметки нажми E или кнопку на экране, чтобы снять отпечаток."),
      point('root-section', 'survey', 'root-fault-exit', "Отметь выход через Корневой обход", "От Камеры синего следа иди дальше по основному тоннелю. У Корневого обхода нажми E или кнопку у отметки."),
    ],
    [
      radio('root-haze', "Следы в синей пыли", 'zone-enter', [
        line('Ида', "В день аварии тёплые корни осыпались синей пылью. Где по ней прошли, ветка светится слабее. Смотри под ноги."),
        line('Оррик', "Посмотрю, все ли шли к выходу. Кто-то мог развернуться."),
      ]),
      radio('root-print', "След обратно", 'objective:root-trace', [
        line('Оррик', "Насечки на подошвах совпали. Мира вывела людей и пошла обратно."),
        line('Ида', "Запиши, кто вышел. А что было дальше, пусть они и их семьи расскажут сами."),
      ]),
    ],
    memory('ash-memory-05', 'Трое через корни', [
      mood("К выходу ведут три следа. Один человек волочил ногу, двое шли вдоль поручня. На краю полки есть след ещё одной пары: Мирины ботинки повернули обратно."),
      mood("За месяц до обвала Мира учила Оррика выводить людей через трещину. Он уже собрался прыгнуть к ней и вытянуть за локоть. Она ногой придвинула к нему доску."),
      line('Мира', "Не прыгай ко мне. Сначала положи доску. Иначе нас тут будет двое, а выхода всё равно не будет."),
      mood("Оррик отмечает на схеме оба конца спасательной ветки. Мира вывела троих, а потом вернулась проверить, не осталось ли кого у затвора. В отчёте о её возвращении нет ни слова."),
    ]),
  ),

  chapter(
    'iron-ridge', 2, 'Железный хребет', "Оттиск именного ключа",
    "Сдай три пробы жар-руды на Железном хребте. Сними копию ленты самописца, чтобы узнать, чьим ключом держали выпуск закрытым.",
    'frost-depot', { coins: 370, escrow: 1600 },
    [
      arrive('ridge-entry', 'iron-ridge-approach', "Доберись до Бурового излома", "На Железном хребте иди вправо от подъёмника до первой выработки. Шаг зачтётся при входе."),
      sample('ridge-cinder', 'ember', 3, "Добудь три пробы жар-руды", "Ищи жар-руду в красно-оранжевых жилах у тоннеля Железного хребта. Используй бур III. Три пробы опечатаются отдельно."),
      deposit('ridge-datum', 'iron-ridge-relay', 'ember', 3, "Сдай три пробы у Пульта блокировки", "Подойди к Пульту блокировки в Буровом изломе. Нажми E или кнопку у отметки, чтобы передать пробы для сверки."),
      combat('ridge-guard', 2, "Победи двух сторожей Железного хребта", "Засчитываются два разных побеждённых противника в районе. Для атаки удобнее выйти на широкий участок тоннеля."),
      arrive('ridge-deep', 'iron-ridge-deep', "Доберись до Диспетчерской печей", "От Бурового излома иди дальше по основному тоннелю до следующей выработки. Шаг зачтётся при входе."),
      point('ridge-tape', 'recovery', 'control-tape', "Сними копию ленты с оттиском ключа", "В Диспетчерской печей открой «Разобрать улику». Соедини плитки схемы с контрольной лампой, чтобы снять копию ленты."),
    ],
    [
      radio('ridge-air', "Оттиск ключа", 'zone-enter', [
        line('Ида', "Барабан показал, когда подскочило давление. Теперь ищи ленту самописца. Если выпуск после сигнала держали закрытым вручную, там будет оттиск именного ключа. Автоматика такого следа не оставляет."),
      ]),
      radio('ridge-varn', 'Служебный канал', 'objective:ridge-tape', [
        line('Варн', "Остановка сорвала бы отгрузку. Заказы ушли бы с планеты. Я удержал предприятие. Несколько минут, вот и всё."),
        line('Оррик', "Сигнал уже был, когда вашим ключом оставили выпуск закрытым. На ленте это видно. Она у меня."),
      ]),
    ],
    memory('ash-memory-06', 'Пол-оборота до щелчка', [
      mood("На ленте виден не только оттиск с фамилией. Сразу за отметкой остановки есть ещё один штрих: кто-то довернул ключ до упора и снял блокировку."),
      mood("В мастерской Оррик однажды крутил такой ключ между пальцами. Мира попросила положить его на стол и показала метку ручного режима."),
      line('Мира', "Снять блокировку можно, только если знаешь, почему она сработала. Не знаешь? Не запускай снова. Хоть ты тут самый главный."),
      mood("Рядом сохранилось распоряжение Варна: «обеспечить выпуск до отгрузки». Эти правила придумал не он один, но именной ключ был только у него. Оррик заносит в дело время красного сигнала, время поворота и фамилию."),
    ]),
  ),

  chapter(
    'frost-depot', 2, 'Склад инейников', "Журнал под печатью",
    "Сверь номер печати на Складе инейников. Доставь ящик со сменным журналом на Грузовую эстакаду, не вскрывая его.",
    'brine-docks', { coins: 410, escrow: 1800 },
    [
      arrive('frost-entry', 'frost-depot-approach', "Доберись до Морозной галереи", "На Складе инейников иди вправо от подъёмника до первой выработки. Шаг зачтётся при входе."),
      point('frost-seal', 'survey', 'frost-depot-relay', "Сверь номер печати у Холодной опоры", "Подойди к Холодной опоре в Морозной галерее и нажми E или кнопку у отметки. Номер понадобится при сдаче ящика."),
      arrive('frost-deep', 'frost-depot-deep', "Доберись до Холодной кладовой", "От Морозной галереи иди дальше по основному тоннелю до кладовой. Шаг зачтётся при входе."),
      point('frost-ledger', 'recovery', 'cold-ledger', "Забери опечатанный ящик с журналом", "В Холодной кладовой открой «Разобрать улику» и расставь записи по порядку. Возьми ящик целиком: с ним ход медленнее.", { carry: tagged('frost-ledger-case', "Опечатанный ящик с журналом", 0.62) }),
      point('frost-witness', 'deposit', 'frost-depot-exit', "Доставь ящик на Грузовую эстакаду", "Иди дальше от Холодной кладовой. На Грузовой эстакаде нажми E или кнопку у отметки, чтобы сдать ящик с целой печатью.", { deliver: 'frost-ledger-case' }),
    ],
    [
      radio('frost-case', "Ящик с печатью", 'zone-enter', [
        line('Ниса', "Номер печати не повторялся. Принеси ящик целиком и не вскрывай его. Если принесёшь один лист, компания скажет, что мы сами его туда подложили."),
      ]),
      radio('frost-names', 'Шесть строк', 'objective:frost-witness', [
        line('Оррик', "Шестерым выдали обычные жетоны. Слово «пробная» появилось уже после аварии."),
        line('Ниса', "Даже на пробной смене людей записывают по именам. Фонд примет этот акт. А по подлиннику будем выяснять, кто правил ведомость."),
      ]),
    ],
    memory('ash-memory-07', "Пустая графа", [
      mood("Напротив Миры стоит подпись, рядом штамп спуска. Третья графа была для вернувшихся. После отметки об аварии её перенесли в приложение, где нет фамилий."),
      mood("В тот год Оррик ходил с заявлением о смерти от окошка к окошку. В каждом ему показывали на пустую графу «в деле» и возвращали бумагу. Он менял слова, объяснял короче. Бумагу всё равно не брали."),
      line('Ниса', "Вот её подпись. Тебе не надо больше доказывать, что она спускалась. Пусть компания объяснит, куда делись имена."),
      mood("Оррик сверяет шесть имён и оставляет рядом место для слов семей. Сам за них ничего не вписывает. Теперь, если хоть одно имя сотрут, список можно будет сверить."),
    ]),
  ),

  chapter(
    'brine-docks', 2, 'Соляные причалы', "Подпись Тарена",
    "На Соляных причалах поговори с Тареном и забери грузовую ведомость. Она поможет проверить его показания.",
    'shaft-six', { coins: 460, escrow: 2000, tools: { armor: 1 } },
    [
      arrive('docks-entry', 'brine-docks-approach', "Доберись до Соляного эллинга", "На Соляных причалах иди вправо от подъёмника до первой выработки. Шаг зачтётся при входе."),
      point('docks-taren', 'talk', 'brine-docks-relay', "Поговори с Тареном у Шлюза причала", "У Шлюза причала в Соляном эллинге нажми E или кнопку у отметки. После разговора журнал подскажет, где искать грузовую ведомость."),
      arrive('docks-deep', 'brine-docks-deep', "Доберись до Отсека причальщиков", "От Соляного эллинга иди дальше по основному тоннелю. Шаг зачтётся при входе в Отсек причальщиков."),
      point('docks-manifest', 'recovery', 'barge-manifest', "Забери грузовую ведомость", "Подойди к отметке в Отсеке причальщиков и нажми E или кнопку на экране. Для проверки показаний нужна ведомость баржи."),
      point('docks-testimony', 'talk', 'brine-docks-exit', "Запиши показания Тарена на Высоком причале", "От Отсека причальщиков иди дальше до Высокого причала. Открой «Разобрать улику» и сверь показания с ведомостью."),
    ],
    [
      radio('docks-greeting', 'Держитесь', 'objective:docks-taren', [
        line('Тарен', "Слышал их и после завала. Вызвал помощь с грузового причала. Потом вернулся в контору и переписал сводку, как велели. Подпись моя."),
        line('Оррик', "Запишу и вызов, и подпись. Где искать ведомость той баржи?"),
      ]),
      radio('docks-return', "Вторая подпись", 'objective:docks-testimony', [
        line('Тарен', "Тогда держал ручку боком, чтобы росчерк не узнали. Сейчас подпишусь как обычно. И Миру назову. Я её помню."),
      ]),
    ],
    memory('ash-memory-08', "Лампа у ворот", [
      mood("В ночь аварии Тарен встретил Оррика у ворот. На рукаве диспетчера белела соль, в руке была лампа без стекла. Он молча протянул лампу и только потом выговорил: «Дальше не пускают». Оррик решил, что Тарен всю ночь просидел в своей будке."),
      mood("В баржевой ведомости есть время приёмки. Тарен действительно вывел людей к причалу. Потом вернулся в контору и подписал ложную сводку. Теперь обе бумаги лежат в одном деле."),
      line('Оррик', "За Миру я тебя простить не могу. Твои показания передам."),
      line('Тарен', "Я за этим и пришёл."),
      mood("Тарен кладёт показания рядом со старой сводкой и расписывается ещё раз. Теперь видны обе подписи."),
    ]),
  ),

  chapter(
    'shaft-six', 3, 'Шестой штрек', 'Вход с другой стороны',
    "Отметь спасательную ветку Шестого штрека. Забери кассету Миры из Укрытия шестой смены и вынеси её на Верхнюю перемычку.",
    'archive-ring', { coins: 500, escrow: 2200 },
    [
      arrive('six-again', 'shaft-six-approach', "Доберись до Красной перемычки", "В Шестом штреке иди вправо от подъёмника по основному тоннелю. Шаг зачтётся при входе в первую выработку."),
      survey('six-markers', ['shaft-six-relay', 'mira-whistle', 'shaft-six-exit'], "Отметь три точки спасательной ветки", "Найди Перемычку связи, Укрытие шестой смены и Верхнюю перемычку. У каждой отметки нажми E или кнопку на экране."),
      goal('six-pulse', 'pulse_hit', "Попади по стражу импульсом", "Подойди к противнику в Шестом штреке и нажми Q или «Импульс». Шаг зачтётся, когда волна попадёт в цель."),
      arrive('six-deep', 'shaft-six-deep', "Доберись до Укрытия шестой смены", "Укрытие находится в основном тоннеле между Красной и Верхней перемычками. Шаг зачтётся при входе."),
      point('six-whistle', 'recovery', 'mira-whistle', "Освободи спасательную кассету Миры", "В Укрытии шестой смены открой «Разобрать улику» и восстанови резервную линию. Свисток внутри кассеты. С ней ход медленнее.", { carry: tagged('mira-rescue-case', 'Спасательная кассета Миры', 0.64) }),
      point('six-unseal', 'deposit', 'shaft-six-exit', "Доставь кассету на Верхнюю перемычку", "От укрытия иди дальше до Верхней перемычки. У отметки нажми E или кнопку на экране, чтобы сдать кассету.", { deliver: 'mira-rescue-case' }),
    ],
    [
      radio('six-entrance', "Другой вход", 'zone-enter', [
        line('Ида', "Через старый завал не пойдём, есть боковой ход. Если у входа станет тяжело, остановись. Я на связи."),
        line('Оррик', "Сперва проверю, как выйти. Мира всегда начинала с этого."),
      ]),
      radio('six-retreat', "Только кассета", 'objective:six-whistle', [
        line('Ида', "Кассета у тебя. Остальное не трогай. Пусть спасатели осмотрят место вместе с семьями."),
        line('Оррик', "Тогда я слышал её из-за завала. Теперь вынесу кассету и расскажу, что слышал."),
      ]),
    ],
    memory('ash-memory-09', 'Сигнал, на который ответят', [
      mood("За завалом прозвучали два коротких. Свисток был у Миры, и Оррик стучал по рельсу костяшками, пока не разбил их в кровь. Утром руки саднили. Он ещё долго думал, что если бы стучал сильнее, всё могло кончиться иначе."),
      mood("В спасательной кассете рядом со свистком лежит карточка. На обороте: «Трое прошли. У нижнего затвора ещё люди. Я остаюсь, связь наверх есть». Мира рассчитывала, что сообщение передадут дальше. Надо было сказать, где искать оставшихся."),
      line('Оррик', 'Я здесь. Понял.'),
      mood("На этот раз Оррик не стучит по рельсу. Он отмечает время и место находки, сверяется с метками на обратном пути и несёт кассету наверх."),
    ]),
  ),

  chapter(
    'archive-ring', 3, 'Кольцо архива', "Опись подлинников",
    "Сверь три метки в Кольце архива. Опись укажет, какие дела нужно открыть после выкупа компании.",
    'council-spire', { coins: 560, escrow: 2400 },
    [
      arrive('ring-entry', 'archive-ring-approach', "Доберись до Архивных колец", "В Кольце архива иди вправо от подъёмника по основному тоннелю. Шаг зачтётся при входе в первую выработку."),
      survey('ring-crosscheck', ['archive-ring-relay', 'archive-mirror', 'archive-ring-exit'], "Сверь три архивные метки", "Отметь Узел сверки, Зеркальную палату и Служебное кольцо. У каждой отметки нажми E или кнопку на экране."),
      combat('ring-wardens', 2, "Победи двух стражей Кольца архива", "Засчитываются два разных побеждённых противника в районе. Если тесно, отступи на широкий участок."),
      arrive('ring-deep', 'archive-ring-deep', "Доберись до Зеркальной палаты", "Зеркальная палата находится в основном тоннеле между Архивными кольцами и Служебным кольцом. Шаг зачтётся при входе."),
      point('ring-index', 'recovery', 'archive-mirror', "Сними заверенную опись подлинников", "В Зеркальной палате открой «Разобрать улику». Сверяясь с уликами трёх регистров, восстанови порядок документов."),
      point('ring-lodge', 'deposit', 'archive-ring-exit', "Передай опись в открытый реестр", "Из Зеркальной палаты иди дальше до Служебного кольца. У отметки нажми E или кнопку на экране, чтобы передать опись."),
    ],
    [
      radio('ring-two-doors', 'Две двери', 'zone-enter', [
        line('Ниса', "Во внутренний архив пускает только владелец. Тебе нужен внешний реестр. Там номера и даты, а не сами бумаги; их община имеет право сверить уже сейчас."),
      ]),
      radio('ring-index-radio', "Номер старой заявки", 'objective:ring-index', [
        line('Оррик', "В описи есть общий приказ, журнал правок и наша старая заявка о тяге. Вот её номер."),
        line('Ниса', "Впишу опись в условия передачи. В день сделки нам откроют каждое дело из списка, а не только то, что хранитель захочет показать."),
      ]),
    ],
    memory('ash-memory-10', 'Для кого нужен подлинник', [
      mood("За неделю до обвала Мира принесла домой копию заявки и расправила лист на столе. Оррик спросил, зачем каждый раз тащить домой ещё одну бумажку."),
      line('Мира', "Не с мастером спорить. Чтобы следующая смена знала: в этой ветке уже просили проверить тягу."),
      mood("У домашней копии и заводского экземпляра соседние номера. Значит, подлинник всё это время был в архиве. В компании решили сами, кому и когда показывать предупреждение."),
      line('Оррик', "Сначала отдадим семьям их листы. Потом опубликуем приказ и правки. Личные записи в общий доступ не пойдут."),
      mood("Ниса вносит это в договор отдельным пунктом. Опись в реестре останется в любом случае, но без этого пункта Оррик договор не подпишет."),
    ]),
  ),

  chapter(
    'council-spire', 3, 'Башня общин', "Мандат общин",
    "Согласуй условия передачи в Башне общин и зарегистрируй запечатанный мандат. Сам выкуп оформляется отдельно.",
    null, { coins: 650, escrow: 3000 },
    [
      arrive('spire-entry', 'council-spire-approach', "Доберись до Общего вестибюля", "В Башне общин иди вправо от подъёмника по основному тоннелю до первого зала. Шаг зачтётся при входе."),
      point('spire-conditions', 'talk', 'council-spire-relay', "Обсуди с Нисой условия выкупа", "У Пульта кворума в Общем вестибюле нажми E или кнопку у отметки. Ниса уточнит условия открытия архива."),
      arrive('spire-deep', 'council-spire-deep', "Доберись до Зала запечатанного голоса", "От Общего вестибюля иди по основному тоннелю до следующего зала. Шаг зачтётся при входе."),
      point('spire-vote', 'recovery', 'sealed-vote', 'Забери мандат с подписями общин', "У отметки в Зале запечатанного голоса нажми E или кнопку на экране. Мандат ещё не заменяет саму сделку."),
      point('spire-lodge', 'deposit', 'council-spire-exit', "Зарегистрируй мандат на Перроне общин", "На Перроне общин открой «Разобрать улику» и восстанови путь мандата по записям. Затем прочитай последнее воспоминание. Выкуп оформляется отдельно в мастерской."),
    ],
    [
      radio('spire-offer', 'Цена молчания', 'objective:spire-conditions', [
        line('Варн', "Нужна запись о сестре? Могу выдать сегодня. Без совета и без расходов. Заберёшь лист, и на этом закончим."),
        line('Оррик', "Заберу один лист, остальные так и будут под замком. Откроем все приказы. И каждая семья сама получит свою запись."),
        line('Ниса', "Запишу в протокол: передача управления, открытые приказы, доступ для семей. Частного соглашения нет."),
      ]),
      radio('spire-layers', "Мандат в реестре", 'objective:spire-lodge', [
        line('Ниса', "Мандат и условия в реестре. Закроем последний фрагмент дела, и общины внесут остаток в фонд. Сам выкуп за тебя никто не подпишет."),
        line('Оррик', "Варн подпишет передачу управления. Я подпишусь под тем, что архив откроют и больше никого не вычеркнут."),
      ]),
    ],
    memory('ash-memory-11', 'На чьё имя', [
      mood("Однажды Оррик увидел пустые гнёзда предохранителей и хотел уйти со смены, ничего не сказав. Мира позвала его на планёрку и подвела к доске. Там ещё была свободная строка."),
      line('Мира', "Я не стану писать за тебя. Ты видел, ты и подпишись. Я постою рядом."),
      mood("Он не написал. Впереди была ещё неделя с тем же мастером. Теперь на столе оттиск с доски, исправленная ведомость и возвращённое заявление. На заявлении помета конторы: «В деле не числится»."),
      line('Оррик', "На договоре будет моё имя. За семьи я не расписываюсь."),
      mood("Мандат зарегистрирован вместе с показаниями и условиями. Осталась подпись. В этот раз Оррик знает, что лежит у него на столе."),
    ]),
  ),
];

const EPILOGUE = block('ash-council-epilogue', 'Смена вышла', [
  mood("В приёмной меняют карточку владельца: по мандату общин контрольный пакет переходит от Варна к Оррику. Варн больше не вправе распоряжаться работой шахты. Из сейфов выносят оригиналы заявок, приказов и списка вернувшихся."),
  line('Ниса', "Личные листы вручим семьям. Приказ и правки опубликуем. Проверку проведут люди, которые не подчиняются ни Варну, ни новому владельцу."),
  line('Варн', "Одной записи тебе всё-таки было мало. Решил угробить моё предприятие."),
  line('Оррик', "Посёлок не закроется. Шахта будет работать. А вычёркивать людей из ведомости ты больше не сможешь."),
  mood("У подъёмника Ида крепит два медных колокольчика. Два коротких удара теперь останавливают работу сразу, даже если осталась последняя вагонетка. Оррик привязывает свисток Миры к нижней перекладине. Красная лампа горит над списком, на виду у всей смены."),
  line('Ида', 'Смену можно закрывать, Оррик. Все имена на месте.'),
], { kind: 'epilogue', required: false });

const LEGACY_EPILOGUE = block('legacy-archive', 'Прежний мандат', [
  mood("Прежний выкуп остаётся в силе. Архив открыт, бесконечные штреки доступны. Новые свидетельства лежат в отдельном деле. Повторно подписывать выкуп не нужно."),
], { kind: 'archive', required: false });

return { BUYOUT_PRICE, STORY, EPILOGUE, LEGACY_EPILOGUE };
})();
modules["campaign"] = (() => {
const DATA = modules["story-data"];
const { panelForObjective, validateInvestigation } = modules["investigation"];
const { RESOURCES, UPGRADES, ASSAY, equipment, upgradeView, ladenSpeed, assayValue } = modules["economy-data"];

// Economy and story are independent of the renderer and of the generated mine.
// The caller applies advanceWorld before persisting the combined game state.

const COMPANY_PRICE = Number.isSafeInteger(DATA.BUYOUT_PRICE) && DATA.BUYOUT_PRICE > 0 ? DATA.BUYOUT_PRICE : 18_000;
const RESOURCE_IDS = new Set(RESOURCES.map(({ id }) => id));
const BAG = UPGRADES.find(group => group.id === "bag").stages.map(stage => stage.capacity);

const FLASHBACKS = [
  {
    id: 'whistle', title: 'Свисток без ответа',
    text: 'Перед утренней сменой Мира забрала у Оррика старый свисток. «Если потеряешься, подай два коротких». После обвала в шестом штреке Оррик до рассвета подавал сигнал в щель под завалом. Утром ему показали список: имени Миры в нём не было.',
  },
  {
    id: 'chalk', title: 'Красный крест',
    text: 'За день до обвала Мира отметила красным крестом затвор, у которого вода просочилась сквозь кладку. Без подписи Варна диспетчер не разрешил смене выйти. К утру крест стёрли. В рапорте написали: «Внезапно».',
  },
  {
    id: 'carbon', title: 'Второй экземпляр',
    text: 'Бухгалтер принёс Оррику копию приказа: добычу не останавливать. Подлинник заперли в архиве компании. После обвала Варн выставил на продажу контрольный пакет. Кто купит его, получит право открыть архив.',
  },
  {
    id: 'signature', title: 'Место для подписи',
    text: 'Нотариус придвинула бланк: «На твоё имя?» Оррик посмотрел на список смены. Внизу карандашом дописали имена тех, кого не внесли в рапорт. «На моё. Но архив открываем для всех».',
  },
  {
    id: 'archive', title: 'Открытый архив',
    text: 'К утру у входа в шахту вывесили приказ Варна и настоящий список смены. В списке снова было имя Миры. Семьи получили копии, а Варна отстранили от управления. Оррик повесил свисток у дверей. Теперь по сигналу снизу работу остановят сразу.',
  },
];
const ST = Array.isArray(DATA.STORY) ? DATA.STORY : [];
const EPILOGUE = DATA.EPILOGUE || { id: "ash-council-epilogue", title: "Открытый архив", text: "Имена вернулись в список смены." };
const LEGACY_EPILOGUE = DATA.LEGACY_EPILOGUE || FLASHBACKS.at(-1);
const ESCROW = [600, 800, 1000, 1200, 1400, 1600, 1800, 2000, 2200, 2400, 3000];
const ZONES = new Set(ST.map((c) => c.id));
const UPGRADE_BY_ID = new Map(UPGRADES.map((u) => [u.id, u]));
const OBJECTIVES = new Map();
const PANELS = new Map();
const PANEL_IDS = new Set();
const SCENES = new Map();
const LEGACY_IDS = new Set(FLASHBACKS.map((s) => s.id));
const alias = (t) => ({ combat: "enemy_defeated", kill: "enemy_defeated", "zone-enter": "visit" })[t] || t;
const SITE = new Set(["interaction", "survey", "recovery", "talk", "deposit", "power", "collect", "repair", "install", "escort", "deliver"]);
const EVIDENCE = new Set(["visit", "room", "enemy_defeated", "pulse_hit"]);
const IN_WORLD = new Set([...SITE, ...EVIDENCE, "resource", "return"]);
const KNOWN_GATES = new Set(["glass-cistern-relay", "root-fault-relay"]);
const n = (v, fallback = 0, cap = Number.MAX_SAFE_INTEGER) => Number.isFinite(v)
  ? Math.min(cap, Math.max(0, Math.floor(v))) : fallback;
const add = (a, b) => Math.min(Number.MAX_SAFE_INTEGER, a + b);
const sumCargo = (bag) => RESOURCES.reduce((total, { id }) => total + bag[id], 0);
const fmt = (v) => v.toLocaleString("ru-RU");
const arr = (v) => Array.isArray(v) ? v : [];
const selected = (v, allowed) => new Set(arr(v).filter((id) => allowed.has(id)));
const keySet = (v, limit) => new Set(arr(v).slice(0, limit).filter((k) => typeof k === "string" && k.length < 600));
const no = (message) => ({ ok: false, message });
const yes = (message) => ({ ok: true, autosave: true, ...(message ? { message } : {}) });
const target = (o) => Math.max(1, n(o.target ?? o.count, 1, 99999));
const required = (o) => o.optional !== true && o.required !== false;
const siteOf = (e) => e.site || e.room || e.id;
const itemOf = (e) => e.item || e.id;
const idsOf = (o) => Array.isArray(o.sites) ? o.sites : Array.isArray(o.site) ? o.site : o.site ? [o.site] : [];
const scenesOf = (c) => [...arr(c.scenes), ...(c.flashback
  ? [{ ...c.flashback, when: "chapter-complete", required: true }] : [])];
const zoneOf = (chapter, o) => o.zone ?? (IN_WORLD.has(alias(o.event)) ? chapter.id : "*");
const gateOf = (o) => o.gate || (alias(o.event) === "power" && KNOWN_GATES.has(o.site) ? o.site : null);
const sensorOf = (o) => o.sensor || o.requiresSensor || null;
let validStory = ST.length === 11 && ZONES.size === ST.length;
for (const chapter of ST) {
  if (!arr(chapter.objectives).some(required) || !chapter.flashback?.id) validStory = false;
  for (const o of arr(chapter.objectives)) {
    if (!o.id || !o.event || OBJECTIVES.has(o.id)) validStory = false;
    OBJECTIVES.set(o.id, o);
    const panel = panelForObjective(o.id);
    if (panel) {
      if (!SITE.has(alias(o.event)) || PANEL_IDS.has(panel.id)) validStory = false;
      PANELS.set(o.id, panel);
      PANEL_IDS.add(panel.id);
    }
  }
  for (const scene of scenesOf(chapter)) {
    if (!scene.id || SCENES.has(scene.id)) validStory = false;
    SCENES.set(scene.id, scene);
  }
}
if (SCENES.has(EPILOGUE.id) || PANELS.size !== ST.length) validStory = false;
SCENES.set(EPILOGUE.id, EPILOGUE);

// Reserve only the small, real portions required by an authored matching
// depot. Ordinary home copper remains ordinary ore and is never protected.
const HOME_SITE = "lift-town";
const SAMPLE_BY_ZONE = new Map();
const SAMPLE_BY_GOAL = new Map();
const SAMPLE_BY_DEPOT = new Map();
for (const c of ST) {
  const tasks = arr(c.objectives);
  for (const [index, task] of tasks.entries()) {
    if (alias(task.event) !== "resource" || !RESOURCE_IDS.has(task.item)) continue;
    const depot = tasks.slice(index + 1).find(o => alias(o.event) === "deposit" && o.item === task.item);
    if (!depot) continue;
    const rule = {
      task, depot, item: task.item, zone: c.id, count: Math.max(1, n(depot.amount ?? depot.units, target(task))),
      sealed: c.id !== HOME_SITE,
    };
    SAMPLE_BY_ZONE.set(c.id + ":" + task.item, rule);
    SAMPLE_BY_GOAL.set(task.id, rule);
    SAMPLE_BY_DEPOT.set(depot.id, rule);
  }
}

function proofKey(e) {
  const type = alias(e.type);
  if (type === "upgrade") return itemOf(e) ? JSON.stringify([type, itemOf(e), e.level]) : null;
  if (!e.zone) return null;
  const identity = type === "enemy_defeated" || type === "pulse_hit" ? e.enemyId || e.id
    : type === "resource" ? (e.token ?? e.key) : siteOf(e);
  if (identity == null) return null;
  return JSON.stringify([type, e.zone, ...(type === "resource" ? [e.id] : []), identity]);
}
function plainProof(e) {
  const data = { type: alias(e.type), zone: e.zone, site: siteOf(e), id: e.id, kind: e.kind, item: e.item, enemyId: e.enemyId };
  return Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === "string" && v.length < 160));
}

class Campaign {
  constructor(savedCampaign = null) {
    const s = savedCampaign && typeof savedCampaign === "object" ? savedCampaign : {};
    const old = s.version !== 2, inventory = {};
    const upgrades = Object.fromEntries(UPGRADES.map(({ id, costs }) => [id, n(s.upgrades?.[id], 0, costs.length)]));
    let space = BAG[upgrades.bag];
    for (const { id } of RESOURCES) {
      inventory[id] = n(s.inventory?.[id], 0, space);
      space -= inventory[id];
    }
    const endlessLevel = s.ended === true ? n(s.endlessLevel) : 0;
    this.state = {
      inventory, upgrades, coins: n(s.coins), totalEarned: Math.max(n(s.coins), n(s.totalEarned)),
      roomsVisited: n(s.roomsVisited), deepest: n(s.deepest), enemiesDefeated: n(s.enemiesDefeated),
      collected: Object.fromEntries(RESOURCES.map(({ id }) => [id, Math.max(inventory[id], n(s.collected?.[id]))])),
      mineNumber: Math.max(1, n(s.mineNumber, 1)), ended: s.ended === true,
      endlessLevel, lastAssayLevel: n(s.lastAssayLevel, 0, endlessLevel),
    };
    this.legacyOwner = this.state.ended && (old || s.legacyOwner === true);
    this.legacyOpen = selected(old ? s.unlockedStory : s.legacyOpen, LEGACY_IDS);
    this.legacySeen = selected(old ? s.dismissedStory : s.legacySeen, LEGACY_IDS);
    for (const id of this.legacySeen) this.legacyOpen.add(id);
    if (this.legacyOwner) this.legacyOpen.add("archive");
    if (!this.state.ended) { this.legacyOpen.delete("archive"); this.legacySeen.delete("archive"); }
    const ledger = old ? {} : s.story || {};
    this.progress = Object.fromEntries([...OBJECTIVES].map(([id, o]) => [id, n(ledger.progress?.[id], 0, target(o))]));
    this.seen = selected(ledger.seen, SCENES);
    this.visited = selected(ledger.visited, ZONES); // story visit, not transit or exploration
    this.travelVisited = selected([...(arr(ledger.travelVisited)), ...this.visited], ZONES);
    this.liveZone = null; // Re-established by the running world, never a stale save.
    this.samples = Object.fromEntries([...SAMPLE_BY_GOAL].map(([id, rule]) => [
      id, n(ledger.samples?.[id], 0, rule.sealed ? rule.count : Math.min(rule.count, inventory[rule.item])),
    ]));
    this.consumed = keySet(ledger.consumed, 8192);
    this.solvedPanels = selected(ledger.solvedPanels, PANEL_IDS);
    // Earlier payloads must not bypass a newly added panel just because its
    // physical interaction was previously recorded.
    for (const chapter of ST) for (const o of chapter.objectives || []) {
      const panel = PANELS.get(o.id);
      if (!panel || !this.progress[o.id] || this.solvedPanels.has(panel.id)) continue;
      this.progress[o.id] = 0;
      for (const site of idsOf(o)) this.consumed.delete(proofKey({ type: o.event, zone: zoneOf(chapter, o), site }));
    }
    this.lootKeys = keySet(ledger.lootKeys, 4096);
    this.proofs = new Map();
    for (const record of arr(ledger.proofs).slice(0, 1024)) {
      if (!record || !EVIDENCE.has(alias(record.type)) || !ZONES.has(record.zone)) continue;
      const e = plainProof(record), key = proofKey(e);
      if (key) this.proofs.set(key, e);
    }
    this.closed = new Set();
    this._settle(false);
    for (const [id, rule] of SAMPLE_BY_GOAL) if (this._done(rule.depot)) this.samples[id] = 0;
    // A non-legacy ownership flag must have the matching completed ledger.
    // An old company's owner instead keeps the original career and archive.
    if (this.state.ended && !this.legacyOwner && !this._ready()) {
      this.state.ended = false;
      this.state.endlessLevel = 0;
      this.state.lastAssayLevel = 0;
      this.seen.delete(EPILOGUE.id);
    }
  }

  _chapter() { return ST[this.closed.size] || null; }
  _done(o) {
    const panel = PANELS.get(o.id);
    return this.progress[o.id] >= target(o) && (!panel || this.solvedPanels.has(panel.id));
  }
  _workDone(c) { return arr(c.objectives).filter(required).every((o) => this._done(o)); }
  _task(c = this._chapter()) { return c?.objectives?.find((o) => required(o) && !this._done(o)) || null; }
  _revealed(scene, c) {
    const when = scene.when || "chapter-complete";
    if (["zone-enter", "visit", "chapter-start"].includes(when)) return this.visited.has(c.id);
    if (when === "chapter-complete") return this._workDone(c);
    if (typeof when === "string" && when.startsWith("objective:")) {
      const o = c.objectives.find((o) => o.id === when.slice(10));
      return !!o && this._done(o);
    }
    return false;
  }
  _pending(c = this._chapter()) {
    return c ? scenesOf(c).find((s) => required(s) && !this.seen.has(s.id) && this._revealed(s, c)) || null : null;
  }
  _memoriesDone(c) { return scenesOf(c).filter(required).every((s) => this.seen.has(s.id) && this._revealed(s, c)); }
  _escrow() {
    return ST.reduce((sum, c, i) => this.closed.has(c.id) ? sum + n(c.reward?.escrow, ESCROW[i], COMPANY_PRICE) : sum, 0);
  }
  _ready() {
    return validStory && this.closed.size === ST.length && this._escrow() >= COMPANY_PRICE &&
      ST.every((c) => this._workDone(c) && this._memoriesDone(c));
  }
  _sampleList() {
    const counts = new Map();
    for (const [id, rule] of SAMPLE_BY_GOAL) {
      const quantity = this.samples[id] || 0;
      if (rule.sealed && quantity && !this._done(rule.depot)) {
        counts.set(rule.item, (counts.get(rule.item) || 0) + quantity);
      }
    }
    return RESOURCES.filter(r => counts.has(r.id)).map(r => ({ id:r.id, label:r.label, count:counts.get(r.id) }));
  }
  _cargo() {
    const active = new Map();
    for (const c of ST) for (const o of c.objectives || []) {
      if (!this._done(o)) continue;
      if (o.carry?.id) active.set(o.carry.id, {
        id: o.carry.id, label: o.carry.label || o.carry.id,
        pace: Math.max(0.45, Math.min(1, Number(o.carry.pace) || 0.65)),
      });
      if (typeof o.deliver === "string") active.delete(o.deliver);
    }
    return [...active.values()];
  }
  _gates() {
    return [...new Set(ST.flatMap((c) => (c.objectives || []).filter((o) => this._done(o) && gateOf(o))
      .map(gateOf)))];
  }
  _reward(c, pay) {
    if (pay && c.reward?.coins) {
      this.state.coins = add(this.state.coins, n(c.reward.coins));
      this.state.totalEarned = add(this.state.totalEarned, n(c.reward.coins));
    }
    for (const [id, level] of Object.entries(c.reward?.tools || {})) {
      const u = UPGRADE_BY_ID.get(id);
      if (u) this.state.upgrades[id] = Math.max(this.state.upgrades[id], n(level, 0, u.costs.length));
    }
  }
  _matches(c, o, e) {
    const ids = idsOf(o), zone = zoneOf(c, o);
    return alias(o.event) === alias(e.type) && (zone === "*" || zone === e.zone)
      && (!ids.length || ids.some((id) => id === siteOf(e) || id === e.enemyId || id === e.id))
      && (o.kind == null || o.kind === (e.kind || e.id)) && (o.item == null || o.item === itemOf(e));
  }
  _apply(c, o, e) {
    if (!this._matches(c, o, e)) return null;
    const type = alias(e.type);
    const key = proofKey(e);
    if ((IN_WORLD.has(type) || o.uniqueBy) && !key || key && this.consumed.has(key)) return null;
    const panel = PANELS.get(o.id);
    if (panel && (e.panelProof !== panel.id || !validateInvestigation(panel.id, e.panelSolution))) {
      return no("Сначала реши задачу на панели улики.");
    }
    if (sensorOf(o) && e.sensorReady !== true) return no("Подожди, пока сработает датчик, и проверь его снова.");
    if (o.deliver && !this._cargo().some((entry) => entry.id === o.deliver)) return no("Сначала забери сюжетный груз. Где он лежит, указано в журнале.");
    if (type === "deposit" && RESOURCE_IDS.has(o.item)) {
      const units = Math.max(1, n(o.amount ?? o.units, 1));
      const rule = SAMPLE_BY_DEPOT.get(o.id);
      const reserve = rule?.sealed ? Math.min(units, this.samples[rule.task.id] || 0) : 0;
      const fromBag = units - reserve;
      if (this.state.inventory[o.item] < fromBag) {
        const label = RESOURCES.find((r) => r.id === o.item).label;
        return no("Нужно сдать «" + label + "»: " + fmt(units) + " ед.");
      }
      this.state.inventory[o.item] -= fromBag;
      if (rule) this.samples[rule.task.id] = 0;
    }
    const prev = this.progress[o.id] || 0;
    const delta = ["resource", "sale", "depth"].includes(type) ? n(e.count ?? e.depth, 1) : 1;
    const current = Math.min(target(o), type === "upgrade" ? Math.max(prev, n(e.level)) : prev + delta);
    if (current <= prev) return null;
    if (key) this.consumed.add(key);
    if (panel) this.solvedPanels.add(panel.id);
    this.progress[o.id] = current;
    return yes(current >= target(o) ? "Выполнено: " + o.label : null);
  }
  _settle(pay = true) {
    // Earlier evidence does not advance a future task. Apply it when the
    // corresponding task is actually active and the player is in its district.
    let changed = false;
    for (let i = 0; i < ST.length + OBJECTIVES.size + 2; i++) {
      const c = this._chapter();
      if (!c || this._pending(c)) break;
      const o = this._task(c);
      if (o) {
        let update;
        if (alias(o.event) === "upgrade" && UPGRADE_BY_ID.has(o.item) && this.state.upgrades[o.item] >= target(o)) {
          update = this._apply(c, o, { type: "upgrade", item: o.item, level: this.state.upgrades[o.item] });
        } else if (zoneOf(c, o) === this.liveZone) {
          if (EVIDENCE.has(alias(o.event)) && o.strict !== true) {
            for (const proof of this.proofs.values()) {
              update = this._apply(c, o, proof);
              if (update?.ok) break;
            }
          } else if (alias(o.event) === "resource") {
            const rule = SAMPLE_BY_GOAL.get(o.id);
            const held = rule ? Math.min(this.samples[o.id] || 0, rule.sealed ? rule.count : this.state.inventory[rule.item]) : 0;
            const next = Math.min(target(o), held);
            if (next > (this.progress[o.id] || 0)) {
              this.progress[o.id] = next;
              update = yes();
            }
          }
        }
        if (!update?.ok) break;
        changed = true;
        continue;
      }
      if (!this._memoriesDone(c)) break;
      this.closed.add(c.id);
      this._reward(c, pay);
      changed = true;
    }
    return changed;
  }

  getStats() {
    const { drill, bag, pulse, recall, armor } = this.state.upgrades;
    const bit = equipment("drill", drill), pack = equipment("bag", bag), suit = equipment("armor", armor);
    const wave = equipment("pulse", pulse), lift = equipment("recall", recall);
    const chapter = this._chapter(), task = this._task(chapter);
    return {
      drillPower: bit.power, oreUnitsPerSecond: bit.oreRate,
      drillReachBonus: bit.reach, drillBoreBonus: bit.bore,
      bagCapacity: pack.capacity, loadSpeed: ladenSpeed(pack, sumCargo(this.state.inventory)),
      maxHp: suit.hp, heatResistance: suit.heat, waterMobility: suit.water,
      pulseLevel: pulse, pulseCooldown: wave.cooldown,
      pulseRadius: wave.radius, pulseDamage: wave.damage, pulseStun: wave.stun,
      recallLevel: recall, recallDelay: lift.delay, deathLossRatio: lift.loss,
      carrySpeed: this._cargo().reduce((pace, cargo) => Math.min(pace, cargo.pace), 1),
      pulseQuestZone: task && alias(task.event) === "pulse_hit" ? zoneOf(chapter, task) : null,
    };
  }
  currentFlashback() {
    const s = this._pending() || (this.state.ended && !this.legacyOwner && !this.seen.has(EPILOGUE.id) ? EPILOGUE : null);
    return s ? { ...s, required: true } : null;
  }
  unlockedSites() {
    const open = new Set(ST.slice(0, this.closed.size + 1).map((c) => c.id));
    if (!open.size) open.add("lift-town");
    for (const c of ST.slice(0, this.closed.size)) {
      for (const id of [c.unlockZone, ...arr(c.reward?.unlocks)]) if (ZONES.has(id)) open.add(id);
    }
    return [...open];
  }
  canTravel(id) { return ZONES.has(id); }
  canQuest(id) { return ZONES.has(id) && id === this._chapter()?.id; }
  _archive() {
    const entries = FLASHBACKS.filter((s) => this.legacyOpen.has(s.id)).map((s) => ({
      ...(s.id === "archive" && this.legacyOwner ? LEGACY_EPILOGUE : s),
      legacy: true, unlocked: true, seen: this.legacySeen.has(s.id),
    }));
    for (const c of ST.slice(0, this.closed.size + 1)) {
      for (const s of scenesOf(c)) {
        if (this._revealed(s, c)) entries.push({ ...s, unlocked: true, seen: this.seen.has(s.id) });
      }
    }
    if (this.state.ended && !this.legacyOwner) entries.push({ ...EPILOGUE, unlocked: true, seen: this.seen.has(EPILOGUE.id) });
    return entries;
  }

  getView() {
    const { inventory, upgrades, coins, totalEarned, mineNumber, ended, endlessLevel } = this.state;
    const bagCapacity = BAG[upgrades.bag], bagUsed = sumCargo(inventory), flashback = this.currentFlashback();
    const active = this._chapter(), task = this._task(active), escrow = this._escrow(), completed = this._ready();
    const assay = assayValue(inventory, endlessLevel, this.state.lastAssayLevel);
    const endlessAssay = endlessLevel > 0 ? {
      ...ASSAY, available: assay.available, earned: !assay.available,
      qualifiedTypes: assay.qualifiedTypes, count: assay.count, estimatedBonus: assay.bonus,
      description: assay.available
        ? "Разовая премия за смешанную партию: продай не меньше 10 единиц руды, из них хотя бы по три единицы двух разных видов."
        : "Премию за смешанную руду в этом штреке ты уже получил.",
    } : null;
    const needsFinale = ended && !this.legacyOwner && endlessLevel === 0;
    const unlockedSites = this.unlockedSites(), cargo = this._cargo(), openGates = this._gates();
    const travelSites = [...ZONES], visitedSites = [...this.travelVisited], sealedSamples = this._sampleList();
    const canStartEndless = ended && endlessLevel === 0 && bagUsed === 0 && !flashback;
    const canNextMine = ended && endlessLevel > 0 && bagUsed === 0 && !flashback;
    const canBuyCompany = !ended && completed && bagUsed === 0 && !flashback;
    const buyBlockedReason = ended ? "Контрольный пакет уже у тебя." : !completed
      ? "Выполни все задачи и просмотри воспоминание в конце каждой главы. Завершено: " + this.closed.size + "/" + ST.length + "."
      : bagUsed ? "Сначала продай руду в мастерской." : "";
    const chapter = active?.title || (needsFinale ? "Эпилог · Открытый архив"
      : endlessLevel > 0 ? "Бесконечные штреки" : "Контрольный пакет");
    const objective = flashback ? "Просмотри воспоминание до конца." : task?.label ||
      (canBuyCompany ? "Фонд собран. В мастерской нажми «Выкупить»." : endlessLevel > 0
        ? "Когда будешь готов, открой новый штрек в мастерской." : needsFinale ? "Архив открыт."
        : this.legacyOwner && completed ? "Расследование закончено. Повторно выкупать компанию не нужно." : buyBlockedReason);
    const sites = task ? idsOf(task).filter((site) => !this.consumed.has(proofKey({ type: task.event, zone: zoneOf(active, task), site }))) : [];
    const storyInteraction = task && !flashback && this.liveZone === zoneOf(active, task) &&
      SITE.has(alias(task.event)) && sites.length ? {
      event: task.event, zone: zoneOf(active, task), site: sites[0], sites, label: task.label,
      objectiveId: task.id, panelId: PANELS.get(task.id)?.id || null,
      hint: task.hint, kind: task.kind, item: task.item, gate: gateOf(task), sensor: sensorOf(task),
    } : null;
    const objectives = (active?.objectives || []).map((o) => {
      const current = this.progress[o.id] || 0, done = this._done(o);
      return { id: o.id, label: o.label, hint: o.hint, zone: zoneOf(active, o), site: o.site, sites: idsOf(o),
        event: o.event, kind: o.kind, item: o.item, current, progress: current, target: target(o), done, completed: done,
        active: o.id === task?.id, optional: !required(o) };
    });
    const activeObjective = objectives.find((o) => o.active) || null;
    const storyLog = {
      chapter, chapterId: active?.id || null, summary: active?.summary || "", objectives, activeObjective,
      chapterIndex: Math.min(this.closed.size + 1, ST.length), chaptersDone: this.closed.size, totalChapters: ST.length,
      completed, archive: this._archive(), buyBlockedReason, cargo, nextScene: flashback,
      restoreArchive: this.legacyOwner, unlockedSites, questSites: unlockedSites, mandatoryTotal: [...OBJECTIVES.values()].filter(required).length,
      panelsDone: this.solvedPanels.size, panelsTotal: PANELS.size,
    };
    return {
      coins, goal: COMPANY_PRICE, companyPrice: COMPANY_PRICE, escrow, escrowSpent: ended && !this.legacyOwner ? COMPANY_PRICE : 0,
      totalEarned, bagUsed, bagCapacity, inventory: RESOURCES.map((r) => ({ ...r, count: inventory[r.id] })),
      upgrades: UPGRADES.map(group => {
        const row = upgradeView(group, upgrades[group.id], coins);
        const gift = !ended && ST.slice(this.closed.size).find(entry => entry.reward?.tools?.[group.id] >= upgrades[group.id] + 1);
        return gift ? {
          ...row, giftChapter: gift.id,
          giftNote: "Это улучшение можно получить бесплатно после главы «" + gift.title + "».",
        } : row;
      }),
      endlessAssay,
      chapter, objective, flashback, ended, endlessLevel, mineNumber, needsFinale,
      canNextMine, canStartEndless, canBuyCompany, buyBlockedReason,
      companyNote: buyBlockedReason || "Из фонда выкупа спишется " + fmt(COMPANY_PRICE) + ".",
      goalDescription: "Фонд выкупа пополняется после каждой главы и её воспоминания. Деньги за руду идут в кошелёк, не в фонд.",
      mineDescription: "При переходе в новый штрек монеты, снаряжение и прогресс расследования сохранятся.",
      storyLog, activeObjective, unlockedSites, questSites: unlockedSites, travelSites, visitedSites,
      interactionIds: storyInteraction?.sites || [], storyInteraction, storyCargo: cargo, openGates, sealedSamples,
    };
  }

  handle(raw) {
    if (!raw || typeof raw !== "object") return null;
    const type = alias(raw.type), state = this.state;
    if (type === "leave") {
      if (raw.zone == null || raw.zone === this.liveZone) this.liveZone = null;
      return null;
    }
    let e = raw, result = null, saved = false;
    if (Number.isFinite(raw.depth)) state.deepest = Math.max(state.deepest, n(raw.depth));
    if (type === "resource") {
      const id = raw.id, count = n(raw.count, 1), key = proofKey(raw);
      if (!RESOURCE_IDS.has(id) || count <= 0 || (key && this.lootKeys.has(key))) return { ok: false, accepted: 0 };
      const space = BAG[state.upgrades.bag] - sumCargo(state.inventory), accepted = Math.min(count, space);
      if (accepted <= 0) return { ...no("Рюкзак полон. Руду можно продать в мастерской у подъёмника."), accepted: 0 };
      if (key) {
        this.lootKeys.add(key);
        if (this.lootKeys.size > 4096) this.lootKeys.delete(this.lootKeys.values().next().value);
      }
      const rule = SAMPLE_BY_ZONE.get(raw.zone + ":" + id);
      const before = rule ? this.samples[rule.task.id] || 0 : 0;
      const setAside = key && rule && !this._done(rule.depot) ? Math.min(accepted, Math.max(0, rule.count - before)) : 0;
      if (setAside) this.samples[rule.task.id] = before + setAside;
      const sealed = rule?.sealed ? setAside : 0;
      state.inventory[id] += accepted - sealed;
      state.collected[id] = add(state.collected[id], accepted);
      e = { ...raw, count: accepted };
      result = { ...yes(sealed && !before ? "Сюжетная проба опечатана и хранится отдельно. Продать её нельзя." :
        sumCargo(state.inventory) === BAG[state.upgrades.bag] ? "Рюкзак полон. Возвращайся к подъёмнику." : null),
        accepted, sealed };
    } else if (type === "death") {
      const used = sumCargo(state.inventory), loss = equipment("recall", state.upgrades.recall).loss;
      const lost = used >= 2 ? Math.max(1, Math.floor(used * loss)) : 0;
      let remaining = lost;
      for (const { id } of RESOURCES) {
        const units = Math.min(remaining, state.inventory[id]);
        state.inventory[id] -= units;
        remaining -= units;
        const ordinary = SAMPLE_BY_ZONE.get(HOME_SITE + ":" + id);
        if (ordinary && units) this.samples[ordinary.task.id] = Math.max(0, (this.samples[ordinary.task.id] || 0) - units);
      }
      return yes((lost ? "Ты снова у подъёмника. Потеряно " + lost + " из " + used + " ед. руды. Монеты на месте."
        : "Ты снова у подъёмника. Руда и монеты на месте.") + (this._cargo().length || this._sampleList().length
          ? " Сюжетный груз и опечатанные пробы сохранились." : ""));
    } else if (type === "visit" && !this.canTravel(raw.zone)) return no("В атласе нет этой станции.");

    const c = this._chapter(), o = this._task(c);
    const physical = EVIDENCE.has(type) || type === "resource" || type === "return";
    if (physical && (raw.actorZone !== undefined || raw.zone != null)) {
      const here = raw.actorZone !== undefined ? raw.actorZone : raw.zone;
      this.liveZone = ZONES.has(here) ? here : null;
      if (this.liveZone && !this.travelVisited.has(this.liveZone)) {
        this.travelVisited.add(this.liveZone);
        saved = true;
      }
      if (this.liveZone && c?.id === this.liveZone && !this.visited.has(this.liveZone)) {
        this.visited.add(this.liveZone);
        saved = true;
      }
    }
    if (EVIDENCE.has(type)) {
      const proof = plainProof(raw), key = proofKey(proof), known = ZONES.has(proof.zone);
      const fresh = !key || !known || !this.proofs.has(key);
      if (fresh && key && known && this.proofs.size < 1024) { this.proofs.set(key, proof); saved = true; }
      if (fresh && type === "room") state.roomsVisited = add(state.roomsVisited, 1);
      if (fresh && type === "enemy_defeated") state.enemiesDefeated = add(state.enemiesDefeated, 1);
    }
    const onSite = !IN_WORLD.has(type) || raw.zone === this.liveZone;
    const updated = onSite && c && o && !this._pending(c) ? this._apply(c, o, e) : null;
    if (updated?.ok === false) return updated;
    saved = this._settle() || saved;
    if (result) {
      if (!result.message && updated?.message) result.message = updated.message;
      return result;
    }
    if (updated?.ok) return updated;
    if (saved) return yes();
    return SITE.has(type) ? no("Здесь пока нечего делать. Текущую задачу можно посмотреть в журнале.") : null;
  }

  action(type, id, context = {}) {
    const s = this.state;
    switch (type) {
      case "travel":
        if (!this.canTravel(id)) return no("В атласе нет этой станции.");
        return this.currentFlashback() ? no("Перед поездкой закрой открытое воспоминание.") : { ok: true, siteId: id };
      case "sell-all": {
        const assay = assayValue(s.inventory, s.endlessLevel, s.lastAssayLevel);
        if (!assay.base) return no(this._sampleList().length ? "Руды для продажи нет. Опечатанные пробы нужны для расследования." : "Рюкзак пуст.");
        const price = assay.base + assay.bonus;
        if (assay.bonus) s.lastAssayLevel = s.endlessLevel;
        for (const { id } of RESOURCES) {
          s.inventory[id] = 0;
          const ordinary = SAMPLE_BY_ZONE.get(HOME_SITE + ":" + id);
          if (ordinary) this.samples[ordinary.task.id] = 0;
        }
        s.coins = add(s.coins, price);
        s.totalEarned = add(s.totalEarned, price);
        this.handle({ type: "sale", zone: context?.zone, count: price });
        const bonus = assay.bonus ? " Из них " + fmt(assay.bonus) + " ¤ за смешанную руду." : "";
        return { ...yes("Руда продана: +" + fmt(price) + " ¤." + bonus), basePrice: assay.base, assayBonus: assay.bonus };
      }
      case "buy": {
        const u = UPGRADE_BY_ID.get(id);
        if (!u) return no("Такого улучшения нет.");
        const level = s.upgrades[id], cost = u.costs[level];
        if (cost === undefined) return no("«" + u.label + "» уже максимального уровня.");
        if (cost > s.coins) return no("Не хватает " + fmt(cost - s.coins) + " ¤ на улучшение «" + u.label + "».");
        s.coins -= cost; s.upgrades[id]++;
        this.handle({ type: "upgrade", zone: context?.zone, item: id, id, level: s.upgrades[id] });
        return yes("«" + u.label + "»: " + equipment(id, s.upgrades[id]).name +
          ", уровень " + (u.base + s.upgrades[id]) + ".");
      }
      case "buy-company":
        if (s.ended) return no("Контрольный пакет уже у тебя.");
        if (!this._ready() || this.currentFlashback()) return no(this.getView().buyBlockedReason || "Прочитай последнее воспоминание.");
        if (sumCargo(s.inventory) > 0) return no("Сначала продай руду в мастерской.");
        s.ended = true;
        return yes("Компания выкуплена из фонда. Монеты в кошельке остались.");
      case "dismiss-flashback": {
        const scene = this.currentFlashback();
        if (!scene || id != null && scene.id !== id) return no("Это воспоминание ещё не открыто.");
        this.seen.add(scene.id);
        const previous = this.closed.size;
        this._settle();
        return yes(this.closed.size > previous ? "Глава завершена. Следующая задача уже в журнале." : null);
      }
      case "start-endless":
      case "next-mine":
        if (!s.ended) return no("Сначала выкупи контрольный пакет.");
        if (type === "start-endless" && s.endlessLevel > 0) return no("Бесконечные штреки уже открыты.");
        if (type === "next-mine" && s.endlessLevel < 1) return no("Сначала открой бесконечные штреки.");
        if (this.currentFlashback()) return no("Перед новым спуском закрой открытую запись.");
        if (sumCargo(s.inventory) > 0) return no("Перед спуском продай руду в мастерской.");
        s.endlessLevel = add(s.endlessLevel, 1);
        s.mineNumber = add(s.mineNumber, 1);
        return { ...yes("Открыт бесконечный штрек " + fmt(s.endlessLevel) + "."), advanceWorld: true };
      default:
        return no("Неизвестное действие.");
    }
  }

  serialize() {
    const s = this.state;
    return {
      version: 2, ...s, inventory: { ...s.inventory }, upgrades: { ...s.upgrades }, collected: { ...s.collected },
      legacyOwner: this.legacyOwner, legacyOpen: [...this.legacyOpen], legacySeen: [...this.legacySeen],
      story: {
        progress: { ...this.progress }, seen: [...this.seen], visited: [...this.visited],
        travelVisited: [...this.travelVisited], samples: { ...this.samples },
        consumed: [...this.consumed], proofs: [...this.proofs.values()], lootKeys: [...this.lootKeys],
        solvedPanels: [...this.solvedPanels],
      },
    };
  }
}

return { Campaign };
})();
modules["touch-input"] = (() => {
const CONTROLS = new Set(["jump", "drill", "clear", "pulse", "recall"]);
const COMMIT_ON_UP = new Set(["pulse", "recall"]);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const number = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const stopDefault = (event) => { if (event?.cancelable) event.preventDefault(); };
const ZERO_STICK = Object.freeze({ moveX: 0, moveY: 0, down: false, x: 0, y: 0 });

function rectOf(node) {
  const r = node?.getBoundingClientRect?.();
  if (!r || !(r.width > 0 && r.height > 0)) return null;
  const left = number(r.left, number(r.x)), top = number(r.top, number(r.y));
  return { left, top, width: r.width, height: r.height };
}

function inside(node, event) {
  const r = rectOf(node);
  return Boolean(r && Number.isFinite(event.clientX) && Number.isFinite(event.clientY) &&
    event.clientX >= r.left && event.clientX <= r.left + r.width &&
    event.clientY >= r.top && event.clientY <= r.top + r.height);
}

/** Signed analog axis, with a radial pad and a separate hysteretic down gesture. */
function normalizeStick(dx, dy, radius, previousDown = false, deadzone = 0.15) {
  const r = Math.max(1, number(radius, 1)), x = number(dx), y = number(dy);
  const z = clamp(number(deadzone, 0.15), 0, 0.8);
  const scale = Math.min(1, r / (Math.hypot(x, y) || 1));
  const px = x * scale, py = y * scale, nx = px / r, ny = py / r;
  const axis = (u) => {
    const strength = Math.max(0, (Math.abs(u) - z) / (1 - z));
    return strength > 0 ? Math.sign(u) * Math.min(1, strength) : 0;
  };
  return {
    moveX: axis(nx), moveY: axis(ny), x: px, y: py,
    down: ny >= (previousDown ? 0.43 : 0.58) &&
      ny >= Math.abs(nx) * (previousDown ? 0.43 : 0.56),
  };
}

function canvasAim(event, canvas) {
  const r = rectOf(canvas);
  if (!r) return null;
  const w = Math.max(1, number(canvas?.width, r.width));
  const h = Math.max(1, number(canvas?.height, r.height));
  return {
    x: clamp((event.clientX - r.left) / r.width * w, 0, w),
    y: clamp((event.clientY - r.top) / r.height * h, 0, h),
  };
}

/**
 * Each contact keeps the role it started with. A left thumb, a canvas aiming
 * finger and the action buttons can all be live at once. The context button
 * is intentionally not registered here: its normal click opens the shop.
 */
function createTouchInput({
  root,
  stick = root?.querySelector?.("[data-touch-stick]"),
  knob = stick?.querySelector?.("[data-touch-knob]"),
  aimSurface,
  enabled = true,
  onPress,
  onRelease,
  onCancel,
  mapAim = canvasAim,
  deadzone = 0.15,
  radiusRatio = 0.41,
} = {}) {
  const doc = (root || aimSurface)?.ownerDocument || null;
  const win = doc?.defaultView || null;
  const pointers = new Map();
  const controls = new Map();
  const heldElements = new Map();
  const teardown = [];
  let allowed = enabled !== false, disposed = false;
  let stickId = null, aimId = null, stickState = ZERO_STICK, aimState = null;
  const permitsInput = () => !disposed && allowed && (typeof enabled !== "function" || enabled());

  function listen(node, name, listener, opts) {
    if (!node?.addEventListener) return;
    node.addEventListener(name, listener, opts);
    teardown.push(() => node.removeEventListener(name, listener, opts));
  }
  function capture(record) {
    try { record.element?.setPointerCapture?.(record.id); } catch {
      // The window listeners also finish synthetic, cancelled, or uncaptured pointers.
    }
  }
  function release(record) {
    try {
      const node = record.element;
      if (node?.releasePointerCapture && (!node.hasPointerCapture || node.hasPointerCapture(record.id))) {
        node.releasePointerCapture(record.id);
      }
    } catch { /* No longer captured. */ }
  }
  function renderStick() {
    const active = stickId != null;
    const vars = stick?.style;
    if (vars) {
      vars.setProperty("--stick-x", Math.round(stickState.x * 4) / 4 + "px");
      vars.setProperty("--stick-y", Math.round(stickState.y * 4) / 4 + "px");
    }
    if (active) stick?.setAttribute?.("data-touch-active", "");
    else stick?.removeAttribute?.("data-touch-active");
    // Usually the variables inherit; this also supports a separately mounted thumb.
    if (knob && !stick?.contains?.(knob)) {
      knob.style?.setProperty("--stick-x", Math.round(stickState.x * 4) / 4 + "px");
      knob.style?.setProperty("--stick-y", Math.round(stickState.y * 4) / 4 + "px");
    }
  }
  function updateStick(record, event) {
    const x = number(event.clientX, record.cx) - record.cx;
    const y = number(event.clientY, record.cy) - record.cy;
    stickState = normalizeStick(x, y, record.radius, stickState.down, deadzone);
    renderStick();
  }
  function updateAim(event) {
    if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return false;
    const point = mapAim?.(event, aimSurface);
    if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return false;
    aimState = { x: point.x, y: point.y, clientX: event.clientX, clientY: event.clientY };
    return true;
  }
  function add(record) {
    pointers.set(record.id, record);
    if (record.control) controls.set(record.control, (controls.get(record.control) || 0) + 1);
    if (record.role === "button") {
      heldElements.set(record.element, (heldElements.get(record.element) || 0) + 1);
      record.element.classList?.add("is-held");
    }
    capture(record);
  }
  function drop(record) {
    pointers.delete(record.id);
    if (record.control) {
      const count = (controls.get(record.control) || 0) - 1;
      if (count > 0) controls.set(record.control, count);
      else controls.delete(record.control);
    }
    if (record.role === "button") {
      const count = (heldElements.get(record.element) || 0) - 1;
      if (count > 0) heldElements.set(record.element, count);
      else {
        heldElements.delete(record.element);
        record.element.classList?.remove("is-held");
      }
    }
    if (record.role === "stick" && stickId === record.id) {
      stickId = null;
      stickState = ZERO_STICK;
      renderStick();
    } else if (record.role === "aim" && aimId === record.id) {
      aimId = null;
      aimState = null;
    }
  }
  function emitPress(record, event) {
    record.pressEmitted = true;
    onPress?.(record.control, event);
  }
  function info(record, cancelled, reason) {
    return {
      pointerId: record.id, cancelled, reason, role: record.role,
      stillPressed: controls.has(record.control),
    };
  }
  function cancelPress(record, event, reason) {
    if (record.pressEmitted) onCancel?.(record.control, event, record.id, reason);
  }
  function reset(reason = "reset", event = null) {
    const all = [...pointers.values()];
    pointers.clear();
    controls.clear();
    for (const node of heldElements.keys()) node.classList?.remove("is-held");
    heldElements.clear();
    stickId = aimId = null;
    aimState = null;
    stickState = ZERO_STICK;
    if (all.some((r) => r.role === "stick")) renderStick();
    for (const record of all) {
      release(record);
      if (!record.control) continue;
      cancelPress(record, event, reason);
      onRelease?.(record.control, event, info(record, true, reason));
    }
  }
  function ready(event) {
    if (permitsInput()) return true;
    if (pointers.size) reset("disabled", event);
    return false;
  }
  function newPointer(event) {
    return Number.isFinite(event.pointerId) && !pointers.has(event.pointerId) &&
      (event.pointerType === "touch" || event.button == null || event.button === 0) && ready(event);
  }

  function padDown(event) {
    if (!newPointer(event)) return;
    const target = event.target;
    if (stick && (target === stick || stick.contains?.(target))) {
      if (stickId != null) { stopDefault(event); return; }
      const bounds = rectOf(stick);
      if (!bounds) return;
      const record = {
        id: event.pointerId, role: "stick", element: stick,
        cx: bounds.left + bounds.width / 2, cy: bounds.top + bounds.height / 2,
        radius: Math.min(bounds.width, bounds.height) * clamp(number(radiusRatio, 0.41), 0.18, 0.55),
      };
      stopDefault(event);
      stickId = record.id;
      add(record);
      updateStick(record, event);
      return;
    }
    const button = target?.closest?.("[data-control]");
    if (!button || !root?.contains?.(button) || button.disabled || button.hidden) return;
    const control = button.getAttribute?.("data-control") || button.dataset?.control;
    if (!CONTROLS.has(control)) return;
    const deferred = COMMIT_ON_UP.has(control);
    stopDefault(event);
    if (deferred && controls.has(control)) return;
    const record = { id: event.pointerId, role: "button", element: button, control, deferred, left: false };
    add(record);
    if (!deferred) emitPress(record, event);
  }
  function aimDown(event) {
    // Mouse and pen keep the existing desktop canvas path.
    if (event.pointerType !== "touch" || !newPointer(event)) return;
    stopDefault(event);
    if (aimId != null || !updateAim(event)) return;
    const record = { id: event.pointerId, role: "aim", element: aimSurface, control: "drill" };
    aimId = record.id;
    add(record);
    // The press callback may read the aim here to latch a tap shorter than a frame.
    emitPress(record, event);
  }
  function move(event) {
    const record = pointers.get(event.pointerId);
    if (!record || !ready(event)) return;
    stopDefault(event);
    if (record.role === "stick") updateStick(record, event);
    else if (record.role === "aim") updateAim(event);
    else if (record.deferred && !inside(record.element, event)) record.left = true;
  }
  function finish(event, reason) {
    const record = pointers.get(event.pointerId);
    if (!record) return;
    if (reason === "lost" && event.target && event.target !== record.element && event.target !== doc && event.target !== win) return;
    stopDefault(event);
    const valid = reason === "up" && permitsInput() &&
      (!record.deferred || !record.left && !record.element.disabled && inside(record.element, event));
    const outcome = valid ? "up" : reason === "up" ? "outside" : reason;
    drop(record);
    release(record);
    if (!record.control) return;
    if (!valid) cancelPress(record, event, outcome);
    else if (record.deferred) emitPress(record, event);
    onRelease?.(record.control, event, info(record, !valid, outcome));
  }

  listen(root, "pointerdown", padDown, { passive: false });
  listen(aimSurface, "pointerdown", aimDown, { passive: false });
  listen(win, "pointermove", move, { capture: true, passive: false });
  listen(win, "pointerup", (event) => finish(event, "up"), true);
  listen(win, "pointercancel", (event) => finish(event, "cancel"), true);
  listen(win, "lostpointercapture", (event) => finish(event, "lost"), true);
  listen(win, "blur", (event) => reset("blur", event));
  listen(win, "pagehide", (event) => reset("pagehide", event));
  listen(win, "resize", (event) => reset("resize", event));
  listen(win, "orientationchange", (event) => reset("orientation", event));
  listen(win?.screen?.orientation, "change", (event) => reset("orientation", event));
  listen(doc, "visibilitychange", (event) => { if (doc.hidden) reset("hidden", event); });

  return {
    sample() {
      ready();
      const stickActive = stickId != null, aimActive = aimId != null && aimState != null;
      return {
        active: stickActive, stickActive,
        move: stickState.moveX, moveX: stickState.moveX, moveY: stickState.moveY,
        stickDown: stickState.down, aimDown: !aimActive && stickState.down, aimActive,
        aimX: aimState?.x ?? null, aimY: aimState?.y ?? null,
        aimClientX: aimState?.clientX ?? null, aimClientY: aimState?.clientY ?? null,
      };
    },
    pressed(control) { return ready() && controls.has(control); },
    reset,
    clear: reset,
    setEnabled(value) {
      allowed = Boolean(value);
      if (!allowed) reset("disabled");
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      reset("destroy");
      for (const detach of teardown.splice(0)) detach();
    },
  };
}

return { normalizeStick, createTouchInput };
})();
modules["ui"] = (() => {
// Interface, input and original code-drawn pixel art for Пепельный штрек.
const { createTouchInput } = modules["touch-input"];
const CLAMP = (n, a, b) => Math.max(a, Math.min(b, n));
const number = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
const natural = (n) => Math.max(0, Math.round(number(n)));
const ru = new Intl.NumberFormat('ru-RU');
const integer = (n) => ru.format(natural(n));

const INPUT_KEYS = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  KeyS: 'down', ArrowDown: 'down', KeyW: 'jump', ArrowUp: 'jump', Space: 'jump',
  KeyF: 'drill', ShiftLeft: 'clear-mode', ShiftRight: 'clear-mode', Shift: 'clear-mode', KeyQ: 'pulse', KeyE: 'interact', KeyR: 'recall'
};
const SCENE_LABELS = {
  shop: ['СВЯЗЬ / ПОВЕРХНОСТЬ', 'Мастерская'],
  pause: ['СВЯЗЬ / ОЖИДАНИЕ', 'Пауза'],
  reset: ['СВЯЗЬ / АРХИВ', 'Сбросить сохранение?'],
  flashback: ['АРХИВ / ФРАГМЕНТ', 'Воспоминание'],
  finale: ['АРХИВ ОТКРЫТ', 'Компания под твоим контролем'],
  help: ['ПРОТОКОЛ / СПУСК', 'Управление'],
  atlas: ['НАВИГАЦИЯ / АШ–01', 'Атлас планеты'],
  journal: ['РАССЛЕДОВАНИЕ / АРХИВ', 'Журнал улик']
};
const ORE_COLORS = {
  coal: '#9d8aa1', copper: '#df8a67', silver: '#a0cce7', relic: '#a6e7c7', ember: '#f0a461',
  crystal: '#a6e7c7', quartz: '#a0cce7', iron: '#d9a487', amber: '#f0b873'
};

const PLANET_COLOR = { coal:'#c48771', ash:'#cfa98e', glass:'#70c5cc', echo:'#b8a5e5',
  root:'#96bd91', iron:'#e29b7f', frost:'#a4d6e9', brine:'#a8d6ba',
  shaft:'#e0929d', archive:'#c2a0d3', council:'#ebcd8f' };
const PLANET_CAPTION = {
  coal:'У старого подъёмника работает мастерская: здесь покупают руду и улучшают снаряжение.',
  ash:'Ветер гонит пепел над равниной. Тонкие жилы подходят к самой поверхности.',
  glass:'Холодная вода в резервуарах отражает своды. Нижние камеры затоплены.',
  echo:'Галереи расходятся под скальными сводами старого карьера.',
  root:'Корни проросли сквозь разломы и оплели своды.',
  iron:'Рыжие жилы тянутся вдоль опор старой грузовой ветки.',
  frost:'Заброшенные склады и тоннели с синим инеем на стенах.',
  brine:'Соль осела на стенах, в отстойниках и вокруг старых насосов.',
  shaft:'В глубокой выработке жарко. Под перемычками чернеют провалы.',
  archive:'Хранилище под просевшей породой. Коридоры огибают архив кольцом.',
  council:'Каменный шпиль стоит над залами, где собирались общины.'
};
const needsFinale = (c) => c?.needsFinale ?? Boolean(c?.ended && !c?.endlessLevel);
const sprites = {
  player: {
    palette: { k: '#18151d', h: '#e79952', l: '#ffce81', m: '#a5553f', b: '#38303d', c: '#9ae6d5', s: '#634b50', f: '#be8765', r: '#e3aa61', v: '#c96746' },
    rows: [
      '....kkkkk....', '...khllhhk...', '..khhllhhhk..', '..khhhhmmmk..',
      '..kkbbccbbk..', '...kbbccck...', '...kkkfbk....', '..ksskfrrk...',
      '.ksfbkrrmk...', '.ksbbkffmkk..', '.kkkfkmvrrrk.', '..krrkmmrrrk.',
      '..kffkkkkkk..', '...kfvkfsk...', '...kfvkfsk...', '..kkkkkkkk...'
    ],
    step: [
      ['...kfvkvs....', '..kfsk.kvsk..', '..kkkk..kkkk.'],
      ['..kfskkvsk...', '..kfsk.kvsk..', '..kkkk.kkkk..']
    ]
  },
  crawler: {
    palette: { k: '#19141d', r: '#b4574f', s: '#713e4b', f: '#ee945f', x: '#ffd78e', o: '#503143', b: '#3b2939' },
    rows: [
      '....kk..kk....', '...krkkkrfk...', '..krrfrrfrsk..', '.kffrrsrrrsk..',
      'korrfofxrrrsk.', 'krsssskkxsrsk.', '.kkksrrrsrkk..', '...kbrbbbbk...',
      '..kk.kk.kk.k..', '.kk....kk...k.'
    ],
    step: [
      ['..kk.kk.k.kk..', '...k...k.kk...'],
      ['.kk.k.kk.kk...', '..k.kk.....k..']
    ]
  },
  wisp: {
    palette: { k: '#2c2042', a: '#5b4d83', b: '#766bad', c: '#a2b8ee', d: '#a7e9e0', e: '#f7e9fc', f: '#ac83b0' },
    rows: [
      '.......ca...', '.....cbca...', '....cdcka...', '..kcdcbak...',
      '.kcdccbak...', '.kdeddcabk..', '.kdeddcfbk..', '..kddcffk...',
      '...kcfbak...', '....kfbak...', '.....kabk...', '......kak...',
      '........f...'
    ],
    step: [
      ['....kabk....', '....kak.....', '...f........'],
      ['.....kabk...', '......kak...', '.......f....']
    ]
  },
  brute: {
    palette: { k: '#16151c', a: '#3f3946', b: '#594b54', c: '#79636a', d: '#a78779', e: '#cc9d7c', f: '#c9efc5', g: '#76ad9c', h: '#454f52', r: '#8e625b' },
    rows: [
      '.......kkkkk......', '......kccddgk.....', '.....kbddfgck.....', '.....kbcgfgck.....',
      '..kkkkbbgdcckkk...', '.kcdckkkhhkkddck..', 'kdedkbrrbcckdcak..',
      'kcbdkbrrrrbckbcdk.', 'kbackbbrbbakbahk..', '.kakkbcdrrbakaghk.',
      '.kbhkbacbbbakahk..', '..kkabbbcbakakk...', '..kabdcbcaakkk....', '..kbbdckabbbck....',
      '..kabbk.kbbddk....', '..kbahk.kbcbak....', '.kabhhk.kabbbk....', '.kkkkkk.kkkkkk....'
    ],
    step: [
      ['..kcabk.kbbdak....', '..kabbk..kbcbak...', '..kkkkk..kabbbk...', '.........kkkkkk...'],
      ['..kcbbk.kcabak....', '.kabahk.kbcbak....', '.kaahhk.kkkkkk....', '.kkkkkk...........']
    ]
  }
};

// Stencils are painted in logical pixels; no sprites are downloaded.
const VARIANT_ROWS = {
  shell: [
    '.....k..k.....','....krkkrk....','..krrfrfrsk...','.kffrsorrsfk..',
    'krsosfxrfoxsk.','kssrrkxrrrrsk.','.kkkssssskkk..','..kkkbbkkk....',
    '..kk.k..k.kk..','.kk...kk...kk.'
  ],
  crystal: [
    '......c.....','.....cda....','....cdeda...','...cdedca...',
    '..kdedcbak..','.adeccfbbk..','..kddcfbak..','...kdcbk....',
    '....kca.....','..f..k...f..','.......b....','............','.....f......'
  ],
  sentinel: [
    '..kk..kkkkk..kk...','..kdk.kcddk.kdk...','..kdkkcfggkkddk...',
    '..kbbkbcfgkkcbk...','...kkkkdckkkk.....','..kcckkhhkkcck....',
    '.kddckbrrbkcddk...','.kddkcbrgckcddk...','.kbahkbgrkhabbk...',
    '..kahkbbcakbhk....','...kkbcabbakk.....','....kcbcbak.......',
    '...kddckaabk......','...kcdckacckk.....','...kbhhkkbbck.....',
    '..kaahk.kcbdk.....','..kabkk.kcbbkk....','..kkkkk.kkkkkk....'
  ]
};
function alternateSprite(kind, biome, boss) {
  if (kind === 'player') return '';
  if (kind === 'brute' && (boss || ['archive','council','iron','shaft','relic'].includes(biome))) return 'sentinel';
  if (kind === 'crawler' && ['glass','root','frost','brine','water'].includes(biome)) return 'shell';
  if (kind === 'wisp' && ['glass','echo','frost','archive','relic','council'].includes(biome)) return 'crystal';
  return '';
}
function spriteTone(kind, biome, base, boss) {
  const accent = boss ? '#ffb36f' : PLANET_COLOR[biome] || (biome === 'water' ? PLANET_COLOR.glass : biome === 'lava' ? PLANET_COLOR.iron : PLANET_COLOR.coal);
  if (kind === 'player') return {...base,c:accent,v:biome==='frost' ? '#4d879c' : base.v};
  if (kind === 'crawler') return {...base,f:accent,x:boss?'#fff2c1':base.x};
  if (kind === 'wisp') return {...base,d:accent,e:boss?'#ffebbe':base.e};
  return {...base,g:accent,f:boss?'#fff4b8':base.f};
}

// Hand-pixelled poses. Foot plane stays at the physics hitbox bottom.
const HERO_TOP = [
  '......kkkk......','.....khlhhk.....','....khllhhmk....','...khhhhhhmmk...',
  '...kkbcbdbbkk...','....kbccdbk.....','....kfwwwwk.....','....kfwwfk......',
  '...ksskkfk......','..kssfrrrk......'
];
const HERO_LEGS = {
  idle: ['..kskkrrmkk.....','..kkfkmvrrrk....','...kfrmmrrk.....','...kkfkkvkk.....','....kfk.kvk.....','...kkkk.kkkk....'],
  blink: ['..kskkrrmkk.....','..kkfkmvrrrk....','...kfrmmrrk.....','...kkfkkvkk.....','....kfk.kvk.....','...kkkk.kkkk....'],
  push: ['..kskkrrmkk.....','..kkfkmrrrk.....','...krfrmmk......','...kkfkkmmk.....','..kfvk..kmmk....','..kkkk...kkkk...'],
  stride: ['..kskkrrmkk.....','..kkfkmrrrk.....','...krrmmrk......','..kfvkkvsk......','..kfk...kvsk....','..kkkk...kkkk...'],
  pass: ['..kskkrrmkk.....','..kkfkmvrrrk....','...kfrmmrrk.....','...kkfkkvkk.....','....kfkvsk......','...kkkkkkk......'],
  sweep: ['..kskkrrmkk.....','..kkfkmvrrrk....','...krrmmrrk.....','...kfvkkvsk.....','....kfk.kvk.....','.....kk.kvvk....'],
  spring: ['..kskkrrmkk.....','..kkfkmrrrk.....','...kfrrmrkk.....','...kkfkkvk......','..kfvkkvvk......','..kkkkkkk.......'],
  hang: ['..kskkrmmkk.....','..kkfkmrrrrk....','...kfrmrvrk.....','...kkfvkvkk.....','...kfv..kfk.....','...kkk..kkk.....'],
  fall: ['..kskkrmrkk.....','..kkfkmvrrk.....','...kfrmmrrk.....','..kfvkkvvkk.....','..kfvk..kfvk....','..kkkk..kkkk....'],
  drill: ['..kskkrrmkkk....','..kkfkmrvrrkk...','...kfrmvrrrkk...','...kfkkmmkk.....','..kfvk..kvk.....','..kkkk..kkkk....'],
  bore: ['..kskkrrmkk.....','..kkfkmrrrk.....','...kfrmmrrk.....','..kkfkkmmkk.....','..kfvk..kkvk....','..kkkk..kkkk....'],
  hurt: ['..kskkfmrkk.....','..kkfrfrvrk.....','...kfmvrrrk.....','..kkfkkvvkk.....','..kfvk..kvfk....','..kkkk..kkkk....']
};
const HERO_EYE = {blink:'....kbbbbbk.....',hurt:'....kbbddbk.....'};
const HERO_PALETTE = {k:'#191520',h:'#df914e',l:'#ffd18e',m:'#9b542f',b:'#382a39',c:'#98e8d4',
  d:'#ddfff0',f:'#ba8667',s:'#68515d',w:'#eabfa1',r:'#dfaa63',v:'#8f5046'};
const HERO_WAVE = [0,1,2,1,0,-1,-2,-1];
const heroCache = new Map();
function heroPose(e,tick,reduce) {
  if(number(e.hurtFlash)>.067) return 'hurt';
  if(e.drilling) return number(e.drillY)>.63 ? 'bore' : 'drill';
  if(!e.grounded) return number(e.vy)<-19 ? 'spring' : number(e.vy)>27 ? 'fall' : 'hang';
  if(Math.abs(number(e.vx))>3) {
    if(reduce) return 'stride';
    const phase=(Math.floor(tick*Math.min(.23,.08+Math.abs(e.vx)/1100))%4+4)%4;
    return ['push','stride','pass','sweep'][phase];
  }
  return !reduce && tick%126>120 ? 'blink' : 'idle';
}
function heroFrame(pose,biome) {
  const key=pose+'/'+biome;
  if(heroCache.has(key)) return heroCache.get(key);
  const rows=HERO_TOP.slice();
  if(HERO_EYE[pose]) rows[5]=HERO_EYE[pose];
  if(pose==='drill' || pose==='bore') {
    for(let i=0;i<7;i++) rows[i]='.'+rows[i].slice(0,-1);
    rows[9]='..ksskrrrmkk....';
  } else if(pose==='hurt') {
    for(let i=0;i<7;i++) rows[i]=rows[i].slice(1)+'.';
  } else if(pose==='fall') rows[9]='.kskskkfrkksk...';
  else if(pose==='spring') rows[9]='...kskfrrrk.....';
  rows.push(...HERO_LEGS[pose]);
  const canvas=document.createElement('canvas');
  canvas.width=16;canvas.height=rows.length;
  const pixels=canvas.getContext('2d');
  const palette={...HERO_PALETTE,c:PLANET_COLOR[biome]||HERO_PALETTE.c};
  for(let y=0;y<rows.length;y++) for(let x=0;x<16;x++) {
    const color=palette[rows[y][x]];
    if(!color) continue;
    pixels.fillStyle=color;
    pixels.fillRect(x,y,1,1);
  }
  heroCache.set(key,canvas);
  return canvas;
}
function drawAuger(ctx,e,x,y,tick,reduced,ex) {
  let dx=number(e.drillX,number(e.facing,1)),dy=number(e.drillY);
  const size=Math.hypot(dx,dy)||1;
  dx/=size;dy/=size;
  const cx=x+number(e.w,8)*.5,cy=y+number(e.h,12)*.56;
  const ox=cx+dx*4,oy=cy+dy*4;
  const close=ex?.mode==='clear'||e.drillMode==='clear';
  const final=close?10:8;
  const phase=reduced?0:Math.floor(tick*(close?1.8:1.2));
  const px=(n,v=0)=>Math.round(ox+dx*n-dy*v);
  const py=(n,v=0)=>Math.round(oy+dy*n+dx*v);
  ctx.fillStyle='#1a1521';
  for(let j=-2;j<=final;j++) ctx.fillRect(px(j,-1),py(j,-1),2,2);
  ctx.fillStyle=close?'#bd8455':'#8fa5a9';
  for(let j=0;j<=final;j++) ctx.fillRect(px(j),py(j),1,1);
  for(let j=1;j<final;j++) {
    const side=HERO_WAVE[(phase+j*2)&7]*(close?1:.72);
    ctx.fillStyle=side>0?(close?'#ffbc76':'#dae5de'):(close?'#9f6255':'#768690');
    ctx.fillRect(px(j,side),py(j,side),1,1);
  }
  const tip=ex?.yielded||ex?.state==='cutting'?'#ffd5a0':close?'#ffb371':'#cab9a8';
  ctx.fillStyle=tip;
  ctx.fillRect(px(final),py(final),1,1);
  if(ex?.yielded || !reduced && ex?.state==='hard' && (tick&7)<2) {
    ctx.fillStyle='#ffbf7e';
    ctx.fillRect(px(final+1,2),py(final+1,2),1,1);
    if(!reduced) {
      ctx.fillRect(px(final+3,-2),py(final+3,-2),1,1);
      ctx.fillRect(px(final+1,-3),py(final+1,-3),1,1);
    }
  }
}
function drawHero(ctx,e,px,py,tick,reduced,biome,ex) {
  const pose=heroPose(e,tick,reduced),frame=heroFrame(pose,biome);
  const x=Math.round(px+(e.w-frame.width)*.5),base=Math.round(py+e.h-frame.height);
  const y=!reduced&&pose==='pass'?base-1:base;
  const flip=number(e.facing,1)<0;
  ctx.save();
  ctx.imageSmoothingEnabled=false;
  ctx.translate(x+(flip?frame.width:0),y);
  if(flip) ctx.scale(-1,1);
  ctx.drawImage(frame,0,0);
  ctx.restore();
  if(e.drilling) drawAuger(ctx,e,px,py,tick,reduced,ex);
  if(pose==='hurt' && !reduced) {
    ctx.fillStyle='#f5aa89';
    ctx.fillRect(x+4,y-2,2,1);
    ctx.fillRect(x+9,y-4,1,2);
  }
}

const spriteCache = new Map();
function getSprite(kind, step, biome, boss) {
  const key = [kind,step,biome,boss].join('/');
  if (spriteCache.has(key)) return spriteCache.get(key);
  const design = sprites[kind];
  const variant = alternateSprite(kind,biome,boss);
  const rows = (VARIANT_ROWS[variant] || design.rows).slice();
  const palette = spriteTone(kind,biome,design.palette,boss);
  if (step && design.step && !variant) {
    const legs = design.step[step - 1];
    rows.splice(rows.length - legs.length, legs.length, ...legs);
  }
  const buffer = document.createElement('canvas');
  buffer.width = Math.max(...rows.map((row) => row.length));
  buffer.height = rows.length;
  const bitmap = buffer.getContext('2d');
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const color = palette[rows[y][x]];
      if (!color) continue;
      bitmap.fillStyle = color;
      bitmap.fillRect(x, y, 1, 1);
    }
  }
  spriteCache.set(key, buffer);
  return buffer;
}

function renderSprite(ctx, entity, px, py, tick, reduced, biome, extraction) {
  const kind = entity.kind || entity.type;
  if (kind === 'player') {
    drawHero(ctx,entity,px,py,Math.floor(number(tick)),reduced,biome,extraction);
    return;
  }
  if (!sprites[kind]) return;
  const ix = Math.floor(number(tick) / 8);
  const animated = kind === 'wisp' || (Math.abs(number(entity.vx)) > .06 && entity.grounded !== false);
  const step = (!reduced && animated) ? (ix % 2) + 1 : 0;
  const boss = Boolean(entity.storyBoss);
  const art = getSprite(kind, step, biome || entity.biome || 'coal', boss);
  const ew = number(entity.w, art.width);
  const eh = number(entity.h, art.height);
  const dw = Math.max(art.width - 2, Math.round(ew + (kind === 'player' ? 2 : 1)));
  const dh = Math.max(art.height - 2, Math.round(eh + 1));
  const jitter = (!reduced && kind === 'wisp') ? (ix % 3 === 1 ? -1 : 0) : 0;
  const x = Math.round(px + (ew - dw) * .5);
  const y = Math.round(py + eh - dh) + jitter;
  const flip = number(entity.facing, number(entity.vx) < 0 ? -1 : 1) < 0;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x + (flip ? dw : 0), y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(art, 0, 0, dw, dh);
  if (boss) {
    ctx.fillStyle = '#ffb36f';
    ctx.fillRect(Math.floor(dw / 2) - 2, -2, 5, 1);
    ctx.fillRect(Math.floor(dw / 2), -4, 1, 2);
  }
  ctx.restore();
}

function dustHash(x, y, seed) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function fogSlope(ctx, w, y, scroll, salt, color) {
  const tile = 38;
  const absolute = Math.floor(scroll / tile);
  const shift = scroll - absolute * tile;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-tile, y + 36);
  for (let i = -1; i <= Math.ceil(w / tile) + 1; i++) {
    const x = i * tile - shift;
    const height = 8 + Math.floor(dustHash(i + absolute, salt, 55) * 25);
    ctx.lineTo(x, y - height);
    ctx.lineTo(x + 11, y - height);
  }
  ctx.lineTo(w + tile, y + 60);
  ctx.lineTo(-tile, y + 60);
  ctx.closePath();
  ctx.fill();
}
const shaleTints = [[38, 27, 36], [33, 29, 41], [26, 28, 41], [39, 23, 40], [25, 20, 35]];
function shaleColor(y, tone = [0,0,0]) {
  const band = CLAMP(y / 109, 0, shaleTints.length - 1);
  const i = Math.floor(band);
  const n = shaleTints[Math.min(i + 1, shaleTints.length - 1)];
  const p = band - i;
  return 'rgb(' + shaleTints[i].map((v, k) => Math.round(CLAMP(v + tone[k] + p * (n[k] - v),0,255))).join(',') + ')';
}

function drawStation(ctx, x, floor, motion, accent, state) {
  const left = x - 14;
  const top = floor - 22;
  // Counter, support legs and a bright service lantern. Decorative, not terrain.
  const stripe = (color, dx, dy, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(left + dx, top + dy, w, h);
  };
  stripe('#211823', 1, 7, 28, 15);
  stripe('#332331', -2, 5, 34, 3);
  stripe('#56383f', 0, 4, 30, 2);
  stripe('#744849', 2, 3, 27, 1);
  stripe('#b3755c', 5, 2, 22, 1);
  stripe('#69454b', 1, 8, 2, 14);
  stripe('#583d49', 27, 8, 2, 14);
  stripe('#62434b', 4, 9, 10, 9);
  stripe('#2d222d', 5, 9, 1, 9);
  stripe('#2d222d', 9, 9, 1, 9);
  stripe('#97715f', 4, 17, 12, 2);
  stripe('#61464e', 3, 19, 13, 3);
  stripe('#3f2d38', 16, 8, 10, 14);
  stripe('#211823', 18, 13, 7, 9);
  stripe('#5b464c', 17, 11, 9, 2);
  stripe('#527970', 4, 5, 7, 4);
  stripe(accent || '#b7e6cc', 5, 6, 5, 2);
  stripe('#2c494a', 7, 6, 1, 1);
  stripe('#1a161d', 26, 8, 4, 6);
  stripe('#8e5448', 26, 10, 4, 3);
  stripe(Math.floor(motion / 16) % 5 === 4 ? '#ffc384' : '#ffda92', 27, 10, 2, 2);
  stripe('#d09162', 20, 5, 4, 1);
  stripe('#44313a', 31, 18, 5, 4);
  stripe('#815854', 31, 18, 4, 1);
  stripe('#aa7859', 33, 20, 1, 2);
  // Winch drum, rail and lift cage all share the station's actual anchor.
  const travel = state?.canTravel === true;
  const moving = number(state?.recallRemaining) > 0;
  const cycle = Math.floor(motion / (moving ? 7 : 19)) % 6;
  const lift = moving ? Math.min(6, Math.round((1-CLAMP(state.recallRemaining/Math.max(.1,number(state.recallDuration,2.8)),0,1))*6)) : Math.abs(cycle-3);
  stripe('#251d28', 36, 2, 13, 20);
  stripe('#775862', 36, 2, 2, 20);
  stripe('#594553', 47, 2, 2, 20);
  stripe('#946254', 35, 2, 15, 2);
  stripe('#5e434e', 41, 4, 1, 8+lift);
  stripe('#674c56', 38, 12+lift, 9, 5);
  stripe('#a77a66', 38, 12+lift, 9, 1);
  stripe('#231a28', 40, 13+lift, 5, 3);
  stripe(moving?'#ffbe80':travel?'#b7ead0':'#ac7d83', 45, 6, 2, 2);
  stripe('#503844', 36, 0, 8, 2);
  stripe(cycle%2?'#916c67':'#b78e76', 39+cycle%3, 0, 1, 2);
}
function drawStoryProp(ctx, point, x, y, accent, motion, selected, powered) {
  const bar=(ink,dx,dy,w,h)=>{ctx.fillStyle=ink;ctx.fillRect(x+dx,y+dy,w,h);};
  const id=point.id||'';
  const step=(Math.floor(motion/12)+id.length)%5;
  const lamp=selected ? accent : powered ? '#9ae1c3' : '#aa8b96';
  if (point.gateRect || point.sensorRect || /relay|pressure|coolant|tape/.test(id)) {
    // Relay housing and handwheel.
    bar('#1f1823',-7,-13,14,13);bar('#604b54',-6,-12,12,11);
    bar('#261e28',-4,-10,8,7);bar('#8b6b68',-2,-9,4,5);
    bar('#382831',-1,-8,2,3);bar(lamp,step%3-2,-8,1,2);
    bar('#41313c',-7,-2,14,2);bar(lamp,-5,-11,1,1);
    if (selected) bar(step<4?accent:'#a48789',4,-11,1,1);
  } else if (/exit|pier|docks|vote/.test(id)) {
    // Landing beacon and shutter.
    bar('#25202b',-2,-14,4,14);bar('#6a525c',-1,-13,2,13);
    bar('#56404a',-6,-12,12,5);bar('#28232b',-5,-11,10,3);
    bar(lamp,selected?step-4:-3,-10,selected?4:3,1);
    bar('#9d7366',-4,-2,8,2);
  } else {
    // Case file lectern, lamp and thin scrolling traces.
    bar('#1f1924',-8,-12,16,12);bar('#654d56',-7,-11,14,10);
    bar('#35313c',-6,-10,12,5);bar('#302530',-5,-4,10,3);
    bar(lamp,-5+step,-9,6,1);bar('#97828c',-4,-7,3,1);
    bar(lamp,5,-11,1,1);bar('#967367',-8,-1,16,1);
  }
}

// sky top, haze, horizon, three separate ridges, lamp/floating dust, and cavity tint.
const PLANET_ART = {
  coal: ['#2e2437','#573c49','#855856','#674955','#4c3646','#352731','#ffbc8d',[4,0,0],'chimneys'],
  ash: ['#413340','#80605c','#ba8b70','#997362','#755747','#513d3b','#f0cca4',[13,5,1],'sails'],
  glass: ['#172636','#32677b','#6ca2a0','#4c7b89','#315b6b','#223e50','#a9f0ed',[-6,8,15],'basins'],
  echo: ['#252139','#53436f','#8c6eac','#76628c','#533e69','#362b50','#e4caff',[3,2,19],'arches'],
  root: ['#1f2d28','#506c4e','#80885d','#647859','#475b43','#2c4239','#c6ed9a',[-4,13,2],'roots'],
  iron: ['#38262d','#825047','#bd7a61','#a36a58','#703e39','#4d2b2b','#ffc195',[15,2,0],'gantries'],
  frost: ['#1d3045','#4e798e','#a1c6d4','#749dae','#50738a','#2c4b63','#daefff',[-5,10,22],'glaciers'],
  brine: ['#23342f','#4f7b66','#86af8e','#698e75','#47745f','#304f45','#c8f3ca',[-2,14,9],'piers'],
  shaft: ['#341c2c','#7c343f','#a9545b','#8f434b','#622d3b','#401f32','#ffc3a0',[15,-2,1],'vents'],
  archive: ['#28223b','#665376','#9c8bb4','#76658d','#564866','#3a304e','#edcfff',[7,5,18],'monoliths'],
  council: ['#343026','#766346','#bfa267','#9d8150','#755f3d','#544535','#fbe0a2',[14,9,1],'spires']
};
function paintMotif(ctx,x,y,size,kind,dark,light) {
  const rect = (dx,dy,w,h,tint=dark) => {
    ctx.fillStyle=tint;
    ctx.fillRect(Math.floor(x+dx*size),Math.floor(y+dy*size),Math.ceil(w*size),Math.ceil(h*size));
  };
  const poly = (points,tint=dark) => {
    ctx.fillStyle=tint;
    ctx.beginPath();
    points.forEach(([dx,dy],i) => ctx[i ? 'lineTo' : 'moveTo'](Math.floor(x+dx*size),Math.floor(y+dy*size)));
    ctx.closePath();ctx.fill();
  };
  if (kind==='chimneys' || kind==='vents') {
    rect(0,-14,4,14);rect(-2,-15,9,2);rect(9,-22,7,22);rect(8,-24,9,2);
    rect(10,-16,4,1,light);rect(10,-6,4,1,light);
    if (kind==='vents') {rect(12,-30,4,3,light);rect(14,-34,7,2,light);rect(17,-36,2,1,light);}
  } else if (kind==='sails') {
    rect(0,-22,1,22);rect(9,-15,1,15);
    poly([[1,-20],[13,-16],[9,-11],[1,-13]]);rect(5,-12,3,1,light);
  } else if (kind==='basins') {
    poly([[0,-9],[3,-3],[21,-3],[25,-10],[25,-2],[21,0],[2,0]]);
    rect(0,-10,25,1,light);rect(5,-5,15,1,light);rect(6,-16,2,8);rect(18,-15,2,6);
  } else if (kind==='arches') {
    poly([[0,0],[1,-12],[6,-20],[11,-23],[16,-20],[22,-12],[24,0],[19,0],[18,-12],[12,-17],[9,-17],[5,-12],[4,0]]);
    rect(9,-21,5,1,light);rect(10,-8,2,4,light);
  } else if (kind==='roots') {
    poly([[1,0],[7,-10],[9,-25],[13,-31],[13,-17],[22,-21],[25,-24],[23,-18],[15,-12],[19,-3],[17,0],[11,-9],[6,0]]);
    rect(13,-11,3,2,light);rect(19,-18,2,1,light);
  } else if (kind==='gantries') {
    poly([[0,0],[3,-21],[21,-21],[25,0],[22,0],[19,-17],[5,-17],[3,0]]);
    poly([[3,-19],[21,-2],[19,0],[2,-17]]);rect(1,-20,23,2);rect(14,-19,3,1,light);rect(12,-17,1,9);
  } else if (kind==='glaciers') {
    poly([[0,0],[8,-16],[12,-26],[18,-17],[24,0]]);poly([[10,0],[13,-19],[17,-15],[19,0]],light);
    poly([[20,0],[25,-10],[28,-18],[32,-9],[35,0]]);
  } else if (kind==='piers') {
    rect(0,-8,24,3);rect(3,-5,2,5);rect(18,-5,2,5);rect(8,-18,1,11);rect(20,-15,1,8);
    rect(7,-18,3,1,light);rect(19,-15,3,1,light);rect(5,-4,12,1,light);
  } else if (kind==='monoliths') {
    poly([[1,0],[1,-15],[7,-28],[14,-21],[14,0]]);
    poly([[17,0],[17,-16],[23,-22],[28,-17],[29,0]]);
    rect(5,-17,6,2,light);rect(6,-13,3,1,light);rect(21,-14,3,1,light);
  } else if (kind==='spires') {
    poly([[0,0],[2,-10],[6,-10],[6,-20],[10,-20],[13,-34],[16,-20],[20,-20],[20,-10],[24,-10],[26,0]]);
    rect(5,-7,15,1,light);rect(10,-12,6,1,light);rect(12,-23,2,3,light);
  }
}
// Atmospheric silhouettes are decoration, not terrain. Paint each pixel
// sprite once per biome/palette/scale instead of tracing its paths every frame.
const motifCache = new Map();
function drawMotif(ctx,x,y,size,kind,dark,light) {
  const bucket = Math.max(4,Math.min(12,Math.round(size*8)));
  const key = kind + '/' + bucket + '/' + dark + '/' + light;
  let art = motifCache.get(key);
  if (!art) {
    art = document.createElement('canvas');
    art.width = art.height = 64;
    const mosaic = art.getContext('2d');
    paintMotif(mosaic,8,56,bucket/8,kind,dark,light);
    motifCache.set(key,art);
    if (motifCache.size > 96) motifCache.delete(motifCache.keys().next().value);
  }
  ctx.drawImage(art,Math.floor(x)-8,Math.floor(y)-56);
}

function biomeName(world,camera,w) {
  const name = world.activeSite?.biome || world.getBiomeAt?.(number(camera?.x)+w*.5,number(camera?.y));
  return PLANET_ART[name] ? name : 'coal';
}

function renderBackdrop(ctx, camera = {}, world = {}, frame = 0, state = {}, reduced = false) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const cx = number(camera.x);
  const cy = number(camera.y);
  const sy = number(world.localSurfaceY, number(world.surfaceY, 52));
  const horizon = Math.round(sy - cy);
  const name = biomeName(world,camera,w);
  const theme = PLANET_ART[name];
  const localX = cx - number(world.activeSite?.bounds?.x);
  const seed = number(world.seed, number(state.seed, 71)) + name.charCodeAt(0) * 13;
  const motion = reduced ? 0 : number(frame);
  const [skyTop,skyMid,skyBottom,far,mid,close,accent,tone,motif] = theme;
  const rock = ctx.createLinearGradient(0, 0, 0, h);
  rock.addColorStop(0, shaleColor(cy - sy,tone));
  rock.addColorStop(.49, shaleColor(cy - sy + h * .49,tone));
  rock.addColorStop(1, shaleColor(cy - sy + h,tone));
  ctx.fillStyle = rock;
  ctx.fillRect(0, 0, w, h);
  if (horizon > 0) {
    const sky = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));
    sky.addColorStop(0, skyTop);
    sky.addColorStop(.67, skyMid);
    sky.addColorStop(1, skyBottom);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizon);
    ctx.clip();
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);
    ctx.fillStyle = accent + '7e';
    const glowX = Math.floor(w * .67 - localX * .036);
    const glowY = horizon - 28;
    for (const [dx, dy, span] of [[-5, -8, 10], [-8, -6, 16], [-10, -4, 20], [-11, -2, 22], [-11, 0, 22], [-10, 2, 20], [-8, 4, 16], [-5, 6, 10]]) {
      ctx.fillRect(glowX + dx, glowY + dy, span, 2);
    }
    fogSlope(ctx,w,horizon-5,localX*.11,seed+9,far);
    fogSlope(ctx,w,horizon+10,localX*.26+5,seed+37,mid);
    const parallax = localX*.43;
    const mark = Math.floor(parallax/77), rem = parallax-mark*77;
    for (let i=-1;i<=Math.ceil(w/77)+1;i++) {
      const pick=dustHash(mark+i,4,seed);
      drawMotif(ctx,i*77-rem+Math.floor(pick*25),horizon+2,.65+pick*.65,motif,close,accent+'76');
    }
    fogSlope(ctx,w,horizon+25,localX*.52,seed+71,close);
    ctx.fillStyle = accent+'72';
    for (let i = 0; i < 32; i++) {
      const x = ((Math.floor(dustHash(i, 3, seed) * w + motion / (17 + i % 5) - localX * .11) % w) + w) % w;
      const y = Math.floor(dustHash(i, 5, seed) * Math.max(1, horizon - 1));
      ctx.fillRect(x, y, name==='ash' && i%5===0 ? 5 : i%9===0 ? 2 : 1, 1);
    }
    ctx.restore();
  }
  ctx.save();
  const stationX = Math.round(number(world.shop?.x, -200) - cx);
  if (horizon > -2 && horizon < h + 22 && stationX > -40 && stationX < w + 22) drawStation(ctx, stationX, horizon, motion, accent, state);
  const start = Math.max(0, horizon);
  ctx.beginPath();
  ctx.rect(0, start, w, Math.max(0, h - start));
  ctx.clip();
  // A second, slower parallax lane runs through the unfilled rock cavities.
  const gap=81, bx=Math.floor(localX*.43/gap), by=Math.floor((cy-sy)*.53/51);
  const sx=localX*.43-bx*gap, byOffset=(cy-sy)*.53-by*51;
  for (let j=-1;j<=Math.ceil(h/51)+1;j++) {
    for (let i=-1;i<=Math.ceil(w/gap)+1;i++) {
      const v=dustHash(i+bx,j+by,seed);
      if (v<.32) continue;
      drawMotif(ctx, i*gap-sx+v*32,j*51-byOffset+28,.55+v*.45,motif,far+'3d',accent+'36');
    }
  }
  const ox = Math.floor(cx * .58 / 23);
  const oy = Math.floor(cy * .71 / 17);
  const dx = Math.floor(cx * .58) - ox * 23;
  const dy = Math.floor(cy * .71) - oy * 17;
  for (let j = -1; j <= Math.ceil(h / 17) + 1; j++) {
    for (let i = 0; i <= Math.ceil(w / 23) + 1; i++) {
      const pick = dustHash(i + ox, j + oy, seed);
      const x = i * 23 - dx + Math.floor(pick * 17);
      const y = j * 17 - dy + Math.floor(dustHash(i + ox, j + oy, seed + 1) * 14);
      if (y < start - 2) continue;
      if (pick < .20) {
        ctx.fillStyle = far+'68';
        ctx.fillRect(x, y, 3 + Math.floor(pick * 54), 1);
        ctx.fillRect(x + 2, y + 1, 2, 1);
      } else if (pick < .52) {
        ctx.fillStyle = accent+'34';
        ctx.fillRect(x, y, 1 + (pick > .43 ? 1 : 0), 1);
      } else if (pick > .965) {
        const glint = (reduced || (Math.floor(motion / 31) + i + j) % 7 !== 0);
        ctx.fillStyle = glint ? accent+'3d' : accent+'61';
        ctx.fillRect(x, y, 1, 2);
      }
    }
  }
  ctx.restore();
  const points = world.activeSite?.storySites;
  if(Array.isArray(points)) {
    const wanted=state.campaign?.interactionIds;
    const gates=state.campaign?.openGates;
    for(const point of points) {
      const x=Math.round(point.x-cx), y=Math.round(point.y+6-cy);
      if(x < -9 || x > w+9 || y < 0 || y > h+15) continue;
      const ready=Array.isArray(wanted) && wanted.includes(point.id);
      const fed=Array.isArray(gates) && gates.includes(point.id);
      drawStoryProp(ctx,point,x,y,accent,motion,ready,fed);
    }
  }
}

function audioRack() {
  let context = null;
  let mainGain = null;
  let touched = false;
  let muted = false;
  const last = new Map();
  const Audio = window.AudioContext || window.webkitAudioContext;
  const tones = {
    start: [[169, 270, .20, 'triangle', .045, 0], [262, 393, .31, 'sine', .047, .09]],
    mine: [[124, 65, .07, 'triangle', .038, 0], [300, 173, .065, 'square', .013, .01]],
    damage: [[165, 55, .16, 'triangle', .07, 0]],
    pulse: [[76, 480, .21, 'sine', .06, 0], [244, 66, .32, 'triangle', .04, .04]],
    sell: [[480, 670, .12, 'sine', .055, 0], [655, 855, .16, 'triangle', .042, .075]],
    buy: [[270, 398, .11, 'sine', .045, 0], [490, 620, .16, 'triangle', .05, .095]],
    teleport: [[220, 710, .20, 'sine', .05, 0], [600, 100, .35, 'triangle', .042, .06]],
    story: [[207, 207, .42, 'sine', .042, 0], [277, 277, .40, 'sine', .034, .13]],
    death: [[118, 45, .42, 'triangle', .07, 0]]
  };
  const unlock = (event) => {
    if (!Audio || !event.isTrusted) return;
    touched = true;
    if (muted) return;
    try {
      if (!context) {
        context = new Audio();
        mainGain = context.createGain();
        mainGain.connect(context.destination);
      }
      if (context.state === 'suspended') void context.resume().catch(() => {});
    } catch { /* audio is optional */ }
  };
  const setMuted = (value) => {
    muted = Boolean(value);
    if (mainGain && context.state !== 'closed') mainGain.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .017);
  };
  const play = (kind) => {
    if (!touched || muted || !mainGain || !tones[kind] || context.state !== 'running') return;
    try {
      const t = context.currentTime;
      const gap = kind === 'mine' ? .105 : .08;
      if (t - (last.get(kind) ?? -1) < gap) return;
      last.set(kind, t);
      for (const [from, to, duration, wave, level, delay] of tones[kind]) {
        const osc = context.createOscillator();
        const env = context.createGain();
        const start = t + delay;
        osc.type = wave;
        osc.frequency.setValueAtTime(from, start);
        osc.frequency.exponentialRampToValueAtTime(to, start + duration);
        env.gain.setValueAtTime(.0001, start);
        env.gain.exponentialRampToValueAtTime(level, start + Math.min(.025, duration / 3));
        env.gain.exponentialRampToValueAtTime(.0001, start + duration);
        osc.connect(env);
        env.connect(mainGain);
        osc.onended = () => { osc.disconnect(); env.disconnect(); };
        osc.start(start);
        osc.stop(start + duration + .02);
      }
    } catch { /* audio is optional */ }
  };
  return { unlock, setMuted, play };
}

function createUI({ onAction = () => {}, onInputCancel = () => {} } = {}) {
  const byId = (id) => document.getElementById(id);
  const els = Object.fromEntries([
    'game-shell', 'scene', 'title-screen', 'start-label', 'title-reset', 'pause-button', 'hud', 'hud-hp', 'hud-bag', 'hud-depth',
    'hud-coins', 'hud-pulse', 'hud-goal-label', 'hud-goal', 'hp-meter', 'bag-meter', 'pulse-meter', 'goal-meter',
    'screen-mark', 'shaft-label', 'toast', 'notice', 'shop-prompt', 'touch-pad', 'keyboard-strip', 'dialog-layer',
    'dialog', 'dialog-title', 'dialog-kicker-text', 'dialog-close', 'market-bag', 'market-coins', 'inventory',
    'sell-button', 'sell-value', 'upgrades', 'market-assay', 'assay-label', 'assay-info', 'company-row', 'company-button', 'company-note', 'company-price',
    'new-mine-row', 'new-mine-title', 'new-mine-note', 'new-mine-button', 'pause-sound', 'reset-button',
    'flashback-text', 'flashback-lines', 'finale-earned', 'objective-line', 'objective-stamp', 'objective-text',
    'recall-label', 'touch-recall-label', 'touch-pulse-label', 'touch-joystick', 'joystick-thumb', 'touch-hint',
    'atlas-button', 'journal-button', 'fullscreen-button', 'interaction-label',
    'atlas-size', 'atlas-count', 'atlas-zones', 'atlas-pins', 'atlas-edge', 'atlas-list',
    'site-state', 'site-title', 'site-position', 'site-detail', 'travel-button', 'company-progress',
    'journal-count', 'journal-chapter', 'journal-summary', 'journal-progress', 'journal-objectives',
    'journal-archive-count', 'journal-archive', 'extract-status', 'extract-mode', 'extract-label', 'extract-meter',
    'story-arrows-toggle', 'story-arrows-value', 'story-nav', 'story-nav-status', 'story-nav-detail',
    'story-nav-arrow', 'story-nav-label', 'sealed-samples-note'
  ].map((id) => [id, byId(id)]));
  const shell = els['game-shell'];
  const canvas = els.scene;
  const dialog = els.dialog;
  const panels = Array.from(dialog.querySelectorAll('[data-panel]'));
  const muteButtons = Array.from(document.querySelectorAll('[data-action="toggle-mute"]'));
  const controlButtons = Array.from(els['touch-pad'].querySelectorAll('[data-control]'));
  const buttonsByControl = new Map(controlButtons.map((button) => [button.dataset.control,button]));
  const edges = { jumpPressed: false, pulsePressed: false, interactPressed: false, recallPressed: false };
  const edgeNames = { jump: 'jumpPressed', pulse: 'pulsePressed', interact: 'interactPressed', recall: 'recallPressed' };
  const keys = new Map();
  const pointerTaps = new Map(); // one pending edge per physical pointer
  const moduleOwners = new Map();
  const releaseActions = new Set(['pulse','recall']);
  const allowedPad = new Set(['left','right','down','jump','drill','clear','pulse','recall']);
  const audio = audioRack();
  const coarse = window.matchMedia('(pointer: coarse)');
  const fine = window.matchMedia('(pointer: fine)');
  const noHover = window.matchMedia('(hover: none)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersTouch = () => Boolean(coarse.matches || (noHover.matches && navigator.maxTouchPoints > 0));
  let usedTouch = false;
  let touch = prefersTouch();
  let pendingDrill = false, pendingClear = false;
  let desktopShift = false;
  let nativeWasActive = document.fullscreenElement === document.documentElement;
  let nativePending = false, nativeExitedUntil = 0, nativeNoticeUntil = 0;
  let nativeNoticeText = '';
  let pointerAim = null;
  let pointerDrag = null;
  let touchInput = null;
  let touchSample = null;
  let lastAim = null;
  let contextualClick = false;
  let hints = null;
  let mode = '';
  let localMode = '';
  let current = { screen: 'title' };
  let marketKey = '', atlasKey = '', journalKey = '', sceneKey = '', selectedSite = '';
  let atlasButtons = [];
  let frameWorld = null, frameBiome = 'coal', frameExtraction = null;
  let wasGame = false;
  let wasMuted;
  let restoreFocus = null;
  let requestFocus = 0;

  const setText = (node, value) => {
    if (!node) return;
    const s = String(value ?? '');
    if (node.textContent !== s) node.textContent = s;
  };
  const hide = (node, value) => {
    if (node && node.hidden !== value) node.hidden = value;
  };
  const setAttr = (node, attr, value) => {
    if (node && node.getAttribute(attr) !== String(value)) node.setAttribute(attr, String(value));
  };
  const disabled = (node, value) => { if (node && node.disabled !== value) node.disabled = value; };
  const markProgress = (node, frac) => {
    const v = Math.round(CLAMP(number(frac), 0, 1) * 100);
    if (node.getAttribute('aria-valuenow') !== String(v)) {
      node.setAttribute('aria-valuenow', v);
      node.style.setProperty('--value', v + '%');
    } else if (!node.style.getPropertyValue('--value')) {
      node.style.setProperty('--value', v + '%');
    }
  };
  const gameLive = () => current.screen === 'game' && !mode && !localMode && !shell.inert && !current.paused &&
    !current.shopOpen && !current.investigationOpen && !current.inputBlocked &&
    !current.campaign?.flashback && !needsFinale(current.campaign);
  const action = (type, id) => {
    if (id === undefined) onAction({ type });
    else onAction({ type, id });
  };
  const pressed = (control) => {
    for (const key of keys.values()) if (key === control) return true;
    return Boolean(touchInput?.pressed(control));
  };
  const drillClearMode = () => pressed('clear-mode') || (!touch && desktopShift);
  const enterControl = (control) => {
    if (!gameLive()) return;
    if (edgeNames[control]) edges[edgeNames[control]] = true;
    if (control === 'drill' || control === 'clear') {
      pendingDrill = true;
      pendingClear = control === 'clear' || drillClearMode();
    }
  };
  function rememberTap(control, event, aim = null, moduleOwns = false) {
    if (!gameLive()) return;
    const id=event?.pointerId;
    if (!Number.isFinite(id) || releaseActions.has(control)) {
      enterControl(control);
      return;
    }
    if (control === 'jump' || control === 'drill' || control === 'clear') {
      pointerTaps.set(id,{
        control, clear: control === 'clear' || drillClearMode() || (!touch && event.shiftKey === true),
        aim, touch: event.pointerType === 'touch', released: false, moduleOwns
      });
    }
  }
  const releaseCapture = (target, id) => {
    try { if (target.hasPointerCapture(id)) target.releasePointerCapture(id); } catch { /* may already be gone */ }
  };
  const clearInput = () => {
    keys.clear();
    pointerTaps.clear();
    moduleOwners.clear();
    // The module releases its own pointer owners and recenters the stick.
    touchInput?.reset();
    for (const k of Object.keys(edges)) edges[k] = false;
    pendingDrill = pendingClear = desktopShift = false;
    pointerAim = lastAim = touchSample = null;
    if (pointerDrag) {
      const i = pointerDrag.id;
      pointerDrag = null;
      releaseCapture(canvas, i);
    }
  };
  const stagePoint = (event) => {
    const b = canvas.getBoundingClientRect();
    return {
      x: CLAMP((event.clientX - b.left) * canvas.width / (b.width || 1), 0, canvas.width - 1),
      y: CLAMP((event.clientY - b.top) * canvas.height / (b.height || 1), 0, canvas.height - 1),
      clientX: event.clientX, clientY: event.clientY
    };
  };
  const readInput = () => {
    if (!gameLive()) {
      lastAim = touchSample = null;
        return { move: 0, jump: false, jumpPressed: false, drill: false, drillClear: false,
        aimX: null, aimY: null, aimClientX: null, aimClientY: null, aimDown: false,
        pulsePressed: false, interactPressed: false, recallPressed: false };
    }
    const sampled=touchInput?.sample();
    touchSample=sampled || null;
    const stick=Boolean(sampled?.stickActive);
    const axis=stick ? CLAMP(number(sampled.move),-1,1) : Number(pressed('right'))-Number(pressed('left'));
    let tapAim=null, tapAimId=null, touchAimWasTapped=false;
    let tapDrillId=null, tapClear=false, jumpPointerIds=null;
    for(const [id,tap] of pointerTaps) {
      if(tap.aim) {
        tapAim=tap.aim;
        tapAimId=id;
        touchAimWasTapped=tap.touch;
      }
      if(tap.control==='jump') (jumpPointerIds ??= []).push(id);
      else {
        tapDrillId=id;
        tapClear ||= tap.clear;
      }
    }
    let touchAimId=null, heldDrillId=null, heldClearId=null;
    for(const [id,owner] of moduleOwners) {
      if(owner.aim) touchAimId=id;
      else if(owner.control==='clear') heldClearId=id;
      else if(owner.control==='drill') heldDrillId=id;
    }
    const touchAim = sampled?.aimActive ? {
      x: sampled.aimX, y: sampled.aimY, clientX: sampled.aimClientX, clientY: sampled.aimClientY
    } : null;
    const aim=touchAim ?? pointerDrag?.aim ?? tapAim ?? pointerAim;
    const jump=pressed('jump');
    const drill=pressed('drill') || pressed('clear') || Boolean(touchAim || pointerDrag || pendingDrill || tapDrillId!=null);
    const drillClear=drill && (drillClearMode() || pressed('clear') || pendingClear || tapClear);
    const drillPointerId=drill ? (touchAim ? touchAimId : pointerDrag?.id ?? tapAimId ??
      (drillClear ? heldClearId : null) ?? heldDrillId ?? tapDrillId) : null;
    const value={
      move:axis, ...(stick ? {moveX:axis} : {}),
      jump, drill, drillClear, drillPointerId,
      aimX:Number.isFinite(aim?.x) ? aim.x : null, aimY:Number.isFinite(aim?.y) ? aim.y : null,
      aimClientX:Number.isFinite(aim?.clientX) ? aim.clientX : null,
      aimClientY:Number.isFinite(aim?.clientY) ? aim.clientY : null,
      aimDown:pressed('down') || Boolean(sampled?.aimDown && !touchAim && !touchAimWasTapped),
      ...edges, jumpPressed:edges.jumpPressed || Boolean(jumpPointerIds),
      jumpKeyboardPressed:edges.jumpPressed, jumpPointerIds
    };
    lastAim=aim && Number.isFinite(aim.x) && Number.isFinite(aim.y) ? aim : null;
    for (const k of Object.keys(edges)) edges[k] = false;
    pointerTaps.clear();
    pendingDrill = pendingClear = false;
    return value;
  };

  touchInput=createTouchInput({
    root:els['touch-pad'], stick:els['touch-joystick'], knob:els['joystick-thumb'],
    aimSurface:canvas, enabled:gameLive, mapAim:stagePoint,
    onPress(control,event) {
      if(releaseActions.has(control)) {
        enterControl(control);
        return;
      }
      const aim=control==='drill' && event?.target===canvas ? stagePoint(event) : null;
      if(Number.isFinite(event?.pointerId)) moduleOwners.set(event.pointerId,{control,aim:Boolean(aim)});
      rememberTap(control,event,aim,true);
    },
    onRelease(_control,_event,info) {
      moduleOwners.delete(info.pointerId);
      const latch=pointerTaps.get(info.pointerId);
      if(latch && !info.cancelled) latch.released=true;
    },
    onCancel(_control,event,id) {
      const owner=id ?? event?.pointerId;
      pointerTaps.delete(owner);
      moduleOwners.delete(owner);
      if(Number.isFinite(owner)) onInputCancel(owner);
    }
  });

  // The touch adapter owns touch pointer IDs on the scene. Keep keyboard, mouse and pen independent.
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch' || !gameLive()) return;
    desktopShift = event.shiftKey === true;
    const aim=stagePoint(event);
    if (pointerDrag?.id === event.pointerId) {
      pointerDrag.aim=aim;
      const latch=pointerTaps.get(event.pointerId);
      if(latch) latch.aim=aim;
    }
    pointerAim=aim;
  });
  canvas.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') pointerAim = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || !gameLive() || pointerDrag || event.button !== 0) return;
    desktopShift = event.shiftKey === true;
    const aim=stagePoint(event);
    pointerDrag={id:event.pointerId,aim};
    pointerAim=aim;
    rememberTap('drill',event,aim);
    try { canvas.setPointerCapture(event.pointerId); } catch { /* not every pointer can be captured */ }
    event.preventDefault();
  });
  canvas.addEventListener('contextmenu', (event) => { if (gameLive()) event.preventDefault(); });

  function endPointer(event) {
    const up=event.type==='pointerup', id=event.pointerId;
    if (moduleOwners.has(id) || pointerTaps.get(id)?.moduleOwns) return;
    const latch=pointerTaps.get(id), drag=pointerDrag?.id===id;
    if(latch) {
      if(up) latch.released=true;
      else if(event.type==='pointercancel' || !latch.released) pointerTaps.delete(id);
    }
    if(!up && (drag || latch && !latch.released)) onInputCancel(id);
    if(drag) pointerDrag=null;
  }
  window.addEventListener('pointerup', endPointer, true);
  window.addEventListener('pointercancel', endPointer, true);
  window.addEventListener('lostpointercapture', endPointer, true);
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') {
      usedTouch=touch=true;
      if (!pointerDrag) pointerAim=null;
      if (current.screen==='game') {
        shell.classList.add('touch-ui');
        hide(els['touch-pad'],false);
        hide(els['keyboard-strip'],true);
        syncNativeButton();
      }
    }
    audio.unlock(event);
  }, true);
  document.addEventListener('keydown', audio.unlock, true);
  const syncModality = () => {
    touch = usedTouch || prefersTouch();
    syncNativeButton();
  };
  coarse.addEventListener?.('change', syncModality);
  noHover.addEventListener?.('change', syncModality);
  fine.addEventListener?.('change', syncModality);

  const canFocus = (node) => node && typeof node.focus === 'function' && node.isConnected &&
    !node.matches(':disabled') && !node.closest('[hidden],[inert]') && node.getClientRects().length &&
    getComputedStyle(node).visibility === 'visible';
  const modalFocusable = () => Array.from(dialog.querySelectorAll(
    'button, a[href], summary, input, select, textarea, [tabindex]'
  )).filter((node) => node.tabIndex >= 0 && canFocus(node));
  const queueFocus = (node) => {
    cancelAnimationFrame(requestFocus);
    requestFocus = requestAnimationFrame(() => {
      if (canFocus(node)) node.focus({ preventScroll: true });
    });
  };

  const nativeRoot = document.documentElement;
  const ownFullscreen = () => document.fullscreenElement === nativeRoot;
  const canNative = () => !touch && fine.matches && document.fullscreenEnabled !== false &&
    typeof nativeRoot.requestFullscreen === 'function' && typeof document.exitFullscreen === 'function';
  function syncNativeButton() {
    const active = ownFullscreen();
    const button = els['fullscreen-button'];
    shell.classList.toggle('native-fullscreen', active);
    hide(button, current.screen !== 'game' || !canNative());
    disabled(button, nativePending);
    setAttr(button, 'aria-pressed', active);
    const label = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
    setAttr(button, 'title', label);
    setAttr(button, 'aria-label', label);
  }

  async function runNativeCommand(exiting) {
    nativePending = true;
    nativeNoticeUntil = 0;
    syncNativeButton();
    try {
      if (exiting) await document.exitFullscreen();
      // Enter only from the trusted button activation; no await has yielded.
      else await nativeRoot.requestFullscreen();
    } catch {
      if (!touch && current.screen === 'game') {
        nativeNoticeText = exiting ? 'Не удалось выйти из полноэкранного режима.' : 'Браузер не разрешил полноэкранный режим.';
        nativeNoticeUntil = performance.now() + 3800;
      }
    } finally {
      nativePending = false;
      syncNativeButton();
    }
  }

  function toggleNativeFullscreen(event, button) {
    if (!event.isTrusted || event.pointerType === 'touch' || button !== els['fullscreen-button'] ||
        button.hidden || nativePending || !gameLive() || !canNative()) return;
    void runNativeCommand(ownFullscreen());
  }

  document.addEventListener('fullscreenchange', () => {
    const active = ownFullscreen();
    if (nativeWasActive && !active) nativeExitedUntil = performance.now() + 220;
    if (active !== nativeWasActive) {
      clearInput();
      if (!mode && !localMode && current.screen === 'game' && !shell.inert && !current.investigationOpen) queueFocus(canvas);
    }
    nativeWasActive = active;
    syncNativeButton();
  });
  const closeView = () => {
    if (localMode) {
      localMode = '';
      setMode(viewFor(current));
    } else if (mode === 'shop') action('closeShop');
    else if (mode === 'pause') action('togglePause');
    else if (mode === 'flashback') action('dismiss-flashback');
  };
  function showLocal(next) {
    localMode = next;
    if (next === 'atlas') updateAtlas(current, current.campaign || {});
    if (next === 'journal') updateJournal(current.campaign || {});
    setMode(viewFor(current));
  }
  const keyCode = (event) => {
    if (event.code) return event.code;
    if (event.key === ' ') return 'Space';
    return event.key?.length === 1 ? 'Key' + event.key.toUpperCase() : event.key;
  };
  // Window capture runs before the document-capture investigation dialog.
  // The OS can intercept Escape before we see it, or deliver a DOM key first.
  window.addEventListener('keydown', (event) => {
    if (keyCode(event) !== 'Escape') return;
    if (document.fullscreenElement || nativeWasActive || nativePending) {
      event.stopImmediatePropagation();
      if (ownFullscreen() && event.isTrusted && !event.repeat && !nativePending) {
        event.preventDefault();
        void runNativeCommand(true);
      }
    } else if (performance.now() < nativeExitedUntil) {
      nativeExitedUntil = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const code = keyCode(event);
    if (shell.inert && !mode && !localMode) return;
    desktopShift = event.shiftKey === true;
    if (mode && code === 'Tab') {
      const focusable = modalFocusable();
      const i = focusable.indexOf(document.activeElement);
      if (!focusable.length || (event.shiftKey && i <= 0) || (!event.shiftKey && (i < 0 || i === focusable.length - 1))) {
        event.preventDefault();
        const next = event.shiftKey ? focusable.at(-1) : focusable[0];
        (next || dialog).focus({ preventScroll: true });
      }
      return;
    }
    if (code === 'Escape' && (current.screen === 'game' || mode || localMode)) {
      event.preventDefault();
      if (event.repeat) return;
      if (mode || localMode) closeView();
      else action('togglePause');
      return;
    }
    if (event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    if ((code === 'KeyM' || code === 'KeyJ') && current.screen === 'game' &&
        (!mode || ['pause', 'atlas', 'journal'].includes(mode))) {
      event.preventDefault();
      if (event.repeat) return;
      const next = code === 'KeyM' ? 'atlas' : 'journal';
      if (next === localMode) closeView();
      else showLocal(next);
      return;
    }
    if (code === 'KeyE' && mode === 'shop' && !localMode) {
      event.preventDefault();
      if (!event.repeat) action('closeShop');
      return;
    }
    const control = INPUT_KEYS[code];
    if (!gameLive() || !control) return;
    if (code === 'Space' && event.target?.closest?.('button, a, summary')) return;
    event.preventDefault();
    if (event.repeat || keys.has(code)) return;
    keys.set(code, control);
    enterControl(control);
  });
  window.addEventListener('keyup', (event) => {
    desktopShift = event.shiftKey === true;
    keys.delete(keyCode(event));
  });

  function viewFor(state) {
    if (localMode) return localMode;
    if (state.screen !== 'game') return '';
    if (state.campaign?.flashback) return 'flashback';
    if (needsFinale(state.campaign)) return 'finale';
    if (state.shopOpen) return 'shop';
    if (state.paused) return 'pause';
    return '';
  }
  function setMode(next) {
    if (mode === next) return;
    const entering = !mode && next;
    if (entering) restoreFocus = document.activeElement;
    clearInput();
    mode = next;
    shell.inert = Boolean(next);
    hide(els['dialog-layer'], !next);
    for (const panel of panels) hide(panel, panel.dataset.panel !== next);
    if (!next) {
      if (restoreFocus !== document.body && canFocus(restoreFocus)) queueFocus(restoreFocus);
      else queueFocus(current.screen === 'game' ? canvas : byId('start-button'));
      restoreFocus = null;
      return;
    }
    dialog.dataset.view = next;
    dialog.scrollTop = 0;
    hide(els['dialog-close'], next === 'finale');
    const [kicker, title] = SCENE_LABELS[next];
    setText(els['dialog-kicker-text'], kicker);
    setText(els['dialog-title'], next === 'flashback' ? (current.campaign?.flashback?.title || title) : title);
    const primary = dialog.querySelector('[data-panel="' + next + '"] .primary:not(:disabled)');
    queueFocus(['shop', 'flashback', 'atlas', 'journal'].includes(next) ? dialog : (primary || dialog));
  }
  function onButton(event) {
    const node = event.target.closest?.('button');
    if (!node || node.disabled || node.closest('[hidden],[inert]') || (mode && !dialog.contains(node))) return;
    const next = node.dataset.local;
    if (next === 'fullscreen') {
      toggleNativeFullscreen(event, node);
    } else if (['help', 'reset', 'atlas', 'journal'].includes(next)) {
      showLocal(next);
    } else if (node.dataset.atlasSite && localMode === 'atlas') {
      selectedSite = node.dataset.atlasSite;
      updateAtlas(current, current.campaign || {});
    } else if (next === 'close') {
      closeView();
    } else if (node.dataset.action) {
      if (node.dataset.action === 'reset') {
        localMode = '';
        clearInput();
      }
      if (node.dataset.action === 'travel') {
        if (localMode !== 'atlas' || !node.dataset.id || current.canTravel === false) return;
        localMode = '';
        clearInput();
        setMode(viewFor(current));
      }
      action(node.dataset.action, node.dataset.id);
    } else if (node.dataset.control === 'interact') {
      if (gameLive() && !contextualClick) {
        contextualClick=true;
        action('interact');
      }
    } else if (allowedPad.has(node.dataset.control) && event.detail === 0 && !event.pointerType) {
      enterControl(node.dataset.control);
    }
  }
  document.addEventListener('click', onButton);

  function buildInventory(items) {
    const fragment = document.createDocumentFragment();
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'Рюкзак пуст.';
      fragment.append(li);
    }
    for (const entry of items) {
      const li = document.createElement('li');
      const name = document.createElement('span');
      const gem = document.createElement('i');
      gem.style.setProperty('--ore', ORE_COLORS[entry.id] || '#b5c9b9');
      gem.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span');
      text.textContent = entry.label || 'Руда';
      name.append(gem, text);
      const count = document.createElement('strong');
      count.textContent = '×' + integer(entry.count);
      const price = document.createElement('small');
      price.textContent = ' · ' + integer(entry.price);
      price.title = integer(entry.price) + ' монет за единицу';
      count.append(price);
      li.append(name, count);
      fragment.append(li);
    }
    els.inventory.replaceChildren(fragment);
  }
  function buildUpgrades(items, coins) {
    const fragment = document.createDocumentFragment();
    const oldFocus = document.activeElement?.dataset?.action === 'buy' ? document.activeElement.dataset.id : null;
    let replacement = null;
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'Нет доступных улучшений.';
      fragment.append(li);
    }
    const categories={excavation:'БУРЕНИЕ',equipment:'СНАРЯЖЕНИЕ',devices:'ПРИБОРЫ'};
    const groups=Object.keys(categories);
    const groupOf=up=>up.category || (up.id==='drill'?'excavation':up.id==='bag'||up.id==='armor'?'equipment':'devices');
    const sortOf=up=>Math.max(0,groups.indexOf(groupOf(up))+1)||groups.length+1;
    let group='';
    for (const up of items.slice().sort((a,b)=>sortOf(a)-sortOf(b))) {
      const nextGroup=groupOf(up);
      if(nextGroup!==group) {
        group=nextGroup;
        const heading=document.createElement('li');
        heading.className='upgrade-group';
        heading.textContent=categories[group] || 'УЛУЧШЕНИЯ';
        fragment.append(heading);
      }
      const li = document.createElement('li');
      li.className = 'upgrade';
      const copy = document.createElement('div');
      const label = document.createElement('span');
      label.className = 'upgrade-name';
      label.textContent = up.label || 'Улучшение';
      const level = document.createElement('span');
      level.className = 'upgrade-level';
      level.textContent = integer(up.level) + '/' + integer(up.max);
      label.append(level);
      const why = document.createElement('span');
      why.className = 'upgrade-desc';
      why.textContent = up.description || '';
      copy.append(label);
      const rank=natural(up.level), cap=Math.max(1,natural(up.max));
      if(up.currentName || up.nextName) {
        const model=document.createElement('span');
        model.className='upgrade-model';
        model.textContent=(up.currentName || '')+(up.nextName ? (up.currentName?' → ':'')+up.nextName : '');
        copy.append(model);
      }
      copy.append(why);
      if(up.giftNote) {
        const gift=document.createElement('span');
        gift.className='upgrade-gift';
        gift.textContent=up.giftNote;
        copy.append(gift);
      }
      const rail=document.createElement('span');
      rail.className='upgrade-rail';
      rail.setAttribute('aria-hidden','true');
      for(let i=0;i<Math.min(12,cap);i++) {
        const node=document.createElement('i');
        if(i<rank) node.className='set';
        else if(i===rank) node.className='next';
        rail.append(node);
      }
      copy.append(rail);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button secondary';
      button.dataset.action = 'buy';
      button.dataset.id = up.id;
      const full = number(up.level) >= number(up.max);
      const cost = natural(up.cost);
      button.textContent = full ? 'Макс.' : integer(cost) + ' ¤';
      button.disabled = full || up.canBuy === false || cost > coins;
      const shortfall=natural(up.shortfall ?? Math.max(0,cost-coins));
      if(!full && shortfall>0) button.title='Не хватает '+integer(shortfall)+' ¤';
      button.setAttribute('aria-label', full ? label.textContent + ': максимум' : 'Купить: ' + (up.label || 'улучшение') + ', ' + integer(cost) + ' монет');
      if (oldFocus === button.dataset.id && !button.disabled) replacement = button;
      li.append(copy, button);
      fragment.append(li);
    }
    els.upgrades.replaceChildren(fragment);
    if (oldFocus) queueFocus(replacement || dialog);
  }
  function textElement(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text || '';
    parent.append(node);
    return node;
  }
  function sceneIntro(scene) {
    const text = scene?.text || '';
    if (!Array.isArray(scene?.lines) || !scene.lines.length) return text;
    const transcript = scene.lines.map(line => typeof line === 'string' ? line :
      line?.speaker ? line.speaker + ': ' + line.text : line?.text || '').join('\n\n');
    return text.trim() === transcript.trim() ? '' : text;
  }
  function renderLines(parent, lines) {
    const visible = Array.isArray(lines) ? lines.filter((line) => line && (line.text || typeof line === 'string')) : [];
    parent.replaceChildren();
    for (const line of visible) {
      const row = textElement(parent, 'div', '', 'line');
      if (line.speaker) textElement(row, 'span', line.speaker, 'line-speaker');
      textElement(row, 'div', typeof line === 'string' ? line : line.text, 'line-text');
    }
    hide(parent, !visible.length);
  }
  const atlasLabel = site => site.name || site.label || 'Станция';
  const atlasPos = (site, axis) => number(site[axis], number(site.spawn?.[axis]));
  function updateAtlas(state, c) {
    const atlas = state.atlas || c.atlas || {};
    const sites = (Array.isArray(atlas.sites) ? atlas.sites : []).filter(s => typeof s?.id === 'string');
    const sectors = Array.isArray(atlas.sectors) ? atlas.sectors : [];
    const width = Math.max(1, number(atlas.width, 65536));
    const height = Math.max(1, number(atlas.height, 16384));
    const ids = new Set(sites.map(site => site.id));
    const here = Object.hasOwn(state,'physicalSiteId') ? state.physicalSiteId :
      state.currentSiteId || atlas.activeSiteId || c.currentSiteId;
    const checkpoint = ids.has(state.checkpointSiteId) ? state.checkpointSiteId : '';
    const active = ids.has(here) ? here : '';
    const found = state.visitedSiteIds ?? c.visitedSites;
    const visited = new Set((Array.isArray(found) ? found : found instanceof Set ? [...found] : []).filter(id => ids.has(id)));
    if (active) visited.add(active);
    const status = id => id === active ? 'here' : visited.has(id) ? 'visited' : 'available';
    if (!ids.has(selectedSite)) selectedSite = active || checkpoint || sites[0]?.id || '';
    const key = JSON.stringify([width, height, active, checkpoint, [...visited].sort(), sectors.map(z => [z.id,z.x,z.y,z.w,z.h]),
      sites.map(s => [s.id,s.name,s.biome,atlasPos(s,'x'),atlasPos(s,'y')])]);
    if (key !== atlasKey) {
      atlasKey = key;
      const oldSite = document.activeElement?.dataset?.atlasSite;
      atlasButtons = [];
      const zones = document.createDocumentFragment(), pins = document.createDocumentFragment(), list = document.createDocumentFragment();
      for (const [i,z] of sectors.entries()) {
        const node = textElement(zones,'span','','atlas-zone');
        const x = CLAMP(number(z.x, i * width / sectors.length) / width, 0, 1);
        const y = CLAMP(number(z.y) / height, 0, 1);
        const w = CLAMP(number(z.w, width / sectors.length) / width, 0, 1 - x);
        const h = CLAMP(number(z.h, height) / height, .09, 1);
        for (const [name, value] of Object.entries({left:2+x*96,top:10+y*77,width:w*96,height:h*77}))
          node.style.setProperty('--zone-'+name, value+'%');
        node.style.setProperty('--atlas-color', PLANET_COLOR[z.biome] || '#83677e');
      }
      for (const [i,site] of sites.entries()) {
        const st = status(site.id), name = atlasLabel(site);
        const label = st === 'here' ? 'Здесь' : st === 'visited' ? 'Посещён' : 'Не посещён';
        const row = textElement(textElement(list,'li'),'button','','atlas-row');
        const pin = textElement(pins,'button','','atlas-pin');
        for (const item of [row,pin]) {
          item.type = 'button';
          item.dataset.atlasSite = site.id;
          item.dataset.state = st;
          if (site.id === checkpoint) item.dataset.checkpoint = 'true';
          atlasButtons.push(item);
        }
        row.style.setProperty('--atlas-color', PLANET_COLOR[site.biome] || '#a38cab');
        textElement(row,'i').setAttribute('aria-hidden','true');
        textElement(row,'span',name);
        textElement(row,'small',label);
        pin.tabIndex = -1;
        pin.title = name + ': ' + label;
        pin.setAttribute('aria-label', pin.title);
        pin.style.setProperty('--pin-x', (5+CLAMP(atlasPos(site,'x')/width,0,1)*90)+'%');
        pin.style.setProperty('--pin-y', (18+CLAMP(atlasPos(site,'y')/height,0,1)*64+i%2*8)+'%');
      }
      els['atlas-zones'].replaceChildren(zones);
      els['atlas-pins'].replaceChildren(pins);
      els['atlas-list'].replaceChildren(list);
      if (oldSite) queueFocus(atlasButtons.find(item => item.dataset.atlasSite === oldSite && item.tabIndex !== -1) || dialog);
      setText(els['atlas-size'], integer(width) + ' × ' + integer(height));
      setText(els['atlas-edge'], integer(width) + ' м →');
      setText(els['atlas-count'], 'Посещено: ' + visited.size + ' из ' + sites.length);
    }
    for (const item of atlasButtons) setAttr(item,'aria-pressed',item.dataset.atlasSite === selectedSite);
    const site = sites.find(item => item.id === selectedSite), button = els['travel-button'];
    const st = site ? status(site.id) : 'empty';
    const waiting = state.canTravel !== true;
    const labels = {here:'ТЕКУЩИЙ РАЙОН',visited:'ПОСЕЩЁН',available:'ЕЩЁ НЕ ПОСЕЩЁН',empty:'НЕТ КООРДИНАТ'};
    const isCheckpoint = Boolean(site && site.id === checkpoint);
    setText(els['site-state'], labels[st] + (isCheckpoint ? ' · МАЯК' : ''));
    setText(els['site-title'],site ? atlasLabel(site) : '');
    setText(els['site-position'],site ? 'X ' + integer(atlasPos(site,'x')) + ' м · Y ' + integer(atlasPos(site,'y')) + ' м' : '');
    setText(els['site-detail'],!site ? 'Карта загрузится вместе с миром.' :
      st !== 'here' && waiting ? (state.paused && state.nearShop ?
        'Сними паузу и снова открой атлас, чтобы перейти.' : state.travelReason || 'Подойди к подъёмнику на поверхности.') :
      isCheckpoint ? 'Маяк возвращает к этому подъёмнику.' :
      site.description || PLANET_CAPTION[site.biome] || '');
    setText(button, st === 'here' ? 'Ты здесь' : waiting ? 'Нужен подъёмник' : 'Перейти');
    disabled(button,!site || st === 'here' || waiting);
    if (site) button.dataset.id = site.id;
    else button.removeAttribute('data-id');
  }
  let journalReadout=byId('journal-mobile-stats');
  if(!journalReadout && els['journal-summary']) {
    journalReadout=document.createElement('p');
    journalReadout.id='journal-mobile-stats';
    journalReadout.hidden=true;
    els['journal-summary'].after(journalReadout);
  }
  function updateJournal(c) {
    const journalWallet=integer(c.coins)+' ¤';
    const journalFund=Number.isFinite(c.escrow) ? ' · Фонд выкупа: '+integer(c.escrow)+' / '+integer(c.companyPrice ?? c.goal)+' ¤' : '';
    const pulseLevel=c.upgrades?.find((item)=>item.id==='pulse')?.level;
    const left=Math.max(0,number(current.pulseRemaining));
    const journalPulse=pulseLevel===0?' · Импульс не установлен':left>.1?' · Импульс: '+Math.ceil(left)+' с':' · Импульс готов';
    hide(journalReadout,!touch);
    setText(journalReadout,'Кошелёк: '+journalWallet+journalFund+journalPulse);
    const log = c.storyLog || {};
    const tasks = Array.isArray(log.objectives) ? log.objectives : [];
    const archive = Array.isArray(log.archive) ? log.archive.filter(a => a && a.unlocked !== false) : [];
    const chapter = log.chapter?.title || log.chapter || c.chapter || 'Журнал смены';
    const description = log.summary || c.objective || 'Здесь появятся задания и улики.';
    const summary = log.restoreArchive ? 'Компания уже выкуплена в прежней версии. Повторно платить не нужно. ' + description : description;
    const total = natural(log.totalChapters);
    const index = total ? Math.max(1, Math.min(total, natural(log.chapterIndex))) : 0;
    const key = JSON.stringify([chapter,summary,index,total,tasks,archive]);
    if (key === journalKey) return;
    journalKey = key;
    setText(els['journal-count'], total ? 'ГЛАВА ' + index + ' / ' + total : 'АРХИВ РАССЛЕДОВАНИЯ');
    setText(els['journal-chapter'],chapter);
    setText(els['journal-summary'],summary);
    setText(els['journal-progress'],tasks.length ? tasks.filter(task=>task.done||task.completed).length + ' / ' + tasks.length : '');
    const list = document.createDocumentFragment();
    for (const task of tasks) {
      const done = task.done || task.completed;
      const running = task.active || log.activeObjective?.id === task.id || log.activeObjective === task.id;
      const item = textElement(list,'li');
      item.dataset.status = done ? 'done' : running ? 'active' : 'waiting';
      textElement(item,'span',done?'✓':running?'◆':'◇').setAttribute('aria-label',done?'Выполнено':running?'Текущая':'Ожидает');
      const label = textElement(item,'div');
      textElement(label,'strong',task.label || 'Задача');
      if (!done && task.hint) textElement(label,'small',task.hint);
      if (number(task.target) > 1) textElement(item,'span',integer(task.current ?? task.progress)+' / '+integer(task.target),'tally');
    }
    if (!tasks.length) {
      const item = textElement(list,'li');
      textElement(item,'span','·');
      textElement(item,'span',c.ended ? 'Расследование завершено.' : 'Новая задача появится здесь.');
    }
    els['journal-objectives'].replaceChildren(list);
    const keep = new Set(Array.from(els['journal-archive'].querySelectorAll('details[open]'), node=>node.dataset.scene));
    const records = document.createDocumentFragment();
    for (const record of archive) {
      const row = textElement(records,'details');
      row.dataset.scene = record.id || record.title || '';
      row.open = keep.has(row.dataset.scene);
      textElement(row,'summary',record.title || 'Запись');
      if (sceneIntro(record)) textElement(row,'p',sceneIntro(record));
      renderLines(textElement(row,'div','','scene-lines'),record.lines);
    }
    if (!archive.length) textElement(records,'p','Здесь можно будет перечитать найденные записи.','archive-empty');
    setText(els['journal-archive-count'],archive.length || '');
    els['journal-archive'].replaceChildren(records);
  }
  function updateScene(scene) {
    const hash = JSON.stringify([scene.id,scene.text,scene.lines]);
    if (sceneKey === hash) return;
    sceneKey = hash;
    const intro = sceneIntro(scene);
    setText(els['flashback-text'],intro);
    hide(els['flashback-text'],!intro);
    renderLines(els['flashback-lines'],scene.lines);
  }

  function updateShop(state, c, bag, cap, coins, goal, endless) {
    const inventory = Array.isArray(c.inventory) ? c.inventory : [];
    const upgrades = Array.isArray(c.upgrades) ? c.upgrades : [];
    const own = Boolean(c.ended);
    const useEscrow = Number.isFinite(c.escrow);
    const funds = useEscrow ? natural(c.escrow) : coins;
    const reason = c.companyNote || c.storyLog?.buyBlockedReason || c.buyBlockedReason || '';
    const canBuyCompany = !own && bag === 0 && (state.canBuyCompany ?? c.canBuyCompany ?? (funds >= goal && goal > 0));
    const canNextMine = (state.canNextMine ?? c.canNextMine ?? (bag === 0)) && bag === 0;
    const legacyStarter = Boolean(own && !endless && c.storyLog?.restoreArchive);
    const legacyReady = legacyStarter && c.canStartEndless === true && bag === 0;
    const assay=c.endlessAssay;
    const sealed = Array.isArray(c.sealedSamples) && c.sealedSamples.some(sample => natural(sample?.count) > 0);
    const key = JSON.stringify([bag, cap, coins, goal, funds, reason, own, endless, canBuyCompany, canNextMine, legacyStarter, legacyReady, c.mineNumber, c.mineDescription, inventory, upgrades, assay, sealed]);
    if (marketKey === key) return;
    marketKey = key;
    setText(els['market-bag'], integer(bag) + ' / ' + integer(cap));
    setText(els['market-coins'], integer(coins) + ' ¤');
    hide(els['sealed-samples-note'], !sealed);
    hide(els['market-assay'],!assay || !endless);
    if(assay) {
      const bonus=natural(assay.estimatedBonus);
      setText(els['assay-label'],assay.earned ? 'Премия за партию получена' : bonus>0&&assay.available ?
        'Премия за партию: +' + integer(bonus) + ' ¤' : 'Премия за смешанную партию');
      setText(els['assay-info'],assay.description || 'Собери партию из нескольких видов руды.');
    }
    buildInventory(inventory);
    buildUpgrades(upgrades, coins);
    const sale = inventory.reduce((value, entry) => value + natural(entry.count) * natural(entry.price), 0);
    setText(els['sell-value'], sale > 0 ? '+' + integer(sale) + ' ¤' : '');
    disabled(els['sell-button'], sale <= 0);
    hide(els['company-row'], own || goal <= 0);
    disabled(els['company-button'], !canBuyCompany);
    setText(els['company-price'], integer(goal) + ' ¤');
    setText(els['company-note'], bag > 0 ? 'Сначала продай руду из рюкзака.' : reason ||
      (funds < goal ? 'До выкупа не хватает ' + integer(goal - funds) + ' ¤.' : 'Фонд собран. После выкупа компания перейдёт под твой контроль.'));
    setText(els['company-progress'], useEscrow ? 'Фонд выкупа: ' + integer(funds) + ' / ' + integer(goal) + ' ¤' : '');
    const nextLabel = legacyStarter ? 'Бесконечные шахты' : endless ? 'Шахта ' + integer(endless + 1) : 'Новая шахта';
    hide(els['new-mine-row'], Boolean(c.storyLog) && !endless && !legacyStarter);
    setText(els['new-mine-title'], nextLabel);
    setText(els['new-mine-note'], bag > 0 ? 'Продай руду из рюкзака перед новым спуском.' :
      legacyStarter ? 'Компания уже выкуплена. Снаряжение и улики сохранятся.' :
        'Карта изменится. Монеты и снаряжение останутся.');
    els['new-mine-button'].dataset.action = legacyStarter ? 'start-endless' : 'next-mine';
    disabled(els['new-mine-button'], legacyStarter ? !legacyReady : !canNextMine);
  }

  function update(state) {
    current = state || { screen: 'title' };
    contextualClick=false;
    const game = current.screen === 'game';
    const c = current.campaign || {};
    const bag = natural(c.bagUsed);
    const cap = natural(c.bagCapacity);
    const coins = natural(c.coins);
    const goal = natural(c.companyPrice ?? c.goal);
    const funds = Number.isFinite(c.escrow) ? natural(c.escrow) : coins;
    const endless = natural(c.endlessLevel);
    if (shell.dataset.screen !== (game ? 'game' : 'title')) shell.dataset.screen = game ? 'game' : 'title';
    shell.classList.toggle('touch-ui', touch);
    syncNativeButton();
    hide(els['title-screen'], game);
    hide(els.hud, !game);
    hide(els['pause-button'], !game);
    hide(els['atlas-button'], !game);
    hide(els['journal-button'], !game);
    hide(els['touch-pad'], !game || !touch);
    hide(els['keyboard-strip'], !game || touch);
    hide(els['screen-mark'], !game);
    setText(els['start-label'], current.hasSave ? 'Продолжить' : 'Спуститься');
    const showReset = Boolean(current.canReset ?? current.hasSave);
    hide(els['reset-button'], !showReset);
    hide(els['title-reset'], !showReset);
    if (!game && wasGame) clearInput();
    if (game && !wasGame && !viewFor(current)) queueFocus(canvas);
    wasGame = game;
    const muted = Boolean(current.muted);
    if (muted !== wasMuted) {
      shell.dataset.muted = String(muted);
      audio.setMuted(muted);
      for (const button of muteButtons) setAttr(button, 'aria-pressed', muted);
      const muteLabel = muted ? 'Включить звук' : 'Выключить звук';
      if (muteButtons[0]) {
        setAttr(muteButtons[0], 'aria-label', muteLabel);
        setAttr(muteButtons[0], 'title', muteLabel);
      }
      setText(els['pause-sound'], muted ? 'Звук выключен' : 'Звук включён');
      wasMuted = muted;
    }

    if (game) {
      const maxHp = Math.max(1, natural(current.player?.maxHp ?? 100));
      const hp = natural(current.player?.hp ?? maxHp);
      const remaining = Math.max(0, number(current.pulseRemaining));
      const duration = Math.max(.1, number(current.pulseDuration, 1));
      const recall = Math.max(0, number(current.recallRemaining));
      const pulseLocked = c.upgrades?.find((entry) => entry.id === 'pulse')?.level === 0;
      setText(els['hud-hp'], integer(hp) + ' / ' + integer(maxHp));
      markProgress(els['hp-meter'], hp / maxHp);
      els['hp-meter'].parentElement.classList.toggle('danger', hp / maxHp <= .25);
      setText(els['hud-bag'], integer(bag) + ' / ' + integer(cap));
      markProgress(els['bag-meter'], cap > 0 ? bag / cap : 0);
      els['bag-meter'].parentElement.classList.toggle('full', cap > 0 && bag >= cap);
      setText(els['hud-depth'], integer(current.depth) + ' м');
      setText(els['hud-coins'], integer(coins));
      setText(els['hud-pulse'], pulseLocked ? 'Нет модуля' : (remaining > .1 ? Math.ceil(remaining) + ' с' : 'Готов'));
      markProgress(els['pulse-meter'], pulseLocked ? 0 : 1 - remaining / duration);
      setText(els['hud-goal-label'], endless ? 'Спуск' : Number.isFinite(c.escrow) ? 'Фонд' : 'Выкуп');
      setText(els['hud-goal'], endless ? '№ ' + integer(endless) : (c.ended ? 'Готово' : integer(funds) + ' / ' + integer(goal)));
      markProgress(els['goal-meter'], c.ended ? 1 : (goal > 0 ? funds / goal : 0));
      const hasPhysicalSite = Object.hasOwn(current,'physicalSiteId');
      const actualId = hasPhysicalSite ? current.physicalSiteId : current.currentSiteId;
      const here = current.atlas?.sites?.find(item => item.id === actualId) || (!hasPhysicalSite ? current.currentSite : null);
      setText(els['shaft-label'], here ? atlasLabel(here).toUpperCase() : hasPhysicalSite && !actualId ? 'МЕЖДУ РАЙОНАМИ' :
        'ШТРЕК ' + String(Math.max(1, natural(c.mineNumber || endless || 1))).padStart(2, '0'));
      setText(els['recall-label'], recall > .1 ? 'маяк · ' + Math.ceil(recall) + ' с' : 'маяк');
      const recallButton=buttonsByControl.get('recall');
      const pulseButton=buttonsByControl.get('pulse');
      const pulseLeft=remaining > .1 ? Math.ceil(remaining) : 0;
      const recallLeft=recall > .1 ? Math.ceil(recall) : 0;
      const pulseCaption=pulseLocked?'Импульс':pulseLeft?pulseLeft+' с':'Импульс';
      const pulseState=pulseLocked?'locked':pulseLeft?'charging':'ready';
      const recallState=recallLeft?'charging':'ready';
      setText(els['touch-recall-label'] || recallButton?.querySelector('small'),recallLeft?recallLeft+' с':'Маяк');
      setText(els['touch-pulse-label'] || pulseButton?.querySelector('small'),pulseCaption);
      setAttr(pulseButton,'data-status',pulseState);
      setAttr(recallButton,'data-status',recallState);
      setAttr(pulseButton,'aria-label',pulseLocked?'Импульс: модуль не установлен':pulseLeft?'Импульс, готов через '+pulseLeft+' с':'Импульс');
      setAttr(recallButton,'aria-label',recallLeft?'Возврат через '+recallLeft+' с':'Маяк: вернуться к последнему подъёмнику');
      hints ||= els['touch-hint'] || els['touch-pad'].querySelector('[data-touch-hint]');
      if(hints) hide(hints,!touch);
      const log = c.storyLog, objective = log?.activeObjective;
      const goalDescription = (typeof c.objective === 'string' && c.objective) ||
        objective?.hint || objective?.label || log?.summary || '';
      const total = natural(log?.totalChapters);
      setText(els['objective-stamp'], total && !c.ended ? 'ГЛ. ' + Math.max(1, Math.min(total,natural(log?.chapterIndex))) : 'ЗАДАЧА');
      hide(els['objective-line'], !goalDescription);
      setText(els['objective-text'], goalDescription);
    } else {
      hide(els['objective-line'], true);
    }

    let toast = current.toast;
    if (toast && typeof toast === 'object') toast = toast.text || toast.message;
    hide(els.toast, !game || !toast);
    setText(els.toast, typeof toast === 'string' ? toast : '');
    const storageNotice = typeof current.notice === 'string' ? current.notice : '';
    const nativeNotice = !touch && performance.now() < nativeNoticeUntil ? nativeNoticeText : '';
    const notice = storageNotice || nativeNotice;
    hide(els.notice, !game || !notice);
    setAttr(els.notice, 'aria-live', 'polite');
    setText(els.notice, notice);

    const view = viewFor(current);
    if (view === 'shop') updateShop(current, c, bag, cap, coins, goal, endless);
    if (view === 'atlas') updateAtlas(current, c);
    if (view === 'journal') updateJournal(c);
    if (view === 'flashback') updateScene(c.flashback);
    if (view === 'finale') {
      setText(els['finale-earned'], integer(c.totalEarned) + ' ¤');
      disabled(dialog.querySelector('[data-action="start-endless"]'), c.canStartEndless === false);
    }
    setMode(view);
    setAttr(els['story-arrows-toggle'], 'aria-checked', current.storyArrows === true);
    setText(els['story-arrows-value'], current.storyArrows === true ? 'Вкл.' : 'Выкл.');
    if (!game || view || current.storyArrows !== true || !gameLive()) {
      hide(els['story-nav'],true);
      hide(els['story-nav-arrow'],true);
    }
    if (view === 'flashback') setText(els['dialog-title'], c.flashback.title || SCENE_LABELS.flashback[1]);
    const ex = current.extraction;
    const activeCut = Boolean(game && !view && ex && ex.state !== 'idle' && (ex.active ?? current.player?.drilling));
    hide(els['extract-status'], !activeCut);
    if (activeCut) {
      const material = ex.label || ({9:'медь',10:'серебро',11:'жар-руда',12:'реликт',
        copper:'медь',silver:'серебро',ember:'жар-руда',relic:'реликт'})[ex.material];
      const mode = ex.mode === 'clear' ? 'clear' : 'extract';
      const state = ex.state;
      const labels = {full:'Рюкзак полон',hard:'Нужен более мощный бур',clearing:'Расчистка породы без сбора руды',
        sampling:material ? 'Отбор пробы: ' + material : 'Поиск жилы',
        cutting:material ? 'Добыча: ' + material : 'Бурение породы'};
      if(els['extract-status'].dataset.mode!==mode) els['extract-status'].dataset.mode=mode;
      if(els['extract-status'].dataset.status!==state) els['extract-status'].dataset.status=state;
      setText(els['extract-mode'], mode === 'clear' ? 'ПРОБОЙ' : 'ДОБЫЧА');
      setText(els['extract-label'], labels[state] || 'Бурение');
      markProgress(els['extract-meter'], ex.progress);
    }
    const prompt = 'interactionPrompt' in current ? current.interactionPrompt :
      current.nearStoryInteraction ? {kind:'story',label:c.storyInteraction?.label || 'Осмотреть'} :
      current.nearShop ? {kind:'shop',label:'Мастерская'} : null;
    hide(els['shop-prompt'], !game || !prompt || Boolean(view));
    if (prompt) {
      const kind = prompt.kind === 'story' ? 'story' : 'shop';
      if (els['shop-prompt'].dataset.kind !== kind) els['shop-prompt'].dataset.kind = kind;
      setText(els['interaction-label'], prompt.label || (kind === 'story' ? 'Осмотреть' : 'Мастерская'));
    }
  }

  function setNavPosition(node, name, value) {
    if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
  }

  function updateStoryNavigation(ctx, state, camera) {
    const layer = els['story-nav'], arrow = els['story-nav-arrow'], status = els['story-nav-status'];
    const detail = els['story-nav-detail'];
    const enabled = state?.storyArrows === true && state.screen === 'game' && !viewFor(state) && gameLive();
    if (!enabled) {
      hide(layer,true);
      hide(arrow,true);
      return;
    }
    hide(layer,false);
    const route = Object.hasOwn(state,'nav') ? state.nav : state.storyNav;
    const p = route?.point || route;
    const mode = route?.mode || (route?.kind === 'travel' ? 'travel' : route?.kind === 'quest' ? 'on-site' : 'unknown');
    const worldW = number(state.atlas?.width, 65536), worldH = number(state.atlas?.height, 16384);
    const known = (mode === 'travel' || mode === 'on-site') && Number.isFinite(p?.x) && Number.isFinite(p?.y) &&
      p.x >= 0 && p.y >= 0 && p.x < worldW && p.y < worldH &&
      Number.isFinite(camera?.x) && Number.isFinite(camera?.y) &&
      Number.isFinite(state.player?.x) && Number.isFinite(state.player?.y);
    if (!known) {
      setAttr(status,'data-state','unknown');
      setText(detail,'Нет точной цели');
      setAttr(arrow,'data-mode','unknown');
      hide(arrow,true);
      return;
    }

    const w = Math.max(1,ctx.canvas.width), h = Math.max(1,ctx.canvas.height);
    const sx = state.player.x + number(state.player.w,8)*.5;
    const sy = state.player.y + number(state.player.h,12)*.5;
    const dx = p.x - sx, dy = p.y - sy;
    const x = (p.x-camera.x)/w, y = (p.y-camera.y)/h;
    const playerX = (sx-camera.x)/w, playerY = (sy-camera.y)/h;
    const textSource = mode === 'travel' ? 'К подъёмнику' : p.label || route.label || 'К текущей цели';
    const fullLabel = typeof textSource === 'string' ? textSource.trim().slice(0,80) || 'К текущей цели' : 'К текущей цели';
    const short = mode === 'travel' ? 'К подъёмнику' : p.shortLabel ?? route.shortLabel;
    const label = typeof short === 'string' ? short.trim().slice(0,42) || fullLabel : fullLabel;
    const objective = state.campaign?.activeObjective || state.campaign?.storyLog?.activeObjective;
    const nextId = mode === 'travel' && route.destinationZone === objective?.zone ? route.destinationZone : null;
    const nextSite = nextId && Array.isArray(state.atlas?.sites) ? state.atlas.sites.find(site => site.id === nextId) : null;
    const nextLabel = nextSite && atlasLabel(nextSite);
    const nearby = Math.hypot(dx,dy) < 14;
    const transfer = nextLabel && nextId !== (route.zone ?? p.siteId);
    const travelReady = transfer && state.canTravel === true;
    const atlasPath = transfer ? (touch ? 'Атлас' : 'Атлас (M)') + ' → ' + nextLabel + ' → Перейти' : '';
    // Keep the pre-existing local interaction diamond. Avoid a second symbol on that exact fixture.
    const wanted = state.campaign?.interactionIds;
    const here = frameWorld?.activeSite?.storySites;
    const duplicates = mode === 'on-site' && x > .02 && x < .98 && y > .02 && y < .98 &&
      Array.isArray(wanted) && Array.isArray(here) && here.some((q) => wanted.includes(q.id) &&
        Math.abs(q.x-p.x) <= 4 && Math.abs(q.y-p.y) <= 4);

    setAttr(status,'data-state',mode);
    setAttr(arrow,'data-mode',mode);
    const detailText = transfer ? (travelReady ? '' : 'У подъёмника: ') + atlasPath :
      nextLabel ? 'Вернись к подъёмнику района «' + nextLabel + '».' :
      nearby ? 'Цель рядом' : duplicates ? 'Цель отмечена на поле' : '';
    setText(detail, detailText);
    if (nearby || duplicates || travelReady) {
      hide(arrow,true);
      return;
    }

    // A guide may enter the terrain view, but not the edges occupied by touch tools or desktop chrome.
    const vw = window.visualViewport?.width || window.innerWidth;
    const vh = window.visualViewport?.height || window.innerHeight;
    const horizontal = vw > vh;
    const chipHalf = Math.min(touch ? 146 : 185, vw * (touch ? .43 : .46)) / 2;
    const safeEdge = touch ? horizontal ? 42 : 12 : 8;
    const baseline = touch ? horizontal ? .15 : .24 : vw < 620 ? .22 : .12;
    const margin = CLAMP(Math.max(baseline, (chipHalf + safeEdge) / vw), .08, .42);
    const top = touch ? horizontal ? .28 : .27 : vw < 1240 || vh < 480 ? .24 : .19;
    let bottom = touch ? horizontal ? .59 : .64 : vw < 1240 ? .57 : .75;
    if (touch && horizontal && state.extraction?.active) bottom = Math.min(bottom,.51);
    if (!touch && vw <= 620 && vh <= 480) bottom = Math.min(bottom,(vh-152)/vh);
    if (bottom - top < .08) {
      if (!detailText) setText(detail,label);
      hide(arrow,true);
      return;
    }
    const ox = CLAMP(playerX,margin,1-margin);
    const oy = CLAMP(playerY,top,bottom);
    const inside = x > margin && x < 1-margin && y > top && y < bottom;
    let ax, ay;
    if (inside) {
      // Place the label beside the on-screen object, not on the object itself.
      const factor = 9 / Math.max(1,Math.hypot(dx,dy));
      ax = CLAMP(x-dx/w*factor,margin,1-margin);
      ay = CLAMP(y-dy/h*factor,top,bottom);
    } else {
      const vx = dx/w, vy = dy/h;
      const tx = vx > 0 ? (1-margin-ox)/vx : vx < 0 ? (margin-ox)/vx : Infinity;
      const ty = vy > 0 ? (bottom-oy)/vy : vy < 0 ? (top-oy)/vy : Infinity;
      const t = Math.max(0,Math.min(tx,ty,1));
      ax = CLAMP(ox+vx*t,margin,1-margin);
      ay = CLAMP(oy+vy*t,top,bottom);
    }

    // Avoid the miner if the safe edge coincides with the player's position.
    if (Math.hypot((ax-playerX)*w,(ay-playerY)*h) < 22) {
      const before = ay;
      ay = CLAMP(ay-(dy >= 0 ? 1 : -1)*24/h,top,bottom);
      if (Math.abs(before-ay)*h < 9) {
        ax = CLAMP(ax+(dx >= 0 ? -1 : 1)*26/w,margin,1-margin);
      }
    }
    const angle = Math.round(Math.atan2(dy,dx)*180/Math.PI);
    setNavPosition(arrow,'--nav-x',(ax*100).toFixed(1)+'%');
    setNavPosition(arrow,'--nav-y',(ay*100).toFixed(1)+'%');
    setNavPosition(arrow,'--nav-angle',angle+'deg');
    setAttr(arrow,'data-presentation',inside ? 'marker' : 'edge');
    setText(els['story-nav-label'],label);
    setAttr(arrow,'title',fullLabel);
    hide(arrow,false);
  }

  const drawOverlay = (ctx, state, camera) => {
    updateStoryNavigation(ctx,state,camera);
    if (!gameLive()) return;
    const wanted = state?.campaign?.interactionIds;
    const points = frameWorld?.activeSite?.storySites;
    if (camera && Array.isArray(wanted) && Array.isArray(points) && wanted.length) {
      ctx.save();
      ctx.fillStyle = '#f4c780';
      for (const p of points) {
        if (!wanted.includes(p.id)) continue;
        const x = Math.round(p.x - camera.x), y = Math.round(p.y - camera.y) - 7;
        if (x < 2 || y < 2 || x >= ctx.canvas.width-2 || y >= ctx.canvas.height-2) continue;
        ctx.fillRect(x,y-2,1,5);
        ctx.fillRect(x-1,y-1,3,3);
        ctx.fillRect(x-2,y,5,1);
      }
      ctx.restore();
    }
    const ex = state?.extraction;
    if (camera && ex && ex.state !== 'idle' && ex.active && Number.isFinite(ex.targetX) && Number.isFinite(ex.targetY)) {
      const x=Math.round(ex.targetX-camera.x), y=Math.round(ex.targetY-camera.y);
      if (x>=4 && y>=4 && x<ctx.canvas.width-4 && y<ctx.canvas.height-4) {
        ctx.fillStyle = ex.state === 'hard' || ex.state === 'full' ? '#ffad8b' : ex.mode === 'clear' ? '#f8c890' : '#aeead1';
        ctx.fillRect(x-3,y-3,2,1);ctx.fillRect(x-3,y+3,2,1);
        ctx.fillRect(x+2,y-3,2,1);ctx.fillRect(x+2,y+3,2,1);
        if(ex.progress>0) ctx.fillRect(x-4,y+5,Math.max(1,Math.floor(9*CLAMP(ex.progress,0,1))),1);
      }
    }
    const aim = Number.isFinite(state?.aimScreenX) && Number.isFinite(state?.aimScreenY) ?
      {x:state.aimScreenX,y:state.aimScreenY} : lastAim;
    if (!aim) return;
    const x = Math.round(aim.x);
    const y = Math.round(aim.y);
    const active = Boolean(pointerDrag || touchSample?.aimActive || pressed('drill') || pressed('clear'));
    const w = active ? 4 : 3;
    ctx.save();
    ctx.fillStyle = active ? '#ffd290eb' : '#f2dbc7ad';
    ctx.fillRect(x - w, y, 2, 1);
    ctx.fillRect(x + w - 1, y, 2, 1);
    ctx.fillRect(x, y - w, 1, 2);
    ctx.fillRect(x, y + w - 1, 1, 2);
    ctx.restore();
  };
  return {
    canvas,
    readInput,
    clearInput,
    isLocalModalOpen: () => Boolean(localMode),
    prefersReducedMotion: () => reduce.matches,
    drawBackdrop: (ctx, camera, world, frame, state) => {
      frameWorld = world;
      frameExtraction = state?.extraction || null;
      frameBiome = biomeName(world,camera,ctx.canvas.width);
      renderBackdrop(ctx,camera,world,frame,state,reduce.matches);
    },
    drawSprite: (ctx, entity, x, y, tick) => renderSprite(ctx,entity,x,y,tick,reduce.matches,
      frameBiome === 'coal' && entity.kind !== 'player' ? entity.biome || frameBiome : frameBiome,frameExtraction),
    drawOverlay,
    update,
    sound: audio.play
  };
}

return { createUI };
})();
modules["investigation-ui"] = (() => {
const { beginInvestigation, rotateMask, inspectInvestigation, hintInvestigation } = modules["investigation"];

// The puzzles are local notes, not world state. Closing the panel retains the working copy.
const svgNS = 'http://www.w3.org/2000/svg';
const LINKS = [
  [1, 'вверх', 'M16 16V0'],
  [2, 'вправо', 'M16 16H32'],
  [4, 'вниз', 'M16 16V32'],
  [8, 'влево', 'M16 16H0']
];

function installInvestigationStyle() {
  if (document.getElementById('investigation-style')) return;
  const css = document.createElement('style');
  css.id = 'investigation-style';
  css.textContent = [
    '#investigation-layer{--ix-bg:#241c26;--ix-card:#1b1721;--ix-line:#635062;--ix-ink:#f8eadc;--ix-soft:#d0bfc7;--ix-gold:#ffbc76;--ix-mint:#a8ebd3;position:fixed;inset:0;z-index:30;display:grid;place-items:center;padding:max(9px,env(safe-area-inset-top)) max(9px,env(safe-area-inset-right)) max(9px,env(safe-area-inset-bottom)) max(9px,env(safe-area-inset-left));background:#100c15e8;color:var(--ix-ink);font-family:system-ui,sans-serif}',
    '#investigation-layer[hidden],#investigation-layer [hidden]{display:none!important}',
    '#investigation-layer button{font:inherit;color:inherit;line-height:1.1;border:1px solid var(--ix-line);background:#352937;cursor:pointer;touch-action:manipulation}',
    '#investigation-layer button:focus-visible,#investigation-layer summary:focus-visible{outline:2px solid var(--ix-mint);outline-offset:2px}',
    '#investigation-layer button:disabled{opacity:.55;cursor:not-allowed}',
    '#investigation-layer button:not(:disabled):hover{border-color:var(--ix-gold)}',
    '#investigation-layer .ix-shell{width:min(650px,100%);max-height:calc(100vh - 18px);max-height:calc(100svh - 18px);overflow:auto;overscroll-behavior:contain;background:var(--ix-bg);border:1px solid var(--ix-line);border-top:3px solid var(--ix-gold);box-shadow:0 22px 60px #06040ab0;outline:none;scrollbar-color:#886d87 var(--ix-bg)}',
    '#investigation-layer .ix-head{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:start;gap:9px;padding:13px 16px 10px;background:var(--ix-bg);border-bottom:1px solid var(--ix-line)}',
    '#investigation-layer .ix-kicker{margin:0;color:var(--ix-gold);font:750 10px/1.25 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase}',
    '#investigation-layer h2{margin:4px 0 0;font-size:clamp(20px,5vw,30px);line-height:1.12;letter-spacing:-.025em}',
    '#investigation-layer .ix-close{width:42px;height:42px;min-width:42px;padding:0;font-size:23px}',
    '#investigation-layer .ix-body{padding:12px 16px 10px}',
    '#investigation-layer .ix-body>p{margin:0 0 9px;color:var(--ix-soft);font-size:13px;line-height:1.45}',
    '#investigation-layer .ix-instructions{color:var(--ix-mint)!important;font-size:12px!important}',
    '#investigation-layer .ix-board{display:grid;grid-template-columns:repeat(var(--ix-columns,4),minmax(32px,1fr));gap:4px;width:min(100%,365px);margin-inline:auto;padding:3px;overflow-x:auto;overscroll-behavior-x:contain}',
    '#investigation-layer .ix-tile{display:grid;place-items:center;position:relative;min-width:32px;min-height:32px;aspect-ratio:1;padding:0;color:#846c90;background:#201927;border-color:#4c3b54}',
    '#investigation-layer .ix-tile[data-energized="true"]{color:#81dfbb;border-color:#548779;background:#202e30}',
    '#investigation-layer .ix-tile[data-source="true"]{color:#ffd097;border-color:#d5a06d;background:#42312f;opacity:1;cursor:default}',
    '#investigation-layer .ix-tile svg{width:100%;height:100%;max-width:80px;max-height:80px;overflow:hidden}',
    '#investigation-layer .ix-key{display:flex;justify-content:center;flex-wrap:wrap;gap:4px 12px;margin:6px 0;color:var(--ix-soft);font-size:10px}',
    '#investigation-layer .ix-key b{color:var(--ix-gold)}',
    '#investigation-layer .ix-key span:last-child b{color:var(--ix-mint)}',
    '#investigation-layer .ix-clues{border:1px solid var(--ix-line);background:var(--ix-card);margin:0 0 9px}',
    '#investigation-layer .ix-clues summary{cursor:pointer;padding:8px 9px;font-size:12px;font-weight:750;color:var(--ix-mint)}',
    '#investigation-layer .ix-clues ol{margin:0;padding:0 9px 8px 26px;color:var(--ix-soft);font-size:12px;line-height:1.35}',
    '#investigation-layer .ix-clues li+li{margin-top:5px}',
    '#investigation-layer .ix-dossier{margin:0;padding:0;list-style:none;display:grid;gap:4px}',
    '#investigation-layer .ix-paper{display:grid;grid-template-columns:25px minmax(0,1fr) auto;align-items:center;gap:6px;padding:4px 6px;background:#2e2330;border:1px solid #544154;min-height:42px}',
    '#investigation-layer .ix-paper-index{color:var(--ix-gold);font:750 11px/1.3 ui-monospace,monospace}',
    '#investigation-layer .ix-paper-label{font-size:12px;line-height:1.25;overflow-wrap:anywhere}',
    '#investigation-layer .ix-paper-controls{display:flex;gap:3px}',
    '#investigation-layer .ix-paper-controls button{width:33px;height:34px;padding:0;font-size:16px}',
    '#investigation-layer .ix-foot{padding:8px 16px 13px;border-top:1px solid var(--ix-line);background:#201923}',
    '#investigation-layer .ix-status{margin:0 0 8px;color:var(--ix-soft);font:700 11px/1.38 ui-monospace,monospace}',
    '#investigation-layer .ix-actions{display:flex;flex-wrap:wrap;gap:5px}',
    '#investigation-layer .ix-actions button{padding:7px 10px;min-height:38px;font-size:12px;font-weight:750}',
    '#investigation-layer .ix-actions .ix-primary{background:var(--ix-gold);color:#281b23;border-color:#e9a56f;box-shadow:inset 0 -3px #b67251}',
    '@media(max-width:430px){#investigation-layer .ix-head,#investigation-layer .ix-body,#investigation-layer .ix-foot{padding-inline:9px}#investigation-layer .ix-board{gap:3px}#investigation-layer .ix-paper{grid-template-columns:19px minmax(0,1fr) auto;gap:4px;padding-inline:4px}}',
    '@media(prefers-reduced-motion:reduce){#investigation-layer,#investigation-layer *{scroll-behavior:auto}}'
  ].join('');
  document.head.append(css);
}

const svgElement = (name, attrs) => {
  const element = document.createElementNS(svgNS, name);
  for (const [a, v] of Object.entries(attrs)) element.setAttribute(a, v);
  return element;
};
const button = (label, attrs = {}) => {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = label;
  for (const [a, v] of Object.entries(attrs)) node.setAttribute(a, v);
  return node;
};

function buildTile(index) {
  const node = button('', { class: 'ix-tile', 'data-investigation-tile': index });
  const wire = svgElement('svg', { viewBox: '0 0 32 32', 'aria-hidden': 'true', 'shape-rendering': 'crispEdges' });
  const outline = svgElement('path', { stroke: '#12111b', 'stroke-width': 7, fill: 'none' });
  const trace = svgElement('path', { stroke: 'currentColor', 'stroke-width': 3, fill: 'none' });
  const anchor = svgElement('rect', { x: 13, y: 13, width: 6, height: 6, fill: 'currentColor' });
  wire.append(outline, trace, anchor);
  node.append(wire);
  return { node, outline, trace, anchor };
}

function createInvestigationUI({ onComplete = () => {} } = {}) {
  installInvestigationStyle();
  const layer = document.createElement('div');
  layer.id = 'investigation-layer';
  layer.hidden = true;
  // Static template only. Puzzle and dialogue strings are assigned through textContent.
  layer.innerHTML = [
    '<section class="ix-shell" role="dialog" aria-modal="true" aria-labelledby="investigation-title" tabindex="-1">',
    '<header class="ix-head"><div><p class="ix-kicker"></p><h2 id="investigation-title"></h2></div>',
    '<button type="button" class="ix-close" id="investigation-close" aria-label="Отложить разбор улики" title="Отложить (Esc)">×</button></header>',
    '<div class="ix-body"><p class="ix-intro"></p><p class="ix-instructions"></p>',
    '<div class="ix-circuit" hidden><div class="ix-board" id="investigation-board" role="group" aria-label="Поле с плитками схемы"></div>',
    '<p class="ix-key"><span><b>■</b> Источник</span><span><b>■</b> Есть питание</span></p></div>',
    '<div class="ix-chronology" hidden><details class="ix-clues" open><summary>Улики</summary><ol></ol></details>',
    '<ol class="ix-dossier" id="investigation-dossier" aria-label="Порядок событий"></ol></div></div>',
    '<footer class="ix-foot"><p class="ix-status" id="investigation-status" role="status" aria-live="polite"></p>',
    '<div class="ix-actions"><button type="button" class="ix-primary" id="investigation-check">Проверить</button>',
    '<button type="button" id="investigation-hint">Подсказка</button>',
    '<button type="button" id="investigation-cancel">Отложить</button></div></footer></section>'
  ].join('');
  document.body.append(layer);

  const get = (sel) => layer.querySelector(sel);
  const shell = get('.ix-shell');
  const board = get('.ix-board');
  const dossier = get('.ix-dossier');
  const status = get('.ix-status');
  const history = new Map();
  let active = null;
  let wires = [];
  let before = null;
  let inertBefore = null;
  let committing = false;
  let shellBefore = null;

  function dimensions(state) {
    const s = state.size;
    const cols = Number.isInteger(s) ? s :
      Number.isInteger(s?.cols || s?.w || s?.width) ? (s.cols || s.w || s.width) :
      Math.round(Math.sqrt(state.tiles.length));
    return Math.max(1, cols);
  }
  function inspect() {
    return inspectInvestigation(active) || {};
  }
  function progress(result) {
    if (active.type === 'circuit') {
      const value = Array.isArray(result.energized) ? result.energized.filter(Boolean).length : 0;
      return 'Есть питание: ' + value + ' из ' + (result.total ?? active.tiles.length) + ' плиток.';
    }
    const max = result.total ?? active.clues.length;
    const count = Number.isFinite(result.valid) ? result.valid : (result.solved ? max : 0);
    return 'Сходятся улики: ' + count + ' из ' + max + '.';
  }
  function repaintWires(result) {
    const cols = dimensions(active);
    if (wires.length !== active.tiles.length) {
      board.replaceChildren();
      wires = Array.from(active.tiles, (_, i) => buildTile(i));
      for (const item of wires) board.append(item.node);
      board.style.setProperty('--ix-columns', cols);
    }
    for (const [index, item] of wires.entries()) {
      const mask = rotateMask(active.tiles[index], active.turns[index] || 0);
      const live = Boolean(result.energized?.[index]);
      const source = index === (active.source ?? 0);
      const arms = LINKS.filter(([bit]) => mask & bit);
      const path = arms.map(([, , segment]) => segment).join('');
      item.node.dataset.source = String(source);
      item.node.dataset.energized = String(live);
      item.node.disabled = source;
      item.node.setAttribute('aria-label', 'Строка ' + (Math.floor(index / cols) + 1) + ', столбец ' +
        (index % cols + 1) + (source ? ', источник' : '') + (live ? ', есть питание' : '') +
        '. Провода: ' + (arms.map(([, dir]) => dir).join(', ') || 'нет') +
        (source ? '. Источник не поворачивается.' : '. Повернуть на 90° по часовой стрелке.'));
      item.outline.setAttribute('d', path);
      item.trace.setAttribute('d', path);
      item.anchor.setAttribute('width', source ? '8' : '6');
      item.anchor.setAttribute('height', source ? '8' : '6');
      item.anchor.setAttribute('x', source ? '12' : '13');
      item.anchor.setAttribute('y', source ? '12' : '13');
    }
  }
  function repaintDossier(focus = null) {
    const labels = new Map(active.cards.map((card) => [card.id, card.label]));
    const list = document.createDocumentFragment();
    let recovery = null;
    for (const [index, id] of active.order.entries()) {
      const row = document.createElement('li');
      row.className = 'ix-paper';
      row.dataset.investigationCard = id;
      const number = document.createElement('span');
      number.className = 'ix-paper-index';
      number.textContent = String(index + 1).padStart(2, '0');
      const name = document.createElement('span');
      name.className = 'ix-paper-label';
      name.textContent = labels.get(id) || id;
      const buttons = document.createElement('div');
      buttons.className = 'ix-paper-controls';
      const up = button('↑', { 'data-investigation-move': '-1', 'data-investigation-index': index,
        'aria-label': 'Поднять карточку: ' + name.textContent, title: 'Поднять карточку' });
      const down = button('↓', { 'data-investigation-move': '1', 'data-investigation-index': index,
        'aria-label': 'Опустить карточку: ' + name.textContent, title: 'Опустить карточку' });
      up.disabled = index === 0;
      down.disabled = index + 1 === active.order.length;
      if (focus?.id === id) recovery = focus.move < 0 ? (up.disabled ? down : up) : (down.disabled ? up : down);
      buttons.append(up, down);
      row.append(number, name, buttons);
      list.append(row);
    }
    dossier.replaceChildren(list);
    if (recovery && !recovery.disabled) recovery.focus({ preventScroll: true });
  }
  function refresh(message = '', focus = null) {
    const result = inspect();
    if (active.type === 'circuit') repaintWires(result);
    else repaintDossier(focus);
    get('#investigation-hint').disabled = Boolean(result.solved);
    status.textContent = message ? message + ' ' + progress(result) :
      result.solved ? 'Всё сходится. Нажми «Проверить». ' + progress(result) : progress(result);
    return result;
  }
  function reveal(state) {
    const circuit = state.type === 'circuit';
    get('.ix-kicker').textContent = circuit ? 'ПРОТОКОЛ / СХЕМА' : 'ПРОТОКОЛ / ХРОНОЛОГИЯ';
    get('#investigation-title').textContent = state.title || 'Разбор улики';
    get('.ix-intro').textContent = state.intro || '';
    get('.ix-instructions').textContent = circuit
      ? 'Нажимай на плитки, чтобы поворачивать их на 90°. Подключи всю схему к источнику без разрывов и проводов за краем поля.'
      : 'Двигай карточки кнопками со стрелками. Ранние события ставь выше поздних, сверяясь с уликами.';
    get('.ix-circuit').hidden = !circuit;
    get('.ix-chronology').hidden = circuit;
    board.replaceChildren();
    dossier.replaceChildren();
    wires = [];
    if (!circuit) {
      const clues = get('.ix-clues ol');
      clues.replaceChildren();
      const labels = new Map(state.cards.map(card => [card.id,card.label]));
      for (const clue of state.clues) {
        const item = document.createElement('li');
        item.textContent = clue.text || '«' + (labels.get(clue.before) || clue.before) + '» раньше, чем «' + (labels.get(clue.after) || clue.after) + '».';
        clues.append(item);
      }
      get('.ix-clues').open = state.cluesOpen !== false;
    }
    shell.scrollTop = 0;
    refresh();
  }
  function close() {
    if (!active) return false;
    if (active.type === 'dossier') active.cluesOpen = get('.ix-clues').open;
    active = null;
    layer.hidden = true;
    if (shellBefore && inertBefore !== null) shellBefore.inert = inertBefore;
    if (before?.isConnected && !before.closest('[hidden],[inert]')) before.focus({ preventScroll: true });
    else document.getElementById('scene')?.focus({ preventScroll: true });
    shellBefore = before = inertBefore = null;
    return true;
  }
  function open(id) {
    if (active?.id === id) return true;
    // Keep drafts separate, including when a different puzzle is opened.
    const next = history.get(id) || beginInvestigation(id);
    if (!next || !['circuit','dossier'].includes(next.type)) return false;
    if (active?.type === 'dossier') active.cluesOpen = get('.ix-clues').open;
    if (!active) {
      before = document.activeElement;
      shellBefore = document.getElementById('game-shell');
      inertBefore = shellBefore?.inert ?? null;
      if (shellBefore) shellBefore.inert = true;
    }
    history.set(id,next);
    active = next;
    layer.hidden = false;
    reveal(next);
    shell.focus({ preventScroll: true });
    return true;
  }
  function swap(index, delta) {
    const other = index + delta;
    if (index < 0 || index >= active.order.length || other < 0 || other >= active.order.length) return;
    const id = active.order[index];
    [active.order[index],active.order[other]] = [active.order[other],active.order[index]];
    refresh('',{ id, move: delta });
  }
  function check() {
    if (committing) return;
    if (!inspect().solved) {
      refresh(active.type === 'circuit' ? 'Схема пока не готова. Проверь стыки проводов и края поля.' : 'Порядок пока не сходится. Сверь карточки с уликами.');
      return;
    }
    const id = active.id;
    const evidence = active.type === 'circuit' ? { id, turns: Array.from(active.turns) } : { id, order: Array.from(active.order) };
    committing = true;
    try {
      close();
      onComplete(id,evidence);
    } finally {
      committing = false;
    }
  }
  function hint() {
    const before = active.type === 'circuit' ? Array.from(active.turns) : Array.from(active.order);
    const answer = hintInvestigation(active);
    if (answer?.id === active.id && answer.type === active.type) {
      active = answer;
      history.set(answer.id,answer);
    }
    const after = active.type === 'circuit' ? active.turns : active.order;
    const index = before.findIndex((item,i) => item !== after[i]);
    const note = index < 0 ? 'Подсказка ничего не изменила.' : active.type === 'circuit'
      ? 'Подсказка повернула одну плитку.' : 'Подсказка передвинула одну карточку.';
    refresh(note);
  }
  layer.addEventListener('click', (event) => {
    const node = event.target.closest?.('button');
    if (!active || !node || node.disabled) return;
    event.stopPropagation();
    if (node.id === 'investigation-close' || node.id === 'investigation-cancel') close();
    else if (node.id === 'investigation-check') check();
    else if (node.id === 'investigation-hint') hint();
    else if (active.type === 'circuit' && 'investigationTile' in node.dataset) {
      const index = Number(node.dataset.investigationTile);
      active.turns[index] = ((active.turns[index] || 0) + (event.shiftKey ? 3 : 1)) % 4;
      refresh();
    } else if (active.type === 'dossier' && 'investigationMove' in node.dataset) {
      swap(Number(node.dataset.investigationIndex),Number(node.dataset.investigationMove));
    }
  });
  document.addEventListener('keydown', (event) => {
    if (!active) return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    // Prevent Q/R/M/J and movement from reaching the underlying game.
    event.stopImmediatePropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!event.repeat) close();
      return;
    }
    if (event.key === 'Tab') {
      const choices = Array.from(shell.querySelectorAll('button:not(:disabled),summary')).filter(n => !n.closest('[hidden]'));
      const here = choices.indexOf(document.activeElement);
      if (here === -1 || (event.shiftKey ? here === 0 : here === choices.length-1)) {
        event.preventDefault();
        (event.shiftKey ? choices.at(-1) : choices[0])?.focus({preventScroll:true});
      }
      return;
    }
    const tile = event.target?.dataset?.investigationTile;
    if (active.type === 'circuit' && tile != null && /^Arrow/.test(event.key)) {
      event.preventDefault();
      const columns = dimensions(active);
      const map = {ArrowUp:-columns,ArrowDown:columns,ArrowLeft:-1,ArrowRight:1};
      const to = Number(tile) + (map[event.key] || 0);
      wires[to]?.node.focus({preventScroll:true});
    }
  },true);
  return { open, close, isOpen: () => Boolean(active) };
}

return { createInvestigationUI };
})();
modules["save"] = (() => {
// Keep the published key: an update on the same Pages origin opens v1 saves.
const SAVE_KEY = 'pepelny-shtrek:v1';
const LEGACY_BACKUP_KEY = 'pepelny-shtrek:legacy-backup';
const SAVE_VERSION = 2;
const HOME_SITE = 'lift-town';

const plain = value => !!value && typeof value === 'object' && !Array.isArray(value);
const NAVIGATION_SITES = new Set([
  HOME_SITE, 'ash-steppe', 'glass-cistern', 'echo-quarry', 'root-fault', 'iron-ridge',
  'frost-depot', 'brine-docks', 'shaft-six', 'archive-ring', 'council-spire'
]);
const cleanSite = value => typeof value === 'string' && NAVIGATION_SITES.has(value) ? value : null;
const PLANET_WIDTH = 65536;
const PLANET_HEIGHT = 16384;

function cleanNavigation(value) {
  if (!plain(value)) return null;
  const checkpointId = cleanSite(value.checkpointId);
  const visitedSiteIds = [...new Set(Array.isArray(value.visitedSiteIds) ?
    value.visitedSiteIds.slice(0, 64).map(cleanSite).filter(Boolean) : [])];
  const at = value.position;
  const healthy = plain(at) && Number.isFinite(at.hp) && at.hp > 0 && at.hp <= 1000;
  const inside = healthy && Number.isFinite(at.x) && Number.isFinite(at.y) &&
    at.x >= 0 && at.x <= PLANET_WIDTH - 1 && at.y >= 0 && at.y <= PLANET_HEIGHT - 1;
  // A corrupted position sends the avatar to the checkpoint, not to a free heal.
  const position = healthy ? { x: inside ? at.x : null, y: inside ? at.y : null, hp: at.hp } : null;
  return checkpointId || visitedSiteIds.length || position ?
    { checkpointId, visitedSiteIds, position } : null;
}

function decodeSave(raw) {
  if (typeof raw !== 'string' || !raw.length || raw.length > 9_000_000) return null;
  try {
    const data = JSON.parse(raw);
    if (!plain(data) || (data.version !== 1 && data.version !== SAVE_VERSION) ||
        !plain(data.campaign) || !Number.isSafeInteger(data.seed)) return null;
    const edits = data.mined;
    return {
      version: data.version, campaign: data.campaign, seed: data.seed >>> 0,
      shaft: Number.isSafeInteger(data.shaft) && data.shaft >= 0 ? data.shaft : 0,
      muted: data.muted === true, activeSite: cleanSite(data.activeSite) ?? HOME_SITE,
      storyArrows: data.storyArrows === true,
      navigation: cleanNavigation(data.navigation),
      mined: Array.isArray(edits) || (plain(edits) && edits.v === 2) ? edits : null,
    };
  } catch { return null; }
}

function encodeSave({ campaign, seed, shaft, muted, activeSite, mined, storyArrows, navigation }) {
  const edits = Array.isArray(mined) ? mined.length > 0
    : plain(mined) && mined.v === 2 && (mined.home?.length || mined.cells?.length);
  const nav = cleanNavigation(navigation);
  return JSON.stringify({
    version: SAVE_VERSION, campaign, seed: seed >>> 0, shaft, muted: muted === true,
    activeSite: cleanSite(activeSite) ?? HOME_SITE,
    ...(storyArrows === true ? { storyArrows: true } : {}),
    ...(nav ? { navigation: nav } : {}),
    ...(edits ? { mined } : {}),
  });
}

return { SAVE_KEY, LEGACY_BACKUP_KEY, SAVE_VERSION, HOME_SITE, decodeSave, encodeSave };
})();
modules["viewport"] = (() => {
// Logical pixels, not device pixels: a DPR-3 phone does not render 9× the map.
const DISPLAY_BOUNDS = Object.freeze({
  width: 384, height: 216, portraitHeight: 380, pixels: 384 * 216,
  physicsWidth: 412, physicsHeight: 244, margin: 14,
  localPhysicsWidth: 216, localPhysicsHeight: 160,
});
const DESKTOP_DISPLAY_BOUNDS = Object.freeze({
  width: 640, height: 285, pixels: 160_000, cssPixelsPerCell: 3,
});

const good = value => typeof value === 'number' && Number.isFinite(value);
const extent = value => good(value) && value > 0;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const quarter = value => Math.round(value * 4) / 4;

function screenViewport(visual, innerWidth, innerHeight) {
  return {
    width: quarter(extent(visual?.width) ? visual.width : extent(innerWidth) ? innerWidth : DISPLAY_BOUNDS.width),
    height: quarter(extent(visual?.height) ? visual.height : extent(innerHeight) ? innerHeight : DISPLAY_BOUNDS.height),
    x: quarter(good(visual?.offsetLeft) ? visual.offsetLeft : 0),
    y: quarter(good(visual?.offsetTop) ? visual.offsetTop : 0),
  };
}

function meaningfulResize(a, b) {
  if (!a || !b) return false;
  return Math.abs(a.width - b.width) >= 1 || Math.abs(a.height - b.height) >= 1 ||
    Math.abs(a.x - b.x) >= 2 || Math.abs(a.y - b.y) >= 2;
}

function logicalStage(rect, mobile) {
  if (!extent(rect?.width) || !extent(rect?.height) || rect.width < 2 || rect.height < 2) return null;
  const { width, height } = rect;
  if (mobile) {
    // Preserve the published portrait/landscape view and independent DPR cap.
    const hLimit = height > width ? DISPLAY_BOUNDS.portraitHeight : DISPLAY_BOUNDS.height;
    const scale = Math.min(1, DISPLAY_BOUNDS.width / width, hLimit / height,
      Math.sqrt(DISPLAY_BOUNDS.pixels / (width * height)));
    return {
      w: clamp(Math.floor(width * scale), 1, DISPLAY_BOUNDS.width),
      h: clamp(Math.floor(height * scale), 1, hLimit),
    };
  }
  const cap = DESKTOP_DISPLAY_BOUNDS;
  const scale = Math.min(1 / cap.cssPixelsPerCell, cap.width / width, cap.height / height,
    Math.sqrt(cap.pixels / (width * height)));
  const desiredW = width * scale, desiredH = height * scale;
  // Round the common scale, not each axis against a different budget. If
  // rounding up would exceed the cap, a neighboring integer pair still fits.
  const dimensions = (n, upper) => [...new Set([Math.floor(n), Math.ceil(n)].map((x) => clamp(x, 1, upper)))];
  let best = null, error = Infinity;
  for (const w of dimensions(desiredW, cap.width)) for (const h of dimensions(desiredH, cap.height)) {
    if (w * h > cap.pixels) continue;
    const delta = Math.abs(w * height - h * width) / (h * width);
    if (delta < error - 1e-9 || Math.abs(delta - error) <= 1e-9 && w * h > (best?.w ?? 0) * (best?.h ?? 0)) {
      best = { w, h };
      error = delta;
    }
  }
  return best;
}

function hasClientAim(input) {
  return good(input?.aimClientX) && good(input?.aimClientY);
}

function stageAim(input, rect, size) {
  let x = input?.aimX, y = input?.aimY;
  if (hasClientAim(input) && extent(rect?.width) && extent(rect?.height) && good(rect.left) && good(rect.top)) {
    x = (input.aimClientX - rect.left) * size.w / rect.width;
    y = (input.aimClientY - rect.top) * size.h / rect.height;
  }
  return good(x) && good(y)
    ? { x: clamp(x, 0, size.w - 1), y: clamp(y, 0, size.h - 1) }
    : null;
}

// Preserve the on-screen anchor of the player when CSS changes aspect. The
// simulation object is only read; at planet edges the world bounds take priority.
function resizeOrigin(origin, prior, next, focus, world) {
  function shift(start, oldSpan, newSpan, at, boundary) {
    const oldEnd = Math.max(0,boundary - oldSpan), newEnd = Math.max(0,boundary - newSpan);
    // Keep a world edge pinned if there is still room for the actor. In
    // particular, a tall view's surface must not slide up under the HUD on rotation.
    if (start <= 0.75 && at <= newSpan * 0.88) return 0;
    if (start >= oldEnd - 0.75 && boundary - at <= newSpan * 0.88) return newEnd;
    const relative = clamp((at - start) / Math.max(1,oldSpan), 0.12, 0.88);
    return clamp(at - relative * newSpan, 0, newEnd);
  }
  return {
    x: shift(origin.x, prior.w, next.w, focus.x, world.width),
    y: shift(origin.y, prior.h, next.h, focus.y, world.height),
  };
}

function localPhysics(camera, player, world) {
  const k = DISPLAY_BOUNDS;
  const w = Math.min(k.physicsWidth, world.width, Math.max(k.localPhysicsWidth, camera.w + k.margin * 2));
  const h = Math.min(k.physicsHeight, world.height, Math.max(k.localPhysicsHeight, camera.h + k.margin * 2));
  // A wide view pinned at a world edge can place its midpoint far from the
  // miner. Simulate near the miner, not the center of the painted panorama.
  const cx = player.x + player.w / 2, cy = player.y + player.h / 2;
  return {
    x: clamp(Math.floor(cx - w / 2), 0, Math.max(0,world.width - w)),
    y: clamp(Math.floor(cy - h / 2), 0, Math.max(0,world.height - h)), w, h,
  };
}

return { DISPLAY_BOUNDS, DESKTOP_DISPLAY_BOUNDS, screenViewport, meaningfulResize, logicalStage, hasClientAim, stageAim, resizeOrigin, localPhysics };
})();
modules["input-buffer"] = (() => {
// A pointer release may precede the next fixed simulation step. Latch short
// intentional input, but cancel exactly the owner of an interrupted gesture.
const validId = id => typeof id === 'number' && Number.isFinite(id);

class InputBuffer {
  constructor() {
    this.jumpOwners = new Set();
    this.clear();
  }

  clear() {
    this.drill = null;
    this.jumpOwners.clear();
    this.unownedJump = false;
    this.pulse = false;
  }

  cancel(pointerId) {
    if (!validId(pointerId)) return;
    this.jumpOwners.delete(pointerId);
    if (this.drill?.drillPointerId === pointerId) this.drill = null;
  }

  capture(input) {
    if (input.drill) this.drill = {
      drill: true, drillClear: !!input.drillClear, aimDown: input.aimDown,
      aimX: input.aimX, aimY: input.aimY, aimClientX: input.aimClientX, aimClientY: input.aimClientY,
      drillPointerId: input.drillPointerId,
    };
    if (input.jumpPressed) {
      const owners = Array.isArray(input.jumpPointerIds) ? input.jumpPointerIds.filter(validId) : [];
      for (const id of owners) this.jumpOwners.add(id);
      if (input.jumpKeyboardPressed || owners.length === 0) this.unownedJump = true;
    }
    if (input.pulsePressed) this.pulse = true;
  }

  take(input) {
    const source = !input.drill && this.drill ? { ...input, ...this.drill } : input;
    const step = {
      source, jumpPressed: this.unownedJump || this.jumpOwners.size > 0,
      pulsePressed: this.pulse,
    };
    this.clear();
    return step;
  }
}

return { InputBuffer };
})();
modules["navigation"] = (() => {
const { MAT, HARDNESS } = modules["world-legacy"];

const LOCAL_SITES = new Set([
  'interaction','survey','recovery','talk','deposit','power','collect','repair','install','escort','deliver',
]);
const COMBAT = new Set(['combat','kill','enemy_defeated','pulse_hit']);
const SHORT_SITE = Object.freeze({
  interaction:'К цели', survey:'К отметке', recovery:'К улике', talk:'К собеседнику',
  deposit:'К сдаче', power:'К механизму', repair:'К механизму', install:'К механизму',
  collect:'К находке', escort:'К встрече', deliver:'К сдаче',
});
const ORE = Object.freeze({copper:MAT.COPPER,silver:MAT.SILVER,ember:MAT.EMBER,relic:MAT.RELIC});
const ORE_LABELS = Object.freeze({copper:'Медь',silver:'Серебро',ember:'Жар-руда',relic:'Реликт'});
const finite = value => typeof value === 'number' && Number.isFinite(value);
const list = value => Array.isArray(value) ? value : [];
const pos = (node, x = node?.x, y = node?.y) => finite(x) && finite(y) ? {x,y} : null;
const stationName = site => site?.name || site?.label || 'станция';
const objectiveIds = o => Array.isArray(o.sites) ? o.sites : typeof o.site === 'string' ? [o.site] : [];
const focusOf = p => pos(p,p?.x + (finite(p?.w) ? p.w/2 : 0),p?.y + (finite(p?.h) ? p.h/2 : 0));
const dist2 = (a,b) => (a.x-b.x)**2+(a.y-b.y)**2;

function district(world,id) {
  if (typeof id !== 'string' || !id) return null;
  const section = world?.getSite?.(id) || world?.site?.(id) || list(world?.sites).find(s=>s.id===id);
  return section?.id === id ? section : null;
}
function legalPoint(world,node) {
  const p=pos(node);
  return p && p.x>=0 && p.y>=0 &&
    (!finite(world.width) || p.x<world.width) && (!finite(world.height) || p.y<world.height) ? p : null;
}
function within(area,p) {
  return area && finite(area.x) && finite(area.y) && finite(area.w) && finite(area.h) &&
    p.x>=area.x && p.x<area.x+area.w && p.y>=area.y && p.y<area.y+area.h;
}
function nearest(items, focus) {
  let best=null,bestDist=Infinity;
  for (const item of items) {
    if (!item) continue;
    const d = focus ? dist2(item,focus) : 0;
    if (d<bestDist) { best=item; bestDist=d; }
  }
  return best;
}
function active(view) {
  const goal=view?.activeObjective;
  const eligible = list(view?.questSites || view?.unlockedSites);
  return goal && !view.flashback && goal.active !== false && !goal.done && !goal.completed &&
    typeof goal.id==='string' && eligible.includes(goal.zone) ? goal : null;
}

function stationMarker(world, zone) {
  const site=district(world,zone);
  if (!site) return null;
  const station=world.getStation?.(zone) || site.station;
  const here=legalPoint(world,station);
  if (!here || station.type !== 'station' || station.siteId !== zone) return null;
  return {...here,targetId:station.id,radius:finite(station.radius)?station.radius:27};
}
function transfer({world,view,from,to,goal=null,approach=false}) {
  if (from===to && !approach || !list(view.travelSites).includes(to)) return null;
  const site=district(world,to), point=stationMarker(world,from);
  if (!site || !stationMarker(world,to) || !point) return null;
  return {
    ...point, kind:goal?'quest':'travel', mode:'travel', type:'station', zone:from, destinationZone:to,
    objectiveId:goal?.id ?? null,
    label:(from===to ? 'Вернуться в район: ' : 'Перейти в район: ') + stationName(site), shortLabel:'К подъёмнику',
  };
}
function roomPoint(world,r) {
  const whole=legalPoint(world,r);
  if (!whole || !(r.w>0 && r.h>0)) return null;
  const at=pos(r,finite(r.spawnX)?r.spawnX+4:r.x+r.w/2,finite(r.spawnY)?r.spawnY+6:r.y+r.h/2);
  return at && within(r,at) && legalPoint(world,at) ? {...at,radius:13,targetId:r.id} : null;
}
function realSite(world,district,pointId) {
  const local = list(district.storySites).find(s=>s.id===pointId);
  const point = (world.getPoint?.(pointId) || local);
  const at = legalPoint(world,point);
  if (!at || point.type!=='storyPoint' || point.siteId!==district.id || point.id!==pointId) return null;
  return {...at,targetId:point.id,radius:finite(point.radius)?point.radius:20};
}
function enemyPoint(world,enemy,goal) {
  if (!enemy || enemy.dead || (finite(enemy.hp) && enemy.hp<=0) || enemy.zone!==goal.zone) return null;
  if (goal.kind && goal.kind!==enemy.kind) return null;
  const ids=objectiveIds(goal), id=enemy.enemyId || enemy.id;
  if (!id || (ids.length && !ids.some(wanted=>wanted===id || wanted===enemy.room || wanted===enemy.site))) return null;
  const p=legalPoint(world,focusOf(enemy));
  return p ? {...p,radius:12,targetId:id} : null;
}
function orePoint(world,site,goal,target) {
  const kind=goal.item || goal.kind;
  const material=ORE[kind];
  const p=legalPoint(world,target);
  if (!p || material===undefined || target.zone && target.zone!==site.id ||
      target.kind && target.kind!==kind || finite(target.material) && target.material!==material ||
      !(within(site.bounds,p) || (!site.bounds && world.siteAt?.(p.x,p.y)?.id===site.id)) ||
      world.get?.(Math.floor(p.x),Math.floor(p.y))!==material) return null;
  return {...p,targetId:kind,radius:11};
}

/**
 * Resolve an honest current point; null is the explicit unknown state.
 * Remote quests direct to the current transfer station, not to hidden target
 * coordinates. UI may call this each frame: it never searches distant tiles.
 */
function resolveWaypoint({
  world,view,currentSiteId,physicalSiteId,checkpointSiteId,player,enemies=[],oreTarget=null,travelSiteId=null,
}={}) {
  if (!world || !view || view.flashback) return null;
  const fieldSite = physicalSiteId === undefined ? currentSiteId : physicalSiteId;
  const source = fieldSite ?? checkpointSiteId ?? currentSiteId;
  if (travelSiteId != null) return transfer({world,view,from:source,to:travelSiteId,approach:fieldSite===null});
  const goal=active(view);
  if (!goal) return null;
  if (!LOCAL_SITES.has(goal.event) && !COMBAT.has(goal.event) &&
      !['room','resource','visit','return'].includes(goal.event)) return null;
  if (goal.zone!==fieldSite) return transfer({
    world,view,from:source,to:goal.zone,goal,approach:fieldSite===null,
  });
  const here=district(world,fieldSite);
  if (!here) return null;
  const focus=focusOf(player);
  let type, point;
  if (goal.event==='room') {
    type='room';
    const ids=objectiveIds(goal);
    point=nearest(list(here.rooms).filter(r=>ids.includes(r.id)).map(r=>roomPoint(world,r)),focus);
  } else if (LOCAL_SITES.has(goal.event)) {
    type='site';
    // Campaign supplies only the unconsumed points of this one active goal.
    const req=view.storyInteraction;
    if (req?.objectiveId!==goal.id || req.zone!==here.id || req.event!==goal.event) return null;
    point=nearest(list(req.sites).map(id=>realSite(world,here,id)),focus);
  } else if (COMBAT.has(goal.event)) {
    type='enemy';
    point=nearest(list(enemies).map(e=>enemyPoint(world,e,goal)),focus);
  } else if (goal.event==='resource') {
    type='ore';
    point=orePoint(world,here,goal,oreTarget);
  } else {
    type='station';
    point=stationMarker(world,here.id);
  }
  if (!point) return null;
  const oreLabel=type==='ore' ? 'Жила: ' + ORE_LABELS[goal.item || goal.kind].toLowerCase() : '';
  const label=goal.label || oreLabel || 'Текущая задача';
  const shortLabel=oreLabel || (type==='room' ? 'К выработке' : type==='enemy' ? 'К противнику' :
    type==='station' ? 'К подъёмнику' : view.storyInteraction?.sensor ? 'К датчику' : SHORT_SITE[goal.event] || 'К цели');
  return {...point,kind:'quest',mode:'on-site',type,zone:here.id,objectiveId:goal.id,label,shortLabel};
}

/**
 * Bounded optional probe for actual on-screen ore. Call at a low cadence
 * from the running view (and only when optional guidance is enabled).
 * No off-zone scans; candidates are rechecked by resolveWaypoint after mining.
 */
function findLocalOre({world,view,currentSiteId,player,area,power}={}) {
  const goal=active(view), here=district(world,currentSiteId), center=focusOf(player);
  if (!goal || goal.event!=='resource' || goal.zone!==currentSiteId || !here?.bounds ||
      !center || !within(here.bounds,center) || typeof world.get!=='function') return null;
  const kind=goal.item || goal.kind, material=ORE[kind];
  if (material===undefined || finite(power) && power<HARDNESS[material]) return null;
  const bounds=here.bounds;
  const probe=area && finite(area.x) && finite(area.y) && area.w>0 && area.h>0
    ? area : {x:center.x-58,y:center.y-43,w:116,h:86};
  const x0=Math.ceil(Math.max(0,bounds.x,probe.x,center.x-58));
  const x1=Math.floor(Math.min(world.width,bounds.x+bounds.w,probe.x+probe.w,center.x+58));
  const y0=Math.ceil(Math.max(0,bounds.y,probe.y,center.y-43));
  const y1=Math.floor(Math.min(world.height,bounds.y+bounds.h,probe.y+probe.h,center.y+43));
  let best=null,bestD=Infinity;
  for (let y=y0;y<y1;y++) {
    const dy=(y+.5-center.y)**2;
    if (dy>=bestD) continue;
    for (let x=x0;x<x1;x++) {
      const d=dy+(x+.5-center.x)**2;
      if (d>=bestD || world.get(x,y)!==material) continue;
      bestD=d;
      best={x:x+.5,y:y+.5,zone:currentSiteId,kind,material};
    }
  }
  return best;
}

return { resolveWaypoint, findLocalOre };
})();
modules["main"] = (() => {
const { World, HARDNESS, MATERIAL_NAME } = modules["world"];
const { Engine } = modules["engine"];
const { Campaign } = modules["campaign"];
const { createUI } = modules["ui"];
const { createInvestigationUI } = modules["investigation-ui"];
const { validateInvestigation } = modules["investigation"];
const { SAVE_KEY, LEGACY_BACKUP_KEY, HOME_SITE, decodeSave, encodeSave } = modules["save"];
const { DISPLAY_BOUNDS, screenViewport, meaningfulResize, logicalStage, hasClientAim, stageAim, resizeOrigin, localPhysics } = modules["viewport"];
const { InputBuffer } = modules["input-buffer"];
const navigationGuide = modules["navigation"];
const STEP = 1 / 60;
const MAX_STEPS = 5;
const MOBILE_DRAW_INTERVAL = 1000 / 60 - 0.65;
const RECALL_DELAYS = [2.8, 1.4, 0.7, 0.4];
const SHOP_ACTIONS = new Set(['sell-all', 'buy', 'buy-company', 'next-mine']);

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const numeric = v => typeof v === 'number' && Number.isFinite(v);
const randomSeed = () => {
  try { return (crypto.getRandomValues(new Uint32Array(1))[0] || 1) >>> 0; }
  catch { return (Math.floor(Math.random() * 0x100000000) || 1) >>> 0; }
};
const nextSeed = (seed, shaft) => {
  let n = (seed ^ Math.imul(shaft + 1, 0x9e3779b9)) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return ((n ^ (n >>> 16)) || 1) >>> 0;
};

function readSaveText() {
  try { return localStorage.getItem(SAVE_KEY); } catch { return null; }
}

function boot() {
  const rawSave = readSaveText();
  const saved = decodeSave(rawSave);
  let oldSnapshot = saved?.version === 1 ? rawSave : null;
  let campaign = new Campaign(saved?.campaign ?? null);
  let seed = (saved?.seed ?? randomSeed()) >>> 0;
  let shaft = Math.max(0, Number.isSafeInteger(saved?.shaft) ? saved.shaft : 0);
  let view = campaign.getView();
  let stats = campaign.getStats();
  let world;
  let engine;
  let screen = 'title';
  let paused = false;
  let shopOpen = false;
  let hasSave = !!saved;
  let muted = saved?.muted === true;
  let storageFailed = false;
  let toast = '';
  let toastUntil = 0;
  let saveTimer = 0;
  let recallRemaining = 0;
  let recallDuration = 0;
  let recallSiteId = null;
  let checkpointSiteId = HOME_SITE;
  let lastPhysicalSiteId = null;
  let visitedSiteIds = new Set();
  let storyArrows = saved?.storyArrows === true;
  let guideCache = null;
  let lastDepth = 0;
  let leftStation = false;
  let tripDepth = 0;
  let appliedGates = new Set();
  let lastDrillHint = -120;
  let pointer = null;
  const fixedInput = new InputBuffer();
  let visualFrame = 0;
  let simTick = 0;
  let accum = 0;
  let lastNow = 0;
  let lastHud = -1000;
  let lastPaint = -Infinity;
  let hudDirty = true;
  let sceneError = false;
  let camX = 0, camY = 0;
  const ui = createUI({ onAction, onInputCancel: id => fixedInput.cancel(id) });
  const investigation = createInvestigationUI({ onComplete: completeInvestigation });
  const canvas = ui.canvas;
  if (!canvas || typeof canvas.getContext !== 'function') throw Error('Canvas unavailable');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw Error('2D context unavailable');
  ctx.imageSmoothingEnabled = false;
  const camera = { x: 0, y: 0, w: canvas.width, h: canvas.height };
  const effects = { reducedMotion: false, frame: 0 };
  const shell = canvas.closest('#game-shell');
  const touchHint = (desktop, touch) => shell?.classList.contains('touch-ui') ? touch : desktop;
  const rootStyle = document.documentElement.style;
  const narrowTitle = window.matchMedia('(max-width: 600px) and (orientation: portrait)');
  const markStage = () => { stageNeedsResize = true; };
  const markViewport = () => { viewportNeedsSync = stageNeedsResize = true; };
  let sceneMobile = false, canvasLayout = '';
  let stageNeedsResize = true, viewportNeedsSync = true;
  let viewportWritten = null, viewportAtInput = null, stageAtInput = null, sampledRect = null;

  function adaptStage() {
    const liveLayout = shell?.getAttribute('data-screen') === 'game';
    const mobile = liveLayout && shell.classList.contains('touch-ui');
    const modeChanged = mobile !== sceneMobile;
    const layout = liveLayout ? mobile ? 'mobile' : 'desktop' : 'title';
    sceneMobile = mobile;
    if (modeChanged || layout !== canvasLayout) stageNeedsResize = true;
    canvasLayout = layout;
    let resetHeld = false;
    if (viewportNeedsSync) {
      viewportNeedsSync = false;
      const sizes = screenViewport(window.visualViewport, window.innerWidth, window.innerHeight);
      for (const [key, cssName] of [
        ['width', '--game-vw'], ['height', '--game-vh'], ['x', '--game-vx'], ['y', '--game-vy'],
      ]) {
        if (viewportWritten?.[key] !== sizes[key]) rootStyle.setProperty(cssName, sizes[key] + 'px');
      }
      viewportWritten = sizes;
      resetHeld = meaningfulResize(viewportAtInput, sizes);
      if (!viewportAtInput || resetHeld) viewportAtInput = sizes;
    }
    if (!stageNeedsResize) return false;
    stageNeedsResize = false;
    const rect = sampledRect = canvas.getBoundingClientRect();
    const size = layout === 'title'
      ? { w: narrowTitle.matches ? 224 : DISPLAY_BOUNDS.width, h: DISPLAY_BOUNDS.height }
      : logicalStage(rect, sceneMobile);
    if (size) {
      const snapshot = { width: rect.width, height: rect.height, x: rect.left, y: rect.top };
      const changedStage = meaningfulResize(stageAtInput, snapshot);
      if (!stageAtInput || changedStage) stageAtInput = snapshot;
      resetHeld ||= changedStage || modeChanged;
    }
    if (resetHeld && screen === 'game' && (sceneMobile || modeChanged)) clearInput();
    if (!size || camera.w === size.w && camera.h === size.h) return false;
    const p = engine?.player;
    const origin = p && world && resizeOrigin({ x: camX, y: camY }, camera, size,
      { x: p.x + p.w / 2, y: p.y + p.h / 2 }, world);
    if (canvas.width !== size.w) canvas.width = size.w;
    if (canvas.height !== size.h) canvas.height = size.h;
    camera.w = size.w;
    camera.h = size.h;
    ctx.imageSmoothingEnabled = false;
    if (origin) {
      camX = origin.x;
      camY = origin.y;
      camera.x = Math.round(camX);
      camera.y = Math.round(camY);
    }
    hudDirty = true;
    return true;
  }

  // Resize callbacks never touch the simulation. The next animation frame
  // reads the CSS box after UI has selected the actual touch game layout.
  window.addEventListener('resize', markViewport, { passive: true });
  window.addEventListener('orientationchange', markViewport, { passive: true });
  window.screen?.orientation?.addEventListener?.('change', markViewport);
  window.visualViewport?.addEventListener?.('resize', markViewport, { passive: true });
  window.visualViewport?.addEventListener?.('scroll', markViewport, { passive: true });
  document.addEventListener('fullscreenchange', () => {
    markViewport();
    // Unlike an ordinary desktop resize, a native presentation-mode switch
    // cancels held input and queued taps, but not the world, actor or save.
    if (screen === 'game' && !sceneMobile) clearInput();
  });
  if (typeof narrowTitle.addEventListener === 'function') narrowTitle.addEventListener('change', markStage);
  else narrowTitle.addListener?.(markStage);
  const stageObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(markStage) : null;
  stageObserver?.observe(canvas);
  adaptStage();

  function sound(name) {
    if (!muted) {
      try { ui.sound?.(name); } catch {}
    }
  }

  function notify(message, seconds = 3.2) {
    if (!message) return;
    toast = message;
    toastUntil = performance.now() + seconds * 1000;
    hudDirty = true;
  }

  function refresh() {
    const old = view?.flashback?.id;
    stats = campaign.getStats();
    view = campaign.getView();
    syncGates();
    hudDirty = true;
    if (view.flashback?.id && old !== view.flashback.id && screen === 'game') {
      clearInput();
      sound('story');
    }
  }

  function clearInput() {
    ui.clearInput?.();
    pointer = null;
    fixedInput.clear();
    accum = 0;
  }

  function saveNow() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = 0;
    if (screen !== 'game') return;
    try {
      if (oldSnapshot) {
        try {
          if (localStorage.getItem(LEGACY_BACKUP_KEY) === null) {
            localStorage.setItem(LEGACY_BACKUP_KEY, oldSnapshot);
          }
        } catch { /* A full storage quota must not stop a normal save. */ }
      }
      const p = engine.player;
      localStorage.setItem(SAVE_KEY, encodeSave({
        seed, shaft, muted, storyArrows, activeSite: siteId(),
        campaign: campaign.serialize(), mined: world.serializeMined?.(),
        navigation: {
          checkpointId: checkpointSiteId, visitedSiteIds: [...visitedSiteIds],
          position: p.dead ? null : { x: p.x, y: p.y, hp: p.hp },
        },
      }));
      oldSnapshot = null;
      hasSave = true;
      storageFailed = false;
    } catch {
      if (!storageFailed) notify('Браузер не смог сохранить прогресс.', 5);
      storageFailed = true;
    }
  }

  function scheduleSave() {
    if (!saveTimer && screen === 'game') saveTimer = setTimeout(saveNow, 550);
  }

  function followCamera(snap = false, dt = STEP) {
    const p = engine.player;
    const targetX = clamp(p.x + p.w / 2 - camera.w * 0.5, 0, Math.max(0, world.width - camera.w));
    const targetY = clamp(p.y + p.h / 2 - camera.h * 0.47, 0, Math.max(0, world.height - camera.h));
    const blend = snap ? 1 : 1 - Math.exp(-12 * dt);
    camX += (targetX - camX) * blend;
    camY += (targetY - camY) * blend;
    camera.x = Math.round(camX);
    camera.y = Math.round(camY);
  }

  function siteId() {
    return world.activeSiteId ?? world.activeSite?.id ?? HOME_SITE;
  }

  function playerCenter() {
    const p = engine.player;
    return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
  }

  function physicalSite() {
    const { x, y } = playerCenter();
    return world.getPhysicalSiteAt?.(x, y) ?? world.siteAt?.(x, y) ?? null;
  }

  function playerZone() {
    const here = physicalSite();
    if (here?.id) return here.id;
    const { x, y } = playerCenter();
    const region = world.getZoneAt?.(x, y);
    return typeof region === 'string' ? region : region?.siteId ?? region?.id ?? siteId();
  }

  function stationNearby() {
    const { x, y } = playerCenter();
    const point = world.getStationAt?.(x, y, 30) ?? world.getStation?.(siteId());
    return engine.nearStation(point) ? point : null;
  }

  function rememberSite(id) {
    if (!id || visitedSiteIds.has(id)) return false;
    visitedSiteIds.add(id);
    guideCache = null;
    hudDirty = true;
    scheduleSave();
    return true;
  }

  function rememberCheckpoint(id) {
    const site = world.site?.(id);
    const station = world.getStation?.(id) ?? site?.station ?? site?.spawn;
    if (!site || !station || !engine.setCheckpoint(station)) return false;
    rememberSite(id);
    if (checkpointSiteId !== id) {
      checkpointSiteId = id;
      guideCache = null;
      hudDirty = true;
      scheduleSave();
    }
    return true;
  }

  function observeWalk() {
    if (engine.player.dead) return;
    const here = physicalSite();
    const station = stationNearby();
    const stationId = station?.siteId ?? station?.id;
    const actual = here?.id ?? stationId ?? null;
    if (actual) {
      if (actual !== siteId() && world.activateSite?.(actual)) {
        lastDepth = 0;
        guideCache = null;
        hudDirty = true;
      }
      if (actual !== lastPhysicalSiteId) {
        const first = !visitedSiteIds.has(actual);
        // Location metadata only: no Engine.enterSite, camera snap, healing
        // or refilling. A real re-entry matters even if metadata never changed.
        arrive(actual, 'walk');
        if (first && !view.flashback) notify('Район: ' + (world.activeSite?.name ?? actual), 2.3);
        scheduleSave();
      }
    } else if (lastPhysicalSiteId) {
      leaveDistrict('walk');
    }
    if (stationId) {
      if (checkpointSiteId !== stationId) rememberCheckpoint(stationId);
      // Reaching a real station finishes the return without an old beacon
      // charge unexpectedly pulling the player back to a different district.
      if (recallRemaining > 0) {
        recallRemaining = recallDuration = 0;
        recallSiteId = null;
        hudDirty = true;
      }
    }
  }

  function syncGates() {
    if (typeof world?.openGate !== 'function') return;
    for (const item of view.openGates ?? []) {
      const id = typeof item === 'string' ? item : item?.id;
      if (!id || appliedGates.has(id)) continue;
      if (world.openGate(id) !== false) appliedGates.add(id);
    }
  }

  function resetExpedition() {
    recallRemaining = recallDuration = lastDepth = tripDepth = 0;
    recallSiteId = null;
    leftStation = false;
    lastDrillHint = simTick - 120;
  }

  function makeWorld(edits, restoreSite = HOME_SITE, navigation = null) {
    world = new World(seed, { level: view.endlessLevel || 0 });
    appliedGates = new Set();
    lastPhysicalSiteId = null;
    guideCache = null;
    if (edits) world.restoreMined?.(edits);
    const initial = world.site?.(restoreSite) || world.activeSite;
    if (initial?.id && initial.id !== siteId()) world.activateSite?.(initial.id);
    visitedSiteIds = new Set((navigation?.visitedSiteIds ?? []).filter(id => world.site?.(id)));
    checkpointSiteId = world.site?.(navigation?.checkpointId)?.id ?? initial?.id ?? HOME_SITE;
    syncGates();
    engine = new Engine(world);
    rememberCheckpoint(checkpointSiteId);
    engine.respawn(stats);
    if (navigation?.position && engine.restorePosition(navigation.position, stats)) {
      // A safe pose may be in the connector itself, outside every district.
      const actual = physicalSite()?.id;
      if (actual && actual !== siteId()) world.activateSite(actual);
    } else if (checkpointSiteId !== siteId()) {
      // Unknown, blocked, flooded or damaged position: preserve the saved HP
      // and cargo, but start at the validated station instead.
      world.activateSite?.(checkpointSiteId);
    }
    rememberSite(siteId());
    simTick = 0;
    resetExpedition();
    followCamera(true);
    hudDirty = true;
  }

  function nearShop() { return stationNearby() !== null; }

  function depth() {
    const p = engine.player;
    const floor = world.localSurfaceY ?? world.activeSite?.surfaceY ?? world.surfaceY ?? world.spawn.y + p.h;
    return Math.max(0, Math.floor(p.y + p.h - floor));
  }

  function finale() {
    return view.needsFinale === true;
  }

  function leaveDistrict(via) {
    if (!lastPhysicalSiteId) return;
    const id = lastPhysicalSiteId;
    lastPhysicalSiteId = null;
    guideCache = null;
    handleEvent({ type: 'leave', zone: id, site: id, id, via });
  }

  function arrive(id = physicalSite()?.id, via = 'walk') {
    if (!id || !world.site?.(id)) return;
    if (lastPhysicalSiteId && lastPhysicalSiteId !== id) leaveDistrict(via);
    lastPhysicalSiteId = id;
    guideCache = null;
    rememberSite(id);
    handleEvent({ type: 'visit', zone: id, site: id, id, via });
  }

  function activeInteraction() {
    const ids = view.interactionIds;
    if (Array.isArray(ids) && !ids.length) return null;
    return engine.getNearbyStorySite?.(ids) ?? null;
  }

  function interactionPrompt() {
    const point = activeInteraction();
    if (point) {
      return {
        kind: 'story', siteId: point.id,
        label: view.storyInteraction?.panelId ? 'Разобрать улику' : point.prompt ?? point.label ?? point.name ?? 'Изучить улику',
        x: point.x, y: point.y,
      };
    }
    const station = stationNearby();
    return station ? { kind: 'shop', label: 'Мастерская', siteId: station.siteId ?? station.id } : null;
  }

  function canTravelHere() {
    return screen === 'game' && nearShop() && !paused && !shopOpen && !investigation.isOpen() && !view.flashback && !finale();
  }

  function travel(id) {
    if (!canTravelHere()) {
      notify(touchHint('Перейти можно у подъёмника. Маяк (R) вернёт туда с грузом.',
        'Перейти можно у подъёмника. Нажми «Маяк», чтобы вернуться с грузом.'));
      return;
    }
    const from = stationNearby();
    if (id === (from?.siteId ?? from?.id)) return;
    if (typeof id !== 'string' || !world.site?.(id)) {
      notify('Этого района нет в атласе.');
      return;
    }
    const outcome = campaign.action('travel', id);
    if (!outcome?.ok) {
      notify(outcome?.message || 'Этого района нет в атласе.');
      return;
    }
    const destination = world.activateSite?.(id);
    if (!destination) {
      notify('Не удалось перейти в другой район.');
      return;
    }
    syncGates();
    engine.enterSite(stats);
    rememberCheckpoint(id);
    guideCache = null;
    clearInput();
    resetExpedition();
    followCamera(true);
    arrive(id, 'transit');
    if (!view.flashback) notify('Ты в районе «' + (destination.name ?? id) + '».');
    sound('teleport');
    saveNow();
  }

  function recordReturn(via) {
    if (!leftStation && via !== 'recall') return;
    const near = stationNearby();
    const zone = near?.siteId ?? near?.id ?? siteId();
    const cargo = view.inventory.filter(item => item.count > 0).map(({ id, count }) => ({ id, count }));
    const maxDepth = tripDepth;
    leftStation = false;
    tripDepth = 0;
    handleEvent({ type: 'return', zone, site: zone, id: zone, via, count: view.bagUsed, cargo, depth: maxDepth, peakDepth: maxDepth });
  }

  function frozen() {
    return screen !== 'game' || paused || shopOpen || investigation.isOpen() || !!view.flashback || finale() || !!ui.isLocalModalOpen?.();
  }

  function handleStoryInteraction(proof) {
    const event = engine.interact?.(view.storyInteraction ?? view.interactionIds);
    if (event?.ok === false) {
      notify(event.message);
      return true;
    }
    if (!event?.type) return false;
    if (event.message) notify(event.message);
    if (proof) handleEvent({ ...event, panelProof: proof.id, panelSolution: proof });
    else handleEvent(event);
    clearInput();
    scheduleSave();
    return true;
  }

  function completeInvestigation(id, proof) {
    if (screen !== 'game' || paused || shopOpen || view.flashback || finale() ||
        view.storyInteraction?.panelId !== id || !validateInvestigation(id, proof)) return;
    if (!activeInteraction() || !handleStoryInteraction(proof)) notify('Вернись к панели расследования.');
  }

  function interact() {
    if (screen !== 'game' || paused || investigation.isOpen() || view.flashback || finale()) return;
    if (shopOpen) {
      shopOpen = false;
      clearInput();
      hudDirty = true;
      return;
    }
    const point = activeInteraction();
    if (point) {
      const panel = view.storyInteraction?.panelId;
      if (panel) {
        clearInput();
        if (!investigation.open(panel)) notify('Эту панель пока нельзя открыть.');
        return;
      }
      if (handleStoryInteraction()) return;
    }
    if (!nearShop()) {
      notify(touchHint('Мастерская у подъёмника. Маяк (R) вернёт с грузом.',
        'Мастерская у подъёмника. Туда вернёт «Маяк».'));
      return;
    }
    shopOpen = true;
    clearInput();
    engine.player.maxHp = stats.maxHp;
    engine.player.hp = stats.maxHp;
    sound('start');
    hudDirty = true;
    scheduleSave();
  }

  function recall() {
    if (frozen() || recallRemaining > 0) return;
    if (nearShop()) {
      notify(touchHint('Ты уже у подъёмника. Открыть мастерскую: E.', 'Ты уже у подъёмника. Нажми «Мастерская».'));
      return;
    }
    const level = clamp(Math.floor(stats.recallLevel || 0), 0, RECALL_DELAYS.length - 1);
    recallSiteId = checkpointSiteId;
    recallRemaining = recallDuration = numeric(stats.recallDelay)
      ? clamp(stats.recallDelay, 0.1, 8) : RECALL_DELAYS[level];
    notify('Маяк возвращает к подъёмнику…', recallDuration);
    sound('pulse');
  }

  function useCheckpoint(id = checkpointSiteId) {
    const chosen = world.site?.(id)?.id ?? world.site?.(checkpointSiteId)?.id ?? HOME_SITE;
    if (chosen !== siteId()) world.activateSite?.(chosen);
    rememberCheckpoint(chosen);
    guideCache = null;
    return chosen;
  }

  function finishRecall() {
    const destination = useCheckpoint(recallSiteId ?? checkpointSiteId);
    recallRemaining = recallDuration = 0;
    recallSiteId = null;
    engine.recall();
    if (destination !== lastPhysicalSiteId) arrive(destination, 'recall');
    followCamera(true);
    sound('teleport');
    recordReturn('recall');
    if (!view.flashback) notify('Ты у подъёмника. Весь груз на месте.');
    scheduleSave();
  }

  function onAction(action) {
    const { type, id } = typeof action === 'string' ? { type: action } : action ?? {};
    if (type === 'start') {
      if (screen !== 'title') return;
      screen = 'game';
      clearInput();
      sound('start');
      arrive();
      if (!view.flashback && !finale()) {
        if (oldSnapshot) notify(touchHint('Прежний прогресс сохранён. Новое расследование в журнале (J).',
          'Прежний прогресс сохранён. Новое расследование в журнале наверху.'), 5);
        else notify(touchHint('Текущая задача в журнале (J). Поговорить или осмотреть объект рядом: E.',
          'Текущая задача в журнале наверху. Чтобы двигаться, веди джойстик слева.'));
      }
      saveNow();
      hudDirty = true;
      return;
    }
    if (type === 'toggle-story-arrows') {
      storyArrows = !storyArrows;
      guideCache = null;
      hudDirty = true;
      saveNow();
      return;
    }
    if (type === 'toggle-mute') {
      muted = !muted;
      if (!muted) sound('start');
      hudDirty = true;
      scheduleSave();
      return;
    }
    if (type === 'reset') {
      if (!paused && screen !== 'title') return;
      screen = 'title';
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = 0;
      try {
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(LEGACY_BACKUP_KEY);
      } catch {}
      oldSnapshot = null;
      seed = randomSeed();
      shaft = 0;
      hasSave = paused = shopOpen = false;
      storyArrows = false;
      toast = '';
      campaign = new Campaign();
      refresh();
      clearInput();
      makeWorld();
      return;
    }
    if (screen !== 'game') return;
    if (type === 'togglePause') {
      if (investigation.isOpen() || view.flashback || finale()) return;
      if (shopOpen) shopOpen = false;
      else paused = !paused;
      clearInput();
      hudDirty = true;
      if (paused) scheduleSave();
      return;
    }
    if (type === 'interact') { interact(); return; }
    if (type === 'recall') { recall(); return; }
    if (type === 'travel') { travel(id); return; }
    if (type === 'closeShop') {
      shopOpen = false;
      clearInput();
      hudDirty = true;
      return;
    }
    if (SHOP_ACTIONS.has(type)) {
      if (!shopOpen || !nearShop() || !!view.flashback || finale()) return;
    } else if (type === 'dismiss-flashback') {
      if (!view.flashback) return;
    } else if (type === 'start-endless') {
      if ((!finale() && !view.canStartEndless) || view.flashback) return;
    } else return;

    const outcome = campaign.action(type, id);
    refresh();
    if (!outcome) return;
    if (outcome.message) notify(outcome.message);
    if (outcome.ok) {
      if (type === 'sell-all') sound('sell');
      if (type === 'buy' || type === 'buy-company') sound('buy');
      if (type === 'buy') {
        engine.player.maxHp = stats.maxHp;
        engine.player.hp = stats.maxHp;
      }
      if (type === 'buy-company') shopOpen = false;
      if (outcome.advanceWorld) {
        shaft++;
        seed = nextSeed(seed, shaft);
        shopOpen = paused = false;
        makeWorld();
        arrive();
        sound('teleport');
      }
      clearInput();
      saveNow();
    }
  }

  function handleEvent(event) {
    if (!event?.type) return;
    if (event.type === 'pulse' || event.type === 'damage') sound(event.type);
    const details = {
      ...event, zone: event.zone ?? playerZone(), site: event.site ?? siteId(),
      actorZone: Object.hasOwn(event, 'actorZone') ? event.actorZone : lastPhysicalSiteId,
    };
    const outcome = campaign.handle(details);
    refresh();
    if (outcome?.message) notify(outcome.message);
    if (event.type === 'resource' && outcome?.ok !== false) sound('mine');
    if (event.type === 'room' && !outcome?.message) {
      const room = world.rooms?.find(item => item.id === event.id) ?? world.getRoomsNear?.(engine.player.x, engine.player.y, 128)?.find(item => item.id === event.id);
      if (room?.name) notify('Новое место: ' + room.name, 2.6);
    }
    if (event.type === 'death') {
      resetExpedition();
      const destination = useCheckpoint();
      engine.respawn(stats);
      if (destination !== lastPhysicalSiteId) arrive(destination, 'death');
      followCamera(true);
      clearInput();
      sound('death');
      if (!outcome?.message) notify('Тебя вернули к подъёмнику.');
      saveNow();
    } else if (outcome?.autosave || event.type === 'resource' || event.type === 'room') {
      scheduleSave();
    }
  }

  function step(input, aim, pressed) {
    simTick++;
    const eventInput = {
      ...input,
      jumpPressed: pressed.jumpPressed,
      pulsePressed: pressed.pulsePressed,
      aimX: aim ? aim.x + camera.x : null,
      aimY: aim ? aim.y + camera.y : null,
    };
    if (eventInput.pulsePressed && !stats.pulseLevel) notify('Импульс ещё не установлен. Модуль есть в мастерской.');
    const events = engine.step(STEP, eventInput, { ...stats, bagFree: Math.max(0, view.bagCapacity - view.bagUsed) }) ?? [];
    observeWalk();
    for (const event of events) handleEvent(event);
    const target = engine.drillTarget;
    if (eventInput.drill && target?.blocked && simTick - lastDrillHint >= 120 && !frozen()) {
      const hardness = HARDNESS[target.material];
      const label = MATERIAL_NAME[target.material] ?? 'Порода';
      const hint = target.reason === 'bag'
        ? touchHint('Рюкзак полон. Маяк (R) вернёт к подъёмнику с рудой.', 'Рюкзак полон. «Маяк» вернёт к подъёмнику с рудой.')
        : hardness > stats.drillPower && Number.isFinite(hardness)
          ? label + ': нужна мощность бура не ниже ' + hardness + '.'
          : hardness === Infinity ? 'Эту породу пробурить нельзя.' : '';
      if (hint) { lastDrillHint = simTick; notify(hint, 2.6); }
    }

    const currentDepth = depth();
    if (currentDepth >= lastDepth + 8) {
      lastDepth = Math.floor(currentDepth / 8) * 8;
      handleEvent({ type: 'depth', depth: currentDepth });
    }
    if (!nearShop()) {
      leftStation = true;
      tripDepth = Math.max(tripDepth, currentDepth);
    } else if (leftStation && recallRemaining <= 0) recordReturn('walk');

    if (recallRemaining > 0) {
      recallRemaining = Math.max(0, recallRemaining - STEP);
      if (recallRemaining <= 0) finishRecall();
    }
    // Liquids and loose material move at 30 Hz; collisions and controls run at 60 Hz.
    if (simTick % 2 === 0) {
      const physics = world.step(localPhysics(camera, engine.player, world));
      if (Array.isArray(physics)) for (const event of physics) handleEvent(event);
    }
    if (simTick % 480 === 0) scheduleSave();
  }

  function guideState(now) {
    const task = view.activeObjective ?? view.storyLog?.activeObjective;
    if (!storyArrows || screen !== 'game' || !task || view.flashback || finale()) return null;
    const player = engine.player;
    let oreTarget = null;
    if (task.event === 'resource' && lastPhysicalSiteId === task.zone) {
      // The expensive part is a nearby visible-ore probe. Revalidate the
      // actual marker, enemy position and route cheaply on each rendered frame.
      const key = [lastPhysicalSiteId, task.id, task.current, view.bagUsed, camera.w, camera.h].join(':');
      if (guideCache?.key !== key || now >= guideCache.until) {
        guideCache = {
          key, until: now + 250,
          target: navigationGuide.findLocalOre?.({
            world, view, currentSiteId: siteId(), player, area: camera, power: stats.drillPower,
          }) ?? null,
        };
      }
      oreTarget = guideCache.target ?? engine.drillTarget;
    }
    const raw = navigationGuide.resolveWaypoint?.({
      world, view, currentSiteId: siteId(), player, enemies: engine.enemies, oreTarget,
      checkpointSiteId, physicalSiteId: lastPhysicalSiteId,
    });
    return raw && numeric(raw.x) && numeric(raw.y) ? {
      ...raw,
      point: { x: raw.x, y: raw.y, label: raw.label, shortLabel: raw.shortLabel, siteId: raw.zone },
      mode: raw.mode === 'travel' || raw.kind === 'travel' ? 'travel' : 'on-site',
      text: raw.label,
    } : null;
  }

  function state(now) {
    const prompt = interactionPrompt();
    const canTravel = canTravelHere();
    return {
      screen, paused, shopOpen, nearShop: nearShop(), player: engine.player,
      campaign: view, depth: depth(), toast: now < toastUntil ? toast : '',
      frame: visualFrame, hasSave, muted, seed, shaft,
      atlas: world.atlas, currentSiteId: siteId(), physicalSiteId: lastPhysicalSiteId, checkpointSiteId,
      visitedSiteIds: [...visitedSiteIds], storyArrows, nav: guideState(now), canTravel,
      travelReason: canTravel ? '' : 'Чтобы перейти в другой район, подойди к подъёмнику на поверхности.',
      nearStoryInteraction: prompt?.kind === 'story', interactionPrompt: prompt,
      canNextMine: view.canNextMine === true && view.bagUsed === 0,
      pulseRemaining: engine.pulseRemaining ?? 0, pulseDuration: engine.pulseDuration ?? stats.pulseCooldown,
      extraction: engine.extraction ?? null, drillTarget: engine.drillTarget ?? null,
      recallRemaining, recallDuration,
      aimScreenX: pointer?.x ?? null, aimScreenY: pointer?.y ?? null,
      notice: storageFailed ? 'Прогресс не сохраняется в этом браузере.' : '',
    };
  }

  function render(now, dt, keepResizeAnchor = false) {
    if (!keepResizeAnchor) followCamera(false, dt);
    const data = state(now);
    ctx.fillStyle = '#161221';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    effects.reducedMotion = ui.prefersReducedMotion?.() === true;
    effects.frame = effects.reducedMotion ? 0 : visualFrame;
    ui.drawBackdrop?.(ctx, camera, world, effects.frame, data);
    world.draw(ctx, camera, effects);
    engine.draw(ctx, camera, ui.drawSprite, effects);
    ui.drawOverlay?.(ctx, data, camera);
    if (hudDirty || now - lastHud >= 70) {
      ui.update(data);
      lastHud = now;
      hudDirty = false;
    }
  }

  function frame(now) {
    if (sceneError) return;
    try {
      const dt = lastNow ? Math.min(0.12, Math.max(0, (now - lastNow) / 1000)) : STEP;
      lastNow = now;
      visualFrame = Math.floor(now * 0.06);
      sampledRect = null;
      const resized = adaptStage();
      const input = ui.readInput?.() ?? {};
      const rect = hasClientAim(input) || hasClientAim(fixedInput.drill)
        ? sampledRect ?? canvas.getBoundingClientRect() : null;
      const aim = stageAim(input, rect, camera);
      pointer = aim;
      if (input.interactPressed) interact();
      if (input.recallPressed) recall();
      if (frozen()) {
        accum = 0;
        fixedInput.clear();
      } else {
        fixedInput.capture(input);
        accum = Math.min(accum + dt, STEP * MAX_STEPS);
        let remaining = MAX_STEPS;
        while (accum >= STEP - 0.000001 && remaining-- > 0 && !frozen()) {
          accum = Math.max(0, accum - STEP);
          const pressed = fixedInput.take(input);
          const stepInput = pressed.source;
          step(stepInput, stepInput === input ? aim : stageAim(stepInput, rect, camera), pressed);
        }
      }
      if (!sceneMobile || resized || now - lastPaint >= MOBILE_DRAW_INTERVAL) {
        const drawDt = Number.isFinite(lastPaint) ? Math.min(0.12, Math.max(0, (now - lastPaint) / 1000)) : dt;
        render(now, drawDt, resized && canvasLayout === 'desktop');
        lastPaint = now;
      }
      requestAnimationFrame(frame);
    } catch (error) {
      sceneError = true;
      showError(error);
    }
  }

  makeWorld(saved?.mined, saved?.activeSite, saved?.navigation);
  window.addEventListener('pagehide', saveNow);
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearInput();
      if (screen === 'game' && !frozen()) { paused = true; hudDirty = true; }
      saveNow();
    }
  });
  requestAnimationFrame(frame);
}

function showError(error) {
  console.error(error);
  const panel = document.createElement('section');
  panel.setAttribute('role', 'alert');
  panel.id = 'game-startup-error';
  panel.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;align-content:center;justify-items:center;gap:14px;padding:24px;background:#171224;color:#fff6df;text-align:center;font:16px system-ui';
  const title = document.createElement('strong');
  title.textContent = 'Не удалось запустить игру.';
  const message = document.createElement('span');
  message.textContent = 'Обнови страницу. Это не удалит сохранение.';
  const button = document.createElement('button');
  button.textContent = 'Обновить страницу';
  button.addEventListener('click', () => location.reload(), { once: true });
  panel.append(title, message, button);
  document.body.append(panel);
}

try { boot(); } catch (error) { showError(error); }

return {  };
})();
})();
