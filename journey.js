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
const nextLabel = (i) => (CURVE_NEXT.find((p) => p.pin && Math.min(NC - 1, Math.floor(p.x)) === i) || {}).pin;
const stageOf = (i) => STAGES.find((s) => i >= s.from && i <= s.to);

// ---- header
$("kicker").textContent = CONFIG.showName ? `a patient journey through Odense, by ${CONFIG.name}` : "a patient journey through Odense";
$("title").innerHTML = META.title.replace("mono", "<mark>mono</mark>");

// =====================================================================================
// Sprites. On the map I am my own Stardew Valley character (images/me-*.png).
// In the small room scenes I am a 12 x 20 pixel version with the same colours, drawn from text.
// =====================================================================================
const PAL = { o: "#3a2418", h: "#d9b04a", H: "#a07a26", s: "#fde3cf", e: "#2a8a9a", c: "#f2a093", y: "#f2efe6", Y: "#cfc9bb", j: "#3456a8", J: "#25407e", w: "#7a3b2a" };
const PEOPLE = {
  me: {},
  nurse: { h: "#5a3a24", H: "#3e2616", y: "#f4f7f9", Y: "#c9d5dd", j: "#7fb8b0", w: "#f4f7f9" },
  doctor: { h: "#a6a6a6", H: "#767676", y: "#ffffff", Y: "#cfd8de", j: "#3d4a5c" },
  mum: { h: "#8a5a3a", H: "#5e3c24", y: "#6c9a5a", Y: "#4f7a42", j: "#3d4a5c" },
  dad: { h: "#c9a36a", H: "#9a7a48", y: "#c9553a", Y: "#9a3a28", j: "#3d4a5c" },
  patient: { h: "#3b2a20", H: "#24180f", y: "#8aa4c8", Y: "#6a84a8", j: "#5a5a5a" },
};
const BODY = {
  down: ["...oooooo...", "..ohhhhhho..", ".ohhhhhhhho.", ".ohHhhhhHho.", ".ohssssssho.", ".ohsessesho.", ".ohcsssscho.", "ohhossssohho", "ohoyyyyyyoho", "ohyyyyyyyyho", "oyYyyyyyyYyo", "oyYyyyyyyYyo", "osoyyyyyyoso", ".ooYYYYYYoo."],
  up: ["...oooooo...", "..ohhhhhho..", ".ohhhhhhhho.", ".ohhhhhhhho.", ".ohhHhhHhho.", ".ohhhhhhhho.", ".ohhhHHhhho.", "ohhhhhhhhhho", "ohhhhhhhhhho", "oyhhhhhhhhyo", "oyYhhhhhhYyo", "oyYyhhhhyYyo", "osoyyyyyyoso", ".ooYYYYYYoo."],
  side: ["...ooooo....", "..ohhhhhoo..", ".ohhhhhhhho.", ".ohhhhhhsso.", ".ohhhhhsseso", ".ohhhhhsssso", ".ohhhhhcsso.", ".ohhhhhooo..", ".ohhhoyyyo..", ".ohhyyyyyo..", "..ohyYyyyo..", "..oyyYyyyo..", "..oyysyyyo..", "..ooYYYYoo.."],
};
const LEGS = {
  front: [
    ["..ojjjjjjo..", "..ojjoojjo..", "..ojjoojjo..", "..ojjoojjo..", "..owwoowwo..", "...oo..oo..."],
    ["..ojjjjjjo..", "..ojjoojjo..", "..ojjoojjo..", "..ojjoowwo..", "..owwo.oo...", "...oo......."],
    ["..ojjjjjjo..", "..ojjoojjo..", "..ojjoojjo..", "..owwoojjo..", "...oo.owwo..", ".......oo..."],
  ],
  side: [
    ["...ojjjjo...", "...ojjjjo...", "...ojjjjo...", "...ojjjjo...", "...owwwwwo..", "....ooooo..."],
    ["...ojjjjo...", "..ojjoojjo..", ".ojjo..ojjo.", ".ojjo..ojjo.", ".owwo..owwwo", "..oo....ooo."],
  ],
};
function paint(ctx, rows, pal, ox = 0, oy = 0) {
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ".") { ctx.fillStyle = pal[ch] || PAL[ch]; ctx.fillRect(ox + x, oy + y, 1, 1); } }));
}
function makeSprite(dir, leg, who = "me") {
  const c = document.createElement("canvas"); c.width = 12; c.height = 20;
  const pal = { ...PAL, ...PEOPLE[who] }, g = c.getContext("2d");
  paint(g, BODY[dir], pal);
  paint(g, dir === "side" ? LEGS.side[leg] : LEGS.front[leg], pal, 0, 14);
  return c;
}
// walk cycles: stand, step, stand, other step
const SPR = {
  down: [0, 1, 0, 2].map((l) => makeSprite("down", l)),
  up: [0, 1, 0, 2].map((l) => makeSprite("up", l)),
  side: [0, 1, 0, 1].map((l) => makeSprite("side", l)),
};
const ME = {};
const meReady = Promise.all(["front", "back", "left", "right"].map((d) => new Promise((ok) => { const im = new Image(); im.onload = im.onerror = ok; im.src = `images/me-${d}.png`; ME[d] = im; })));
const STILL = Object.fromEntries(Object.keys(PEOPLE).map((k) => [k, makeSprite("down", 0, k)]));

// =====================================================================================
// Timeline: t runs from 0 to NC in calendar-column units, the same units as the curves.
// =====================================================================================
const PL = GAME.places;
const routeBetween = (a, b) => {
  if (GAME.routes[`${a}-${b}`]) return GAME.routes[`${a}-${b}`];
  if (GAME.routes[`${b}-${a}`]) return [...GAME.routes[`${b}-${a}`]].reverse();
  return [[PL[a].x, PL[a].y], [PL[b].x, PL[b].y]];
};
const SEGS = [];
GAME.days.forEach((d, i) => {
  if (d.at) { SEGS.push({ t0: i, t1: i + 1, kind: "in", place: d.at }); return; }
  const stops = d.walk, PRE = 0.08, POST = 0.14, STAY = 0.2;
  const walks = [];
  for (let k = 0; k < stops.length - 1; k++) {
    const pts = routeBetween(stops[k], stops[k + 1]), cum = [0];
    for (let q = 1; q < pts.length; q++) cum.push(cum[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
    walks.push({ kind: "walk", pts, cum, len: cum[cum.length - 1] });
  }
  const stays = stops.length - 2, avail = 1 - PRE - POST, walkShare = avail - stays * STAY;
  const total = walks.reduce((s, w) => s + w.len, 0);
  let t = i + PRE;
  SEGS.push({ t0: i, t1: t, kind: "in", place: stops[0] });
  walks.forEach((w, k) => {
    if (k > 0) { SEGS.push({ t0: t, t1: t + STAY, kind: "in", place: stops[k] }); t += STAY; }
    const dur = (walkShare * w.len) / total; SEGS.push({ ...w, t0: t, t1: t + dur }); t += dur;
  });
  SEGS.push({ t0: t, t1: i + 1, kind: "in", place: stops[stops.length - 1] });
});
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
// Map: the pixel map, an autumn version (October) and a winter version (snow)
// =====================================================================================
const mapImg = new Image();
let AUTUMN = null, WINTER = null, MW = 1440, MH = 784;
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function seasonal(img, kind) {
  const c = document.createElement("canvas"); c.width = MW; c.height = MH;
  const g = c.getContext("2d"); g.drawImage(img, 0, 0);
  let id;
  try { id = g.getImageData(0, 0, MW, MH); } catch (e) {
    // opened from file:// in a strict browser: tint instead of recolouring pixel by pixel
    g.globalCompositeOperation = kind === "winter" ? "screen" : "soft-light";
    g.fillStyle = kind === "winter" ? "rgba(190,210,230,.55)" : "rgba(230,140,40,.45)"; g.fillRect(0, 0, MW, MH);
    return c;
  }
  const d = id.data;
  const LEAF = [[214, 120, 46], [196, 78, 44], [226, 178, 58], [150, 140, 52], [96, 128, 58]];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = (y * MW + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
    const green = gg > r + 14 && gg > b + 14, water = b > r + 40 && b > gg + 10, lum = (r * 0.3 + gg * 0.59 + b * 0.11) / 255;
    if (kind === "autumn") {
      if (!green) continue;
      if (lum < 0.38) { // tree canopies: patches of orange, red and yellow, some still green
        const L = LEAF[Math.floor(hash(x >> 3, y >> 3) * LEAF.length)], k = lum / 0.3;
        d[i] = L[0] * k; d[i + 1] = L[1] * k; d[i + 2] = L[2] * k;
      } else { // grass turns olive
        d[i] = r * 0.55 + 150 * 0.45 * lum * 1.6; d[i + 1] = gg * 0.8 + 10; d[i + 2] = b * 0.7;
      }
    } else {
      if (green && lum < 0.36) { // trees: dark evergreen with snow on top
        const snow = hash(x, y >> 1) < 0.35;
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

const mapCv = $("map"), mctx = mapCv.getContext("2d");
let K = 1; // canvas pixels per CSS pixel (stage scale x devicePixelRatio)
const FOLLOW_Z = 1.85, SP = 1.35; // map zoom when following me; sprite pixel size in map pixels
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
const ALL_ROUTES = SEGS.filter((s) => s.kind === "walk").map((s) => s.pts);

// falling leaves in autumn, snow in winter
const PARTS = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8, p: Math.random() * 6.28, c: Math.floor(Math.random() * 4) }));
const LEAFC = ["#d9822b", "#c0502c", "#e0b03a", "#a8652a"];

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
  if (winterA > 0) { mctx.globalAlpha = winterA; mctx.drawImage(WINTER, 0, 0); mctx.globalAlpha = 1; }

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
  signBox(mctx, PL.home.name.toUpperCase(), PL.home.x, PL.home.y - 50, 17);
  badges(mctx, PL.home.nums, PL.home.x + 52, PL.home.y - 50, 9);
  badges(mctx, PL.gp.nums, 912, 345, 10);
  badges(mctx, PL.ouh.nums, 846, 497, 10);

  // me
  let headY;
  if (st.walking) {
    const dir = Math.abs(st.dx) > Math.abs(st.dy) ? (st.dx < 0 ? "left" : "right") : st.dy > 0 ? "front" : "back";
    const im = ME[dir], h = 34, w = (im.naturalWidth / im.naturalHeight) * h;
    const ph = (st.dist / 7) * Math.PI, bob = Math.abs(Math.sin(ph)) * 1.6, tilt = Math.sin(ph) * 0.06;
    mctx.fillStyle = "rgba(0,0,0,.25)"; mctx.beginPath(); mctx.ellipse(st.x, st.y, 7, 2.4, 0, 0, 7); mctx.fill();
    mctx.imageSmoothingEnabled = cam.z * K < 6; // the avatar is finer than the map: smooth it when drawn small
    mctx.save(); mctx.translate(st.x, st.y - bob); mctx.rotate(tilt); mctx.drawImage(im, -w / 2, -h, w, h); mctx.restore();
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
  else if (view === "future" && pin) bubble(mctx, pin, bx, by - 4 * sc, true, sc);

  const winter = winterA > 0.5;
  PARTS.forEach((p) => {
    p.y += dt * (winter ? 0.05 : 0.035) * p.s; p.x += dt * (winter ? 0.008 : 0.02) * Math.sin(now / 900 + p.p);
    if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
    const x = ((p.x % 1) + 1) % 1 * cw, y = p.y * ch, s = (winter ? 3 : 4) * K * p.s;
    mctx.fillStyle = winter ? "rgba(255,255,255,.9)" : LEAFC[p.c];
    mctx.fillRect(Math.round(x), Math.round(y), Math.ceil(s), Math.ceil(winter ? s : s * 0.7));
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
  $("hud").innerHTML = `<span class="wd">${c.wd}</span><span class="n">${c.d}</span>${c.m ? `<span class="m">${c.m}</span>` : ""}<span class="season">${ICON_SEASON(i)} &middot; day ${i + 1} of ${NC}</span>`;
  // dialog: my voice for the journey being shown
  const who = CONFIG.showName ? CONFIG.name.split(" ")[0] : "Me";
  $("dname").textContent = fut ? `${who}, in a possible future` : `${who}${c.actual.n ? ` · point ${c.actual.n}` : ""}`;
  fullText = fut ? c.future.text : c.actual.text; typed = 0;
  // panel
  $("pday").innerHTML = `<span class="wd">${c.wd}</span><span class="n">${c.d}</span>${c.m ? `<span class="m">${c.m}</span>` : ""}<span class="stage">${st.n} &middot; ${st.name}</span>`;
  $("pwhere").textContent = d.where;
  $("pother").className = "pother " + (fut ? "ac" : "nx");
  $("pother").innerHTML = fut
    ? `<b>What happened</b><p>${c.actual.text}</p>`
    : `<b>What could have happened${c.future.kit ? `<span class="kitmark">Comfort Kit</span>` : ""}</b><p>${c.future.text}</p>`;
  $("pcare").innerHTML = c.actual.care ? `<b>Care could improve</b>${c.actual.care}` : "";
  $("psenses").innerHTML = SENSES.map((s) => { const v = s.states[i], prop = c.future.tags.includes(s.name); return `<span class="sense ${v}${prop ? " prop" : ""}" title="${s.name}: ${v}${prop ? ", change proposed" : ""}"><i></i>${s.name}</span>`; }).join("");
  $("pnote").textContent = d.scene === "laptop" ? GAME.stardew : "";
  drawRoom(d.scene, fut, i);
  setGraphDay(i);
}
function updateDialog(dt) {
  if (typed < fullText.length) { typed = Math.min(fullText.length, typed + dt * 75); $("dline").textContent = fullText.slice(0, Math.floor(typed)); }
  const happy = interp(futureView() ? CURVE_NEXT : CURVE_NOW, T) > 0;
  portrait(happy);
}

// =====================================================================================
// Room scenes, 160 x 64 pixels: where I was that day, as it was or as it could have been
// =====================================================================================
const rc = $("room").getContext("2d");
const R = (x, y, w, h, c) => { rc.fillStyle = c; rc.fillRect(x, y, w, h); };
const THEME = {
  home: { wall: "#f1dcb4", stripe: "#e9cf9f", trim: "#9a6538", floor: "#b77d4b", seam: "#9a6538" },
  gp: { wall: "#d7ece0", stripe: "#cfe5d8", trim: "#8fb3a0", floor: "#c8cfc6", seam: "#aeb7ad" },
  hosp: { wall: "#dfe8ee", stripe: "#d6e1e8", trim: "#9fb0bc", floor: "#bfcac6", seam: "#a9b5b1" },
};
function base(th) {
  const t = THEME[th];
  R(0, 0, 160, 42, t.wall); for (let x = 4; x < 160; x += 8) R(x, 0, 3, 40, t.stripe);
  R(0, 39, 160, 3, t.trim); R(0, 42, 160, 22, t.floor);
  for (let y = 46; y < 64; y += 5) R(0, y, 160, 1, t.seam);
  for (let x = 0; x < 160; x += 23) R(x + ((x / 23) % 2) * 11, 42, 1, 22, t.seam);
}
function windowOut(x, y, w, h, winter) {
  R(x - 2, y - 2, w + 4, h + 4, "#6b4a2a"); R(x, y, w, h, winter ? "#dbe6f0" : "#9fd0ee");
  R(x, y + h - 5, w, 5, winter ? "#f4f8fb" : "#7fa34a");
  if (winter) { for (let k = 0; k < 14; k++) R(x + ((k * 7) % w), y + ((k * 5) % (h - 5)), 1, 1, "#fff"); R(x + 4, y + h - 11, 2, 6, "#5a3a24"); R(x + 1, y + h - 14, 8, 4, "#f4f8fb"); }
  else { R(x + 4, y + h - 10, 2, 6, "#6b4a2a"); R(x + 1, y + h - 16, 9, 7, "#d9822b"); R(x + 3, y + h - 18, 6, 3, "#e0b03a"); R(x + w - 6, y + 4, 2, 2, "#c0502c"); }
  R(x + w / 2 - 1, y, 2, h, "#fff"); R(x, y + h / 2 - 1, w, 2, "#fff");
}
const sprite = (who, x, y, rows = 20) => rc.drawImage(STILL[who], 0, 0, 12, rows, x, y, 12, rows);
function mouth(x, y, happy) { if (happy) { R(x, y, 2, 1, "#9c4a40"); R(x - 1, y - 1, 1, 1, "#9c4a40"); R(x + 2, y - 1, 1, 1, "#9c4a40"); } else R(x, y, 2, 1, "#9c4a40"); }
function sitting(who, x, y, happy) { // y = top of head; seat at y + 14
  sprite(who, x, y, 14); R(x + 2, y + 14, 3, 5, "#4d6fa8"); R(x + 7, y + 14, 3, 5, "#4d6fa8"); R(x + 2, y + 19, 3, 1, "#fff"); R(x + 7, y + 19, 3, 1, "#fff");
  if (who === "me") mouth(x + 5, y + 7, happy);
}
function chair(x, y, c = "#3d6fa8") { R(x, y - 12, 14, 12, c); R(x + 1, y - 11, 12, 1, "#ffffff33"); R(x - 1, y, 16, 3, c); R(x, y + 3, 2, 7, "#555"); R(x + 12, y + 3, 2, 7, "#555"); }
function bed(x, y, o) { // x, y = top-left of the mattress, 46 wide
  const frame = o.hosp ? "#9aa3ab" : "#9a6538";
  R(x - 4, y - 12, 4, 22, frame); R(x + 46, y - 4, 4, 14, frame);
  R(x, y, 46, 6, "#f4f4f4"); R(x, y + 6, 46, 3, frame); R(x + 1, y + 9, 2, 5, frame); R(x + 43, y + 9, 2, 5, frame);
  if (o.hosp) { R(x, y + 13, 4, 2, "#333"); R(x + 42, y + 13, 4, 2, "#333"); }
  R(x + 1, y - 4, 12, 5, "#ffffff"); R(x + 1, y, 12, 1, "#d5dde3");
  if (o.sit) { // sitting up against the pillow
    sprite("me", x + 3, y - 15, 14); mouth(x + 8, y - 8, o.happy);
  } else {
    R(x + 2, y - 9, 9, 7, "#d9b04a"); R(x + 1, y - 4, 3, 5, "#d9b04a"); R(x + 2, y - 9, 9, 1, "#a07a26");
    R(x + 5, y - 7, 6, 5, "#fde3cf"); R(x + 9, y - 6, 1, 1, o.tired ? "#c99f45" : "#2a1d14"); mouth(x + 8, y - 3, o.happy);
    if (o.headphones) { R(x + 4, y - 10, 7, 1, "#333"); R(x + 4, y - 7, 2, 3, "#2b3fcf"); }
  }
  R(x + 13, y - 3, 33, 8, o.duvet || "#e9f0f6"); R(x + 13, y - 3, 33, 1, "#ffffff88"); R(x + 25, y - 3, 1, 8, "#00000014");
  if (o.hosp) { R(x + 14, y - 6, 22, 1, "#7c858d"); R(x + 14, y - 6, 1, 5, "#7c858d"); R(x + 35, y - 6, 1, 5, "#7c858d"); }
}
function iv(x, y, toX, toY) {
  R(x, y, 1, 34, "#8a8f96"); R(x - 4, y, 9, 1, "#8a8f96"); R(x - 3, y + 30, 7, 2, "#8a8f96");
  R(x - 3, y + 1, 6, 9, "#cfe8f5"); R(x - 3, y + 1, 6, 1, "#9fb8c8"); R(x - 2, y + 5, 4, 4, "#e6f4fb");
  const n = 16; for (let k = 0; k <= n; k++) R(Math.round(x + (toX - x) * k / n), Math.round(y + 10 + (toY - y - 10) * k / n + Math.sin((k / n) * 3.14) * 4), 1, 1, "#9fb8c8");
}
function tv(x, y, choices) {
  R(x, y, 30, 19, "#222"); R(x + 2, y + 2, 26, 15, choices ? "#1d2a3a" : "#56657a");
  if (choices) { const C = ["#e0b03a", "#7fd06a", "#e2725b", "#6aa8e8", "#c98ae0", "#f2d27b"]; C.forEach((c, k) => R(x + 3 + (k % 3) * 8, y + 3 + Math.floor(k / 3) * 7, 7, 6, c)); }
  else { R(x + 12, y + 5, 6, 5, "#e3c2a2"); R(x + 10, y + 10, 10, 7, "#3a3a5a"); R(x + 3, y + 3, 5, 1, "#111"); R(x + 3, y + 4, 5, 1, "#d22"); R(x + 3, y + 5, 5, 1, "#fc0"); }
  R(x + 14, y + 19, 2, 3, "#555");
}
function screen(x, y, kind) { // schedule screen or results chart
  R(x, y, 26, 19, "#2a2a2a"); R(x + 1, y + 1, 24, 17, "#f4f7fb"); R(x + 1, y + 1, 24, 3, "#2b3fcf");
  if (kind === "chart") { [[4, 9, "#7fc06a"], [9, 6, "#e0b03a"], [14, 11, "#e2725b"], [19, 4, "#7fc06a"]].forEach(([dx, h, c]) => R(x + dx, y + 17 - h, 3, h, c)); }
  else[["#e2725b", 14], ["#e0b03a", 10], ["#7fc06a", 16]].forEach(([c, w], k) => { R(x + 3, y + 6 + k * 4, 2, 2, c); R(x + 7, y + 6 + k * 4, w, 2, "#b8c2cc"); });
}
function nightstand(x, y) { R(x, y, 14, 12, "#9a6538"); R(x - 1, y, 16, 2, "#b77d4b"); R(x + 5, y + 5, 4, 1, "#6b4a2a"); }
const orange = (x, y) => { R(x, y, 4, 4, "#f08a24"); R(x + 1, y, 2, 1, "#f6a64a"); R(x + 2, y - 1, 1, 1, "#4a8a3a"); };
const lolly = (x, y) => { R(x, y, 3, 5, "#f27aa0"); R(x, y, 3, 1, "#f6a0bc"); R(x + 1, y + 5, 1, 3, "#d8b07a"); };
const cream = (x, y) => { R(x, y, 7, 3, "#f4f4f4"); R(x, y + 2, 7, 1, "#cfd6dc"); R(x + 7, y, 2, 3, "#2b3fcf"); };
const mask = (x, y) => { R(x, y, 8, 3, "#5a6fd0"); R(x - 2, y + 1, 2, 1, "#333"); R(x + 8, y + 1, 2, 1, "#333"); };
const tablet = (x, y) => { R(x, y, 10, 7, "#2a2a2a"); R(x + 1, y + 1, 8, 5, "#7fd06a"); R(x + 2, y + 3, 5, 1, "#8a5a3a"); R(x + 7, y + 1, 2, 2, "#c9553a"); };
const kitbox = (x, y) => { R(x - 1, y - 1, 16, 11, "#1b1b1b"); R(x, y, 14, 9, "#ffe14d"); R(x + 6, y, 2, 9, "#c9553a"); R(x, y + 3, 14, 2, "#c9553a"); };
const zz = (x, y) => [[0, 0], [1, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 2]].forEach(([a, b]) => { R(x + a, y + b, 1, 1, "#6b7c99"); R(x + 4 + a, y - 4 + b, 1, 1, "#6b7c99"); });
function calendar(x, y, circled) {
  R(x, y, 16, 15, "#fff"); R(x, y, 16, 4, "#c9553a");
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) R(x + 2 + k * 4, y + 6 + r * 3, 2, 1, "#9aa3ab");
  if (circled) { R(x + 9, y + 8, 5, 1, "#2b3fcf"); R(x + 9, y + 11, 5, 1, "#2b3fcf"); R(x + 9, y + 8, 1, 4, "#2b3fcf"); R(x + 13, y + 8, 1, 4, "#2b3fcf"); }
}
function plan(x, y) { R(x, y, 10, 13, "#fff"); for (let k = 0; k < 4; k++) { R(x + 2, y + 2 + k * 3, 1, 1, "#4a9a3a"); R(x + 4, y + 2 + k * 3, 5, 1, "#9aa3ab"); } }
function phoneChart(x, y) { R(x, y, 9, 13, "#222"); R(x + 1, y + 1, 7, 11, "#f4f7fb"); [[1, 9], [2, 8], [3, 8], [4, 6], [5, 5], [6, 3]].forEach(([a, b]) => R(x + 1 + a, y + b, 1, 1, "#2b3fcf")); }
function bunting(y) { const C = ["#e2725b", "#ffe14d", "#6aa8e8", "#7fc06a"]; for (let x = 40; x < 150; x += 8) { const c = C[(x / 8) % 4]; R(x, y, 5, 1, c); R(x + 1, y + 1, 3, 1, c); R(x + 2, y + 2, 1, 1, c); } R(40, y - 1, 112, 1, "#9a6538"); }

function drawRoom(scene, fut, i) {
  rc.clearRect(0, 0, 160, 64);
  const happy = interp(fut ? CURVE_NEXT : CURVE_NOW, i + 0.5) > 0, winter = !!GAME.days[i].winter;
  switch (scene) {
    case "birthday":
      base("home"); windowOut(8, 7, 24, 22, false); bunting(5);
      sitting("me", 92, 22, happy); R(56, 40, 70, 4, "#a0683c"); R(58, 44, 3, 14, "#8a5530"); R(121, 44, 3, 14, "#8a5530");
      R(66, 34, 14, 6, "#fff"); R(66, 34, 14, 1, "#f2a0b8"); [69, 73, 77].forEach((x) => { R(x, 31, 1, 3, "#7fb4e8"); R(x, 30, 1, 1, "#ffb000"); });
      R(94, 38, 10, 2, "#fff");
      if (fut) { R(108, 34, 5, 6, "#cfe8f5"); R(109, 36, 3, 4, "#f6a0bc"); R(111, 31, 1, 4, "#e2725b"); R(84, 37, 7, 3, "#fff"); R(85, 36, 5, 1, "#f6e0a0"); R(140, 34, 6, 9, "#222"); R(141, 35, 4, 6, "#6aa8e8"); R(142, 37, 2, 2, "#fff"); }
      break;
    case "gp":
      base("gp"); R(130, 10, 18, 30, "#a9c7b6"); R(131, 11, 16, 29, "#c3dccf"); R(144, 25, 2, 2, "#6b4a2a");
      R(44, 40, 34, 5, "#5f9e7a"); R(44, 26, 6, 15, "#5f9e7a"); sitting("me", 52, 22, happy); R(46, 45, 2, 10, "#777"); R(74, 45, 2, 10, "#777");
      if (fut) { sprite("doctor", 86, 22); screen(100, 6, "chart"); }
      else { sprite("nurse", 70, 22); R(64, 29, 6, 1, "#d8b07a"); sprite("doctor", 132, 20); R(136, 13, 2, 4, "#c9553a"); R(136, 18, 2, 1, "#c9553a"); }
      break;
    case "waiting":
      base("hosp"); R(54, 6, 10, 10, "#fff"); R(53, 5, 12, 1, "#555"); R(53, 16, 12, 1, "#555"); R(58, 8, 1, 4, "#333"); R(58, 11, 3, 1, "#333");
      [14, 32, 50, 68].forEach((x) => chair(x, 42, "#6a8fc0"));
      sitting("me", 33, 26, happy); sitting("patient", 69, 26, false);
      R(108, 42, 44, 5, "#f4f4f4"); R(108, 47, 44, 3, "#9aa3ab"); R(110, 50, 2, 6, "#9aa3ab"); R(148, 50, 2, 6, "#9aa3ab"); R(108, 56, 4, 2, "#333"); R(146, 56, 4, 2, "#333");
      if (fut) { sprite("nurse", 50, 22); kitbox(36, 46); screen(110, 8, "schedule"); }
      break;
    case "ward": case "visit": {
      base("hosp"); windowOut(126, 6, 22, 22, false);
      bed(20, 40, { hosp: true, happy, headphones: fut && scene === "ward", duvet: "#dfe9f2" }); iv(10, 6, 24, 34);
      nightstand(72, 44);
      if (scene === "ward") {
        tv(76, 4, fut);
        if (fut) { tablet(42, 33); mask(74, 41); R(98, 40, 6, 2, "#ffe14d"); }
        else { R(100, 46, 34, 5, "#f4f4f4"); R(100, 51, 34, 3, "#9aa3ab"); R(101, 42, 9, 5, "#fff"); R(103, 42, 6, 4, "#8a5a3a"); R(110, 43, 24, 6, "#6c9a5a"); zz(110, 34); }
      } else {
        if (fut) { screen(70, 6, "schedule"); lolly(18, 31); cream(75, 41); }
        else { sprite("mum", 96, 24); sprite("dad", 110, 23); R(28, 35, 2, 2, "#d22"); }
      }
      if (!fut && scene === "ward") { rc.fillStyle = "rgba(25,35,70,.28)"; rc.fillRect(0, 0, 160, 64); }
      if (fut && scene === "ward") { rc.fillStyle = "rgba(255,200,110,.10)"; rc.fillRect(0, 0, 160, 64); }
      break;
    }
    case "ownbed": case "laptop": case "winter": {
      base("home"); windowOut(110, 6, 26, 24, winter);
      R(70, 8, 14, 18, "#6aa8e8"); R(72, 10, 10, 8, "#ffe14d"); R(72, 20, 10, 2, "#fff");
      bed(14, 40, { sit: scene === "laptop", happy, tired: scene === "winter", duvet: winter ? "#c96a5a" : "#ffe9a0" });
      nightstand(70, 44);
      if (scene === "laptop") { R(22, 33, 14, 2, "#999"); R(23, 25, 12, 8, "#333"); R(24, 26, 10, 6, "#78b84a"); R(25, 29, 6, 1, "#8a5a3a"); R(25, 31, 6, 1, "#8a5a3a"); R(31, 26, 2, 2, "#c9553a"); orange(73, 40); }
      if (scene === "winter" && !fut) zz(16, 24);
      if (fut) {
        if (scene === "ownbed") { plan(74, 31); calendar(92, 10, true); }
        if (scene === "laptop") { orange(78, 40); orange(75, 38); R(80, 38, 4, 6, "#fff"); R(81, 34, 1, 3, "#ffffffaa"); }
        if (scene === "winter") { phoneChart(74, 31); calendar(92, 10, true); }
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
  const shades = ["#efe3c6", "#e6d6b2", "#dccaa0", "#efe3c6"];
  let s = `<svg viewBox="0 0 ${GW} ${GH}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">`;
  s += `<defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="rgba(43,63,207,.07)"/><rect width="2.5" height="8" fill="rgba(43,63,207,.28)"/></pattern>
    <clipPath id="rev"><rect id="revRect" x="0" y="0" width="0" height="${GH}"/></clipPath></defs>`;
  // stages and days
  STAGES.forEach((st, k) => { const x0 = gx(st.from) + 2, x1 = gx(st.to + 1) - 2; s += `<rect x="${x0}" y="8" width="${x1 - x0}" height="30" rx="3" fill="${shades[k]}"/><text x="${x0 + 12}" y="29" font-family="Pixelify Sans" font-size="19" fill="#4a3420">${st.n}&#160; ${st.name}</text>`; });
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
  const NUDGE = { "I know what's next": { dx: 12, dy: -54, a: "start" } }; // labels that would collide at this size
  CURVE_NEXT.forEach((p0, k) => { if (!p0.pin) return; const p = { ...p0, ...NUDGE[p0.pin] }; const [x, y] = next[k]; s += `<g class="pt nx" data-u="${p.x}"><circle cx="${x}" cy="${y}" r="6" fill="#2b3fcf"/><text class="pin" x="${x + (p.dx || 0) * 1.1}" y="${y + (p.dy || -24) * 1.15}" text-anchor="${p.a || "middle"}" fill="#2b3fcf">${p.pin}</text></g>`; });
  CURVE_NOW.forEach((p, k) => { if (!p.n) return; const [x, y] = now[k]; s += `<g class="pt ac" data-u="${p.x}"><circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="#1b1b1b" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-family="Archivo" font-weight="800" font-size="16">${p.n}</text><text class="lbl" x="${x + (p.dx || 0) * 1.2}" y="${y + (p.dy || 30) * 1.15 + 4}" text-anchor="${p.a || "middle"}" fill="#1b1b1b">${p.label}</text></g>`; });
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
function dayDuration(i) { const c = COLS[i], len = (futureView() ? c.future.text : c.actual.text).length; return clamp(len * 42, GAME.days[i].walk ? 9000 : 6500, 13000); }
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
$("dialog").onclick = () => { if (typed < fullText.length) typed = fullText.length; else step(1); };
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
  drawMap(dt, now); updateDialog(dt); updateGraph();
  requestAnimationFrame(loop);
}
mapImg.onload = () => {
  MW = mapImg.naturalWidth; MH = mapImg.naturalHeight;
  AUTUMN = seasonal(mapImg, "autumn"); WINTER = seasonal(mapImg, "winter");
  meReady.then(() => { window.__ready = true; });
};
mapImg.src = GAME.map;
document.fonts.load('20px "Pixelify Sans"').then(() => updateDay(true));
updateDay(true);
if (/[?&]t=([\d.]+)/.test(location.search)) setT(+RegExp.$1);
if (/[?&]view=(\w+)/.test(location.search)) setView(RegExp.$1);
if (/[?&]cam=all/.test(location.search)) { setCam("all"); cam.z = 0.1; }
requestAnimationFrame(loop);
