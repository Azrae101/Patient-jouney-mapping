const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
if (/export/.test(location.search)) document.body.classList.add("export");
// design version: ?v=a (calendar), ?v=b (two paths), ?v=c (patient chart)
const V = /^[abc]$/.test(new URLSearchParams(location.search).get("v") || "") ? new URLSearchParams(location.search).get("v") : "a";
document.body.classList.add("v-" + V);

// ---- header
$("kicker").textContent = CONFIG.showName ? `a patient journey, mapped from memory by ${CONFIG.name}` : "a patient journey, mapped from memory";
$("title").innerHTML = META.title.replace("mono", "<mark>mono</mark>");
$("lede").textContent = META.subtitle;
$("meta").innerHTML = [["Who", META.who], ["Where", META.where], ["When", META.when], ["Method", META.method]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
const side = (k) => { const c = CONTRAST[k]; return `<div class="side ${k}"><p class="side-label">${c.label}</p><h2>${c.title}</h2><ul>${c.points.map((p) => `<li>${p}</li>`).join("")}</ul></div>`; };
$("contrast").innerHTML = side("actual") + `<div class="arrow" aria-hidden="true">&rarr;</div>` + side("future");

// ---- geometry (viewBox units = CSS px: A3 page is 2400px wide, 48px padding, 130px label column)
const PAGE_W = 2400, PAD = 48, LABEL = 130;
const TOTAL = PAGE_W - 2 * PAD - LABEL; // width of the calendar columns
const SUM = COLW.reduce((a, b) => a + b, 0);
const UNIT = TOTAL / SUM;
const CW = COLW.map((w) => w * UNIT);
const LEFT = [0];
CW.forEach((w, i) => LEFT.push(LEFT[i] + w));
const NC = COLW.length;
const X = (x) => { const i = Math.min(Math.floor(x), NC - 1); return LEFT[i] + (x - i) * CW[i]; };
const H = { a: 198, b: 212, c: 218 }[V], MID = H / 2, AMP = H * 0.404;
const Y = (v) => MID - v * AMP;
const interp = (pts, x) => {
  for (let i = 0; i < pts.length - 1; i++) {
    if (x >= pts[i].x && x <= pts[i + 1].x) { const t = (x - pts[i].x) / (pts[i + 1].x - pts[i].x); return pts[i].y + t * (pts[i + 1].y - pts[i].y); }
  }
  return pts[pts.length - 1].y;
};
function smooth(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}
const mood = (v) => v < 0 ? `rgba(201,85,58,${(-v * 0.3).toFixed(2)})` : `rgba(120,170,110,${(v * 0.3).toFixed(2)})`;
const gapAt = (i) => interp(CURVE_NEXT, i + 0.5) - interp(CURVE_NOW, i + 0.5);

// ---- build the timeline
const tl = $("timeline");
tl.style.setProperty("--cols", COLW.map((w) => `${w}fr`).join(" "));
const mkRow = (cls, label) => { const r = el("div", "row " + cls); r.appendChild(el("div", "lab", label || "")); tl.appendChild(r); return r; };
const cellsFor = (row, fn, extraCls) => COLS.forEach((c, i) => { const d = el("div", "c " + (extraCls || "")); d.dataset.col = i; d.innerHTML = fn(c, i); row.appendChild(d); });

// stage ribbon
const stageShades = ["#efe9dc", "#e3dccb", "#d8d0bb", "#efe9dc"];
const sr = mkRow("stagerow", "");
STAGES.forEach((s, k) => {
  const d = el("div", "stage", `<b>${s.n}</b>${s.name}`);
  d.style.gridColumn = `${s.from + 2} / ${s.to + 3}`; d.style.background = stageShades[k];
  sr.appendChild(d);
});

// calendar dates
const dr = mkRow("daterow", "Calendar");
cellsFor(dr, (c) => `<div class="date"><span class="wd">${c.wd}</span><span class="n">${c.d}</span>${c.m ? `<span class="m">${c.m}</span>` : ""}${c.chip ? `<span class="chip">${c.chip}</span>` : ""}</div>`);


// chart
const cr = mkRow("chartrow", `Feeling<small>up is good, down is bad</small><span class="vkey"><span><i class="k-line"></i>what happened</span><span><i class="k-dots"></i>what could have happened</span><span><i class="k-gap"></i>the difference better care could make</span></span>`);
(function chart() {
  const now = CURVE_NOW.map((p) => [X(p.x), Y(p.y)]);
  const next = CURVE_NEXT.map((p) => [X(p.x), Y(p.y)]);
  let s = `<svg viewBox="0 0 ${TOTAL} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Caveat, cursive">`;
  s += `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(43,63,207,.07)"/><rect width="2" height="6" fill="rgba(43,63,207,.26)"/></pattern><clipPath id="reveal"><rect id="revealRect" x="-10" y="-60" width="${TOTAL + 20}" height="${H + 120}"/></clipPath></defs>`;
  if (V === "c") { // chart paper, like a patient's observation chart
    s += `<defs><pattern id="gridpaper" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#e3ddcf" stroke-width="0.8"/></pattern></defs><rect x="0" y="0" width="${TOTAL}" height="${H}" fill="url(#gridpaper)"/>`;
  }
  s += `<rect id="band" x="0" y="-60" width="0" height="${H + 120}" fill="rgba(255,225,77,.18)"/>`;
  // above the middle line = feeling good (green tint), below = feeling bad (red tint)
  s += `<rect x="0" y="0" width="${TOTAL}" height="${MID}" fill="rgba(120,170,110,.07)"/><rect x="0" y="${MID}" width="${TOTAL}" height="${H - MID}" fill="rgba(201,85,58,.06)"/>`;
  for (let i = 1; i < NC; i++) s += `<line x1="${LEFT[i]}" x2="${LEFT[i]}" y1="0" y2="${H}" stroke="#d9d5cc" stroke-dasharray="3 5"/>`;
  s += `<line x1="0" x2="${TOTAL}" y1="${MID}" y2="${MID}" stroke="#8f897d" stroke-width="1.4"/>`;
  s += `<text x="8" y="${MID - 8}" font-family="Archivo" font-size="11.5" font-weight="700" fill="#4f7a45" class="fit" data-col="0" data-ymax="${MID}">+ positive</text>`;
  s += `<text x="8" y="${MID + 18}" font-family="Archivo" font-size="11.5" font-weight="700" fill="#a8452c" class="fit" data-col="0" data-ymin="${MID}">− negative</text>`;
  s += `<g clip-path="url(#reveal)">`;
  // gap fill: future forward, actual reversed
  const gapPath = smooth(next) + ` L${now[now.length - 1][0]},${now[now.length - 1][1]} ` + smooth([...now].reverse()).replace(/^M[^ C]+/, "") + " Z";
  s += `<path class="gapfill" d="${gapPath}" fill="url(#hatch)"/>`;
  // future line + pins
  s += `<g class="nx"><path d="${smooth(next)}" fill="none" stroke="#2b3fcf" stroke-width="3.2" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  CURVE_NEXT.forEach((p, i) => { if (p.pin) s += `<circle cx="${next[i][0]}" cy="${next[i][1]}" r="4.5" fill="#2b3fcf"/><text x="${next[i][0] + (p.dx || 0)}" y="${next[i][1] + (p.dy || -22)}" text-anchor="${p.a || "middle"}" font-size="20" fill="#2b3fcf" class="lbl fit" data-col="${Math.min(NC - 1, Math.floor(p.x))}">${p.pin}</text>`; });
  s += `</g>`;
  // actual line + points
  s += `<g class="ac"><path d="${smooth(now)}" fill="none" stroke="#1b1b1b" stroke-width="3.6" stroke-linecap="round"/>`;
  CURVE_NOW.forEach((p, i) => {
    if (!p.n) return;
    const [cx, cy] = now[i];
    s += `<circle cx="${cx}" cy="${cy}" r="10" fill="#fff" stroke="#1b1b1b" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" font-family="Archivo">${p.n}</text>`;
    s += `<text x="${cx + (p.dx || 0)}" y="${cy + (p.dy || 30)}" text-anchor="${p.a || "middle"}" font-family="Archivo" font-size="13.5" font-weight="600" fill="#1b1b1b" class="lbl fit" data-col="${Math.min(NC - 1, Math.floor(p.x))}">${p.label}</text>`;
  });
  s += `</g>`;
  // widest-gap callout
  const gaps = COLS.map((_, i) => (COLS[i].empty ? -1 : gapAt(i)));
  const peak = gaps.indexOf(Math.max(...gaps));
  const pu = peak + 0.88, px = X(pu), yf = Y(interp(CURVE_NEXT, pu)), ya = Y(interp(CURVE_NOW, pu));
  s += `<g class="gaplabel"><line x1="${px}" x2="${px}" y1="${yf + 8}" y2="${ya - 16}" stroke="#2b3fcf" stroke-width="1.8"/><path d="M${px - 5},${yf + 16} L${px},${yf + 7} L${px + 5},${yf + 16} M${px - 5},${ya - 24} L${px},${ya - 15} L${px + 5},${ya - 24}" fill="none" stroke="#2b3fcf" stroke-width="1.8"/>`;
  // label sits to the left of the arrow, inside the gap; fitLabels() keeps it clear of both lines
  s += `</g><g class="fit" data-col="${peak}" data-first="1"><text x="${px - 12}" y="${(yf + ya) / 2 + 6}" text-anchor="end" font-size="17" fill="#2b3fcf">the widest gap, where the kit is aimed</text></g>`;
  s += `</g></svg>`;
  cr.insertAdjacentHTML("beforeend", s);
  window.__peak = peak;
})();



// lanes
const ar = mkRow("lane", "What happened");
cellsFor(ar, (c, i) => {
  const a = c.actual;
  if (c.empty) return "";
  const v = interp(CURVE_NOW, i + 0.5);
  return `<div class="card ac">${a.n ? `<span class="badge">${a.n}</span>` : ""}<p>${a.text}</p>${a.care ? `<p class="care"><b>Care could improve</b>${a.care}</p>` : ""}${a.touched ? `<p class="touch"><b>Touchpoints</b>${a.touched}</p>` : ""}</div>`;
});
const nr = mkRow("lane", "What could have happened");
cellsFor(nr, (c) => c.empty ? "" : `<div class="card nx">${c.future.kit ? `<span class="kitmark">Comfort Kit</span>` : ""}<p>${c.future.text}</p><div class="tags">${c.future.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div></div>`);

// version B: "could have happened" above the graph, "what happened" below it,
// and the cards sink and rise with the two lines, so the gap opens across the page
if (V === "b") {
  tl.insertBefore(nr, cr);
  const SINK = 46;
  const nowV = COLS.map((_, i) => interp(CURVE_NOW, i + 0.5)), nextV = COLS.map((_, i) => interp(CURVE_NEXT, i + 0.5));
  const nHi = Math.max(...nowV), nLo = Math.min(...nowV), fHi = Math.max(...nextV), fLo = Math.min(...nextV);
  ar.querySelectorAll(".c").forEach((d, i) => { d.style.paddingTop = `${7 + ((nHi - nowV[i]) / (nHi - nLo)) * SINK}px`; });
  nr.querySelectorAll(".c").forEach((d, i) => { d.style.paddingBottom = `${7 + ((nextV[i] - fLo) / (fHi - fLo)) * SINK}px`; });
}

// wishes and barriers, one sticky per stage
const wr = mkRow("wishrow", "What I wanted<small>and what stopped me</small>");
WISHES.forEach((w, k) => {
  const s = STAGES[k];
  const d = el("div", "sticky", `<p>${w.wish} <span class="but">but&hellip; ${w.but}</span></p>`);
  d.style.gridColumn = `${s.from + 2} / ${s.to + 3}`;
  wr.appendChild(d);
});

// senses: heatmap rows (version A) or a row of sense icons per day (B and C)
const ICON = {
  sight: '<path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>',
  hearing: '<path d="M7.5 9.5a4.5 4.5 0 0 1 9 0c0 3.2-3.2 4-3.2 7a2.8 2.8 0 0 1-5.1 1.6"/><path d="M10.4 10a1.6 1.6 0 1 1 3.2 0"/>',
  smell: '<path d="M12.5 4c-.6 4.6-3.6 8.4-3.6 11.3 0 1.4 1.2 2.4 2.6 2.4"/><path d="M11.5 17.7c.8.9 2.4.9 3.2 0"/><path d="M7.5 17.2c.6-.5 1.4-.8 1.4-.8M16.5 17.2c-.6-.5-1.4-.8-1.4-.8"/>',
  taste: '<path d="M4 11.2c3.5 3.4 12.5 3.4 16 0"/><path d="M4 11.2c3.5-2 12.5-2 16 0"/><path d="M10 13.6c0 3.2 4 3.2 4 0"/>',
  touch: '<path d="M8.5 13V6.4a1.4 1.4 0 0 1 2.8 0V11V5a1.4 1.4 0 0 1 2.8 0v6V6.6a1.4 1.4 0 0 1 2.8 0v7.6a5.8 5.8 0 0 1-5.8 5.8h-.6a5 5 0 0 1-4-2l-2.8-3.7a1.4 1.4 0 0 1 2.2-1.7l2.6 2.6"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
if (V !== "a") {
  const r = mkRow("senseicons", "Senses<small>day by day</small>");
  cellsFor(r, (c, i) => `<div class="sicons">${SENSES.map((sn) => {
    const st = sn.states[i], prop = !c.empty && c.future.tags.includes(sn.name);
    return `<span class="si ${st}${prop ? " prop" : ""}" title="${sn.name}: ${st}${prop ? ", change proposed" : ""}">${icon(sn.name)}</span>`;
  }).join("")}</div>`);
}
const hdr = mkRow("sensesrow", "Senses<small>day by day</small>");
hdr.style.display = "none";
if (V === "a") SENSES.forEach((sn) => {
  const r = mkRow("sensesrow", sn.name);
  cellsFor(r, (c, i) => {
    const proposed = !c.empty && c.future.tags.includes(sn.name);
    return `<div class="cell ${sn.states[i]}" title="${sn.name}: ${sn.states[i]}${proposed ? ", change proposed" : ""}">${proposed ? '<span class="dot nx"></span>' : ""}</div>`;
  });
});
tl.insertAdjacentHTML("beforeend", `<div class="sfoot"><div class="slegend"><span><i style="background:#c9553a"></i>lost or weaker</span><span><i style="background:#f0b44c"></i>painful or scary</span><span><i style="background:#ece8df"></i>fine</span><span><i style="background:#a8c9a0"></i>coming back</span><span><span class="dot"></span>sensory change proposed</span>${V === "a" ? "" : `<span class="snames">${SENSES.map((sn) => `<span>${icon(sn.name)}${sn.name}</span>`).join("")}</span>`}</div><p class="theory">Design lens: we perceive the senses as one blended experience rather than separate layers (Frankel et al., 2023, ch. 7.1, p. 251), and multimodal features can accommodate differing sensory capabilities (ch. 7.8, pp. 284–286). Touch shapes product experience on more than one level (Ludden &amp; van Rompay, 2015), and design ethnography treats sensory and affective experience as material to study (Pink et al., 2022, p. 8). The kit therefore combines hearing, sight, taste and touch, so ${V === "a" ? "blue rings often sit in more than one row on the same day" : "one day often has blue rings on more than one sense"}.</p></div>`);

// ---- interactions
const band = document.getElementById("band");
function setHL(i) {
  document.querySelectorAll(".hl").forEach((e) => e.classList.remove("hl"));
  if (i == null) { band.setAttribute("width", 0); return; }
  document.querySelectorAll(`[data-col="${i}"]`).forEach((e) => e.classList.add("hl"));
  band.setAttribute("x", LEFT[i]); band.setAttribute("width", CW[i]);
}
tl.addEventListener("mouseover", (e) => { if (playing) return; const c = e.target.closest("[data-col]"); if (c) setHL(+c.dataset.col); });
tl.addEventListener("mouseleave", () => { if (!playing) setHL(null); });
// hover on the chart itself: find column from x
cr.addEventListener("mousemove", (e) => {
  if (playing) return;
  const svg = cr.querySelector("svg"), r = svg.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * TOTAL;
  let i = LEFT.findIndex((l, k) => x >= l && x < (LEFT[k + 1] ?? Infinity));
  if (i >= 0 && i < NC) setHL(i);
});

document.querySelectorAll("#seg button").forEach((b) => b.addEventListener("click", () => {
  document.body.dataset.view = b.dataset.v;
  document.querySelectorAll("#seg button").forEach((x) => x.classList.toggle("on", x === b));
}));

let playing = false;
const rr = document.getElementById("revealRect");
const tween = (from, to, ms) => new Promise((res) => { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms); rr.setAttribute("width", from + (to - from) * k); k < 1 ? requestAnimationFrame(f) : res(); })(t0); });
$("play").addEventListener("click", async () => {
  if (playing) return;
  playing = true;
  document.body.dataset.view = "both";
  document.querySelectorAll("#seg button").forEach((x) => x.classList.toggle("on", x.dataset.v === "both"));
  rr.setAttribute("width", 0);
  document.querySelectorAll("[data-col]").forEach((e) => e.classList.add("later"));
  let prev = 0;
  for (let i = 0; i < NC; i++) {
    setHL(i);
    document.querySelectorAll(`[data-col="${i}"]`).forEach((e) => e.classList.remove("later"));
    await tween(prev, LEFT[i + 1] + 10, COLS[i].empty ? 400 : 1100);
    prev = LEFT[i + 1] + 10;
    await new Promise((r) => setTimeout(r, 450));
  }
  rr.setAttribute("width", TOTAL + 20);
  document.querySelectorAll(".later").forEach((e) => e.classList.remove("later"));
  setHL(null);
  playing = false;
});


// ---- kit illustration: Clara's own drawing, loaded from images/comfort-kit.png
// (until that file exists, a clearly marked placeholder is shown instead)
const kitReady = new Promise((done) => {
  const box = $("kitart");
  const img = new Image();
  img.alt = "Hand-drawn illustration of the Comfort Kit";
  img.className = "kit-drawing";
  img.onload = () => { box.innerHTML = ""; box.appendChild(img); done(); };
  img.onerror = () => {
    box.innerHTML = `<div class="kit-placeholder"><b>Comfort Kit drawing goes here</b><span>Save it as images/comfort-kit.png</span></div>`;
    done();
  };
  img.src = "images/comfort-kit.png";
});

// ---- mediation table + PIT matrix
$("mtable").innerHTML = `<tr><th>Component &middot; relation (Verbeek, 2015)</th><th>What it invites and inhibits</th><th>PIT (Dorrestijn &amp; Eggink, 2014)</th></tr>` +
  KIT.map((k) => `<tr><td>${k.name}<div class="sub"><span class="tagp">${k.relation}</span> <span class="evid">${k.senses}</span></div></td><td>${k.effect}</td><td class="pitcell"><b>${k.pit.split(": ")[0]}</b><br>${k.pit.split(": ")[1]}</td></tr>`).join("");
// ---- notes at the bottom of the page
// four columns; the short curve note shares its column with the AI-use note
const NOTE_COLS = [
  [CHART_NOTE],
  ["Curve shapes are my own sketch of how I felt, not measurements.", AI_NOTE],
  ["The dotted line is a possible future, not a prediction. Design ethnography takes a non-predictive approach, helping to imagine, anticipate and realise possible futures instead of forecasting one outcome (Pink et al., 2022, p. 2)."],
  [KIT_NOTES.join(" ")],
];
let noteN = 0;
$("pagenotes").innerHTML = `<h3>Notes</h3>` + NOTE_COLS.map((col) => `<div>${col.map((n) => `<p><b>${++noteN}</b>${n}</p>`).join("")}</div>`).join("");
$("reflist").innerHTML = REFERENCES.map((r) => `<li>${r}</li>`).join("");

// ---- keep every chart label inside its own calendar column, inside the chart,
// and clear of both curves, the middle line, the points and other labels.
// Each label moves as little as possible from the position set in data.js.
function fitLabels() {
  const svg = document.querySelector(".chartrow svg");
  const pts = [], rects = [];
  svg.querySelectorAll(".nx path, .ac path").forEach((p) => {
    const len = p.getTotalLength();
    for (let l = 0; l <= len; l += 3) { const q = p.getPointAtLength(l); pts.push([q.x, q.y]); }
  });
  rects.push([0, MID - 1, TOTAL, 2]);
  svg.querySelectorAll("circle").forEach((c) => { const r = +c.getAttribute("r"); rects.push([+c.getAttribute("cx") - r, +c.getAttribute("cy") - r, 2 * r, 2 * r]); });
  svg.querySelectorAll(".gaplabel line").forEach((l) => { const b = l.getBBox(); rects.push([b.x - 6, b.y, b.width + 12, b.height]); });
  const P = 4, M = 6;
  // the widest-gap callout is placed first, so it gets the space inside the gap
  [...svg.querySelectorAll(".fit")].sort((m, n) => (n.dataset.first ? 1 : 0) - (m.dataset.first ? 1 : 0)).forEach((t) => {
    const b = t.getBBox(), c = +t.dataset.col;
    const lo = LEFT[c] + M, hi = LEFT[c] + CW[c] - M;
    const ylo = Math.max(3, t.dataset.ymin != null ? +t.dataset.ymin + 3 : 3);
    const yhi = Math.min(H - 3, t.dataset.ymax != null ? +t.dataset.ymax - 3 : H - 3);
    const colPts = pts.filter((q) => q[0] > lo - 20 && q[0] < hi + 20);
    const free = (x, y) => {
      for (const [px, py] of colPts) if (px > x - P && px < x + b.width + P && py > y - P && py < y + b.height + P) return false;
      for (const [rx, ry, rw, rh] of rects) if (rx < x + b.width + 3 && rx + rw > x - 3 && ry < y + b.height + 3 && ry + rh > y - 3) return false;
      return true;
    };
    const cands = [];
    for (let x = lo; x <= hi - b.width; x += 2) for (let y = ylo; y <= yhi - b.height; y += 2) cands.push([x, y, Math.abs(x - b.x) + 1.3 * Math.abs(y - b.y)]);
    cands.sort((a, z) => a[2] - z[2]);
    const hit = cands.find(([x, y]) => free(x, y));
    if (!hit) { console.warn("no free spot for label", t.textContent); return; }
    t.setAttribute("transform", `translate(${(hit[0] - b.x).toFixed(1)},${(hit[1] - b.y).toFixed(1)})`);
    rects.push([hit[0], hit[1], b.width, b.height]);
  });
}

// ---- label backgrounds in the chart (a paper-coloured box behind each label;
// prints as one clean text layer in the PDF, unlike a stroked halo)
function labelBoxes() {
  document.querySelectorAll(".chartrow svg text.lbl").forEach((t) => {
    if (t.previousSibling && t.previousSibling.classList && t.previousSibling.classList.contains("lblbg")) return;
    const b = t.getBBox();
    const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    r.setAttribute("class", "lblbg");
    r.setAttribute("x", b.x - 4); r.setAttribute("y", b.y + 1);
    r.setAttribute("width", b.width + 8); r.setAttribute("height", b.height - 2);
    r.setAttribute("rx", 4); r.setAttribute("fill", "#faf8f4"); r.setAttribute("fill-opacity", "0.88");
    if (t.getAttribute("transform")) r.setAttribute("transform", t.getAttribute("transform"));
    t.parentNode.insertBefore(r, t);
  });
}

// ---- fit the A3 poster to the window on screen (not in export or print)
const PAGE_H = Math.round(PAGE_W / Math.SQRT2); // A3 ratio, 1697px
function fit() {
  const wrap = $("stageWrap"), page = $("page");
  if (document.body.classList.contains("export")) { page.style.transform = ""; wrap.style.height = ""; return; }
  const k = Math.min(1, (window.innerWidth - 24) / PAGE_W);
  page.style.transform = `scale(${k})`;
  wrap.style.height = `${PAGE_H * k + 24}px`;
  wrap.style.width = `${PAGE_W * k}px`;
}
window.addEventListener("resize", fit);
fit();

Promise.all([document.fonts.ready, kitReady]).then(() => { fitLabels(); labelBoxes(); window.__ready = true; });
