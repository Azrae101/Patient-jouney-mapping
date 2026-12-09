// Placeholders for my own hand drawings in the feeling graph.
// Save a drawing as images/sketch-home.png, images/sketch-gp.png or images/sketch-ward.png
// and it replaces the dashed box automatically. Reference pictures are in sketch-references/.
// L = left edge of each calendar column (chart units), H = chart height.
const SKETCHES = [
  { id: "home", col: 0, dx: 20, y: -4, w: 180, h: 64, caption: "HOME" },
  { id: "gp", col: 1, dx: 44, y: -4, w: 260, h: 64, caption: "GP’S OFFICE" },
  { id: "ward", col: 3, dx: 14, y: 4, w: 244, h: 54, caption: "OUH WARD" },
];

function scenesSVG(L, H) {
  let s = `<g class="scenes">`;
  SKETCHES.forEach((k) => {
    const x = L[k.col] + k.dx, y = k.y < 0 ? H - k.h + k.y : k.y; // negative y = distance from the bottom
    s += `<g class="sketch" data-x="${x}" data-y="${y}" data-w="${k.w}" data-h="${k.h}">`;
    s += `<rect class="sketch-ph" x="${x}" y="${y}" width="${k.w}" height="${k.h}" rx="6" fill="none" stroke="#c9c3b6" stroke-width="1.4" stroke-dasharray="5 5"/>`;
    s += `<image href="images/sketch-${k.id}.png" x="${x + 4}" y="${y + 3}" width="${k.w - 8}" height="${k.h - 20}" preserveAspectRatio="xMidYMid meet" onload="this.previousElementSibling.remove()" onerror="this.remove()"/>`;
    s += `<text x="${x + k.w / 2}" y="${y + k.h - 6}" text-anchor="middle" font-family="Archivo" font-size="11" font-weight="700" letter-spacing="1.2" fill="#8f897d" class="scenecap">${k.caption}</text>`;
    s += `</g>`;
  });
  return s + `</g>`;
}
