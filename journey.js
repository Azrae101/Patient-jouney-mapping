// Game view of the journey: I walk through a pixel map of Odense while the two feeling lines
// draw themselves underneath. All text and positions come from data.js (COLS, CURVE_NOW, CURVE_NEXT, GAME ...).
"use strict";
const $ = (id) => document.getElementById(id);
const NC = COLS.length;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const interp = (pts, x) => {
  for (let i = 0; i < pts.length - 1; i++) if (x >= pts[i].x && x <= pts[i + 1].x) { const k = (x - pts[i].x) / (pts[i + 1].x - pts[i].x); return pts[i].y + k * (pts[i + 1].y - pts[i].y); }
  return pts[pts.length - 1].y;
};
const dayOf = (t) => clamp(Math.floor(t), 0, NC - 1);
const nowLabel = (i) => (CURVE_NOW.find((p) => p.label && Math.min(NC - 1, Math.floor(p.x)) === i) || {}).label;
const HIDE_PINS = ["I know what's next"]; // possible-future labels shown on the poster but not in the game
const pinShown = (p) => p.pin && !HIDE_PINS.includes(p.pin);
const nextLabel = (i) => (CURVE_NEXT.find((p) => pinShown(p) && Math.min(NC - 1, Math.floor(p.x)) === i) || {}).pin;
const stageOf = (i) => STAGES.find((s) => i >= s.from && i <= s.to);

// ---- header
$("kicker").textContent = CONFIG.showName ? `a patient journey through Odense, by ${CONFIG.name}` : "a patient journey through Odense";
$("title").innerHTML = META.title.replace("mono", "<mark>mono</mark>");
$("privacy").textContent = GAME.homeNote;

// =====================================================================================
// Sprites. I am my own Stardew Valley character (images/me-*.png), on the map and in the rooms.
// Other people in the rooms are 16 x 32 pixel figures in the same style, drawn from text.
// =====================================================================================
const ME = {};
const meReady = Promise.all(["front", "back", "left", "right"].map((d) => new Promise((ok) => { const im = new Image(); im.onload = im.onerror = ok; im.src = `images/me-${d}.png`; ME[d] = im; })));
// my avatar shrunk back to sprite size, in a 16 x 32 frame like the other people in the rooms.
// The source pictures are screenshots at 6.25 screen pixels per game pixel, so they hold a
// 14 x 28 sprite. Each small pixel takes the most common colour in the middle of its cell,
// which keeps both eyes the same size (squeezing it into 16 x 32 made one eye a 2-pixel blob).
const AV = document.createElement("canvas"); AV.width = 16; AV.height = 32;
const SPRITE_CELL = 6.25;
function pixelGrid(im, cell) {
  const sw = im.naturalWidth, sh = im.naturalHeight, w = Math.round(sw / cell), h = Math.round(sh / cell);
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  let src;
  try {
    const k = document.createElement("canvas"); k.width = sw; k.height = sh; const kg = k.getContext("2d");
    kg.drawImage(im, 0, 0); src = kg.getImageData(0, 0, sw, sh).data;
  } catch (e) { g.drawImage(im, 0, 0, w, h); return c; } // file:// blocks pixel reading: fall back
  const out = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = (x + 0.5) * cell, cy = (y + 0.5) * cell; // sample the middle of the cell, away from its edges
    const count = new Map(); let clear = 0, n = 0;
    for (let yy = Math.floor(cy - 1.5); yy <= Math.floor(cy + 1.5); yy++) for (let xx = Math.floor(cx - 1.5); xx <= Math.floor(cx + 1.5); xx++) {
      if (xx < 0 || yy < 0 || xx >= sw || yy >= sh) continue;
      const i = (yy * sw + xx) * 4; n++;
      if (src[i + 3] < 128) { clear++; continue; }
      const key = (src[i] << 16) | (src[i + 1] << 8) | src[i + 2];
      count.set(key, (count.get(key) || 0) + 1);
    }
    if (clear * 2 > n) continue;
    let best = 0, bn = -1; for (const [key, v] of count) if (v > bn) { bn = v; best = key; }
    const o = (y * w + x) * 4; out.data[o] = best >> 16; out.data[o + 1] = (best >> 8) & 255; out.data[o + 2] = best & 255; out.data[o + 3] = 255;
  }
  g.putImageData(out, 0, 0); return c;
}
// general shrink for pictures without a known grid (Comfort Kit items, buildings):
// each small pixel takes the colour that covers most of its block in the big picture.
function pixelDown(im, w, h) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  const sw = im.naturalWidth, sh = im.naturalHeight;
  let src;
  try {
    const k = document.createElement("canvas"); k.width = sw; k.height = sh; const kg = k.getContext("2d");
    kg.drawImage(im, 0, 0); src = kg.getImageData(0, 0, sw, sh).data;
  } catch (e) { g.drawImage(im, 0, 0, w, h); return c; } // file:// blocks pixel reading: fall back
  const out = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.floor((x * sw) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * sw) / w));
    const y0 = Math.floor((y * sh) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * sh) / h));
    const count = new Map(); let clear = 0, n = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      const i = (yy * sw + xx) * 4; n++;
      if (src[i + 3] < 128) { clear++; continue; }
      const key = (src[i] << 16) | (src[i + 1] << 8) | src[i + 2];
      count.set(key, (count.get(key) || 0) + 1);
    }
    if (clear * 2 > n) continue;
    let best = 0, bn = -1; for (const [key, v] of count) if (v > bn) { bn = v; best = key; }
    const o = (y * w + x) * 4; out.data[o] = best >> 16; out.data[o + 1] = (best >> 8) & 255; out.data[o + 2] = best & 255; out.data[o + 3] = 255;
  }
  g.putImageData(out, 0, 0); return c;
}
const AV_TOP = 4; // the 14 x 28 sprite stands at the bottom centre of the 16 x 32 frame
meReady.then(() => { const g = AV.getContext("2d"); g.imageSmoothingEnabled = false; const sp = pixelGrid(ME.front, SPRITE_CELL); g.drawImage(sp, (16 - sp.width) >> 1, 32 - sp.height); AV.ready = true; });

// the Comfort Kit items (images/kit/, from Comfort-kit-items/), shrunk to room size
const KITSIZE = { tv: [20, 30], headphones: [17, 13], schedule: [12, 17], "sleep-mask": [12, 5], "ice-lollies": [13, 6], "numbing-cream": [8, 11] };
const KITPX = {};
const kitName = (k) => k.img.split("/").pop().replace(".png", "");
KIT.forEach((k) => { const im = new Image(); im.onload = () => { const [w, h] = KITSIZE[kitName(k)]; KITPX[kitName(k)] = pixelDown(im, w, h); if (window.__ready) updateDay(true); }; im.src = k.img; });

const OL = "#3b2416"; // the dark brown outline used on everything
const PERSON = [
  "................", ".....oooooo.....", "....ohhhhhho....", "...ohhhhhhhho...", "..ohhhhhhhhhho..", "..ohhHhhhhHhho..",
  "..ohssssssssho..", "..osssssssssso..", "..ossessssesso..", "..ossessssesso..", "..ocssssssssco..", "...osssmmssso...",
  "....osssssso....", ".....oossoo.....", "..oTTTTTTTTTTo..", "..oTTTTTTTTTto..", ".oTToTTTTTTotto.", ".oTToTTTTTTotto.",
  ".oTToTTTTTTotto.", ".oTToTTTTTTotto.", ".osoTTTTTTTToso.", ".oooBBBBBBBBooo.", "...oBBBBBBBBo...", "...oBBBBBBBbo...",
  "...oBBBooBBbo...", "...oBBBooBBbo...", "...oBBBooBBbo...", "...oBBBooBBbo...", "...oBBBooBBbo...", "...oFFFooFFFo...",
  "...oFFFooFFFo...", "....ooo..ooo....",
];
const WHO = {
  nurse: { h: "#5a3a24", s: "#f1c9a5", T: "#f4f7f9", B: "#8cc4d4", F: "#f4f7f9" },
  doctor: { h: "#9a9a9a", s: "#f1c9a5", T: "#ffffff", B: "#4a5a70", F: "#3a2a20", coat: true },
  mum: { h: "#8a5a3a", s: "#f6d6bc", T: "#6c9a5a", B: "#3d4a6c", F: "#5a3a24", long: true },
  dad: { h: "#6b4a2a", s: "#f1c9a5", T: "#b84a3a", B: "#3d4a6c", F: "#3a2a20" },
  patient: { h: "#2a2a2a", s: "#e8b894", T: "#8aa4c8", B: "#5a5a5a", F: "#3a2a20" },
};
const shade = (hex, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
function makePerson(p) {
  const c = document.createElement("canvas"); c.width = 16; c.height = 32;
  const g = c.getContext("2d"), rows = PERSON.map((r) => [...r]);
  if (p.long) for (let y = 6; y < 14; y++) { rows[y][2] = "h"; rows[y][13] = "h"; rows[y][1] = "o"; rows[y][14] = "o"; }
  if (p.coat) for (let y = 21; y < 24; y++) rows[y] = [..."..oTTTTTTTTTTo.."];
  const pal = { o: OL, h: p.h, H: shade(p.h, 0.75), s: p.s, e: "#2a1d14", c: "#f2a093", m: "#b05a4a", T: p.T, t: shade(p.T, 0.82), B: p.B, b: shade(p.B, 0.78), F: p.F };
  rows.forEach((r, y) => r.forEach((ch, x) => { if (ch !== ".") { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}
const NPC = Object.fromEntries(Object.entries(WHO).map(([k, p]) => [k, makePerson(p)]));

// walk cycle in the style of the game: stand, left step, stand, right step.
// On a step one boot lifts a pixel and the body bobs up; seen from the side, the legs spread.
const LEG_ROW = 27; // first row of the boots in the 16 x 32 sprite
const WALK = {};
meReady.then(() => ["front", "back", "left", "right"].forEach((d) => {
  const im = ME[d], w = Math.max(16, Math.round((im.naturalWidth * 32) / im.naturalHeight));
  const base = document.createElement("canvas"); base.width = w; base.height = 32;
  const bg = base.getContext("2d"); bg.imageSmoothingEnabled = false; bg.drawImage(pixelDown(im, w, 32), 0, 0);
  const frame = (step) => {
    const c = document.createElement("canvas"); c.width = w; c.height = 32; const g = c.getContext("2d");
    const bob = step ? 1 : 0, half = Math.floor(w / 2), legH = 32 - LEG_ROW;
    g.drawImage(base, 0, 0, w, LEG_ROW, 0, -bob, w, LEG_ROW); // body
    if (!step) g.drawImage(base, 0, LEG_ROW, w, legH, 0, LEG_ROW, w, legH);
    else if (d === "left" || d === "right") { // legs spread: front leg forward, back leg back
      const fwd = d === "right" ? 1 : -1;
      g.drawImage(base, 0, LEG_ROW, half, legH, -fwd * step, LEG_ROW - bob, half, legH);
      g.drawImage(base, half, LEG_ROW, w - half, legH, half + fwd * step, LEG_ROW - bob, w - half, legH);
    } else { // one boot lifted
      const lift = (k) => (step === 1 ? k === 0 : k === 1) ? 2 : 0;
      g.drawImage(base, 0, LEG_ROW, half, legH - lift(0), 0, LEG_ROW - bob, half, legH - lift(0));
      g.drawImage(base, half, LEG_ROW, w - half, legH - lift(1), half, LEG_ROW - bob, w - half, legH - lift(1));
    }
    return c;
  };
  const s1 = frame(1), s0 = frame(0), s2 = d === "left" || d === "right" ? s1 : frame(2);
  WALK[d] = [s0, s1, s0, s2];
}));

// =====================================================================================
// Timeline: t runs from 0 to NC in calendar-column units, the same units as the curves.
// =====================================================================================
const PL = GAME.places;
const PLANNED = {}; // routes found on the map by planRoutes(), which keep clear of houses
const routeBetween = (a, b) => {
  if (PLANNED[`${a}-${b}`]) return PLANNED[`${a}-${b}`];
  if (PLANNED[`${b}-${a}`]) return [...PLANNED[`${b}-${a}`]].reverse();
  if (GAME.routes[`${a}-${b}`]) return GAME.routes[`${a}-${b}`];
  if (GAME.routes[`${b}-${a}`]) return [...GAME.routes[`${b}-${a}`]].reverse();
  return [[PL[a].x, PL[a].y], [PL[b].x, PL[b].y]];
};
const SEGS = [], WALKLEN = {};
const LEAD = 0.3; // share of the previous day spent already walking to the next event
function buildTimeline() {
SEGS.length = 0;
GAME.days.forEach((d, i) => {
  if (d.at) { SEGS.push({ t0: i, t1: i + 1, kind: "in", place: d.at }); return; }
  // The walk starts LEAD before the day begins, at the end of the previous event, so it sits
  // between the two events instead of only starting when the new one does.
  const prev = SEGS[SEGS.length - 1], lead = prev ? Math.min(LEAD, i - prev.t0 - 0.05) : 0;
  if (prev) prev.t1 = i - lead;
  const stops = d.walk, PRE = -lead, POST = 0.14, STAY = 0.2;
  const walks = [];
  for (let k = 0; k < stops.length - 1; k++) {
    const pts = routeBetween(stops[k], stops[k + 1]), cum = [0];
    for (let q = 1; q < pts.length; q++) cum.push(cum[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
    walks.push({ kind: "walk", pts, cum, len: cum[cum.length - 1] });
  }
  const stays = stops.length - 2, avail = 1 - PRE - POST, walkShare = Math.min(avail - stays * STAY, walks.length * (2 * lead + 0.2)); // each leg ends about halfway into the new day, then I stay
  const total = walks.reduce((s, w) => s + w.len, 0);
  let t = i + PRE;
  if (t > i) SEGS.push({ t0: i, t1: t, kind: "in", place: stops[0] });
  walks.forEach((w, k) => {
    if (k > 0) { SEGS.push({ t0: t, t1: t + STAY, kind: "in", place: stops[k] }); t += STAY; }
    const dur = (walkShare * w.len) / total; SEGS.push({ ...w, t0: t, t1: t + dur }); t += dur;
  });
  WALKLEN[i] = { len: total, share: walkShare };
  SEGS.push({ t0: t, t1: i + 1, kind: "in", place: stops[stops.length - 1] });
});
ALL_ROUTES = SEGS.filter((s) => s.kind === "walk").map((s) => s.pts);
}
let ALL_ROUTES = [];
buildTimeline();
function walkPos(s, dist) {
  let q = 1; while (q < s.cum.length - 1 && s.cum[q] < dist) q++;
  const [x0, y0] = s.pts[q - 1], [x1, y1] = s.pts[q], k = clamp((dist - s.cum[q - 1]) / (s.cum[q] - s.cum[q - 1] || 1), 0, 1);
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, dx: x1 - x0, dy: y1 - y0 };
}
function stateAt(t) {
  const s = SEGS.find((g) => t >= g.t0 && t < g.t1) || SEGS[SEGS.length - 1];
  if (s.kind === "in") return { walking: false, place: s.place, x: PL[s.place].x, y: PL[s.place].y };
  const dist = ((t - s.t0) / (s.t1 - s.t0)) * s.len, p = walkPos(s, dist);
  return { walking: true, dist, ...p };
}

// =====================================================================================
// State
// =====================================================================================
let T = 0, playing = false, view = "both", camMode = "follow";
const futureView = () => view === "future";

// =====================================================================================
// Map: the Odense Valley world (valley.js), an autumn version (October) and a winter version (snow).
// Without valley.js the older pixel map picture (GAME.map) is used.
// =====================================================================================
const mapImg = new Image();
let AUTUMN = null, WINTER = null, MW = 1440, MH = 784;
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// the world is drawn once, as two layers, and each season recolours its own copy
const LAYERS = {};
const copyOf = (src) => { const c = document.createElement("canvas"); c.width = src.width; c.height = src.height; c.getContext("2d").drawImage(src, 0, 0); return c; };
function seasonal(img, kind) {
  if (window.VALLEY) { // the ground and the objects on it are recoloured each by their own rules
    const c = copyOf(LAYERS.ground), o = copyOf(LAYERS.objects);
    recolour(c, kind, "ground"); recolour(o, kind, "objects");
    c.getContext("2d").drawImage(o, 0, 0); return c;
  }
  const c = document.createElement("canvas"); c.width = MW; c.height = MH;
  c.getContext("2d").drawImage(img, 0, 0);
  return recolour(c, kind, "map");
}
// layer "map": a flat picture, where dark green means tree tops; "ground" has no trees; "objects" no grass
function recolour(c, kind, layer) {
  const g = c.getContext("2d");
  let id;
  try { id = g.getImageData(0, 0, MW, MH); } catch (e) {
    // opened from file:// in a strict browser: tint instead of recolouring pixel by pixel
    g.globalCompositeOperation = kind === "winter" ? "screen" : "soft-light";
    g.fillStyle = kind === "winter" ? "rgba(190,210,230,.55)" : "rgba(230,140,40,.45)"; g.fillRect(0, 0, MW, MH);
    return c;
  }
  const d = id.data, TREE = layer === "map" ? 0.38 : layer === "objects" ? 2 : -1, WTREE = layer === "map" ? 0.36 : layer === "objects" ? 2 : -1;
  const LEAF = [[214, 120, 46], [196, 78, 44], [226, 178, 58], [150, 140, 52], [96, 128, 58]];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = (y * MW + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
    if (!d[i + 3]) continue;
    const green = gg > r + 14 && gg > b + 14, water = b > r + 40 && b > gg + 10, lum = (r * 0.3 + gg * 0.59 + b * 0.11) / 255;
    if (kind === "autumn") {
      if (!green) continue;
      if (layer === "objects" && b > r + 12) continue; // fir trees stay green
      if (lum < TREE) { // tree canopies: patches of orange, red and yellow, some still green
        const L = LEAF[Math.floor(hash(x >> 3, y >> 3) * LEAF.length)], k = layer === "map" ? lum / 0.3 : 0.55 + lum * 0.9;
        d[i] = L[0] * k; d[i + 1] = L[1] * k; d[i + 2] = L[2] * k;
      } else { // grass turns olive
        d[i] = r * 0.55 + 150 * 0.45 * lum * 1.6; d[i + 1] = gg * 0.8 + 10; d[i + 2] = b * 0.7;
      }
    } else {
      if (green && lum < WTREE) { // trees: dark evergreen with snow on top
        const snow = layer === "map" ? hash(x, y >> 1) < 0.35 : lum > 0.5 || (lum > 0.4 && hash(x >> 1, y >> 1) < 0.3);
        d[i] = snow ? 236 : 54 + lum * 60; d[i + 1] = snow ? 242 : 82 + lum * 70; d[i + 2] = snow ? 248 : 72 + lum * 60;
      } else if (green) { // snow, shaded by the grass texture underneath
        const v = 214 + lum * 44; d[i] = v - 6; d[i + 1] = v; d[i + 2] = v + 8;
      } else if (water) { d[i] = 150; d[i + 1] = 190; d[i + 2] = 222; }
      else { d[i] = r * 0.8 + 45; d[i + 1] = gg * 0.8 + 48; d[i + 2] = b * 0.8 + 55; }
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}

// ---- routes that follow paths and roads and never cross a house.
// Without valley.js the map picture is read in 4 x 4 pixel cells: grass, path or road, trees, water, or building.
// A* finds the cheapest way through the points given in GAME.routes, keeping a margin from buildings.
let CELL = 4;
// The Odense Valley world says directly what each spot is: its tiles (grass, paving, dirt, road, water)
// and the footprints of houses, trees and bushes. Cells are half a tile.
function valleyKinds() {
  const V = window.VALLEY; CELL = V.TS / 2;
  const CW = Math.ceil(MW / CELL), CH = Math.ceil(MH / CELL), kind = new Uint8Array(CW * CH);
  for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
    const t = V.tileAt(Math.floor((cx * CELL) / V.TS), Math.floor((cy * CELL) / V.TS));
    kind[cy * CW + cx] = t === 5 ? 4 : t >= 2 ? 1 : 0; // water can not be walked; bridges are road tiles
  }
  V.solids.forEach(([x, y, w, h]) => {
    for (let cy = Math.floor(y / CELL); cy <= Math.floor((y + h - 1) / CELL); cy++) for (let cx = Math.floor(x / CELL); cx <= Math.floor((x + w - 1) / CELL); cx++)
      if (cx >= 0 && cy >= 0 && cx < CW && cy < CH) kind[cy * CW + cx] = 4;
  });
  return { kind, CW, CH };
}
function planRoutes(img) {
  let CW, CH, N, kind;
  if (window.VALLEY) { ({ kind, CW, CH } = valleyKinds()); N = CW * CH; } else {
  const c = document.createElement("canvas"); c.width = MW; c.height = MH;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  let d; try { d = g.getImageData(0, 0, MW, MH).data; } catch (e) { return false; } // file:// : keep the routes from data.js
  CW = Math.ceil(MW / CELL); CH = Math.ceil(MH / CELL); N = CW * CH;
  const cls = (r, gg, b) => {
    if (b > r + 40 && b > gg) return 3; // water
    if (gg > r + 10 && gg >= b) return (r * 0.3 + gg * 0.59 + b * 0.11) / 255 < 0.36 ? 2 : 0; // trees, grass
    if (Math.abs(r - gg) < 14 && Math.abs(gg - b) < 14 && r > 80 && r < 172) return 1; // road
    if (r >= 140 && r <= 215 && gg / r >= 0.635 && gg / r <= 0.82 && b / gg >= 0.45 && b / gg <= 0.7) return 1; // dirt path, all its browns (orange roofs are redder)
    return 4; // a building, or anything else that is not ground
  };
  kind = new Uint8Array(N);
  for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) {
    const n = [0, 0, 0, 0, 0];
    for (let y = cy * CELL; y < Math.min(MH, cy * CELL + CELL); y++) for (let x = cx * CELL; x < Math.min(MW, cx * CELL + CELL); x++) { const i = (y * MW + x) * 4; n[cls(d[i], d[i + 1], d[i + 2])]++; }
    // single flowers are not buildings: a cell is a building when almost half of it is
    kind[cy * CW + cx] = n[4] >= 7 ? 4 : n[3] >= 8 ? 3 : n[1] >= 6 ? 1 : n[2] >= 8 ? 2 : 0;
  }
  // the wooden signs painted on the map are not ground either
  (GAME.noWalk || []).forEach(([x0, y0, x1, y1]) => { for (let y = Math.floor(y0 / CELL); y <= Math.floor(y1 / CELL); y++) for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) if (x >= 0 && y >= 0 && x < CW && y < CH) kind[y * CW + x] = 4; });
  // a lone flower or stone is not a building: drop specks with fewer than 3 building cells around them
  const speck = [];
  for (let i = 0; i < N; i++) if (kind[i] === 4) {
    const x = i % CW, y = (i / CW) | 0; let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < CW && y + dy < CH && kind[(y + dy) * CW + x + dx] === 4) n++;
    if (n < 3) speck.push(i);
  }
  speck.forEach((i) => (kind[i] = 0));
  }
  // blocked: buildings plus one cell around them; the next ring is allowed but avoided
  const blocked = new Uint8Array(N), near = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (kind[i] === 4) {
    const x = i % CW, y = (i / CW) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue;
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) blocked[Y * CW + X] = 1; else near[Y * CW + X] = 1;
    }
  }
  const COST = [2, 1, 3.5, 25];
  const cost = (i) => COST[kind[i] === 4 ? 0 : kind[i]] + (near[i] ? 3 : 0);
  const free = (x, y) => x >= 0 && y >= 0 && x < CW && y < CH && !blocked[y * CW + x];
  // the open ground of the town: the largest connected free area (not a pocket inside a building)
  const comp = new Int32Array(N).fill(-1); let main = -1, mainSize = 0;
  for (let i = 0, id = 0; i < N; i++) if (!blocked[i] && comp[i] < 0) {
    const q = [i]; comp[i] = id; let n = 0;
    while (q.length) { const j = q.pop(); n++; const x = j % CW, y = (j / CW) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const X = x + dx, Y = y + dy, k = Y * CW + X; if (free(X, Y) && comp[k] < 0) { comp[k] = id; q.push(k); } }); }
    if (n > mainSize) { mainSize = n; main = id; } id++;
  }
  const open = (x, y) => free(x, y) && comp[y * CW + x] === main;
  const snap = ([px, py]) => { // nearest open cell, preferring the street in front of (below) a door
    const x0 = Math.floor(px / CELL), y0 = Math.floor(py / CELL); let best = null, bd = Infinity;
    for (let dy = -16; dy <= 16; dy++) for (let dx = -16; dx <= 16; dx++) if (open(x0 + dx, y0 + dy)) { const dd = Math.hypot(dx, dy) + (dy < 0 ? 2 : 0); if (dd < bd) { bd = dd; best = [x0 + dx, y0 + dy]; } }
    return best || [x0, y0];
  };
  function astar([sx, sy], [tx, ty]) {
    const gS = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const heap = [], push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const s = sy * CW + sx, t = ty * CW + tx, h = (x, y) => Math.hypot(x - tx, y - ty);
    gS[s] = 0; push(h(sx, sy), s);
    while (heap.length) {
      const [, i] = pop(); if (done[i]) continue; done[i] = 1; if (i === t) break;
      const x = i % CW, y = (i / CW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const X = x + dx, Y = y + dy;
        if (!free(X, Y) || (dx && dy && (!free(x + dx, y) || !free(x, y + dy)))) continue; // no cutting corners past a house
        const j = Y * CW + X, ng = gS[i] + cost(j) * (dx && dy ? Math.SQRT2 : 1);
        if (ng < gS[j]) { gS[j] = ng; from[j] = i; push(ng + h(X, Y), j); }
      }
    }
    if (from[t] < 0 && s !== t) return null;
    const out = []; for (let i = t; i >= 0; i = i === s ? -1 : from[i]) out.push([(i % CW) * CELL + CELL / 2, ((i / CW) | 0) * CELL + CELL / 2]);
    return out.reverse();
  }
  // straighten the staircase of cells, but never across a blocked cell
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; if (!free(Math.floor(x / CELL), Math.floor(y / CELL))) return false; } return true; };
  function simplify(pts, eps = 3) {
    if (pts.length < 3) return pts;
    const [a, b] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let mi = 0, md = -1;
    for (let k = 1; k < pts.length - 1; k++) { const dd = Math.abs((b[0] - a[0]) * (a[1] - pts[k][1]) - (a[0] - pts[k][0]) * (b[1] - a[1])) / L; if (dd > md) { md = dd; mi = k; } }
    if (md <= eps && clear(a, b)) return [a, b];
    return [...simplify(pts.slice(0, mi + 1), eps).slice(0, -1), ...simplify(pts.slice(mi), eps)];
  }
  Object.entries(GAME.routes).forEach(([key, via]) => {
    let cells = [];
    for (let k = 0; k < via.length - 1; k++) {
      const leg = astar(snap(via[k]), snap(via[k + 1]));
      if (!leg) { console.warn("no clear route for", key); return; }
      cells = cells.concat(k ? leg.slice(1) : leg);
    }
    PLANNED[key] = [via[0], ...simplify(cells), via[via.length - 1]]; // from door to door
  });
  return true;
}

const mapCv = $("map"), mctx = mapCv.getContext("2d");
let K = 1; // canvas pixels per CSS pixel (stage scale x devicePixelRatio)
const FOLLOW_Z = window.VALLEY ? 2.4 : 1.85, SP = 1.35; // map zoom when following me; sprite pixel size in map pixels
const cam = { x: PL.home.x, y: PL.home.y, z: FOLLOW_Z };
const DIALOG_H = 150; // the dialog box covers the bottom of the map
const fitZ = () => Math.min(mapCv.clientWidth / MW, (mapCv.clientHeight - DIALOG_H) / MH); // whole map, above the dialog box

// walked trail up to time t, as map points
function trailUpTo(t) {
  const lines = [];
  SEGS.forEach((s) => {
    if (s.kind !== "walk" || t <= s.t0) return;
    if (t >= s.t1) { lines.push(s.pts); return; }
    const dist = ((t - s.t0) / (s.t1 - s.t0)) * s.len, p = walkPos(s, dist), pts = [];
    for (let q = 0; q < s.pts.length && s.cum[q] < dist; q++) pts.push(s.pts[q]);
    pts.push([p.x, p.y]); lines.push(pts);
  });
  return lines;
}

// snowflakes in winter
const PARTS = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8, p: Math.random() * 6.28 }));

function signBox(g, text, x, y, size) {
  g.font = `700 ${size}px "Pixelify Sans"`;
  const w = g.measureText(text).width + size * 1.1, h = size * 1.55;
  g.fillStyle = "#4a2a14"; g.fillRect(x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6);
  g.fillStyle = "#b9824a"; g.fillRect(x - w / 2, y - h / 2, w, h);
  g.fillStyle = "#d49a5c"; g.fillRect(x - w / 2, y - h / 2, w, 2);
  g.fillStyle = "#3a2010"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, y + 1);
  return w;
}
function badges(g, nums, x, y, r) {
  nums.split(" ").forEach((n, k) => {
    const cx = x + k * (r * 2 + 3);
    g.beginPath(); g.arc(cx, y, r, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#1b1b1b"; g.stroke();
    g.fillStyle = "#1b1b1b"; g.font = `800 ${r * 1.2}px Archivo`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, cx, y + 1);
  });
}
function bubble(g, text, x, y, future, scale) {
  g.font = future ? `${24 * scale}px Caveat` : `600 ${16 * scale}px Archivo`;
  const w = g.measureText(text).width + 22 * scale, h = 32 * scale, bx = x - w / 2, by = y - h - 12 * scale;
  g.fillStyle = "#fff"; g.strokeStyle = future ? "#2b3fcf" : "#1b1b1b"; g.lineWidth = 2.5 * scale;
  g.setLineDash(future ? [6 * scale, 4 * scale] : []);
  g.beginPath(); g.roundRect(bx, by, w, h, 8 * scale); g.fill(); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.moveTo(x - 7 * scale, by + h - 1); g.lineTo(x, by + h + 10 * scale); g.lineTo(x + 7 * scale, by + h - 1); g.fill();
  g.beginPath(); g.moveTo(x - 7 * scale, by + h); g.lineTo(x, by + h + 10 * scale); g.lineTo(x + 7 * scale, by + h); g.stroke();
  g.fillStyle = future ? "#2b3fcf" : "#1b1b1b"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x, by + h / 2 + 1);
  return by;
}

let lastFrame = performance.now(), dragging = null;
function drawMap(dt, now) {
  const cw = mapCv.width, ch = mapCv.height, st = stateAt(T), di = dayOf(T);
  // camera target
  const dialogH = DIALOG_H; // keep me above the dialog box
  if (camMode === "follow") { const tz = FOLLOW_Z; cam.z += (tz - cam.z) * Math.min(1, dt * 3); const tx = st.x, ty = st.y - 20 + dialogH / 2 / cam.z; cam.x += (tx - cam.x) * Math.min(1, dt * 3); cam.y += (ty - cam.y) * Math.min(1, dt * 3); }
  if (camMode === "all") { const tz = fitZ(); cam.z += (tz - cam.z) * Math.min(1, dt * 4); cam.x += (MW / 2 - cam.x) * Math.min(1, dt * 4); cam.y += (MH / 2 + DIALOG_H / 2 / cam.z - cam.y) * Math.min(1, dt * 4); }
  cam.z = clamp(cam.z, fitZ(), 6);
  const hw = mapCv.clientWidth / 2 / cam.z, hh = mapCv.clientHeight / 2 / cam.z;
  const hb = hh - DIALOG_H / cam.z; // the map may end at the top of the dialog box
  cam.x = clamp(cam.x, Math.min(hw, MW / 2), Math.max(MW - hw, MW / 2)); cam.y = clamp(cam.y, Math.min(hh, MH / 2), Math.max(MH - hb, MH / 2 + DIALOG_H / 2 / cam.z));
  const Z = cam.z * K, ox = cw / 2 - cam.x * Z, oy = ch / 2 - cam.y * Z;
  const toS = (x, y) => [ox + x * Z, oy + y * Z];

  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.fillStyle = "#2f5a24"; mctx.fillRect(0, 0, cw, ch);
  if (!AUTUMN) return;
  mctx.setTransform(Z, 0, 0, Z, ox, oy);
  mctx.imageSmoothingEnabled = cam.z < 1.2;
  const winterA = clamp((T - (NC - 1)) / 0.12, 0, 1);
  mctx.drawImage(AUTUMN, 0, 0);
  if (winterA > 0 && WINTER) { mctx.globalAlpha = winterA; mctx.drawImage(WINTER, 0, 0); mctx.globalAlpha = 1; }

  // the whole route, faint, then the part I have walked
  mctx.lineCap = "round"; mctx.lineJoin = "round";
  const path = (pts) => { mctx.beginPath(); pts.forEach(([x, y], k) => (k ? mctx.lineTo(x, y) : mctx.moveTo(x, y))); mctx.stroke(); };
  mctx.setLineDash([2 / cam.z, 9 / cam.z]); mctx.lineWidth = 4 / cam.z; mctx.strokeStyle = "rgba(255,255,255,.75)"; ALL_ROUTES.forEach(path);
  const fut = futureView();
  mctx.setLineDash([]); mctx.lineWidth = 9 / cam.z; mctx.strokeStyle = "rgba(255,255,255,.85)";
  const trail = trailUpTo(T); trail.forEach(path);
  mctx.lineWidth = 5 / cam.z; mctx.strokeStyle = fut ? "#2b3fcf" : "#1b1b1b";
  if (fut) mctx.setLineDash([1 / cam.z, 9 / cam.z]);
  trail.forEach(path); mctx.setLineDash([]);

  // home sign (GP and OUH already have signs on the map) and day numbers at each place
  signBox(mctx, PL.home.name.toUpperCase(), PL.home.x, PL.home.y + 22, 15); // below the house, so my marker and bubbles fit above it
  badges(mctx, PL.home.nums, PL.home.x + 46, PL.home.y + 22, 9);
  badges(mctx, PL.gp.nums, PL.gp.badge[0], PL.gp.badge[1], 10);
  badges(mctx, PL.ouh.nums, PL.ouh.badge[0], PL.ouh.badge[1], 10);

  // me
  let headY;
  if (st.walking) {
    const dir = Math.abs(st.dx) > Math.abs(st.dy) ? (st.dx < 0 ? "left" : "right") : st.dy > 0 ? "front" : "back";
    const frames = WALK[dir] || [ME[dir]], im = frames[Math.floor(st.dist / 8) % frames.length];
    const h = window.VALLEY ? 32 : 34, w = (im.width / im.height) * h; // in the valley one sprite pixel is one map pixel
    st.x = Math.round(st.x); st.y = Math.round(st.y);
    mctx.fillStyle = "rgba(0,0,0,.25)"; mctx.beginPath(); mctx.ellipse(st.x, st.y, 7, 2.4, 0, 0, 7); mctx.fill();
    mctx.imageSmoothingEnabled = false;
    mctx.drawImage(im, st.x - w / 2, st.y - h, w, h);
    headY = st.y - h;
  } else headY = st.y - 36;

  // screen-space layer: bubbles and weather
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  let [bx, by] = toS(st.x, headY); const sc = K;
  if (!st.walking && ME.front.complete) { // inside a building: my face bobs above it
    const r = 24 * sc, cy = by - 6 * sc - Math.abs(Math.sin(now / 350)) * 5 * sc;
    mctx.beginPath(); mctx.arc(bx, cy, r, 0, 7); mctx.fillStyle = "#fbf1d6"; mctx.fill(); mctx.lineWidth = 3 * sc; mctx.strokeStyle = "#5a3418"; mctx.stroke();
    mctx.save(); mctx.beginPath(); mctx.arc(bx, cy, r - 2 * sc, 0, 7); mctx.clip(); mctx.imageSmoothingEnabled = false;
    mctx.drawImage(ME.front, 0, 4, 87, 87, bx - r, cy - r + 2 * sc, 2 * r, 2 * r); mctx.restore();
    by = cy - r;
  }
  const lab = nowLabel(di), pin = nextLabel(di);
  if (view !== "future" && lab) { const top = bubble(mctx, lab, bx, by - 4 * sc, false, sc); if (view === "both" && pin) bubble(mctx, pin, bx, top - 6 * sc, true, sc); }
  else if (view !== "actual" && pin) bubble(mctx, pin, bx, by - 4 * sc, true, sc); // a day with only a possible-future label

  // snow in winter only (no falling leaves)
  if (winterA > 0.5) PARTS.forEach((p) => {
    p.y += dt * 0.05 * p.s; p.x += dt * 0.008 * Math.sin(now / 900 + p.p);
    if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
    const x = ((p.x % 1) + 1) % 1 * cw, y = p.y * ch, s = 3 * K * p.s;
    mctx.fillStyle = "rgba(255,255,255,.9)";
    mctx.fillRect(Math.round(x), Math.round(y), Math.ceil(s), Math.ceil(s));
  });
}

// drag to look around, wheel to zoom
mapCv.addEventListener("pointerdown", (e) => { dragging = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; mapCv.setPointerCapture(e.pointerId); mapCv.classList.add("drag"); });
mapCv.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const s = mapCv.getBoundingClientRect().width / mapCv.clientWidth; // stage scale
  const dx = (e.clientX - dragging.x) / s / cam.z, dy = (e.clientY - dragging.y) / s / cam.z;
  if (Math.hypot(dx, dy) > 2) setCam("free");
  cam.x = dragging.cx - dx; cam.y = dragging.cy - dy;
});
mapCv.addEventListener("pointerup", () => { dragging = null; mapCv.classList.remove("drag"); });
mapCv.addEventListener("wheel", (e) => { e.preventDefault(); setCam("free"); cam.z = clamp(cam.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), fitZ(), 6); }, { passive: false });
function setCam(m) { camMode = m; $("camFollow").classList.toggle("on", m === "follow"); $("camAll").classList.toggle("on", m === "all"); }
$("camFollow").onclick = () => setCam("follow");
$("camAll").onclick = () => setCam("all");

// =====================================================================================
// Dialog box, day plaque and side panel
// =====================================================================================
const pctx = $("portrait").getContext("2d");
function portrait(happy) {
  if (portrait.done || !ME.front.complete) return;
  pctx.clearRect(0, 0, 96, 96); pctx.imageSmoothingEnabled = false;
  pctx.drawImage(ME.front, 0, 4, 87, 87, 4, 6, 88, 88); portrait.done = true;
}
let typed = 0, fullText = "", shownKey = "";
const ICON_SEASON = (i) => (GAME.days[i].winter ? "winter" : "autumn");
function updateDay(force) {
  const i = dayOf(T), key = `${i}|${view}`;
  if (key === shownKey && !force) return;
  shownKey = key;
  const c = COLS[i], d = GAME.days[i], st = stageOf(i), fut = futureView();
  // HUD plaque
  $("hud").innerHTML = `<span class="wd">${c.wd}</span><span class="n">${c.d}</span>${c.m ? `<span class="m">${c.m}</span>` : ""}<span class="season">${ICON_SEASON(i)}${dayNumber(c) ? ` &middot; day ${dayNumber(c)}` : ""}</span>`;
  // dialog: my voice for the journey being shown
  const who = CONFIG.showName ? CONFIG.name.split(" ")[0] : "Me";
  $("dname").textContent = fut ? `${who}, in a possible future` : who;
  fullText = fut ? c.future.text : c.actual.text; typed = 0;
  // panel
  $("pday").innerHTML = `<span class="wd">${c.wd}</span><span class="n">${c.d}</span>${c.m ? `<span class="m">${c.m}</span>` : ""}<span class="stage">${st.n} &middot; ${st.name}</span>`;
  $("pwhere").textContent = d.where;
  // the panel follows the view: the possible future only where it is being shown ("Both" or "Could have"),
  // and what care could improve only where what happened is shown ("Both" or "What happened")
  $("pother").className = "pother nx";
  $("pother").innerHTML = view !== "actual"
    ? `<b>What could have happened${c.future.kit ? `<span class="kitmark">Comfort Kit</span>` : ""}</b><p>${c.future.text}</p>` : "";
  $("pcare").innerHTML = view !== "future" ? (c.actual.body ? `<b>Interoception</b>${c.actual.body}` : "") + (c.actual.care ? `<b>Care could improve</b>${c.actual.care}` : "") : "";
  $("psenses").innerHTML = SENSES.map((s) => { const v = s.states[i], prop = c.future.tags.includes(s.name); return `<span class="sense ${v}${prop ? " prop" : ""}" title="${s.name}: ${v}${prop ? ", change proposed" : ""}"><i></i>${s.name}</span>`; }).join("");
  $("pnote").textContent = d.scene === "laptop" ? GAME.stardew : "";
  const kb = $("kitbar"); kb.classList.toggle("off", !(d.kit && view !== "actual"));
  if (d.kit) kb.innerHTML = `<span class="kname">Kit</span>` + KIT.map((k) => `<span class="slot${d.kit.includes(kitName(k)) ? " use" : ""}" title="${k.name}"><img src="${k.img}" alt="${k.name}"></span>`).join("");
  drawRoom(d.scene, fut, i);
  setGraphDay(i);
}
function updateDialog(dt) {
  if (typed < fullText.length) { typed = Math.min(fullText.length, typed + dt * 75); $("dline").textContent = fullText.slice(0, Math.floor(typed)); }
  const happy = interp(futureView() ? CURVE_NEXT : CURVE_NOW, T) > 0;
  portrait(happy);
}

// =====================================================================================
// Health and energy bars: my HealthBar.png with the fill redrawn to the level of the moment
// =====================================================================================
const barImg = new Image(); barImg.src = "images/HealthBar.png";
const bctx = $("bars").getContext("2d");
// inner area of each tube in the image (3 x 3 px blocks)
const TUBES = { health: { x: 9, top: 90, bottom: 210 }, energy: { x: 51, top: 39, bottom: 210 } };
const barShown = { health: 1, energy: 1 };
const level = (key, t, fut) => interp((fut ? GAME.barsFuture : GAME.bars).map((b) => ({ x: b.x, y: b[key] })), t);
const barColour = (v) => (v >= 0.6 ? ["#93ff00", "#61cd00"] : v >= 0.32 ? ["#ffd400", "#d99a00"] : ["#ff4a1c", "#c42a00"]);
function drawBars(dt) {
  if (!barImg.complete || !barImg.naturalWidth) return;
  bctx.clearRect(0, 0, 78, 215); bctx.drawImage(barImg, 0, 0);
  Object.entries(TUBES).forEach(([key, tb]) => {
    barShown[key] += (level(key, T, futureView()) - barShown[key]) * Math.min(1, dt * 4); // ease towards the level
    const v = clamp(barShown[key], 0, 1), h = tb.bottom - tb.top, fillTop = tb.bottom - Math.round((v * h) / 3) * 3;
    // empty part, in the cream of the original
    bctx.fillStyle = "#ffd789"; bctx.fillRect(tb.x, tb.top, 18, h);
    bctx.fillStyle = "#e4ae6e"; bctx.fillRect(tb.x + 15, tb.top, 3, h); bctx.fillRect(tb.x, tb.top, 18, 3);
    if (fillTop < tb.bottom) {
      const [c, edge] = barColour(v);
      bctx.fillStyle = c; bctx.fillRect(tb.x, fillTop, 18, tb.bottom - fillTop);
      bctx.fillStyle = edge; bctx.fillRect(tb.x, fillTop, 18, 3);
    }
    if (view === "both") { // where the bar could have been
      const fy = tb.bottom - Math.round((clamp(level(key, T, true), 0, 1) * h) / 3) * 3;
      bctx.fillStyle = "#2b3fcf"; for (let x = tb.x; x < tb.x + 18; x += 6) bctx.fillRect(x, fy - 1, 3, 3);
    }
  });
  $("bars").title = `Health ${Math.round(barShown.health * 100)}%, energy ${Math.round(barShown.energy * 100)}%${view === "both" ? " (blue mark: in the possible future)" : ""}`;
}

// =====================================================================================
// Room scenes: where I was that day, as it was or as it could have been.
// A top-down room in a farming-game style, 178 x 71 pixels shown at 3x.
// =====================================================================================
const RW = 178, RH = 71, WALL = 24;
const rc = $("room").getContext("2d");
const R = (x, y, w, h, c) => { rc.fillStyle = c; rc.fillRect(x, y, w, h); };
// a block with a dark outline, a light top edge and a darker bottom edge
function box(x, y, w, h, c, hi, sh) { R(x - 1, y - 1, w + 2, h + 2, OL); R(x, y, w, h, c); if (hi) R(x, y, w, 1, hi); if (sh) R(x, y + h - 1, w, 1, sh); }
const shadow = (x, y, w, h) => R(x, y, w, h, "rgba(50,25,10,.25)");
const ROOMS = {
  home: { wall: "#e9c78c", pat: "#d8ad6a", trim: "#8a5530", trimHi: "#b77d4b", floor: "#c4843f", line: "#9f6430", hi: "#d89a52" },
  gp: { wall: "#cfe6d4", pat: "#b6d6be", trim: "#5f8c6e", trimHi: "#86b495", floor: "#d9c39a", line: "#b8a073", hi: "#e8d6b0" },
  hosp: { wall: "#dde8ec", pat: "#c6d6dd", trim: "#7f97a3", trimHi: "#a9bec8", floor: "#ccd4d0", line: "#adb8b3", hi: "#dbe2de", tiles: true },
};
function room(theme) {
  const t = ROOMS[theme];
  R(0, 0, RW, WALL, t.wall);
  for (let y = 3, r = 0; y < WALL - 6; y += 6, r++) for (let x = 3 + (r % 2) * 4; x < RW; x += 8) { R(x, y, 1, 1, t.pat); R(x - 1, y + 1, 3, 1, t.pat); R(x, y + 2, 1, 1, t.pat); }
  R(0, WALL - 5, RW, 5, t.trim); R(0, WALL - 5, RW, 1, t.trimHi); R(0, WALL, RW, 1, OL);
  R(0, WALL + 1, RW, RH - WALL - 1, t.floor);
  if (t.tiles) {
    for (let y = WALL + 1, r = 0; y < RH; y += 9, r++) for (let x = 0, k = 0; x < RW; x += 9, k++) { if ((r + k) % 2) R(x, y, 9, 9, t.hi); R(x, y, 9, 1, t.line); R(x, y, 1, 9, t.line); }
  } else {
    for (let y = WALL + 1, r = 0; y < RH; y += 5, r++) { R(0, y, RW, 1, t.hi); R(0, y + 4, RW, 1, t.line); for (let x = (r % 3) * 13 + 5; x < RW; x += 37) R(x, y, 1, 5, t.line); }
  }
  R(0, WALL + 1, RW, 2, "rgba(50,25,10,.16)");
}
function windowOut(x, y, w, h, o = {}) {
  const sky = o.night ? "#26305a" : o.winter ? "#d3e2ef" : "#8fd0f2";
  box(x, y, w, h, "#6b4426"); R(x + 1, y + 1, w - 2, h - 2, sky);
  if (o.night) [[3, 3], [w - 6, 4], [w / 2 + 2, 2]].forEach(([a, b]) => R(x + a, y + b, 1, 1, "#fff"));
  else if (o.winter) { R(x + 1, y + h - 5, w - 2, 4, "#f6f9fc"); for (let k = 0; k < 9; k++) R(x + 2 + ((k * 7) % (w - 4)), y + 2 + ((k * 5) % (h - 7)), 1, 1, "#fff"); R(x + 4, y + h - 10, 2, 5, "#5a3a24"); R(x + 2, y + h - 12, 6, 3, "#f6f9fc"); }
  else { R(x + 1, y + h - 5, w - 2, 4, "#76a84a"); R(x + 3, y + h - 12, 8, 7, "#e08a2e"); R(x + 4, y + h - 13, 6, 2, "#f0b04a"); R(x + 6, y + h - 5, 2, 2, "#6b4426"); R(x + w - 5, y + 3, 2, 2, "#c0502c"); }
  R(x + Math.floor(w / 2), y + 1, 1, h - 2, "#6b4426"); R(x + 1, y + Math.floor(h / 2), w - 2, 1, "#6b4426");
  R(x + 2, y + 2, 3, 1, "rgba(255,255,255,.7)");
  box(x - 5, y - 2, 4, h + 6, "#c0503a", "#dc7860"); box(x + w + 1, y - 2, 4, h + 6, "#c0503a", "#dc7860");
  R(x - 6, y - 4, w + 12, 2, OL);
}
function sunlight(x, w) { for (let k = 0; k < 22; k++) R(x + k, WALL + 2 + k, w, 1, "rgba(255,236,170,.20)"); }
function shelf(x, y) {
  shadow(x + 1, y + 30, 22, 2); box(x, y, 22, 30, "#8a5530", "#b77d4b", "#6b4426");
  const BK = ["#c0503a", "#4f78b8", "#e0b03a", "#5f9e5a", "#9a5ab8", "#e08a2e"];
  for (let r = 0; r < 3; r++) { R(x + 2, y + 2 + r * 9, 18, 7, "#5a3418"); for (let b = 0, bx = x + 2; bx < x + 19; b++) { const w = 2 + ((b + r) % 2), h = 5 + ((b * 3 + r) % 3); R(bx, y + 9 + r * 9 - h, w, h, BK[(b + r * 2) % 6]); bx += w + 1; } }
}
function plant(x, y) {
  shadow(x, y + 13, 10, 2); box(x + 1, y + 8, 8, 6, "#c0643a", "#d8804e", "#9a4a2a");
  [[0, 3, 5, 5], [5, 2, 5, 5], [2, 0, 6, 5]].forEach(([a, b, w, h]) => { R(x + a - 1, y + b - 1, w + 2, h + 2, OL); });
  [[0, 3, 5, 5], [5, 2, 5, 5], [2, 0, 6, 5]].forEach(([a, b, w, h]) => { R(x + a, y + b, w, h, "#4f8a3a"); R(x + a + 1, y + b, w - 2, 1, "#7fbf5a"); });
}
function rug(x, y, w, h) {
  for (let k = 0; k < h; k++) { const e = Math.round(Math.max(0, 4 - Math.min(k, h - 1 - k)) * 1.5); R(x + e - 1, y + k, w - 2 * e + 2, 1, OL); }
  for (let k = 1; k < h - 1; k++) { const e = Math.round(Math.max(0, 4 - Math.min(k, h - 1 - k)) * 1.5); R(x + e, y + k, w - 2 * e, 1, k < 3 || k > h - 4 ? "#a8402e" : "#d9a04a"); }
  for (let k = 5; k < h - 5; k += 4) R(x + 12, y + k, w - 24, 1, "#c0703a");
}
function calendar(x, y, circled) {
  box(x, y, 16, 14, "#f4ecd8"); R(x, y, 16, 3, "#c0503a");
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) R(x + 2 + k * 4, y + 5 + r * 3, 2, 1, "#9a8a70");
  if (circled) { R(x + 9, y + 7, 5, 1, "#2b3fcf"); R(x + 9, y + 11, 5, 1, "#2b3fcf"); R(x + 9, y + 7, 1, 5, "#2b3fcf"); R(x + 13, y + 7, 1, 5, "#2b3fcf"); }
}
function stand(x, y) { shadow(x + 1, y + 15, 14, 2); box(x, y, 14, 5, "#b77d4b", "#d69a55"); box(x, y + 6, 14, 8, "#8a5530", null, "#6b4426"); R(x + 6, y + 9, 2, 1, "#e0b03a"); }
function lamp(x, y, on) { if (on) { rc.fillStyle = "rgba(255,220,130,.28)"; rc.beginPath(); rc.arc(x + 3, y + 2, 13, 0, 7); rc.fill(); } box(x, y, 7, 4, on ? "#ffe08a" : "#f2d27b", "#fff3c0"); R(x + 3, y + 4, 1, 3, "#6b4426"); }
// beds: x, y = top-left of the headboard, which stands against the wall
function bed(x, y, o) {
  const hosp = o.hosp, wood = hosp ? "#b8c2ca" : "#9a5e30", woodHi = hosp ? "#dfe6ec" : "#c07a40";
  shadow(x + 2, y + 46, 30, 3);
  box(x, y, 30, 7, wood, woodHi, hosp ? "#8e99a3" : "#6b4426");
  box(x + 1, y + 7, 28, 35, "#f7f3ea");
  box(x + 4, y + 9, 22, 8, "#ffffff", null, "#dcd6ca");
  if (o.who === "me" && AV.ready) {
    if (o.sit) rc.drawImage(AV, 0, AV_TOP, 16, 22, x + 7, y + 3, 16, 22);
    else rc.drawImage(AV, 0, AV_TOP, 16, 14, x + 7, y + 6, 16, 14);
  } else if (NPC[o.who]) { rc.drawImage(NPC[o.who], 0, 0, 16, 14, x + 7, y + 6, 16, 14); }
  const qy = y + (o.sit ? 24 : 18), qh = y + 42 - qy, c1 = o.quilt[0], c2 = o.quilt[1];
  box(x + 1, qy, 28, qh, c1);
  for (let yy = 2; yy < qh; yy += 6) for (let xx = 0; xx < 28; xx += 7) if (((xx / 7) + (yy - 2) / 6) % 2) R(x + 1 + xx, qy + yy, 7, Math.min(6, qh - yy), c2);
  R(x + 1, qy, 28, 2, "#fffaf0"); R(x + 1, qy + 2, 28, 1, "#e6dccb");
  box(x, y + 42, 30, 4, wood, woodHi);
  if (hosp) { box(x - 3, y + 16, 2, 20, "#9aa6b0"); box(x + 31, y + 16, 2, 20, "#9aa6b0"); R(x + 1, y + 47, 3, 2, OL); R(x + 26, y + 47, 3, 2, OL); }
}
function iv(x, y, toX, toY) {
  R(x, y + 2, 1, 42, OL); R(x - 4, y + 44, 9, 2, OL); R(x - 3, y + 2, 7, 1, OL);
  box(x - 3, y + 4, 7, 10, "#d8eef8", "#f4fbff", "#a8c8d8"); R(x - 1, y + 8, 3, 4, "#bfe0f0");
  for (let k = 0; k <= 20; k++) R(Math.round(x + (toX - x) * k / 20), Math.round(y + 14 + (toY - y - 14) * k / 20 + Math.sin((k / 20) * 3.14) * 5), 1, 1, "#8fb8cc");
}
function tv(x, y, choices) {
  box(x, y, 30, 18, "#2a2a2a"); R(x + 2, y + 2, 26, 14, choices ? "#1d2a3a" : "#5a6878");
  if (choices) ["#e0b03a", "#7fd06a", "#e2725b", "#6aa8e8", "#c98ae0", "#f2d27b"].forEach((c, k) => R(x + 3 + (k % 3) * 8, y + 3 + Math.floor(k / 3) * 6, 7, 5, c));
  else { R(x + 12, y + 4, 6, 5, "#e3c2a2"); R(x + 10, y + 9, 10, 7, "#3a3a5a"); R(x + 3, y + 3, 5, 1, "#111"); R(x + 3, y + 4, 5, 1, "#d22"); R(x + 3, y + 5, 5, 1, "#fc0"); }
}
function screen(x, y, kind) {
  box(x, y, 26, 18, "#2a2a2a"); R(x + 1, y + 1, 24, 16, "#f4f7fb"); R(x + 1, y + 1, 24, 3, "#2b3fcf");
  if (kind === "chart") [[4, 9, "#7fc06a"], [9, 6, "#e0b03a"], [14, 11, "#e2725b"], [19, 4, "#7fc06a"]].forEach(([dx, h, c]) => R(x + dx, y + 16 - h, 3, h, c));
  else [["#e2725b", 14], ["#e0b03a", 10], ["#7fc06a", 16]].forEach(([c, w], k) => { R(x + 3, y + 6 + k * 4, 2, 2, c); R(x + 7, y + 6 + k * 4, w, 2, "#b8c2cc"); });
}
const orange = (x, y) => { box(x, y, 4, 4, "#f08a24", "#f6b05a"); R(x + 2, y - 2, 1, 1, "#4a8a3a"); };
const tablet = (x, y) => { box(x, y, 11, 8, "#2a2a2a"); R(x + 1, y + 1, 9, 6, "#7fd06a"); R(x + 2, y + 3, 5, 1, "#8a5a3a"); R(x + 2, y + 5, 5, 1, "#8a5a3a"); R(x + 7, y + 1, 2, 2, "#c9553a"); };
const laptop = (x, y) => { box(x, y, 14, 9, "#3a3a3a"); R(x + 1, y + 1, 12, 7, "#78b84a"); R(x + 2, y + 3, 7, 1, "#8a5a3a"); R(x + 2, y + 5, 7, 1, "#8a5a3a"); R(x + 10, y + 2, 2, 2, "#c9553a"); box(x - 1, y + 10, 16, 2, "#9a9a9a"); };
const kit = (name, x, y) => { if (KITPX[name]) rc.drawImage(KITPX[name], x, y); };
const kitbox = (x, y) => { box(x, y, 14, 9, "#ffe14d", "#fff08a"); R(x + 6, y, 2, 9, "#c9553a"); R(x, y + 3, 14, 2, "#c9553a"); };
const plan = (x, y) => { box(x, y, 9, 11, "#ffffff"); for (let k = 0; k < 3; k++) { R(x + 1, y + 2 + k * 3, 1, 1, "#4a9a3a"); R(x + 3, y + 2 + k * 3, 5, 1, "#9aa3ab"); } };
const phoneChart = (x, y) => { box(x, y, 7, 11, "#222"); R(x + 1, y + 1, 5, 9, "#f4f7fb"); [[0, 7], [1, 6], [2, 6], [3, 4], [4, 2]].forEach(([a, b]) => R(x + 1 + a, y + 1 + b, 1, 1, "#2b3fcf")); };
const cup = (x, y) => { box(x, y, 5, 5, "#ffffff", null, "#d8d2c8"); R(x + 5, y + 1, 1, 2, OL); R(x + 1, y - 3, 1, 2, "rgba(255,255,255,.8)"); R(x + 3, y - 4, 1, 2, "rgba(255,255,255,.8)"); };
const zz = (x, y) => [[0, 0], [1, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 2]].forEach(([a, b]) => { R(x + a, y + b, 1, 1, "#4a5a8a"); R(x + 5 + a, y - 5 + b, 1, 1, "#4a5a8a"); });
const person = (who, x, feet) => { shadow(x + 2, feet - 1, 12, 2); if (who === "me") { if (AV.ready) rc.drawImage(AV, x, feet - 32); } else rc.drawImage(NPC[who], x, feet - 32); };
function chairBlue(x, y) { box(x, y, 12, 5, "#4f78b8", "#6a90cc"); box(x, y + 6, 12, 6, "#6a90cc", "#8cb0e0"); R(x + 1, y + 13, 1, 4, OL); R(x + 10, y + 13, 1, 4, OL); }
function bunting(y) { const C = ["#e2725b", "#ffe14d", "#6aa8e8", "#7fc06a"]; R(46, y - 1, 120, 1, OL); for (let x = 48, k = 0; x < 164; x += 8, k++) { R(x - 1, y, 7, 1, OL); R(x, y, 5, 1, C[k % 4]); R(x + 1, y + 1, 3, 1, C[k % 4]); R(x + 2, y + 2, 1, 1, C[k % 4]); } }
function door(x) { box(x, 3, 16, WALL - 4, "#9a5e30", "#c07a40"); R(x + 2, 5, 5, 6, "#8a5530"); R(x + 9, 5, 5, 6, "#8a5530"); R(x + 12, 13, 2, 2, "#e0b03a"); }
function cabinet(x, y) { box(x, y, 22, 14, "#f6f8fa", "#ffffff", "#cfd6dc"); R(x + 11, y + 1, 1, 12, "#cfd6dc"); R(x + 4, y + 5, 4, 2, "#c9553a"); R(x + 5, y + 4, 2, 4, "#c9553a"); }
function clock(x, y) { box(x, y, 9, 9, "#fffaf0"); R(x + 4, y + 2, 1, 3, OL); R(x + 4, y + 4, 3, 1, OL); }

function drawRoom(scene, fut, i) {
  rc.clearRect(0, 0, RW, RH);
  const winter = !!GAME.days[i].winter;
  switch (scene) {
    case "birthday":
      room("home"); windowOut(16, 4, 26, 15); sunlight(22, 18); bunting(3); plant(164, 22);
      person("me", 82, 50); // behind the table, so it looks like I am sitting
      shadow(50, 57, 84, 3); box(48, 36, 84, 14, "#f4ecdc", "#ffffff"); for (let x = 52; x < 130; x += 8) R(x, 37, 4, 12, "#f0dcc4");
      box(48, 50, 84, 4, "#9a5e30", "#c07a40"); R(50, 55, 3, 6, OL); R(127, 55, 3, 6, OL);
      box(60, 33, 14, 9, "#ffffff", "#ffd0dc", "#e8c8d0"); R(60, 35, 14, 2, "#f2a0b8"); [63, 67, 71].forEach((x) => { R(x, 30, 1, 3, "#7fb4e8"); R(x, 29, 1, 1, "#ffb000"); });
      box(86, 42, 10, 5, "#ffffff", null, "#d8d2c8"); R(88, 43, 6, 2, "#e9c58a");
      box(38, 40, 9, 10, "#b77d4b", "#d69a55"); box(133, 40, 9, 10, "#b77d4b", "#d69a55");
      if (fut) { box(108, 36, 6, 8, "#cfe8f5"); R(109, 38, 4, 5, "#f6a0bc"); R(112, 32, 1, 4, "#e2725b"); box(98, 42, 8, 4, "#ffffff"); R(99, 42, 6, 2, "#f6e0a0"); box(118, 42, 6, 8, "#222"); R(119, 43, 4, 5, "#6aa8e8"); }
      break;
    case "gp":
      room("gp"); door(150); cabinet(14, 3); plant(124, 22);
      shadow(22, 52, 42, 3); box(20, 38, 42, 12, "#5f9e7a", "#7fbf9a"); R(24, 39, 34, 3, "#ffffff"); R(22, 51, 2, 5, OL); R(58, 51, 2, 5, OL);
      person("me", 32, 46);
      box(20, 46, 42, 4, "#4f8a6a", "#5f9e7a");
      if (fut) { person("doctor", 70, 60); screen(84, 2, "chart"); }
      else { person("nurse", 66, 60); R(58, 36, 8, 1, "#d8b07a"); person("doctor", 150, 56); R(157, 16, 2, 4, "#c9553a"); R(157, 21, 2, 1, "#c9553a"); }
      break;
    case "waiting":
      room("hosp"); clock(40, 5); plant(6, 22);
      [18, 34, 50, 66, 82].forEach((x) => chairBlue(x, 22));
      person("me", 34, 38); person("patient", 66, 38);
      shadow(118, 56, 52, 3); box(116, 40, 52, 12, "#f7f3ea", "#ffffff"); box(116, 52, 52, 3, "#b8c2ca", "#dfe6ec"); box(118, 41, 10, 9, "#ffffff"); R(118, 56, 3, 2, OL); R(163, 56, 3, 2, OL);
      if (fut) { person("nurse", 98, 64); kitbox(84, 54); kit("schedule", 112, 3); }
      break;
    case "ward": case "visit": {
      const night = scene === "ward" && !fut;
      room("hosp"); windowOut(138, 4, 26, 15, { night });
      if (!night) sunlight(144, 18);
      iv(10, 4, 26, 18);
      bed(18, 4, { hosp: true, who: "me", quilt: ["#cfe0ee", "#bcd3e6"] });
      if (fut && scene === "ward") kit("headphones", 24, 8);
      stand(58, 24);
      if (scene === "ward") {
        if (fut) { shadow(82, 42, 22, 2); kit("tv", 82, 12); tablet(27, 30); kit("sleep-mask", 58, 19); lamp(66, 17, true); }
        else { tv(80, 2, false); bed(110, 4, { hosp: true, who: "mum", quilt: ["#9cc48a", "#86b074"] }); zz(132, 4); }
      } else {
        if (fut) { kit("schedule", 88, 3); kit("ice-lollies", 23, 22); kit("numbing-cream", 61, 13); }
        person("mum", 86, 62); person("dad", 104, 62);
      }
      if (night) { R(0, 0, RW, RH, "rgba(20,28,72,.42)"); tv(80, 2, false); rc.fillStyle = "rgba(150,180,255,.14)"; rc.fillRect(66, 20, 58, 40); }
      if (fut && scene === "ward") R(0, 0, RW, RH, "rgba(255,190,110,.10)");
      break;
    }
    case "ownbed": case "laptop": case "winter": case "sickbed": {
      room("home"); windowOut(100, 4, 26, 15, { winter }); if (!winter) sunlight(106, 18);
      calendar(66, 5, fut && scene !== "laptop"); shelf(150, 6); plant(132, 26); rug(64, 42, 60, 22);
      bed(12, 4, { who: "me", sit: scene === "laptop", quilt: winter ? ["#c0503a", "#a8402e"] : ["#e9c94a", "#7fb4e8"] });
      stand(50, 24); lamp(55, 17, winter);
      if (scene === "laptop") { laptop(20, 30); orange(52, 22); }
      if ((scene === "winter" && !fut) || scene === "sickbed") zz(34, 4);
      if (fut) {
        if (scene === "ownbed") plan(53, 20);
        if (scene === "laptop") { orange(57, 22); box(80, 48, 10, 5, "#ffffff"); orange(81, 45); orange(85, 45); cup(64, 50); }
        if (scene === "winter") phoneChart(52, 18);
      }
      break;
    }
  }
}

// =====================================================================================
// The graph: both lines, large, drawn as I walk
// =====================================================================================
const GW = 1872, GH = 300, GL = 176, GR = GW - 24, PW = GR - GL, GT = 52, GB = 246, MID = (GT + GB) / 2, AMP = (GB - GT) / 2 * 0.9;
const SUMW = COLW.reduce((a, b) => a + b, 0), LEFTN = [0]; COLW.forEach((w, i) => LEFTN.push(LEFTN[i] + w / SUMW));
const gx = (u) => { const i = Math.min(Math.floor(u), NC - 1); return GL + (LEFTN[i] + (u - i) * (COLW[i] / SUMW)) * PW; };
const ux = (x) => { const f = (x - GL) / PW; let i = 0; while (i < NC - 1 && f > LEFTN[i + 1]) i++; return clamp(i + (f - LEFTN[i]) / (COLW[i] / SUMW), 0, NC - 0.001); };
const gy = (v) => MID - v * AMP;
function smooth(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}
(function graph() {
  const now = CURVE_NOW.map((p) => [gx(p.x), gy(p.y)]), next = CURVE_NEXT.map((p) => [gx(p.x), gy(p.y)]);
  const nowD = smooth(now), nextD = smooth(next);
  const gapD = nextD + ` L${now[now.length - 1][0]},${now[now.length - 1][1]} ` + smooth([...now].reverse()).replace(/^M[^ C]+/, "") + " Z";
  const shades = ["#efe3c6", "#e6d6b2", "#efe3c6", "#dccaa0", "#efe3c6"]; // home stages light, the hospital darkest
  let s = `<svg viewBox="0 0 ${GW} ${GH}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="rgba(43,63,207,.07)"/><rect width="2.5" height="8" fill="rgba(43,63,207,.28)"/></pattern>
    <clipPath id="rev"><rect id="revRect" x="0" y="0" width="0" height="${GH}"/></clipPath></defs>`;
  // stages and days
  // stage labels share one size: the largest that fits every band (Pixelify Sans is about 0.53em per character)
  const band = (st) => { const x0 = gx(st.from) + 2, x1 = gx(st.to + 1) - 2; return { x0, x1, pad: x1 - x0 < 140 ? 7 : 12 }; };
  const label = (st) => `${st.n}\u00a0 ${st.name}`;
  const fs = Math.max(12, Math.min(19, ...STAGES.map((st) => { const b = band(st); return (b.x1 - b.x0 - b.pad * 2) / (label(st).length * 0.53); })));
  STAGES.forEach((st, k) => { const { x0, x1, pad } = band(st);
    s += `<rect x="${x0}" y="8" width="${x1 - x0}" height="30" rx="3" fill="${shades[k]}"/><text x="${x0 + pad}" y="${(23 + fs * 0.32).toFixed(1)}" font-family="Pixelify Sans" font-size="${fs.toFixed(1)}" fill="#4a3420">${label(st)}</text>`; });
  s += `<rect x="${GL}" y="${GT}" width="${PW}" height="${MID - GT}" fill="#eef5e3" opacity=".7"/><rect x="${GL}" y="${MID}" width="${PW}" height="${GB - MID}" fill="#f8e6df" opacity=".7"/>`;
  s += `<rect id="dayband" x="0" y="${GT}" width="0" height="${GB - GT + 46}" fill="rgba(255,225,77,.35)"/>`;
  for (let i = 0; i <= NC; i++) s += `<line x1="${gx(i)}" x2="${gx(i)}" y1="${GT}" y2="${GB + 46}" stroke="#d6c8a8" stroke-dasharray="3 5"/>`;
  s += `<line x1="${GL}" x2="${GR}" y1="${MID}" y2="${MID}" stroke="#8f7f65" stroke-width="1.5" stroke-dasharray="8 6"/>`;
  COLS.forEach((c, i) => { const cx = (gx(i) + gx(i + 1)) / 2; s += `<text x="${cx}" y="${GB + 36}" text-anchor="middle" font-family="Pixelify Sans" fill="#2a1d14"><tspan font-size="15" fill="#7a5a3a">${c.wd.toUpperCase()} </tspan><tspan font-size="27" font-weight="700">${c.d}</tspan><tspan font-size="15" fill="#7a5a3a"> ${c.m.toUpperCase()}</tspan></text>`; });
  // left key
  s += `<text x="18" y="${GT + 6}" font-family="Pixelify Sans" font-size="24" font-weight="700" fill="#2a1d14">Feeling</text>`;
  s += `<text x="18" y="${MID - 12}" font-family="Archivo" font-size="15" font-weight="700" fill="#4f7a45">&#9650; good</text><text x="18" y="${MID + 24}" font-family="Archivo" font-size="15" font-weight="700" fill="#a8452c">&#9660; bad</text>`;
  s += `<line x1="18" x2="58" y1="${GB - 30}" y2="${GB - 30}" stroke="#1b1b1b" stroke-width="5" stroke-linecap="round"/><text x="66" y="${GB - 25}" font-family="Archivo" font-size="14">happened</text>`;
  s += `<line x1="18" x2="58" y1="${GB - 6}" y2="${GB - 6}" stroke="#2b3fcf" stroke-width="4.5" stroke-dasharray="1 8" stroke-linecap="round"/><text x="66" y="${GB - 1}" font-family="Archivo" font-size="14" fill="#2b3fcf">could have</text>`;
  s += `<rect x="18" y="${GB + 12}" width="40" height="16" fill="url(#hatch)" stroke="#2b3fcf" stroke-width="1"/><text x="66" y="${GB + 25}" font-family="Archivo" font-size="14" fill="#2b3fcf">the gap</text>`;
  // ghosts of the whole lines, then the part already lived
  const layer = (cls) => `<g class="${cls}"><path class="gap" d="${gapD}" fill="url(#hatch)"/><path class="nx" d="${nextD}" fill="none" stroke="#2b3fcf" stroke-width="5.5" stroke-dasharray="1 11" stroke-linecap="round"/><path class="ac" d="${nowD}" fill="none" stroke="#1b1b1b" stroke-width="6" stroke-linecap="round"/></g>`;
  s += layer("ghost") + `<g clip-path="url(#rev)">${layer("live")}</g>`;
  // points and labels
  const NUDGE = { "symptoms to look out for": { dx: -52, a: "start" } }; // labels that would collide at this size
  CURVE_NEXT.forEach((p0, k) => { if (!pinShown(p0)) return; const p = { ...p0, ...NUDGE[p0.pin] }; const [x, y] = next[k]; s += `<g class="pt nx" data-u="${p.x}"><circle cx="${x}" cy="${y}" r="6" fill="#2b3fcf"/><text class="pin" x="${x + (p.dx || 0) * 1.1}" y="${y + (p.dy || -24) * 1.15}" text-anchor="${p.a || "middle"}" fill="#2b3fcf">${p.pin}</text></g>`; });
  const NUDGE_NOW = { "doing something again": { dx: 0, a: "middle" } }; // centred here, so it clears "getting better"
  CURVE_NOW.forEach((p0, k) => { if (!p0.n) return; const p = { ...p0, ...NUDGE_NOW[p0.label] }; const [x, y] = now[k]; s += `<g class="pt ac" data-u="${p.x}"><circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="#1b1b1b" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="16">${p.n}</text><text class="lbl" x="${x + (p.dx || 0) * 1.2}" y="${y + (p.dy || 30) * 1.15 + 4}" text-anchor="${p.a || "middle"}" fill="#1b1b1b">${p.label}</text></g>`; });
  // playhead: a line, and me on the line
  s += `<g id="head"><line x1="0" x2="0" y1="${GT}" y2="${GB}" stroke="#1b1b1b" stroke-width="1.5" stroke-dasharray="3 3"/><circle id="headN" r="7" fill="#2b3fcf" stroke="#fff" stroke-width="2"/><image id="headMe" width="35" height="70" style="image-rendering:pixelated"/></g>`;
  s += `</svg>`;
  $("graph").innerHTML = s;
  $("headMe").setAttribute("href", "images/me-front.png");
  // white boxes behind labels so they stay readable over the lines
  document.fonts.ready.then(() => document.querySelectorAll("#graph text.lbl, #graph text.pin").forEach((t) => {
    const b = t.getBBox(), r = document.createElementNS("http://www.w3.org/2000/svg", "rect"), fut = t.classList.contains("pin");
    Object.entries({ x: b.x - 7, y: b.y + (fut ? 3 : 0), width: b.width + 14, height: b.height - (fut ? 4 : 0), rx: 10, fill: "#fff", stroke: fut ? "#2b3fcf" : "#1b1b1b", "stroke-width": 1.4, "stroke-dasharray": fut ? "4 3" : "" }).forEach(([k, v]) => r.setAttribute(k, v));
    t.parentNode.insertBefore(r, t);
  }));
  // click or drag on the graph to move through time
  const svg = $("graph").querySelector("svg");
  const seek = (e) => { const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * GW; setT(ux(x)); };
  let down = false;
  svg.addEventListener("pointerdown", (e) => { down = true; svg.setPointerCapture(e.pointerId); pause(); seek(e); });
  svg.addEventListener("pointermove", (e) => { if (down) seek(e); });
  svg.addEventListener("pointerup", () => { down = false; });
})();
function setGraphDay(i) { const b = $("dayband"); b.setAttribute("x", gx(i)); b.setAttribute("width", gx(i + 1) - gx(i)); }
function updateGraph() {
  const x = gx(Math.min(T, NC - 0.0001));
  $("revRect").setAttribute("width", x);
  const fut = futureView(), y = gy(interp(fut ? CURVE_NEXT : CURVE_NOW, T)), yn = gy(interp(CURVE_NEXT, T));
  $("head").querySelector("line").setAttribute("x1", x); $("head").querySelector("line").setAttribute("x2", x);
  $("headMe").setAttribute("x", x - 17.5); $("headMe").setAttribute("y", y - 68);
  $("headN").setAttribute("cx", x); $("headN").setAttribute("cy", yn); $("headN").style.display = view === "both" ? "" : "none";
  document.querySelectorAll("#graph .pt").forEach((p) => p.classList.toggle("later", +p.dataset.u > T + 0.02));
}

// =====================================================================================
// Controls and the main loop
// =====================================================================================
const WALK_SPEED = 230; // map pixels a second, a brisk Stardew walk
function dayDuration(i) {
  const c = COLS[i], len = (futureView() ? c.future.text : c.actual.text).length, read = clamp(len * 42, GAME.days[i].walk ? 9000 : 6500, 13000);
  const w = WALKLEN[i], nx = WALKLEN[i + 1], need = (v) => (v.len / WALK_SPEED / v.share) * 1000;
  // the next day's walk already starts at the end of this day: allow it up to 1.5x the normal pace here
  return Math.max(read, w ? need(w) : 0, nx ? need(nx) / 1.5 : 0);
}
function setT(t) { T = clamp(t, 0, NC - 0.0001); updateDay(); }
function play() {
  if (T >= NC - 0.01) T = 0;
  playing = true; $("playBtn").innerHTML = "&#10074;&#10074; Pause"; if (camMode === "free") setCam("follow");
}
function pause() { playing = false; $("playBtn").innerHTML = "&#9654; Play"; }
$("playBtn").onclick = () => (playing ? pause() : play());
const step = (d) => { const i = dayOf(T); setT(clamp(d > 0 ? i + 1 : (T - i > 0.15 ? i : i - 1), 0, NC - 1) + 0.001); typed = 0; };
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
function setView(v) {
  view = v; document.body.dataset.view = v;
  document.querySelectorAll("#seg button").forEach((b) => b.classList.toggle("on", b.dataset.v === v));
  updateDay(true);
}
document.querySelectorAll("#seg button").forEach((b) => (b.onclick = () => setView(b.dataset.v)));
// keep the Comfort Kit bar sitting just above the dialog box, whatever its height
new ResizeObserver(([e]) => $("kitbar").style.setProperty("--dialog-h", e.target.offsetHeight + "px")).observe($("dialog"));
$("dialog").onclick =() => { if (typed < fullText.length) typed = fullText.length; else step(1); };
document.addEventListener("keydown", (e) => {
  if (e.key === " ") { e.preventDefault(); playing ? pause() : play(); }
  if (e.key === "ArrowRight") step(1);
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "1") setView("both"); if (e.key === "2") setView("actual"); if (e.key === "3") setView("future");
});

// fit the 1920 x 1080 screen to the window, and size the map canvas for sharp pixels
function fit() {
  const k = Math.min(innerWidth / 1920, innerHeight / 1080), wrap = $("stageWrap");
  $("game").style.transform = `scale(${k})`;
  wrap.style.width = `${1920 * k}px`; wrap.style.height = `${1080 * k}px`;
  wrap.style.marginTop = `${Math.max(0, (innerHeight - 1080 * k) / 2)}px`;
  K = k * (window.devicePixelRatio || 1);
  mapCv.width = Math.round(mapCv.clientWidth * K); mapCv.height = Math.round(mapCv.clientHeight * K);
}
addEventListener("resize", fit);
fit();

function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
  if (playing) {
    T += (dt * 1000) / dayDuration(dayOf(T));
    if (T >= NC - 0.0001) { T = NC - 0.0001; pause(); }
    updateDay();
  }
  drawMap(dt, now); updateDialog(dt); updateGraph(); drawBars(dt);
  requestAnimationFrame(loop);
}
// The world is built in steps, a frame apart, so the loading screen can show how far it is
const nextFrame = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0)));
function loadStep(text, part) { $("lstep").textContent = text; $("lfill").style.width = `${Math.round(part * 100)}%`; }
function loadDone() {
  const l = $("loading");
  l.classList.add("out"); setTimeout(() => l.remove(), 400);
}
async function mapLoaded(img) {
  if (window.VALLEY) {
    loadStep("Building the town", 0.05); await nextFrame();
    LAYERS.ground = VALLEY.render("ground"); LAYERS.objects = VALLEY.render("objects");
  }
  loadStep("Painting Odense in autumn", 0.3); await nextFrame();
  AUTUMN = seasonal(img, "autumn");
  loadStep("Letting it snow for the winter", 0.55); await nextFrame();
  WINTER = seasonal(img, "winter"); delete LAYERS.ground; delete LAYERS.objects; // free the memory
  loadStep("Finding my way between the houses", 0.8); await nextFrame();
  if (planRoutes(img)) buildTimeline();
  await meReady;
  loadStep("Ready", 1); updateDay(true); window.__ready = true; loadDone();
}
if (window.VALLEY) { // build the world after the first frame, so the page shows at once
  requestAnimationFrame(() => setTimeout(() => { MW = VALLEY.W * VALLEY.TS; MH = VALLEY.H * VALLEY.TS; mapLoaded(null); }, 0));
} else {
  mapImg.onload = () => { MW = mapImg.naturalWidth; MH = mapImg.naturalHeight; mapLoaded(mapImg); };
  mapImg.src = GAME.map;
}
document.fonts.load('20px "Pixelify Sans"').then(() => updateDay(true));
updateDay(true);
if (/[?&]t=([\d.]+)/.test(location.search)) setT(+RegExp.$1);
if (/[?&]view=(\w+)/.test(location.search)) setView(RegExp.$1);
if (/[?&]cam=all/.test(location.search)) { setCam("all"); cam.z = 0.1; }
requestAnimationFrame(loop);
