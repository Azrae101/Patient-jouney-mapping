// Small editorial line drawings placed in the empty parts of the feeling graph.
// They show where each stage happened. Drawn by hand in SVG; edit coordinates here.
// L = left edge of each calendar column (chart units), H = chart height.
function scenesSVG(L, H) {
  const ink = 'stroke="#8f897d" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const cap = (x, y, t, a = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${a}" font-family="Archivo" font-size="11" font-weight="700" letter-spacing="1.2" fill="#8f897d" class="scenecap">${t}</text>`;
  let s = `<g class="scenes" aria-hidden="true">`;

  // 1. Home, 11 Oct: bed at night, window with moon
  {
    const x = L[0] + 26, y = 150;
    s += `<g ${ink}>
      <rect x="${x}" y="${y}" width="34" height="30" rx="2"/><path d="M${x + 17} ${y}v30M${x} ${y + 15}h34"/>
      <path d="M${x + 60} ${y + 18}v38M${x + 60} ${y + 46}h118M${x + 178} ${y + 34}v22"/>
      <rect x="${x + 64}" y="${y + 36}" width="114" height="10" rx="2" fill="#faf8f4"/>
      <ellipse cx="${x + 78}" cy="${y + 33}" rx="11" ry="4.5" fill="#faf8f4"/>
      <circle cx="${x + 82}" cy="${y + 27}" r="6" fill="#faf8f4"/>
      <path d="M${x + 92} ${y + 36}Q${x + 122} ${y + 20} ${x + 176} ${y + 34}" fill="#faf8f4"/>
    </g>
    <path d="M${x + 12} ${y + 5}a6 6 0 1 0 6 9a5 5 0 1 1 -6 -9z" fill="#f3d36b"/>`;
    s += cap(x + 120, y + 64, "HOME");
  }

  // 2. GP's office, 12 Oct: patient chair, desk with screen, clock, the wooden tongue depressor
  {
    const x = L[1] + 34, y = 150;
    s += `<g ${ink}>
      <path d="M${x} ${y + 30}h40M${x + 4} ${y + 30}v26M${x + 36} ${y + 30}v26M${x + 40} ${y + 30}l6 -26"/>
      <path d="M${x + 120} ${y + 32}h150M${x + 128} ${y + 32}v24M${x + 262} ${y + 32}v24"/>
      <rect x="${x + 222}" y="${y + 6}" width="38" height="24" rx="2"/><path d="M${x + 241} ${y + 30}v2"/>
      <circle cx="${x + 160}" cy="${y + 10}" r="9"/><path d="M${x + 160} ${y + 10}v-5M${x + 160} ${y + 10}h4"/>
    </g>
    <rect x="${x + 150}" y="${y + 28}" width="28" height="3.5" rx="1.5" fill="#d2ad79"/>`;
    s += cap(x + 135, y + 64, "GP’S OFFICE");
  }

  // 3. Hospital, 15 to 18 Oct: window, wall TV, bed with rails, IV stand
  {
    const x = L[3] + 70, y = 6;
    s += `<g ${ink}>
      <rect x="${x}" y="${y + 4}" width="38" height="32" rx="2"/><path d="M${x + 19} ${y + 4}v32M${x} ${y + 20}h38"/>
      <rect x="${x + 64}" y="${y}" width="54" height="32" rx="2"/><path d="M${x + 91} ${y + 32}v5"/>
      <path d="M${x + 150} ${y + 20}l-6 18M${x + 156} ${y + 46}v13M${x + 280} ${y + 46}v13"/>
      <rect x="${x + 144}" y="${y + 38}" width="142" height="8" rx="2" fill="#faf8f4"/>
      <circle cx="${x + 156}" cy="${y + 62}" r="3"/><circle cx="${x + 280}" cy="${y + 62}" r="3"/>
      <circle cx="${x + 160}" cy="${y + 30}" r="6" fill="#faf8f4"/>
      <path d="M${x + 168} ${y + 38}Q${x + 200} ${y + 24} ${x + 270} ${y + 36}" fill="#faf8f4"/>
      <path d="M${x + 318} ${y}v62M${x + 306} ${y + 62}h24M${x + 312} ${y}h12"/>
      <rect x="${x + 311}" y="${y + 4}" width="14" height="18" rx="3" fill="#e9eef9"/>
      <path d="M${x + 318} ${y + 22}C${x + 318} ${y + 40} ${x + 250} ${y + 28} ${x + 214} ${y + 36}"/>
    </g>
    <path d="M${x + 72} ${y + 22}l8 -8l8 6l10 -10l12 9" stroke="#b9b3a7" stroke-width="1.4" fill="none"/>`;
    s += cap(x + 340, y + 34, "OUH WARD", "start");
  }

  // 4. Recovery at home: laptop showing a small pixel farm, with an explanation of Stardew Valley
  {
    const x = L[6] + 34, y = 132;
    // laptop
    s += `<g ${ink}>
      <rect x="${x}" y="${y}" width="104" height="66" rx="4" fill="#faf8f4"/>
      <path d="M${x - 12} ${y + 72}h128l-8 8h-112z" fill="#faf8f4"/>
    </g>`;
    // pixel farm inside the screen (original drawing, not game art)
    const sx = x + 6, sy = y + 6, t = 8; // tile size
    s += `<rect x="${sx}" y="${sy}" width="92" height="22" fill="#cfe6f5"/>`;
    s += `<rect x="${sx + 74}" y="${sy + 4}" width="8" height="8" fill="#f3c94b"/>`;
    // little house
    s += `<rect x="${sx + 8}" y="${sy + 14}" width="18" height="12" fill="#e7d3b0"/><path d="M${sx + 5} ${sy + 15}h24l-12 -9z" fill="#c9553a"/><rect x="${sx + 15}" y="${sy + 19}" width="5" height="7" fill="#8a5a35"/>`;
    s += `<rect x="${sx}" y="${sy + 22}" width="92" height="32" fill="#9ccc7a"/>`;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) {
      const px = sx + 4 + c * (t + 1.6), py = sy + 26 + r * (t + 1.6);
      s += `<rect x="${px}" y="${py}" width="${t}" height="${t}" fill="#a8743f"/>`;
      if ((r + c) % 3 !== 2) s += `<rect x="${px + 3}" y="${py + 1}" width="2" height="5" fill="#3f8f3a"/><rect x="${px + 1}" y="${py + 2}" width="6" height="2" fill="#3f8f3a"/>`;
    }
    // caption
    const tx = x + 132;
    s += `<text font-family="Archivo" font-size="12" fill="#555" class="scenecap">
      <tspan x="${tx}" y="${y + 10}" font-weight="700" fill="#1b1b1b">Stardew Valley</tspan>
      <tspan x="${tx}" y="${y + 26}">is a farming and life-simulation computer</tspan>
      <tspan x="${tx}" y="${y + 41}">game that allows players to build, explore,</tspan>
      <tspan x="${tx}" y="${y + 56}">interact and make their own choices.</tspan>
      <tspan x="${tx}" y="${y + 73}" font-style="italic">I played it at home once I had the energy.</tspan>
    </text>`;
    s += cap(x + 52, y - 8, "HOME AGAIN");
  }
  return s + `</g>`;
}
