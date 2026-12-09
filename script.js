const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
if (/export/.test(location.search)) document.body.classList.add("export");

// ---- header
$("kicker").textContent = CONFIG.showName ? `a patient journey, mapped from memory by ${CONFIG.name}` : "a patient journey, mapped from memory";
$("title").innerHTML = META.title.replace("mono", "<mark>mono</mark>");
$("lede").textContent = META.subtitle;
$("meta").innerHTML = [["Who", META.who], ["Where", META.where], ["When", META.when]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
const side = (k) => { const c = CONTRAST[k]; return `<div class="side ${k}"><p class="side-label">${c.label}</p><h2>${c.title}</h2><ul>${c.points.map((p) => `<li>${p}</li>`).join("")}</ul></div>`; };
$("contrast").innerHTML = side("actual") + `<div class="arrow" aria-hidden="true">&rarr;</div>` + side("future");
$("foot-left").textContent = CONFIG.showName ? `${CONFIG.name} - patient journey` : "patient journey";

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
const H = 216, MID = 108, AMP = 86;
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
const cr = mkRow("chartrow", "Feeling<small>up is good, down is bad</small>");
(function chart() {
  const now = CURVE_NOW.map((p) => [X(p.x), Y(p.y)]);
  const next = CURVE_NEXT.map((p) => [X(p.x), Y(p.y)]);
  let s = `<svg viewBox="0 0 ${TOTAL} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Caveat, cursive">`;
  s += `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(43,63,207,.07)"/><rect width="2" height="6" fill="rgba(43,63,207,.26)"/></pattern><clipPath id="reveal"><rect id="revealRect" x="-10" y="-60" width="${TOTAL + 20}" height="${H + 120}"/></clipPath></defs>`;
  s += `<rect id="band" x="0" y="-60" width="0" height="${H + 120}" fill="rgba(255,225,77,.18)"/>`;
  for (let i = 1; i < NC; i++) s += `<line x1="${LEFT[i]}" x2="${LEFT[i]}" y1="0" y2="${H}" stroke="#d9d5cc" stroke-dasharray="3 5"/>`;
  s += `<line x1="0" x2="${TOTAL}" y1="${MID}" y2="${MID}" stroke="#bbb"/>`;
  s += `<text x="4" y="14" font-size="13" fill="#888" font-family="Archivo">+ feeling good</text><text x="4" y="${H - 4}" font-size="13" fill="#888" font-family="Archivo">- feeling bad</text>`;
  s += scenesSVG(LEFT, H);
  s += `<g clip-path="url(#reveal)">`;
  // gap fill: future forward, actual reversed
  const gapPath = smooth(next) + ` L${now[now.length - 1][0]},${now[now.length - 1][1]} ` + smooth([...now].reverse()).replace(/^M[^ C]+/, "") + " Z";
  s += `<path class="gapfill" d="${gapPath}" fill="url(#hatch)"/>`;
  // future line + pins
  s += `<g class="nx"><path d="${smooth(next)}" fill="none" stroke="#2b3fcf" stroke-width="3.2" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  CURVE_NEXT.forEach((p, i) => { if (p.pin) s += `<circle cx="${next[i][0]}" cy="${next[i][1]}" r="4.5" fill="#2b3fcf"/><text x="${next[i][0] + (p.dx || 0)}" y="${next[i][1] + (p.dy || -22)}" text-anchor="${p.a || "middle"}" font-size="20" fill="#2b3fcf" class="lbl">${p.pin}</text>`; });
  s += `</g>`;
  // actual line + points
  s += `<g class="ac"><path d="${smooth(now)}" fill="none" stroke="#1b1b1b" stroke-width="3.6" stroke-linecap="round"/>`;
  CURVE_NOW.forEach((p, i) => {
    if (!p.n) return;
    const [cx, cy] = now[i];
    s += `<circle cx="${cx}" cy="${cy}" r="10" fill="#fff" stroke="#1b1b1b" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" font-family="Archivo">${p.n}</text>`;
    s += `<text x="${cx + (p.dx || 0)}" y="${cy + (p.dy || 30)}" text-anchor="${p.a || "middle"}" font-family="Archivo" font-size="13.5" font-weight="600" fill="#1b1b1b" class="lbl">${p.label}</text>`;
  });
  s += `</g>`;
  // widest-gap callout
  const gaps = COLS.map((_, i) => (COLS[i].empty ? -1 : gapAt(i)));
  const peak = gaps.indexOf(Math.max(...gaps));
  const px = X(peak + 0.5), yf = Y(interp(CURVE_NEXT, peak + 0.5)), ya = Y(interp(CURVE_NOW, peak + 0.5));
  s += `<g class="gaplabel"><line x1="${px}" x2="${px}" y1="${yf + 8}" y2="${ya - 16}" stroke="#2b3fcf" stroke-width="1.8"/><path d="M${px - 5},${yf + 16} L${px},${yf + 7} L${px + 5},${yf + 16} M${px - 5},${ya - 24} L${px},${ya - 15} L${px + 5},${ya - 24}" fill="none" stroke="#2b3fcf" stroke-width="1.8"/>`;
  // label sits to the right of the arrow, inside the gap, so it never covers either line
  s += `<text x="${px + 12}" y="${(yf + ya) / 2 - 4}" font-size="21" fill="#2b3fcf">the widest gap</text><text x="${px + 12}" y="${(yf + ya) / 2 + 16}" font-size="18" fill="#2b3fcf">where the kit is aimed</text></g>`;
  s += `</g></svg>`;
  cr.insertAdjacentHTML("beforeend", s);
  window.__peak = peak;
})();

// footnote directly under the graph: the illness itself stays difficult
const nr0 = mkRow("chartnote", "");
const noteEl = el("div", "chart-note", `<p class="illness">${CHART_NOTE}</p>
  <div><div class="key"><span><i class="k-line"></i>what happened</span><span><i class="k-dots"></i>what could have happened</span><span><i class="k-gap"></i>the difference better care could make</span></div>
  <p class="method">Curve shapes are my own sketch of how I felt, not measurements. Points 3 to 5 sit inside the 15 to 18 October stay, so their exact days are approximate. Only days I have notes for are shown.</p></div>
  <p class="theory">The dotted line is a possible future, not a prediction. Design ethnography takes a non-predictive view of futures, aiming to imagine and open up possibilities instead of forecasting one outcome (Pink et al., 2022, p. 2).</p>`);
noteEl.style.gridColumn = "2 / -1";
nr0.appendChild(noteEl);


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

// wishes and barriers, one sticky per stage
const wr = mkRow("wishrow", "What I wanted<small>and what stopped me</small>");
WISHES.forEach((w, k) => {
  const s = STAGES[k];
  const d = el("div", "sticky", `<p>${w.wish} <span class="but">but&hellip; ${w.but}</span></p>`);
  d.style.gridColumn = `${s.from + 2} / ${s.to + 3}`;
  wr.appendChild(d);
});

// senses heatmap
const hdr = mkRow("sensesrow", "Senses<small>day by day</small>");
hdr.style.display = "none";
SENSES.forEach((sn) => {
  const r = mkRow("sensesrow", sn.name);
  cellsFor(r, (c, i) => {
    const proposed = !c.empty && c.future.tags.includes(sn.name);
    return `<div class="cell ${sn.states[i]}" title="${sn.name}: ${sn.states[i]}${proposed ? ", change proposed" : ""}">${proposed ? '<span class="dot nx"></span>' : ""}</div>`;
  });
});
tl.insertAdjacentHTML("beforeend", `<div class="sfoot"><div class="slegend"><span><i style="background:#c9553a"></i>lost or weaker</span><span><i style="background:#f0b44c"></i>painful or scary</span><span><i style="background:#ece8df"></i>fine</span><span><i style="background:#a8c9a0"></i>coming back</span><span><span class="dot"></span>sensory change proposed</span></div><p class="theory">Design lens: the senses blend into one experience instead of working alone, and design that leans mostly on sight leaves people out (Frankel et al., 2023, ch. 7.1). Design ethnography likewise treats sensory and affective experience as relevant material to study (Pink et al., 2022, p. 8). The kit therefore combines hearing, sight, taste and touch, and many blue rings sit in more than one row on the same day, for example touch with taste in the ice lollies.</p></div>`);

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


// ---- kit illustration
$("kitart").innerHTML = `
<svg viewBox="0 0 760 340" xmlns="http://www.w3.org/2000/svg" font-family="Caveat, cursive" fill="none" stroke="#1b1b1b" stroke-width="2" stroke-linejoin="round">
  <path d="M40 215 L110 285 L500 285 L590 215 Z" fill="#fff"/>
  <path d="M95 215 a50 50 0 0 1 100 0" /><rect x="80" y="205" width="28" height="48" rx="8" fill="#fff"/><rect x="182" y="205" width="28" height="48" rx="8" fill="#fff"/>
  <rect x="235" y="40" width="130" height="230" rx="14" fill="#fff"/><rect x="247" y="55" width="106" height="190" fill="#fffdf2"/>
  <g font-size="11.5" fill="#1b1b1b" stroke="none" font-family="Archivo"><text x="256" y="85">8:00 blood test</text><text x="256" y="110">10:30 doctor's round</text><text x="256" y="135">12:00 lunch</text><rect x="250" y="146" width="100" height="22" fill="#ffe14d"/><text x="256" y="162">13:00 free time</text><text x="256" y="188">16:00 visitors</text><text x="256" y="213">21:00 lights dim</text></g>
  <rect x="385" y="150" width="30" height="75" rx="15" fill="#fff"/><rect x="425" y="165" width="30" height="75" rx="15" fill="#fff"/>
  <path d="M400 225 v35 M440 240 v22"/>
  <ellipse cx="500" cy="235" rx="52" ry="24" fill="#fff"/><path d="M552 235 l60 -12"/>
  <rect x="285" y="265" width="40" height="14" rx="3" fill="#fff"/>
  <g fill="#2b3fcf" stroke="none" font-size="18">
    <text x="40" y="95">headphones:</text><text x="40" y="115">own music, calm sounds</text><text x="40" y="135">(hearing)</text>
    <text x="385" y="22">schedule screen: knowing</text><text x="385" y="42">what happens when (sight)</text>
    <text x="480" y="108">ice lollies: cold + sweet</text><text x="480" y="128">for a sore throat (taste, touch)</text>
    <text x="440" y="305">sleep mask: dark on demand (sight)</text>
    <text x="110" y="320">numbing cream before needles (touch)</text>
  </g>
</svg>`;

// ---- mediation table + PIT matrix
$("mtable").innerHTML = `<tr><th>Component</th><th>How it mediates</th><th>PIT</th></tr>` +
  KIT.map((k) => `<tr><td>${k.name}<div class="evid">${k.senses}</div></td><td>${k.mediation} <span class="evid">(${k.evidence})</span></td><td><span class="tagp">${k.pit}</span></td></tr>`).join("");
$("reflist").innerHTML = REFERENCES.map((r) => `<li>${r}</li>`).join("");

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

document.fonts.ready.then(() => { labelBoxes(); window.__ready = true; });
