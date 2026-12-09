const SHIRT = "#ffe14d", INK = "#1b1b1b", SKIN = "#fde3cf", HAIR = "#f1d27b", HAIR_D = "#c99f45", JEANS = "#4d6fa8";
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
if (/export/.test(location.search)) document.body.classList.add("export");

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
const H = 200, MID = H / 2, AMP = H * 0.404;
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
  s += `<rect id="band" x="0" y="-60" width="0" height="${H + 120}" fill="rgba(255,225,77,.18)"/>`;
  for (let i = 1; i < NC; i++) s += `<line x1="${LEFT[i]}" x2="${LEFT[i]}" y1="0" y2="${H}" stroke="#d9d5cc" stroke-dasharray="3 5"/>`;
  s += `<line x1="0" x2="${TOTAL}" y1="${MID}" y2="${MID}" stroke="#8f897d" stroke-width="1.2" stroke-dasharray="7 5"/>`;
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

// ---- me: a 17-year-old Danish girl with long blonde hair. She walks the solid line (what happened);
// as a blueprint of herself she runs the dotted line (what could have happened)
// limbs swing with SMIL (paused, in a neutral pose, whenever she is not walking)
const GIRL_X0 = 34, STEP = "0.72s";
function swing(deg, cx, cy, phase = 0) {
  const v = phase ? `0;${-deg};0;${deg};0` : `0;${deg};0;${-deg};0`;
  return `<animateTransform attributeName="transform" type="rotate" values="${v.split(";").map((d) => `${d} ${cx} ${cy}`).join(";")}" dur="${STEP}" repeatCount="indefinite"/>`;
}
function girl() {
  const leg = (dark, phase) => `<g>${swing(24, 0, -24, phase)}<path class="limb" d="M0 -24 L0.6 -4" stroke="${dark ? "#3b5688" : JEANS}" stroke-width="5.6" stroke-linecap="round"/><path d="M-2 -1.6 q0 -2.8 3 -2.8 h2.8 q2.6 0 2.6 2.8 z" fill="#fff" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/></g>`;
  const arm = (dark, phase) => `<g>${swing(30, 0, -43, phase)}<path class="limb" d="M0 -43 L0.4 -30" stroke="${dark ? "#e6c63e" : SHIRT}" stroke-width="4.8" stroke-linecap="round"/><path d="M0 -43 L0.4 -30" stroke="${INK}" stroke-width="0.9" stroke-opacity=".35" fill="none"/><circle cx="0.5" cy="-28.4" r="2.3" fill="${SKIN}" stroke="${INK}" stroke-width=".8"/></g>`;
  return `<g id="girl" pointer-events="none"><g id="girlLean"><g class="girlbody">` +
    `<animateTransform attributeName="transform" type="translate" values="0 0;0 -1.4;0 0;0 -1.4;0 0" dur="${STEP}" repeatCount="indefinite"/>` +
    `<ellipse cx="1" cy="0.5" rx="11" ry="2.2" fill="#000" fill-opacity=".12"/>` +
    // long hair behind the back, bouncing a little as she walks
    `<g>${swing(4, 0, -56)}<path d="M-7.6 -55 C-12.5 -46 -12 -35 -9.2 -27.5 C-6.8 -28.2 -4.4 -30 -3 -33 C-3.8 -39 -2.6 -46 -0.5 -51 Z" fill="${HAIR}" stroke="${HAIR_D}" stroke-width="1"/>` +
    `<path d="M-8.6 -48 C-9.8 -42 -9.4 -36 -7.6 -31 M-5.6 -50 C-6.6 -44 -6.2 -38 -4.8 -33.5" fill="none" stroke="${HAIR_D}" stroke-width=".8" stroke-linecap="round"/></g>` +
    leg(true, 1) + arm(true, 0) +
    // jumper and neck
    `<rect x="-1.6" y="-49" width="4.2" height="5" fill="${SKIN}"/>` +
    `<path d="M-6.4 -41 Q-6.6 -46 -2 -46 H3.6 Q7.4 -46 7.2 -41 L7 -24 Q7 -22 5 -22 H-4.6 Q-6.6 -22 -6.6 -24 Z" fill="${SHIRT}" stroke="${INK}" stroke-width="1.2"/>` +
    `<path d="M-6.6 -25.6 H7" stroke="${INK}" stroke-width=".8" stroke-opacity=".4"/>` +
    leg(false, 0) + arm(false, 1) +
    // head: fair skin, side profile facing right
    `<path d="M-6.2 -55.5 A8.6 8.6 0 0 1 9.4 -58.4 L10.6 -54 L9.2 -53.4 L9.6 -50.6 Q8.4 -47 3.6 -46.8 Q-3.6 -46.8 -6.4 -51.5 Z" fill="${SKIN}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>` +
    `<circle cx="5.6" cy="-55" r="1.05" fill="${INK}"/><path d="M4.2 -57.6 q1.6 -1 3.1 -.2" fill="none" stroke="${HAIR_D}" stroke-width=".9" stroke-linecap="round"/>` +
    `<circle cx="4.6" cy="-51.4" r="1.9" fill="#f29a8e" fill-opacity=".45"/><path id="mouthFlat" d="M7.3 -49.5 h2" fill="none" stroke="${INK}" stroke-width=".85" stroke-linecap="round"/><path id="mouthSmile" d="M6.7 -50.2 q1.3 1.5 2.9 0" fill="none" stroke="${INK}" stroke-width=".95" stroke-linecap="round"/>` +
    // hair on top, with a side fringe, and an ear peeking through
    `<path d="M-7.4 -50.5 C-9.6 -60 -3.6 -65.6 3 -65 C8.6 -64.4 11 -60.6 10.2 -57.2 C7.2 -59.6 2.4 -60.2 0.2 -58 C-0.6 -55.6 -2.6 -53.6 -4.2 -51.6 Z" fill="${HAIR}" stroke="${HAIR_D}" stroke-width="1"/>` +
    `<path d="M1 -63.4 C5 -63.2 8 -61.4 9 -59 M-2.6 -62.4 C-5.6 -59.6 -6.6 -56 -6.2 -52.6" fill="none" stroke="${HAIR_D}" stroke-width=".8" stroke-linecap="round"/>` +
    `<ellipse cx="-1.2" cy="-53.4" rx="1.6" ry="2.2" fill="${SKIN}" stroke="${INK}" stroke-width=".8"/>` +
    `</g></g></g>`;
}
function pathYAt(path, x) {
  let lo = 0, hi = path.getTotalLength();
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (path.getPointAtLength(m).x < x) lo = m; else hi = m; }
  return path.getPointAtLength(lo).y;
}
let girlLine = ".ac path";
function girlMode(future) {
  girlLine = future ? ".nx path" : ".ac path";
  $("girl").classList.toggle("blueprint", future);
  $("girlLean").setAttribute("transform", future ? "rotate(6 0 -2)" : "");
  $("girl").querySelectorAll("animateTransform").forEach((a) => a.setAttribute("dur", future ? "0.42s" : STEP));
}
function placeGirl(x) {
  x = Math.max(GIRL_X0, Math.min(TOTAL - 14, x));
  const y = pathYAt(cr.querySelector(girlLine), x), happy = y < MID; // above the middle line = feeling good
  $("girl").setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)})`);
  $("mouthSmile").setAttribute("display", happy ? "inline" : "none");
  $("mouthFlat").setAttribute("display", happy ? "none" : "inline");
}
function walking(on) { const svg = cr.querySelector("svg"); if (on) svg.unpauseAnimations(); else { svg.pauseAnimations(); svg.setCurrentTime(0); } }
cr.querySelector("svg").insertAdjacentHTML("beforeend", girl());
placeGirl(GIRL_X0);
walking(false);

// ---- where I was: a road under the graph, home -> GP -> home -> OUH -> home (space), under the calendar columns (time)
const roadrow = mkRow("roadrow", "Where I was");
roadrow.insertAdjacentHTML("beforeend", `<svg viewBox="0 0 ${TOTAL} 30">${roadMap()}</svg>`);

// ---- the road: home -> GP -> home -> OUH -> home
function roadMap() {
  const ry = 6, rh = 18, cy = ry + rh / 2, cx = (i) => LEFT[i] + CW[i] / 2;
  const house = (x) => `<path d="M${x - 9} ${cy + 7} V${cy - 3} L${x} ${cy - 11} L${x + 9} ${cy - 3} V${cy + 7} Z" fill="#fff" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><rect x="${x - 2.5}" y="${cy + 1}" width="5" height="6" fill="${SHIRT}" stroke="${INK}" stroke-width="1"/>`;
  const clinic = (x, w = 20) => `<rect x="${x - w / 2}" y="${cy - 10}" width="${w}" height="18" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.5"/><path d="M${x - 4} ${cy - 1} h8 M${x} ${cy - 5} v8" stroke="#c9553a" stroke-width="2.4"/>`;
  const tag = (x, t, anchor = "start") => `<text x="${x}" y="${cy + 4}" text-anchor="${anchor}" font-family="Archivo" font-size="11" font-weight="700" letter-spacing="1.2" fill="#4a453c">${t}</text>`;
  const small = (x, t) => `<text x="${x}" y="${cy + 4}" text-anchor="middle" font-family="Caveat" font-size="17" fill="#6b655a">${t}</text>`;
  let g = `<g class="road">`;
  // the road itself, with the hospital stretch drawn as a corridor
  g += `<rect x="0" y="${ry}" width="${TOTAL}" height="${rh}" rx="9" fill="#ebe5d8" stroke="#cfc6b3"/>`;
  g += `<rect x="${LEFT[2] + 2}" y="${ry - 3}" width="${LEFT[5] - LEFT[2] - 4}" height="${rh + 6}" rx="4" fill="#dbe3f5" stroke="#8e9bc4"/>`;
  g += `<line x1="12" x2="${TOTAL - 12}" y1="${cy}" y2="${cy}" stroke="#fff" stroke-width="2" stroke-dasharray="10 9"/>`;
  // stops
  g += house(22) + tag(40, "HOME");
  g += clinic(cx(1) - 70) + tag(cx(1) - 52, "GP, THEN HOME");
  g += `<rect x="${LEFT[2] - 34}" y="${ry - 1}" width="58" height="${rh + 2}" rx="9" fill="#faf8f4" stroke="#cfc6b3" stroke-dasharray="3 3"/>` + small(LEFT[2] - 5, "3 days");
  g += clinic(LEFT[2] + 46, 26) + tag(LEFT[2] + 66, "ODENSE UNIVERSITY HOSPITAL") + tag(LEFT[5] - 14, "3 NIGHTS", "end");
  g += house(LEFT[5] + 24) + tag(LEFT[5] + 42, "HOME AGAIN");
  g += tag(TOTAL - 40, "RECOVERING AT HOME, THROUGH WINTER", "end") + house(TOTAL - 22);
  return g + `</g>`;
}

const ICON = {
  sight: '<path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.8"/>',
  hearing: '<path d="M7.5 9.5a4.5 4.5 0 0 1 9 0c0 3.2-3.2 4-3.2 7a2.8 2.8 0 0 1-5.1 1.6"/><path d="M10.4 10a1.6 1.6 0 1 1 3.2 0"/>',
  smell: '<path d="M7.5 20c-1.8-2.6 1.8-4.4 0-7s1.8-4.4 0-7"/><path d="M12 20c-1.8-2.6 1.8-4.4 0-7s1.8-4.4 0-7"/><path d="M16.5 20c-1.8-2.6 1.8-4.4 0-7s1.8-4.4 0-7"/>',
  taste: '<path d="M4 11.2c3.5 3.4 12.5 3.4 16 0"/><path d="M4 11.2c3.5-2 12.5-2 16 0"/><path d="M10 13.6c0 3.2 4 3.2 4 0"/>',
  touch: '<path d="M8.5 13V6.4a1.4 1.4 0 0 1 2.8 0V11V5a1.4 1.4 0 0 1 2.8 0v6V6.6a1.4 1.4 0 0 1 2.8 0v7.6a5.8 5.8 0 0 1-5.8 5.8h-.6a5 5 0 0 1-4-2l-2.8-3.7a1.4 1.4 0 0 1 2.2-1.7l2.6 2.6"/>',
};
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
// lanes
const ar = mkRow("lane", "What happened");
cellsFor(ar, (c, i) => {
  const a = c.actual;
  if (c.empty) return "";
  const v = interp(CURVE_NOW, i + 0.5);
  const senses = `<div class="sicons">${SENSES.map((sn) => { const st = sn.states[i], prop = c.future.tags.includes(sn.name); return `<span class="si ${st}${prop ? " prop" : ""}" title="${sn.name}: ${st}${prop ? ", change proposed" : ""}">${icon(sn.name)}</span>`; }).join("")}</div>`;
  return `<div class="card ac">${a.n ? `<span class="badge">${a.n}</span>` : ""}<p>${a.text}</p>${a.care ? `<p class="care"><b>Care could improve</b>${a.care}</p>` : ""}${a.touched ? `<p class="touch"><b>Touchpoints</b>${a.touched}</p>` : ""}${senses}</div>`;
});
const nr = mkRow("lane", "What could have happened");
cellsFor(nr, (c) => c.empty ? "" : `<div class="card nx">${c.future.kit ? `<span class="kitmark">Comfort Kit</span>` : ""}<p>${c.future.text}</p><div class="tags">${c.future.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div></div>`);

// the cards sink and rise with the two lines (up is better),
// so the gap between the two paths shows across the page
{
  const SINK = 46;
  const nowV = COLS.map((_, i) => interp(CURVE_NOW, i + 0.5)), nextV = COLS.map((_, i) => interp(CURVE_NEXT, i + 0.5));
  const nHi = Math.max(...nowV), nLo = Math.min(...nowV), fHi = Math.max(...nextV), fLo = Math.min(...nextV);
  ar.querySelectorAll(".c").forEach((d, i) => { d.style.paddingTop = `${7 + ((nHi - nowV[i]) / (nHi - nLo)) * SINK}px`; });
  nr.querySelectorAll(".c").forEach((d, i) => { d.style.paddingTop = `${7 + ((fHi - nextV[i]) / (fHi - fLo)) * SINK}px`; });
}

// wishes and barriers, one sticky per stage
const wr = mkRow("wishrow", "What I wanted<small>and what stopped me</small>");
WISHES.forEach((w, k) => {
  const s = STAGES[k];
  const d = el("div", "sticky", `<p>${w.wish} <span class="but">but&hellip; ${w.but}</span></p>`);
  d.style.gridColumn = `${s.from + 2} / ${s.to + 3}`;
  d.dataset.from = s.from; // during Play it appears when I reach the stage
  wr.appendChild(d);
});

// design lens on the senses, printed under the Comfort Kit
$("kitlens").innerHTML = `Design lens: we perceive the senses as one blended experience rather than separate layers (Frankel et al., 2023, ch. 7.1, p. 251), and multimodal features can accommodate differing sensory capabilities (ch. 7.8, pp. 284–286). Touch shapes product experience on more than one level (Ludden &amp; van Rompay, 2015), and design ethnography treats sensory and affective experience as material to study (Pink et al., 2022, p. 8). The kit therefore combines hearing, sight, taste and touch, so one day often has blue rings on more than one sense.`;

// key for the senses, placed directly below them
const keyHTML = `<div class="skey round"><b>Senses key</b><span><i class="k reduced"></i>lost or weaker</span><span><i class="k uncomfortable"></i>painful or scary</span><span><i class="k fine"></i>fine</span><span><i class="k returning"></i>coming back</span><span><span class="dot"></span>sensory change proposed</span><span class="snames">${SENSES.map((sn) => `<span>${icon(sn.name)}${sn.name}</span>`).join("")}</span></div>`;
// the senses sit at the foot of each "what happened" page, so the key goes right under those pages
const kr = el("div", "row skeyrow"); kr.appendChild(el("div", "lab", "")); kr.insertAdjacentHTML("beforeend", keyHTML);
ar.after(kr);

// ---- row order follows my paper journey map:
// events and touchpoints (what happened), emotional journey, wishes and barriers, senses, design opportunities
tl.append(ar, kr, cr, roadrow, wr, nr);

// ---- interactions
const band = document.getElementById("band");
function setHL(i) {
  document.querySelectorAll(".hl").forEach((e) => e.classList.remove("hl"));
  if (i == null) { band.setAttribute("width", 0); return; }
  document.querySelectorAll(`[data-col="${i}"]`).forEach((e) => e.classList.add("hl"));
  band.setAttribute("x", LEFT[i]); band.setAttribute("width", CW[i]);
}
tl.addEventListener("mouseover", (e) => { if (playing || openCol != null) return; const c = e.target.closest("[data-col]"); if (c) setHL(+c.dataset.col); });
tl.addEventListener("mouseleave", () => { if (!playing && openCol == null) setHL(null); });


document.querySelectorAll("#seg button").forEach((b) => b.addEventListener("click", () => {
  document.body.dataset.view = b.dataset.v;
  document.querySelectorAll("#seg button").forEach((x) => x.classList.toggle("on", x === b));
}));

// ---- day panel: click any day (or press Play) to read that day's whole story
const SENSE_WORDS = { reduced: "lost or weaker", uncomfortable: "painful or scary", fine: "fine", returning: "coming back" };
const stageOf = (i) => STAGES.findIndex((s) => i >= s.from && i <= s.to);
const nowLabel = (i) => (CURVE_NOW.find((p) => p.label && Math.min(NC - 1, Math.floor(p.x)) === i) || {}).label;
const nextLabel = (i) => (CURVE_NEXT.find((p) => p.pin && Math.min(NC - 1, Math.floor(p.x)) === i) || {}).pin;
const gapWord = (g) => (g > 0.55 ? "large" : g > 0.25 ? "medium" : "small");
const dayName = (c) => `${c.wd} ${c.d}${c.m ? " " + c.m : ""}`;

const drawer = el("aside", "drawer");
drawer.setAttribute("aria-label", "Day details"); drawer.hidden = true;
document.body.appendChild(drawer);
let openCol = null;
function openDay(i) {
  openCol = i;
  const c = COLS[i], st = STAGES[stageOf(i)], w = WISHES[stageOf(i)], a = c.actual, f = c.future;
  const nl = nowLabel(i), fl = nextLabel(i);
  drawer.innerHTML = `
    <div class="dr-top"><span class="dr-stage">${st.n} ${st.name}</span>
      <span class="dr-count">day ${i + 1} of ${NC}</span>
      <button class="dr-x" aria-label="Close">&times;</button></div>
    <h2 class="dr-date">${dayName(c)}${c.chip ? ` <span class="chip">${c.chip}</span>` : ""}</h2>
    <div class="dr-feel">${nl ? `<span class="dr-now">${a.n ? `<b>${a.n}</b>` : ""}${nl}</span>` : ""}${fl ? `<span class="dr-next">${fl}</span>` : ""}
      <span class="dr-gap">gap: ${gapWord(gapAt(i))}</span></div>
    <section class="dr-ac"><h3>What happened</h3><p>${a.text}</p>
      ${a.care ? `<p class="care"><b>Care could improve</b>${a.care}</p>` : ""}
      ${a.touched ? `<p class="touch"><b>Touchpoints</b>${a.touched}</p>` : ""}</section>
    <section class="dr-nx"><h3>What could have happened${f.kit ? ` <span class="kitmark">Comfort Kit</span>` : ""}</h3><p class="hand">${f.text}</p></section>
    <section class="dr-senses"><h3>Senses</h3><ul>${SENSES.map((sn) => { const s2 = sn.states[i], prop = f.tags.includes(sn.name);
      return `<li><span class="si ${s2}${prop ? " prop" : ""}">${icon(sn.name)}</span><span><b>${sn.name}</b> ${SENSE_WORDS[s2]}${prop ? ` <em>&middot; the future changes this</em>` : ""}</span></li>`; }).join("")}</ul></section>
    <section class="dr-wish"><h3>What I wanted, in this stage</h3><p>${w.wish} <span class="but">but&hellip; ${w.but}</span></p></section>
    <div class="dr-nav"><button class="dr-prev" ${i === 0 ? "disabled" : ""}>&larr; previous day</button><button class="dr-next-btn" ${i === NC - 1 ? "disabled" : ""}>next day &rarr;</button></div>`;
  drawer.hidden = false;
  requestAnimationFrame(() => drawer.classList.add("open"));
  drawer.querySelector(".dr-x").onclick = closeDay;
  drawer.querySelector(".dr-prev").onclick = () => { stopPlay(); openDay(i - 1); };
  drawer.querySelector(".dr-next-btn").onclick = () => { stopPlay(); openDay(i + 1); };
  setHL(i);
}
function closeDay() { stopPlay(); openCol = null; drawer.classList.remove("open"); drawer.hidden = true; setHL(null); }
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !zoom.hidden) { closeZoom(); return; }
  if (openCol == null) return;
  if (e.key === "Escape") closeDay();
  if (e.key === "ArrowRight" && openCol < NC - 1) { stopPlay(); openDay(openCol + 1); }
  if (e.key === "ArrowLeft" && openCol > 0) { stopPlay(); openDay(openCol - 1); }
});
// ---- post-its: click one to read it larger; close with the red cross, a click outside, or Esc
const zoom = el("div", "zoom"); zoom.hidden = true;
zoom.innerHTML = `<div class="zoombox"><button class="zoomclose" aria-label="Close">&times;</button><div class="zoomnote"></div></div>`;
document.body.appendChild(zoom);
function openZoom(note) {
  const w = note.offsetWidth, h = note.offsetHeight, k = Math.min(2.4, (innerWidth * 0.86) / w, (innerHeight * 0.8) / h);
  const c = note.cloneNode(true); c.removeAttribute("style"); c.removeAttribute("tabindex");
  c.style.width = w + "px"; c.style.zoom = k;
  const box = zoom.querySelector(".zoomnote"); box.replaceChildren(c);
  zoom.hidden = false; zoom.querySelector(".zoomclose").focus();
}
function closeZoom() { zoom.hidden = true; }
zoom.addEventListener("click", (e) => { if (e.target === zoom || e.target.closest(".zoomclose")) closeZoom(); });
document.querySelectorAll(".sticky, .card.nx").forEach((n) => { n.classList.add("zoomable"); });
tl.addEventListener("click", (e) => {
  const n = e.target.closest(".zoomable"); if (n) { stopPlay(); openZoom(n); return; }
  if (e.target.closest(".chartrow")) return;
  const c = e.target.closest("[data-col]"); if (c) openDay(+c.dataset.col);
});
tl.querySelectorAll(".c[data-col]").forEach((d) => { d.tabIndex = 0; d.addEventListener("keydown", (e) => { if (e.key === "Enter") openDay(+d.dataset.col); }); });

// ---- graph scrubber: a cursor line with a dot on each path and a small tooltip
const svgEl = cr.querySelector("svg");
svgEl.insertAdjacentHTML("beforeend", `<g id="scrub" visibility="hidden" pointer-events="none"><line id="scrubLine" y1="0" y2="${H}" stroke="#1b1b1b" stroke-width="1" stroke-dasharray="2 3"/><circle id="scrubA" r="6" fill="#1b1b1b"/><circle id="scrubN" r="6" fill="#2b3fcf"/></g>`);
const tip = el("div", "tip"); tip.hidden = true; document.body.appendChild(tip);
const colAtX = (x) => Math.max(0, Math.min(NC - 1, LEFT.findIndex((l, k) => x >= l && x < (LEFT[k + 1] ?? Infinity))));
const xToUnit = (x) => { const i = colAtX(x); return i + (x - LEFT[i]) / CW[i]; };
cr.addEventListener("mousemove", (e) => {
  if (playing) return;
  const r = svgEl.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * TOTAL;
  if (x < 0 || x > TOTAL) { tip.hidden = true; $("scrub").setAttribute("visibility", "hidden"); return; }
  const u = xToUnit(x), i = colAtX(x), c = COLS[i];
  const ya = Y(interp(CURVE_NOW, u)), yn = Y(interp(CURVE_NEXT, u));
  $("scrubLine").setAttribute("x1", x); $("scrubLine").setAttribute("x2", x);
  $("scrubA").setAttribute("cx", x); $("scrubA").setAttribute("cy", ya);
  $("scrubN").setAttribute("cx", x); $("scrubN").setAttribute("cy", yn);
  $("scrub").setAttribute("visibility", "visible");
  const nl = nowLabel(i), fl = nextLabel(i);
  tip.innerHTML = `<b>${dayName(c)}</b>${nl ? `<span class="t-now">${nl}</span>` : ""}${fl ? `<span class="t-next">${fl}</span>` : ""}<span class="t-gap">gap: ${gapWord(gapAt(i))} &middot; click to open</span>`;
  tip.hidden = false;
  const tx = Math.min(e.clientX + 16, window.innerWidth - tip.offsetWidth - 8);
  tip.style.left = `${tx}px`; tip.style.top = `${e.clientY + 16}px`;
});
cr.addEventListener("mouseleave", () => { tip.hidden = true; $("scrub").setAttribute("visibility", "hidden"); });
cr.addEventListener("click", (e) => {
  const r = svgEl.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * TOTAL;
  if (x >= 0 && x <= TOTAL) openDay(colAtX(x));
});

// ---- the Comfort Kit lights up the days it is aimed at
const kitCols = COLS.map((c, i) => (c.future.kit ? i : -1)).filter((i) => i >= 0);
document.querySelectorAll(".kit-text, .why").forEach((sec) => {
  sec.addEventListener("mouseenter", () => kitCols.forEach((i) => document.querySelectorAll(`[data-col="${i}"]`).forEach((e) => e.classList.add("kithl"))));
  sec.addEventListener("mouseleave", () => document.querySelectorAll(".kithl").forEach((e) => e.classList.remove("kithl")));
});

// ---- Play: two journeys. Each draws the lines day by day while I walk (or, as a blueprint, run) along my line
let playing = null, stopRequested = false;
const rr = document.getElementById("revealRect");
const PLAY = { actual: { btn: "play", label: "&#9654; Happened" }, future: { btn: "playFuture", label: "&#9654; Could have" } };
const tween = (from, to, ms) => new Promise((res) => { walking(true); const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / ms), x = from + (to - from) * k; rr.setAttribute("width", x); placeGirl(x - 12); if (k < 1) requestAnimationFrame(f); else { walking(false); res(); } })(t0); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function stopPlay() { if (playing) stopRequested = true; }
function setView(v) {
  document.body.dataset.view = v;
  document.querySelectorAll("#seg button").forEach((x) => x.classList.toggle("on", x.dataset.v === v));
}
async function play(mode) {
  if (playing) { const same = playing === mode; stopPlay(); if (same) return; while (playing) await wait(50); }
  playing = mode; stopRequested = false; $(PLAY[mode].btn).textContent = "■ Stop";
  if (openCol != null) closeDay(); closeZoom();
  setView(mode); girlMode(mode === "future");
  const fast = mode === "future"; // running
  rr.setAttribute("width", 0); placeGirl(GIRL_X0);
  document.querySelectorAll("[data-col], .sticky").forEach((e) => e.classList.add("later"));
  let prev = 0;
  for (let i = 0; i < NC && !stopRequested; i++) {
    document.querySelectorAll(`[data-col="${i}"], .sticky[data-from="${i}"]`).forEach((e) => e.classList.remove("later"));
    await tween(prev, LEFT[i + 1] + 10, fast ? 620 : 900);
    prev = LEFT[i + 1] + 10;
    if (stopRequested) break;
    for (let t = 0; t < 12 && !stopRequested; t++) await wait(100); // a short pause on each day
  }
  rr.setAttribute("width", TOTAL + 20); walking(false);
  if (stopRequested) { girlMode(false); placeGirl(GIRL_X0); setView("both"); } // stopped early: back to the start
  document.querySelectorAll(".later").forEach((e) => e.classList.remove("later"));
  $(PLAY[mode].btn).innerHTML = PLAY[mode].label;
  playing = null; stopRequested = false;
}
$("play").addEventListener("click", () => play("actual"));
$("playFuture").addEventListener("click", () => play("future"));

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
  { const g = $("girl").getBBox(), [tx, ty] = $("girl").getAttribute("transform").match(/[-\d.]+/g).map(Number); rects.push([tx + g.x, ty + g.y, g.width, g.height]); }
  svg.querySelectorAll("circle").forEach((c) => { const r = +c.getAttribute("r"); rects.push([+c.getAttribute("cx") - r, +c.getAttribute("cy") - r, 2 * r, 2 * r]); });
  svg.querySelectorAll(".gaplabel line").forEach((l) => { const b = l.getBBox(); rects.push([b.x - 6, b.y, b.width + 12, b.height]); });
  const P = 6, M = 8;
  // the widest-gap callout is placed first, so it gets the space inside the gap
  [...svg.querySelectorAll(".fit")].sort((m, n) => (n.dataset.first ? 1 : 0) - (m.dataset.first ? 1 : 0)).forEach((t) => {
    const b = t.getBBox(), c = +t.dataset.col;
    const lo = LEFT[c] + M, hi = LEFT[c] + CW[c] - M;
    const ylo = Math.max(3, t.dataset.ymin != null ? +t.dataset.ymin + 3 : 3);
    const yhi = Math.min(H - 3, t.dataset.ymax != null ? +t.dataset.ymax - 3 : H - 3);
    const colPts = pts.filter((q) => q[0] > lo - 20 && q[0] < hi + 20);
    const free = (x, y) => {
      for (const [px, py] of colPts) if (px > x - P && px < x + b.width + P && py > y - P && py < y + b.height + P) return false;
      for (const [rx, ry, rw, rh] of rects) if (rx < x + b.width + 7 && rx + rw > x - 7 && ry < y + b.height + 5 && ry + rh > y - 5) return false;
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
    const future = t.getAttribute("fill") === "#2b3fcf";
    r.setAttribute("x", b.x - 6); r.setAttribute("y", b.y);
    r.setAttribute("width", b.width + 12); r.setAttribute("height", b.height);
    r.setAttribute("rx", 9); r.setAttribute("fill", "#fff");
    r.setAttribute("stroke", future ? "#2b3fcf" : INK); r.setAttribute("stroke-width", "1.1");
    if (future) r.setAttribute("stroke-dasharray", "3 2.5");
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
