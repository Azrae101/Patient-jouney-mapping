const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
if (/export/.test(location.search)) document.body.classList.add("export");

// ---- header
$("kicker").textContent = CONFIG.showName ? `a patient journey, mapped from memory by ${CONFIG.name}` : "a patient journey, mapped from memory";
$("title").innerHTML = META.title.replace("mono", "<mark>mono</mark>");
$("lede").textContent = META.subtitle;
$("meta").innerHTML = [["Who", META.who], ["Where", META.where], ["When", META.when]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
$("foot-left").textContent = CONFIG.showName ? `${CONFIG.name} - patient journey` : "patient journey";

// ---- geometry (viewBox units match the grid: label column is 100px of a 1600px page with 48px padding)
const TOTAL = 1600 - 96 - 100; // width of the 9 calendar columns
const SUM = COLW.reduce((a, b) => a + b, 0);
const UNIT = TOTAL / SUM;
const CW = COLW.map((w) => w * UNIT);
const LEFT = [0];
CW.forEach((w, i) => LEFT.push(LEFT[i] + w));
const NC = COLW.length;
const X = (x) => { const i = Math.min(Math.floor(x), NC - 1); return LEFT[i] + (x - i) * CW[i]; };
const H = 345, MID = 172, AMP = 140;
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
cellsFor(dr, (c) => `<div class="date ${c.empty ? "small" : ""}"><div class="wd">${c.wd}</div><div><span class="n">${c.d}</span><span class="m">${c.m}</span></div>${c.chip ? `<span class="chip">${c.chip}</span>` : ""}</div>`);

// hospital bar
const hr = mkRow("hosprow", "");
const hb = el("div", "hospital", "In OUH hospital, 15 to 18 Oct");
hb.style.gridColumn = "4 / 8";
hr.appendChild(hb);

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
  s += `<g clip-path="url(#reveal)">`;
  // gap fill: future forward, actual reversed
  const gapPath = smooth(next) + ` L${now[now.length - 1][0]},${now[now.length - 1][1]} ` + smooth([...now].reverse()).replace(/^M[^ C]+/, "") + " Z";
  s += `<path class="gapfill" d="${gapPath}" fill="url(#hatch)"/>`;
  // future line + pins
  s += `<g class="nx"><path d="${smooth(next)}" fill="none" stroke="#2b3fcf" stroke-width="3.2" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  CURVE_NEXT.forEach((p, i) => { if (p.pin) s += `<circle cx="${next[i][0]}" cy="${next[i][1]}" r="4.5" fill="#2b3fcf"/><text x="${next[i][0] + (p.dx || 0)}" y="${next[i][1] + (p.dy || -22)}" text-anchor="${p.a || "middle"}" font-size="19" fill="#2b3fcf" paint-order="stroke" stroke="#faf8f4" stroke-width="4">${p.pin}</text>`; });
  s += `</g>`;
  // actual line + points
  s += `<g class="ac"><path d="${smooth(now)}" fill="none" stroke="#1b1b1b" stroke-width="3.6" stroke-linecap="round"/>`;
  CURVE_NOW.forEach((p, i) => {
    if (!p.n) return;
    const [cx, cy] = now[i];
    s += `<circle cx="${cx}" cy="${cy}" r="10" fill="#fff" stroke="#1b1b1b" stroke-width="2"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="800" font-family="Archivo">${p.n}</text>`;
    s += `<text x="${cx + (p.dx || 0)}" y="${cy + (p.dy || 30)}" text-anchor="${p.a || "middle"}" font-size="19" fill="#1b1b1b" paint-order="stroke" stroke="#faf8f4" stroke-width="4">${p.label}</text>`;
  });
  s += `</g>`;
  // widest-gap callout
  const gaps = COLS.map((_, i) => (COLS[i].empty ? -1 : gapAt(i)));
  const peak = gaps.indexOf(Math.max(...gaps));
  const px = X(peak + 0.5), yf = Y(interp(CURVE_NEXT, peak + 0.5)), ya = Y(interp(CURVE_NOW, peak + 0.5));
  s += `<g class="gaplabel"><line x1="${px}" x2="${px}" y1="${yf + 8}" y2="${ya - 16}" stroke="#2b3fcf" stroke-width="1.8"/><path d="M${px - 5},${yf + 16} L${px},${yf + 7} L${px + 5},${yf + 16} M${px - 5},${ya - 24} L${px},${ya - 15} L${px + 5},${ya - 24}" fill="none" stroke="#2b3fcf" stroke-width="1.8"/>`;
  s += `<text x="${px - 14}" y="${(yf + ya) / 2 - 6}" text-anchor="end" font-size="21" fill="#2b3fcf" paint-order="stroke" stroke="#faf8f4" stroke-width="5">the widest gap: ${COLS[peak].wd} ${COLS[peak].d} ${COLS[peak].m}</text><text x="${px - 14}" y="${(yf + ya) / 2 + 16}" text-anchor="end" font-size="19" fill="#2b3fcf" paint-order="stroke" stroke="#faf8f4" stroke-width="5">the hospital stay: where the kit helps</text></g>`;
  s += `</g></svg>`;
  cr.insertAdjacentHTML("beforeend", s);
  window.__peak = peak;
})();

// gap meter
const gr = mkRow("gaprow", "The gap<small>how far apart the lines are</small>");
const gaps = COLS.map((c, i) => (c.empty ? 0 : gapAt(i)));
const gmax = Math.max(...gaps);
cellsFor(gr, (c, i) => `<div class="bar ${c.empty ? "none" : ""} ${i === window.__peak ? "peak" : ""}" style="height:${(gaps[i] / gmax) * 58}px"></div>`);

// lanes
const ar = mkRow("lane", "What happened");
cellsFor(ar, (c, i) => {
  const a = c.actual;
  if (c.empty) return "";
  const v = interp(CURVE_NOW, i + 0.5);
  return `<div class="card ac">${a.n ? `<span class="badge">${a.n}</span>` : ""}<p>${a.text}</p>${a.touched ? `<p class="touch">touched: ${a.touched}</p>` : ""}</div>`;
});
const nr = mkRow("lane", "What could be");
cellsFor(nr, (c) => c.empty ? "" : `<div class="card nx"><p>${c.future.text}</p><div class="tags">${c.future.tags.map((t) => `<span class="tag">${t}</span>`).join("")}</div></div>`);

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
tl.insertAdjacentHTML("beforeend", `<div class="slegend"><span><i style="background:#c9553a"></i>lost or weaker</span><span><i style="background:#f0b44c"></i>painful or scary</span><span><i style="background:#ece8df"></i>fine</span><span><i style="background:#a8c9a0"></i>coming back</span><span><span class="dot"></span>sensory change proposed</span></div>`);
tl.insertAdjacentHTML("beforeend", `<p class="theory">Design lens: the senses blend into one experience instead of working alone, and design that leans mostly on sight leaves people out (Frankel et al., 2023, ch. 7.1). Design ethnography likewise treats sensory and affective experience as relevant material to study (Pink et al., 2022, p. 8). Many blue rings therefore sit in more than one row on the same day, for example touch with taste in the ice lollies.</p>`);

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

// ---- wishes
$("wishes").innerHTML = WISHES.map((w) => `<div class="sticky"><small>${w.stage}</small><p>${w.wish}</p><p class="but">but... ${w.but}</p></div>`).join("");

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
    <text x="110" y="320">numbing patch before needles (touch)</text>
  </g>
</svg>`;

// ---- mediation table + PIT matrix
$("mtable").innerHTML = `<tr><th>Component</th><th>Senses</th><th>How it mediates</th><th>PIT</th><th>Evidence</th></tr>` +
  KIT.map((k) => `<tr><td>${k.name}</td><td>${k.senses}</td><td>${k.mediation}</td><td><span class="tagp">${k.pit}</span><div class="evid">${k.pitNote}</div></td><td class="evid">${k.evidence}</td></tr>`).join("");
const quad = (name, title) => `<div class="q"><h4>${title}</h4>${KIT.filter((k) => k.pit === name).map((k) => `<span class="chip">${k.name}</span>`).join("")}</div>`;
$("pit").innerHTML = `<div class="ycap">Influence is apparent (top) or hidden (bottom)</div>
  <div class="axes">${quad("persuasive", "Persuasive")}${quad("coercive", "Coercive")}${quad("seductive", "Seductive")}${quad("decisive", "Decisive")}</div>
  <div class="cap"><span>weak force</span><span>strong force</span></div>`;
$("reflist").innerHTML = REFERENCES.map((r) => `<li>${r}</li>`).join("");
