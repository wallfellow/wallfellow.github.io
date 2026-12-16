// Wallfellow Christmas brand generator. Writes pure-path SVGs (no font dependency).
const fs = require("fs");
const path = require("path");
const opentype = require("opentype.js");

const MAIN = require.main === module;
const OUT = MAIN ? process.argv[2] || "out" : null;
if (MAIN) fs.mkdirSync(OUT, { recursive: true });
const BRAND = path.join(__dirname, "../../assets/brand/");

const load = (p) => {
  const b = fs.readFileSync(p);
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const FS = path.join(__dirname, "node_modules/@fontsource/") + "/";
const F = {
  serif: load(FS + "instrument-serif/files/instrument-serif-latin-400-normal.woff"),
  italic: load(FS + "instrument-serif/files/instrument-serif-latin-400-italic.woff"),
  sans: load(FS + "figtree/files/figtree-latin-500-normal.woff"),
};

// ---------- palettes ----------
const C = {
  mustard: "#FBB323",
  cobalt: "#213293",
  cream: "#FAF7F2",
  deepRed: "#8B1E2D",
  holly: "#B3242B", // Christmas red
  pine: "#1F4A33", // Christmas green
  gold: "#E9B949",
  leaf: "#2F8A4E", // holly leaf on mustard/cream
  leafLight: "#4FB06C", // holly leaf on cobalt
};

// ---------- text → path ----------
// letterSpacing in em. anchor: start|middle|end. Returns {d, width, bbox}
function text(str, font, size, x, y, { anchor = "middle", ls = -0.02 } = {}) {
  const glyphs = font.stringToGlyphs(str);
  const scale = size / font.unitsPerEm;
  let w = 0;
  const adv = [];
  for (let i = 0; i < glyphs.length; i++) {
    let a = glyphs[i].advanceWidth * scale;
    if (i < glyphs.length - 1) a += font.getKerningValue(glyphs[i], glyphs[i + 1]) * scale + ls * size;
    adv.push(a);
    w += a;
  }
  let cx = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  const p = new opentype.Path();
  glyphs.forEach((g, i) => {
    p.extend(g.getPath(cx, y, size));
    cx += adv[i];
  });
  return { d: p.toPathData(2), width: w, bbox: p.getBoundingBox() };
}

// Shrink to fit maxW.
function fitText(str, font, size, x, y, maxW, opts) {
  const w = text(str, font, size, x, y, opts).width;
  return text(str, font, w > maxW ? (size * maxW) / w : size, x, y, opts);
}

// Visually centre text inside a box (uses glyph bbox, not baseline metrics).
function centredText(str, font, size, cx, cy, opts) {
  const probe = text(str, font, size, cx, 0, opts);
  const h = probe.bbox.y2 - probe.bbox.y1;
  const baseline = cy - probe.bbox.y1 - h / 2;
  return text(str, font, size, cx, baseline, opts);
}

// ---------- festive shapes ----------
function leafPath(L, W) {
  const tips = [0.28, 0.52, 0.76].map((t) => [t * L, (W / 2) * Math.pow(Math.sin(Math.PI * t), 0.7)]);
  let d = `M0 0`;
  const side = (s) => {
    let prev = [0, 0];
    let out = "";
    const pts = s > 0 ? tips : tips;
    pts.forEach(([x, h], i) => {
      const mx = (prev[0] + x) / 2;
      const mh = i === 0 ? h * 0.35 : ((tips[i - 1][1] + h) / 2) * 0.6;
      out += ` Q${mx.toFixed(1)} ${(-s * mh).toFixed(1)} ${x.toFixed(1)} ${(-s * h).toFixed(1)}`;
      prev = [x, h];
    });
    const last = tips[tips.length - 1];
    out += ` Q${((last[0] + L) / 2).toFixed(1)} ${(-s * last[1] * 0.45).toFixed(1)} ${L} 0`;
    return out;
  };
  d += side(1);
  // back along bottom edge: build forward then reverse by re-tracing from tip
  const rev = [[L, 0], ...tips.slice().reverse(), [0, 0]];
  let back = "";
  for (let i = 1; i < rev.length; i++) {
    const [x0, h0] = rev[i - 1];
    const [x1, h1] = rev[i];
    const mx = (x0 + x1) / 2;
    let mh;
    if (i === 1) mh = h1 * 0.45;
    else if (i === rev.length - 1) mh = h0 * 0.35;
    else mh = ((h0 + h1) / 2) * 0.6;
    back += ` Q${mx.toFixed(1)} ${mh.toFixed(1)} ${x1.toFixed(1)} ${h1.toFixed(1)}`;
  }
  return d + back + " Z";
}

// Holly sprig: two leaves + three berries, centred on (x,y), scale s (≈ leaf length).
function holly(x, y, s, leafColor, berry = C.holly, vein = null) {
  const L = s, W = s * 0.48;
  const lp = leafPath(L, W);
  const v = vein || "rgba(0,0,0,0.18)";
  const leaf = (rot) =>
    `<g transform="rotate(${rot})"><path d="${lp}" fill="${leafColor}"/><path d="M${L * 0.06} 0 L${L * 0.9} 0" stroke="${v}" stroke-width="${(s * 0.035).toFixed(1)}" stroke-linecap="round"/></g>`;
  const r = s * 0.15;
  return `<g transform="translate(${x} ${y})">${leaf(-155)}${leaf(-25)}
    <circle cx="${-r * 1.05}" cy="${r * 0.35}" r="${r}" fill="${berry}"/>
    <circle cx="${r * 1.05}" cy="${r * 0.35}" r="${r}" fill="${berry}"/>
    <circle cx="0" cy="${-r * 0.75}" r="${r}" fill="${berry}"/></g>`;
}

function snowflake(x, y, r, color, sw) {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const ex = Math.cos(a) * r, ey = Math.sin(a) * r;
    d += `M0 0L${ex.toFixed(1)} ${ey.toFixed(1)}`;
    const bx = Math.cos(a) * r * 0.58, by = Math.sin(a) * r * 0.58;
    for (const s of [-1, 1]) {
      const b = a + s * 0.75;
      d += `M${bx.toFixed(1)} ${by.toFixed(1)}l${(Math.cos(b) * r * 0.32).toFixed(1)} ${(Math.sin(b) * r * 0.32).toFixed(1)}`;
    }
  }
  return `<path transform="translate(${x} ${y})" d="${d}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
}

function star(x, y, r, color, rot = 0) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    d += (i ? "L" : "M") + (Math.cos(a) * rr).toFixed(1) + " " + (Math.sin(a) * rr).toFixed(1);
  }
  return `<path transform="translate(${x} ${y}) rotate(${rot})" d="${d}Z" fill="${color}"/>`;
}

function ornament(x, y, r, body, cap, hook) {
  const cw = r * 0.5, ch = r * 0.28;
  return `<g transform="translate(${x} ${y})">
    <circle cx="0" cy="${r * 0.12}" r="${r * 0.2}" fill="none" stroke="${hook}" stroke-width="${r * 0.08}" transform="translate(0 ${-r - ch - r * 0.12})"/>
    <rect x="${-cw / 2}" y="${-r - ch + r * 0.06}" width="${cw}" height="${ch}" rx="${r * 0.05}" fill="${cap}"/>
    <circle r="${r}" fill="${body}"/></g>`;
}

const svg = (w, h, body, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"${extra}>\n${body}\n</svg>\n`;

const files = [];
const write = (name, content) => {
  fs.writeFileSync(path.join(OUT, name), content);
  files.push(name);
};

// ---------- variants ----------
// A = straight red/green swap of the brand.  AB = brand mustard/cobalt + red/green festive accents.
// Each colourway: bg, fg, festive (bool = add holly)
const WAYS = {
  a: {
    label: "Holly (A)",
    ways: [
      { key: "cream-on-holly", bg: C.holly, fg: C.cream },
      { key: "cream-on-pine", bg: C.pine, fg: C.cream },
      { key: "holly-on-cream", bg: C.cream, fg: C.holly },
      { key: "pine-on-cream", bg: C.cream, fg: C.pine },
    ],
    marks: [
      { key: "holly", bg: C.holly, fg: C.cream },
      { key: "pine", bg: C.pine, fg: C.cream },
    ],
  },
  ab: {
    label: "Festive (A+B)",
    festive: true,
    ways: [
      { key: "mustard-on-cobalt", bg: C.cobalt, fg: C.mustard, leaf: C.leafLight },
      { key: "cobalt-on-mustard", bg: C.mustard, fg: C.cobalt, leaf: C.leaf },
      { key: "cobalt-on-cream", bg: C.cream, fg: C.cobalt, leaf: C.leaf },
      { key: "cream-on-cobalt", bg: C.cobalt, fg: C.cream, leaf: C.leafLight },
    ],
    marks: [
      { key: "mustard", bg: C.mustard, fg: C.cobalt, leaf: C.leaf },
      { key: "cobalt", bg: C.cobalt, fg: C.mustard, leaf: C.leafLight },
    ],
  },
};

// ---------- Wf mark (478) ----------
function wfMark(m, festive, size = 478) {
  const s = size / 478;
  const wf = centredText("Wf", F.serif, (festive ? 270 : 290) * s, size / 2, size / 2 + (festive ? 18 : 6) * s);
  let deco = "";
  if (festive) deco = holly(size * 0.5, size * 0.15, 66 * s, m.leaf, C.holly);
  return `<rect width="${size}" height="${size}" rx="${96 * s}" fill="${m.bg}"/>\n<path d="${wf.d}" fill="${m.fg}"/>${deco}`;
}

// ---------- wordmark lockup (1024) ----------
function wordmark(w, shape, festive) {
  const S = 1024;
  const bg = shape === "circle" ? `<circle cx="512" cy="512" r="512" fill="${w.bg}"/>` : `<rect width="${S}" height="${S}" fill="${w.bg}"/>`;
  const name = text("Wallfellow", F.serif, shape === "circle" ? 168 : 182, 512, 540);
  const tag = text("Let it hang", F.italic, shape === "circle" ? 64 : 70, 512, 640, { ls: 0 });
  let deco = "";
  if (festive) deco = holly(512, 345, 88, w.leaf, C.holly);
  return `${bg}\n<path d="${name.d}" fill="${w.fg}"/>\n<path d="${tag.d}" fill="${w.fg}"/>${deco}`;
}

// ---------- GitHub avatar (1024 circle) ----------
function avatar(m, festive) {
  const wf = centredText("Wf", F.serif, festive ? 520 : 560, 512, festive ? 560 : 524);
  const deco = festive ? holly(512, 215, 110, m.leaf, C.holly) : "";
  return `<circle cx="512" cy="512" r="512" fill="${m.bg}"/>\n<path d="${wf.d}" fill="${m.fg}"/>${deco}`;
}

// ---------- patterns ----------
const memphisSrc = fs.readFileSync((MAIN && process.argv[3]) || BRAND + "memphis-squiggle-cobalt.svg", "utf8");
function recolourMemphis(color) {
  return memphisSrc.replace(/#213293/g, color).replace(/cobalt #[0-9a-f]+/i, "Christmas colourway");
}
function festiveMemphis() {
  // Cobalt Memphis, with every few shapes swapped for festive ones in red/green.
  // Keep the 6-row (period 80) grid so it still tiles.
  let s = memphisSrc.replace(/<!--[\s\S]*?-->/, "<!-- Festive Memphis tile (A+B): cobalt base + holly red / leaf green festive shapes. Seamless, 480×480. -->");
  // drop a handful of shapes and put festive ones at the same centres
  const drop = [
    /<rect x="150" y="26"[^>]*\/>/, // r1
    /<circle cx="230" cy="120" r="8"[^>]*\/>/, // r2
    /<circle cx="180" cy="200" r="15"[^>]*\/>/, // r3
    /<circle cx="410" cy="278" r="12"[^>]*\/>/, // r4
    /<rect x="304" y="346"[^>]*\/>/, // r5
    /<circle cx="72" cy="440" r="10"[^>]*\/>/, // r6
  ];
  drop.forEach((re) => (s = s.replace(re, "")));
  const add = [
    snowflake(163, 39, 16, C.holly, 4),
    star(230, 120, 13, C.leaf, 8),
    ornament(180, 206, 13, C.holly, C.leaf, C.cobalt),
    snowflake(410, 278, 15, C.leaf, 4),
    star(318, 360, 16, C.holly, -6),
    holly(72, 444, 26, C.leaf, C.holly),
  ].join("\n    ");
  return s.replace("</svg>", `  <g>\n    ${add}\n  </g>\n</svg>`);
}
const graphSrc = fs.readFileSync((MAIN && process.argv[4]) || BRAND + "graph-paper-cobalt.svg", "utf8");
const dotsSrc = fs.readFileSync((MAIN && process.argv[5]) || BRAND + "dot-grid-cobalt.svg", "utf8");
function festiveDots() {
  // Every dot cobalt, except a diagonal run of red and green ones.
  let i = 0;
  return dotsSrc
    .replace(/<!--[\s\S]*?-->/, "<!-- Festive dot grid (A+B): cobalt with holly red / leaf green diagonals. 20px pitch, seamless. -->")
    .replace(/<circle cx="(\d+)" cy="(\d+)" r="2.4"\/>/g, (m, x, y) => {
      const cx = +x, cy = +y;
      const k = ((cx - 10) / 20 + (cy - 10) / 20) % 4;
      if (k === 1) return `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${C.holly}"/>`;
      if (k === 3) return `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${C.leaf}"/>`;
      return m;
    });
}
function festiveGraph() {
  // Cobalt graph paper; major intersections get a tiny red/green star.
  const pts = [[0, 0, C.holly], [100, 0, C.leaf], [200, 0, C.holly], [0, 100, C.leaf], [100, 100, C.holly], [200, 100, C.leaf], [0, 200, C.holly], [100, 200, C.leaf], [200, 200, C.holly]];
  const stars = pts.map(([x, y, c]) => star(x, y, 7, c)).join("\n  ");
  return graphSrc
    .replace(/<!--[\s\S]*?-->/, "<!-- Festive graph paper (A+B): cobalt lines, red/green stars at major intersections. Seamless 200×200. -->")
    .replace("</svg>", `  ${stars}\n</svg>`);
}

// ---------- Etsy banner ----------
function banner(v, w, h, quiet) {
  const isA = v === "a";
  const bg = isA ? C.holly : C.mustard;
  const fg = isA ? C.cream : C.cobalt;
  const k = h / 840;
  let pat = "";
  if (!quiet) {
    const tile = isA ? recolourMemphis(C.cream) : festiveMemphis();
    const inner = tile.replace(/<svg[^>]*>/, "").replace("</svg>", "");
    const ts = 480 * k * 0.9;
    let tiles = "";
    for (let x = w * 0.55; x < w; x += ts) for (let y = 0; y < h; y += ts) tiles += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(ts / 480).toFixed(4)})">${inner}</g>`;
    pat = `<defs><linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.25" stop-color="#fff" stop-opacity="1"/></linearGradient><mask id="m"><rect x="${w * 0.55}" width="${w * 0.45}" height="${h}" fill="url(#fade)"/></mask></defs><g mask="url(#m)" opacity="${isA ? 0.55 : 0.9}">${tiles}</g>`;
  }
  const name = text("Wallfellow", F.serif, 300 * k, 260 * k, 470 * k, { anchor: "start" });
  const tag = text("Let it hang", F.italic, 112 * k, 268 * k, 620 * k, { anchor: "start", ls: 0 });
  const deco = isA ? holly(260 * k + name.width + 140 * k, 300 * k, 140 * k, C.cream, C.pine, "rgba(0,0,0,0.12)") : holly(260 * k + name.width + 140 * k, 300 * k, 140 * k, C.leaf, C.holly);
  return `<rect width="${w}" height="${h}" fill="${bg}"/>${pat}<path d="${name.d}" fill="${fg}"/><path d="${tag.d}" fill="${fg}"/>${deco}`;
}

// ---------- business cards (1050×600) ----------
function cardFront(v) {
  const isA = v === "a";
  const bg = isA ? C.holly : C.mustard, fg = isA ? C.cream : C.cobalt;
  const name = text("Wallfellow", F.serif, 150, 525, 300);
  const tag = text("Let it hang", F.italic, 54, 525, 380, { ls: 0 });
  const line = text("ORIGINAL PIECES FOR UNIQUE SPACES", F.sans, 22, 525, 470, { ls: 0.14 });
  const deco = isA ? holly(525, 140, 58, C.cream, C.pine, "rgba(0,0,0,0.12)") : holly(525, 140, 58, C.leaf, C.holly);
  return `<rect width="1050" height="600" fill="${bg}"/><path d="${name.d}" fill="${fg}"/><path d="${tag.d}" fill="${fg}"/><path d="${line.d}" fill="${fg}" opacity="0.85"/>${deco}`;
}
function cardBack(v) {
  const isA = v === "a";
  const bg = isA ? C.pine : C.cobalt;
  const m = isA ? { bg: C.holly, fg: C.cream } : { bg: C.mustard, fg: C.cobalt, leaf: C.leaf };
  const mk = 220;
  const url = text("wallfellow.com", F.sans, 34, 525, 480, { ls: 0.04 });
  return `<rect width="1050" height="600" fill="${bg}"/><g transform="translate(${525 - mk / 2} ${270 - mk / 2})">${wfMark(m, !isA, mk)}</g><path d="${url.d}" fill="${isA ? C.cream : C.mustard}"/>`;
}

// ---------- playlist covers (1024) ----------
function christmasCover(v, kicker = "A Very Wallfellow", title = "Christmas") {
  const isA = v === "a";
  const bg = isA ? C.pine : C.mustard;
  const body = isA ? C.holly : C.cobalt;
  const wfC = isA ? C.cream : C.mustard;
  const cap = isA ? C.gold : C.holly;
  const ink = isA ? C.cream : C.cobalt;
  const cx = 512, cy = 455, r = 255;
  // scattered snowflakes / stars in background
  const sprinkle = [
    [120, 150, 26], [880, 130, 30], [170, 520, 18], [870, 470, 22], [90, 800, 20], [940, 760, 18], [300, 90, 14], [740, 300, 14],
  ].map(([x, y, rr], i) => (i % 3 === 2 ? star(x, y, rr * 0.8, ink, i * 9) : snowflake(x, y, rr, ink, Math.max(3, rr * 0.16)))).join("");
  const wf = centredText("Wf", F.serif, 300, cx, cy + 8);
  const capW = 120, capH = 62, capY = cy - r - capH + 14;
  const line1 = fitText(kicker, F.italic, 74, 512, 838, 880, { ls: 0 });
  const line2 = fitText(title, F.serif, 128, 512, 952, 900);
  const sheen = `<path d="M${cx - r * 0.62} ${cy - r * 0.35} A ${r * 0.78} ${r * 0.78} 0 0 1 ${cx - r * 0.18} ${cy - r * 0.74}" stroke="${C.cream}" stroke-opacity="0.28" stroke-width="22" stroke-linecap="round"/>`;
  const sprig = isA ? holly(cx + 70, capY + 10, 70, C.cream, C.gold, "rgba(0,0,0,0.12)") : holly(cx + 70, capY + 10, 70, C.leaf, C.holly);
  return `<rect width="1024" height="1024" fill="${bg}"/>
  <g opacity="${isA ? 0.22 : 0.3}">${sprinkle}</g>
  <path d="M${cx} 0 V${capY - 40}" stroke="${ink}" stroke-width="5" opacity="0.8"/>
  <circle cx="${cx}" cy="${capY - 22}" r="22" stroke="${cap}" stroke-width="9"/>
  <rect x="${cx - capW / 2}" y="${capY}" width="${capW}" height="${capH}" rx="10" fill="${cap}"/>
  <path d="M${cx - capW / 2 + 18} ${capY + 14}V${capY + capH - 6}M${cx - 10} ${capY + 14}V${capY + capH - 6}M${cx + 10} ${capY + 14}V${capY + capH - 6}M${cx + capW / 2 - 18} ${capY + 14}V${capY + capH - 6}" stroke="rgba(0,0,0,0.18)" stroke-width="5" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${body}"/>
  ${sheen}
  <path d="${wf.d}" fill="${wfC}"/>
  ${sprig}
  <path d="${line1.d}" fill="${ink}"/>
  <path d="${line2.d}" fill="${ink}"/>`;
}
function thanksgivingCover(kicker = "Wallfellow", title = "Thanksgiving") {
  const inner = memphisSrc.replace(/<svg[^>]*>/, "").replace("</svg>", "").replace(/<!--[\s\S]*?-->/, "");
  const mk = 400;
  const m = { bg: C.cobalt, fg: C.mustard };
  const line1 = fitText(kicker, F.italic, 80, 512, 838, 880, { ls: 0 });
  const line2 = fitText(title, F.serif, 124, 512, 952, 900);
  return `<rect width="1024" height="1024" fill="${C.mustard}"/>
  <g opacity="0.16"><g transform="scale(${1024 / 480})">${inner}</g></g>
  <g transform="translate(${512 - mk / 2} ${410 - mk / 2})">${wfMark(m, false, mk)}</g>
  <path d="${line1.d}" fill="${C.cobalt}"/>
  <path d="${line2.d}" fill="${C.cobalt}"/>`;
}

// ---------- write everything ----------
module.exports = { svg, christmasCover, classicCover: thanksgivingCover };
if (MAIN) {
for (const v of ["a", "ab"]) {
  const V = WAYS[v];
  const dir = v === "a" ? "holly" : "festive";
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  for (const m of V.marks) {
    write(`${dir}/wallfellow-xmas-${dir}-wf-rounded-filled-${m.key}.svg`, svg(478, 478, wfMark(m, V.festive)));
    write(`${dir}/wallfellow-xmas-${dir}-github-circle-${m.key}.svg`, svg(1024, 1024, avatar(m, V.festive)));
  }
  for (const w of V.ways)
    for (const shape of ["square", "circle"])
      write(`${dir}/wallfellow-xmas-${dir}-wordmark-${shape}-${w.key}.svg`, svg(1024, 1024, wordmark(w, shape, V.festive)));
  for (const [w, h, sfx] of [[3360, 840, ""], [1200, 300, "-1200"]])
    for (const quiet of [false, true])
      write(`${dir}/wallfellow-xmas-${dir}-etsy-banner${quiet ? "-quiet" : ""}${sfx}.svg`, svg(w, h, banner(v, w, h, quiet)));
  write(`${dir}/wallfellow-xmas-${dir}-bizcard-front.svg`, svg(1050, 600, cardFront(v)));
  write(`${dir}/wallfellow-xmas-${dir}-bizcard-back.svg`, svg(1050, 600, cardBack(v)));
  write(`${dir}/wallfellow-xmas-${dir}-playlist-cover.svg`, svg(1024, 1024, christmasCover(v)));
}
// patterns
write("holly/memphis-squiggle-pine.svg", recolourMemphis(C.pine));
write("holly/memphis-squiggle-cream.svg", recolourMemphis(C.cream));
write("holly/graph-paper-pine.svg", graphSrc.replace(/#213293/g, C.pine).replace(/cobalt #213293/, "pine"));
write("holly/dot-grid-pine.svg", dotsSrc.replace(/#213293/g, C.pine));
write("holly/graph-paper-cream.svg", graphSrc.replace(/#213293/g, C.cream));
write("holly/dot-grid-cream.svg", dotsSrc.replace(/#213293/g, C.cream));
write("festive/memphis-squiggle-festive.svg", festiveMemphis());
write("festive/graph-paper-festive.svg", festiveGraph());
write("festive/dot-grid-festive.svg", festiveDots());
write("thanksgiving-playlist-cover.svg", svg(1024, 1024, thanksgivingCover()));
fs.writeFileSync(path.join(OUT, "files.json"), JSON.stringify(files, null, 1));
console.log(files.length, "files");
}
