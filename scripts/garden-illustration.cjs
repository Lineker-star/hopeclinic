/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Draws the illustrated garden behind the "Hope Clinic in your pocket" section and writes
 *   public/images/site/app-garden-care.webp          (2400 × 1350)
 *   public/images/site/app-garden-care-mobile.webp   (1200 × 900)
 *
 * It stands in until a photograph is supplied (see docs/garden-image-prompt.md). Once a photo
 * is at those paths, do not run this script again: it would overwrite it.
 *
 *   node scripts/garden-illustration.cjs
 */
const sharp = require('sharp');

const W = 2400, H = 1350;
// Small seeded generator: the picture is identical on every run
let seed = 7;
const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (seed / 2147483647) * (a - b); };
const pick = list => list[Math.floor(rnd(list.length))];

const SKIN = ['#5B3522', '#6E4228', '#7C4C2F', '#4B2B1B'];
const circle = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const limb = (d, w, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Clump of leaves or blossom: many soft discs in a few related tones. */
function clump(cx, cy, rx, ry, colors, n, size) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = rnd(Math.PI * 2), d = Math.sqrt(rnd());
    s += circle((cx + Math.cos(a) * rx * d).toFixed(0), (cy + Math.sin(a) * ry * d).toFixed(0), rnd(size, size * 0.55).toFixed(0), pick(colors), `opacity="${rnd(1, 0.8).toFixed(2)}"`);
  }
  return s;
}

function tree(x, base, h, spread, leaves, blossom) {
  const top = base - h;
  return limb(`M${x} ${base} C ${x - 8} ${base - h * 0.35}, ${x + 12} ${base - h * 0.5}, ${x} ${top + spread * 0.4}`, 26, '#7A5236')
    + limb(`M${x} ${base - h * 0.5} L ${x - spread * 0.4} ${top + spread * 0.35} M${x} ${base - h * 0.45} L ${x + spread * 0.45} ${top + spread * 0.3}`, 14, '#7A5236')
    + clump(x, top + spread * 0.25, spread, spread * 0.48, leaves, 70, spread * 0.24)
    + (blossom ? clump(x, top + spread * 0.12, spread * 0.95, spread * 0.4, blossom, 60, spread * 0.13) : '');
}

/** Head with a warm, smiling face. `wear`: 'wrap' (headwrap), 'grey', 'bun', 'cap' or 'short'. */
function head(x, y, r, skin, wear, color, tilt = 0) {
  const s = [`<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${r / 44})">`];
  if (wear === 'wrap') s.push(`<path d="M-50 -8 C-66 -78 -20 -104 14 -92 C52 -100 74 -62 50 -6 Z" fill="${color}"/><path d="M22 -86 C44 -124 84 -108 62 -70 Z" fill="${color}"/>`);
  if (wear === 'bun') s.push(circle(8, -56, 22, '#1E1512'), '<path d="M-46 2 C-54 -60 54 -60 46 2 Z" fill="#1E1512"/>');
  s.push(circle(-43, 4, 9, skin), circle(43, 4, 9, skin), `<ellipse rx="42" ry="46" fill="${skin}"/>`);
  if (wear === 'wrap') s.push('<path d="M-43 -14 q-8 14 -2 26 M43 -14 q8 14 2 26" fill="none" stroke="#E9E6E2" stroke-width="8" stroke-linecap="round"/>', `<path d="M-47 -4 C-46 -44 46 -44 47 -4 C30 -26 -30 -26 -47 -4 Z" fill="${color}"/><path d="M-46 -10 C-30 -30 30 -30 46 -10" fill="none" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="4"/>`);
  if (wear === 'grey') s.push('<path d="M-45 -2 C-52 -66 52 -66 45 -2 C38 -34 -38 -34 -45 -2 Z" fill="#E9E6E2"/>');
  if (wear === 'short') s.push('<path d="M-44 -6 C-50 -62 50 -62 44 -6 C34 -34 -34 -34 -44 -6 Z" fill="#1E1512"/>');
  if (wear === 'bun') s.push('<path d="M-44 -4 C-44 -48 44 -48 44 -4 C24 -32 -24 -32 -44 -4 Z" fill="#1E1512"/>');
  if (wear === 'cap') s.push('<path d="M-43 -20 q-5 14 -1 24 M43 -20 q5 14 1 24" fill="none" stroke="#E9E6E2" stroke-width="9" stroke-linecap="round"/>');
  if (wear === 'cap' || wear === 'grey' || wear === 'wrap') s.push('<path d="M-36 2 l-6 -4 M-36 7 l-7 1 M36 2 l6 -4 M36 7 l7 1 M-23 14 q-6 8 -2 16 M23 14 q6 8 2 16" fill="none" stroke="#20120B" stroke-opacity=".45" stroke-width="2.5" stroke-linecap="round"/>');
  if (wear === 'grey') s.push('<path d="M-26 22 C-22 50 22 50 26 22 C20 38 -20 38 -26 22 Z" fill="#E9E6E2"/>');
  if (wear === 'cap') s.push(`<path d="M-42 -20 C-40 -62 40 -62 42 -20 Z" fill="${color}"/><path d="M-43 -22 H43" stroke="#FFD60A" stroke-width="5"/>`);
  // Closed, laughing eyes, rosy cheeks and a broad smile
  s.push('<path d="M-25 -4 q8 -9 16 0 M9 -4 q8 -9 16 0" fill="none" stroke="#20120B" stroke-width="4" stroke-linecap="round"/>',
    '<ellipse cx="-24" cy="13" rx="8" ry="5" fill="#E2725B" opacity=".4"/><ellipse cx="24" cy="13" rx="8" ry="5" fill="#E2725B" opacity=".4"/>',
    '<path d="M-17 15 Q0 22 17 15 Q12 35 0 35 Q-12 35 -17 15 Z" fill="#FFFFFF"/><path d="M-3 4 q3 5 6 0" fill="none" stroke="#20120B" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>');
  return s.join('') + '</g>';
}

/** Nurse in a sky-blue or white uniform. `hands`: [[x, y], [x, y]] relative to the feet. */
function nurse(x, y, k, skin, uniform, wear, hands, tilt = 0) {
  const dark = uniform === '#FFFFFF' ? '#DCE9F7' : '#5FB2F2';
  return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cy="2" rx="90" ry="14" fill="#0B3B22" opacity=".18"/>`
    + limb('M-24 -200 L-26 -16', 46, dark) + limb('M26 -200 L28 -16', 46, uniform)
    + `<ellipse cx="-30" cy="-6" rx="30" ry="12" fill="#FFFFFF"/><ellipse cx="32" cy="-6" rx="30" ry="12" fill="#FFFFFF"/>`
    + limb(`M0 -448 L0 -405`, 32, skin)
    + `<path d="M-58 -400 C-40 -424 40 -424 58 -400 L62 -190 C40 -176 -40 -176 -62 -190 Z" fill="${uniform}"/>`
    + `<path d="M-20 -415 L0 -380 L20 -415" fill="${skin}"/><path d="M-20 -415 L0 -380 L20 -415" fill="none" stroke="${dark}" stroke-width="7"/>`
    + circle(32, -352, 9, '#FF5C8A') + `<rect x="18" y="-270" width="32" height="30" rx="4" fill="none" stroke="${dark}" stroke-width="5"/>`
    + hands.map(([hx, hy], i) => { const sx = i ? 54 : -54; const ex = (sx + hx) / 2 + (i ? 26 : -26), ey = (hy - 380) / 2 + 34; return limb(`M${sx} -384 Q${ex} ${ey} ${hx} ${hy}`, 28, skin) + limb(`M${sx} -384 Q${(sx + ex) / 2} ${(ey - 384) / 2 - 8} ${(sx + ex) / 2 + (i ? 5 : -5)} ${(ey - 384) / 2}`, 38, uniform) + circle(hx, hy, 17, skin); }).join('')
    + head(0, -476, 46, skin, wear, '', tilt) + '</g>';
}

/** Elder seated in a wheelchair, facing the viewer's left. */
function wheelchair(x, y, k, skin, cloth, wear, wearColor, kaftan) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cy="4" rx="170" ry="16" fill="#0B3B22" opacity=".18"/>`
    + limb('M86 -330 L86 -120 M86 -330 L118 -342', 11, '#3A4F72') + limb('M80 -128 H-70 L-110 -30 H-150', 11, '#3A4F72')
    + `<rect x="62" y="-310" width="30" height="180" rx="12" fill="#1769E0"/><rect x="-70" y="-150" width="160" height="28" rx="12" fill="#1769E0"/>`
    + circle(52, -84, 80, 'none', 'stroke="#0B2A55" stroke-width="13"') + circle(52, -84, 66, 'none', 'stroke="#D6E9FF" stroke-width="4"')
    + [0, 30, 60, 90, 120, 150].map(a => `<path d="M52 -84 m-66 0 h132" stroke="#B9C9DE" stroke-width="3" transform="rotate(${a} 52 -84)"/>`).join('')
    + circle(52, -84, 12, '#0B2A55') + circle(-88, -26, 24, 'none', 'stroke="#0B2A55" stroke-width="10"')
    + limb('M20 -322 L20 -290', 30, skin)
    + `<path d="M-34 -286 C-18 -304 56 -304 72 -284 L78 -140 H-44 Z" fill="${cloth}"/>`
    + `<path d="M76 -196 L-76 -190 C-104 -186 -112 -150 -110 -60 L-40 -54 C-40 -90 -34 -120 -20 -124 L78 -124 Z" fill="${cloth}"/>`
    + (kaftan ? `<path d="M6 -296 L12 -216" stroke="#FFD60A" stroke-width="6" stroke-linecap="round"/>` : '<path d="M-110 -66 L-40 -60" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="6"/>')
    + limb('M-92 -54 L-96 -34', 22, skin) + limb('M-60 -54 L-62 -34', 22, skin) + `<ellipse cx="-104" cy="-26" rx="28" ry="11" fill="#7A3E1D"/><ellipse cx="-70" cy="-26" rx="28" ry="11" fill="#7A3E1D"/>`
    + limb('M52 -268 Q62 -214 -24 -206', 26, skin) + limb('M52 -268 Q58 -244 48 -230', 40, cloth) + circle(-28, -206, 16, skin)
    + head(18, -352, 45, skin, wear, wearColor, -4) + '</g>';
}

/** Elder seated on a bench. */
function seated(x, y, k, skin, cloth, wear, wearColor, hand, tilt) {
  return `<g transform="translate(${x} ${y}) scale(${k})">`
    + limb('M-26 -70 L-28 -16', 22, skin) + limb('M26 -70 L28 -16', 22, skin) + '<ellipse cx="-32" cy="-8" rx="28" ry="11" fill="#7A3E1D"/><ellipse cx="32" cy="-8" rx="28" ry="11" fill="#7A3E1D"/>'
    + limb('M0 -342 L0 -304', 30, skin)
    + `<path d="M-54 -298 C-34 -318 34 -318 54 -298 L64 -150 L58 -52 C30 -42 -30 -42 -58 -52 L-64 -150 Z" fill="${cloth}"/><path d="M-60 -70 C-30 -60 30 -60 60 -70" fill="none" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="6"/>`
    + limb(`M-50 -282 Q-84 -210 -20 -176`, 26, skin) + limb('M-50 -282 Q-68 -250 -66 -230', 38, cloth) + circle(-18, -176, 15, skin)
    + limb(`M50 -282 Q84 -220 ${hand[0]} ${hand[1]}`, 26, skin) + limb('M50 -282 Q66 -250 66 -232', 38, cloth) + circle(hand[0], hand[1], 15, skin)
    + head(0, -370, 45, skin, wear, wearColor, tilt) + '</g>';
}

/** Elder walking with a cane, in a light kaftan. */
function walker(x, y, k, skin, cloth, wear, wearColor) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cy="2" rx="90" ry="14" fill="#0B3B22" opacity=".18"/>`
    + limb('M-22 -90 L-30 -16', 30, '#D9C9A8') + limb('M24 -90 L30 -16', 30, '#E7DABD') + '<ellipse cx="-36" cy="-6" rx="30" ry="12" fill="#7A3E1D"/><ellipse cx="36" cy="-6" rx="30" ry="12" fill="#7A3E1D"/>'
    + limb('M0 -440 L0 -400', 30, skin)
    + `<path d="M-56 -396 C-36 -418 36 -418 56 -396 L74 -84 C40 -70 -40 -70 -74 -84 Z" fill="${cloth}"/><path d="M0 -404 V-300" stroke="#FFC400" stroke-width="7" stroke-linecap="round"/>`
    + limb('M-104 -250 L-112 -4', 10, '#7A3E1D') + limb('M-104 -250 q-2 -26 22 -22', 10, '#7A3E1D')
    + limb('M-50 -380 Q-92 -320 -98 -262', 26, skin) + limb('M-50 -380 Q-76 -340 -84 -312', 40, cloth) + circle(-98, -258, 16, skin)
    + limb('M50 -380 Q84 -330 92 -282', 26, skin) + limb('M50 -380 Q72 -344 78 -322', 40, cloth) + circle(92, -278, 16, skin)
    + head(0, -468, 46, skin, wear, wearColor, 3) + '</g>';
}

const wax = (id, bg, shapes, size = 56) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"><rect width="${size}" height="${size}" fill="${bg}"/>${shapes}</pattern>`;
const GREENS = ['#3FA34D', '#57B85A', '#2F8F46', '#74C96A'];

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4FB3FF"/><stop offset=".65" stop-color="#BFE6FF"/><stop offset="1" stop-color="#FFF6D8"/></linearGradient>
  <linearGradient id="lawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CDB6B"/><stop offset=".5" stop-color="#6CC458"/><stop offset="1" stop-color="#48A94B"/></linearGradient>
  <linearGradient id="path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3E3C3"/><stop offset="1" stop-color="#E5CC9F"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#FFF7C2"/><stop offset=".25" stop-color="#FFE45C" stop-opacity=".85"/><stop offset="1" stop-color="#FFE45C" stop-opacity="0"/></radialGradient>
  <filter id="far"><feGaussianBlur stdDeviation="4"/></filter><filter id="soft"><feGaussianBlur stdDeviation="14"/></filter>
  ${wax('waxA', '#FF8A00', '<circle cx="28" cy="28" r="17" fill="#FFD60A"/><circle cx="28" cy="28" r="8" fill="#C81E5B"/><circle r="9" fill="#0F4FB8"/><circle cx="56" r="9" fill="#0F4FB8"/><circle cy="56" r="9" fill="#0F4FB8"/><circle cx="56" cy="56" r="9" fill="#0F4FB8"/>')}
  ${wax('waxB', '#C81E5B', '<path d="M0 14 L14 0 L28 14 L42 0 L56 14 M0 42 L14 28 L28 42 L42 28 L56 42" fill="none" stroke="#FFD60A" stroke-width="7"/><circle cx="14" cy="18" r="5" fill="#FFFFFF"/><circle cx="42" cy="46" r="5" fill="#FFFFFF"/>')}
  ${wax('waxC', '#0E9F8E', '<path d="M28 4 C44 18 44 38 28 52 C12 38 12 18 28 4 Z" fill="#FFE45C"/><circle cx="28" cy="28" r="7" fill="#E2470F"/><circle r="7" fill="#FFFFFF"/><circle cx="56" cy="56" r="7" fill="#FFFFFF"/>')}
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<circle cx="1930" cy="170" r="420" fill="url(#sun)"/>
<g fill="#FFFFFF" opacity=".92" filter="url(#far)">
  <path d="M420 210 q20 -70 100 -56 q50 -70 130 -14 q80 -10 80 58 q0 20 -20 20 H430 q-30 0 -10 -8Z"/>
  <path d="M1290 150 q16 -54 78 -44 q40 -54 102 -10 q62 -8 62 46 q0 16 -16 16 H1300 q-24 0 -10 -8Z"/>
  <path d="M2110 320 q14 -46 66 -38 q34 -46 88 -8 q54 -8 54 38 q0 14 -14 14 H2120 q-20 0 -10 -6Z"/>
</g>
<g filter="url(#far)">
  <path d="M-60 620 C300 500 620 590 900 560 C1250 520 1500 600 1800 545 C2050 505 2250 560 2460 530 V800 H-60Z" fill="#8CCF9A"/>
  <path d="M1180 640 V500 L1420 430 L1660 500 V640 Z" fill="#FFFFFF"/><path d="M1150 506 L1420 420 L1690 506" fill="none" stroke="#1769E0" stroke-width="20"/>
  ${[1215, 1305, 1495, 1585].map(x => `<rect x="${x}" y="535" width="52" height="56" rx="6" fill="#9CD4FF"/>`).join('')}<rect x="1390" y="530" width="62" height="110" rx="6" fill="#1769E0"/>
  <path d="M1421 452 v36 M1403 470 h36" stroke="#FF5C8A" stroke-width="11" stroke-linecap="round"/>
</g>
<path d="M0 660 C500 600 900 650 1300 625 C1700 600 2050 650 2400 615 V${H} H0Z" fill="url(#lawn)"/>
<path d="M1350 640 C1420 700 1180 780 1290 880 C1400 990 1780 1050 1830 1350 H2400 V1290 C2250 1060 1560 990 1480 860 C1430 780 1560 720 1420 636 Z" fill="url(#path)"/>
<g fill="none" stroke="#CBAA76" stroke-opacity=".55" stroke-width="5">${[[1330, 800, 120], [1330, 870, 170], [1420, 950, 260], [1600, 1020, 280], [1780, 1110, 360], [1850, 1220, 460]].map(([x, y, w]) => `<path d="M${x} ${y} q${w / 2} -16 ${w} 8"/>`).join('')}</g>
<g filter="url(#far)">
  ${tree(180, 760, 470, 230, GREENS, ['#FF5A36', '#FF7A2F', '#F0392B'])}
  ${tree(760, 720, 360, 180, GREENS)}
  ${tree(2260, 790, 560, 260, GREENS, ['#FF5A36', '#FF7A2F', '#F0392B', '#FFB02E'])}
  ${tree(1060, 700, 300, 130, GREENS, ['#FFFFFF', '#FFF3B8', '#FFE0EA'])}
</g>
<g>
  ${[1760, 1900, 2040].map(x => `<rect x="${x}" y="470" width="18" height="290" fill="#B07A4A"/>`).join('')}
  <rect x="1715" y="452" width="400" height="22" rx="6" fill="#C58B57"/><rect x="1735" y="424" width="360" height="16" rx="6" fill="#B07A4A"/>
  ${clump(1915, 440, 225, 52, ['#E0328C', '#F04BA4', '#C2187A', '#FF7CC0'], 130, 20)}${clump(1752, 540, 36, 90, ['#E0328C', '#F04BA4', '#57B85A'], 45, 16)}${clump(2070, 520, 34, 70, ['#E0328C', '#FF7CC0', '#57B85A'], 40, 16)}
</g>
${[[90, 840, 120], [470, 800, 110], [880, 770, 110], [2330, 850, 130], [1150, 740, 70]].map(([x, y, r]) => clump(x, y, r, r * 0.45, GREENS, 40, r * 0.3) + clump(x, y - 8, r * 0.9, r * 0.38, pick([['#FF3D6E', '#FF7C9C'], ['#FFC400', '#FFE45C'], ['#F04BA4', '#FFFFFF']]), 22, r * 0.12)).join('')}
<!-- walking together on the path -->
${walker(1440, 985, 0.62, SKIN[1], '#FFF7E6', 'cap', '#FFFFFF')}
${nurse(1545, 982, 0.62, SKIN[2], '#8CCBFA', 'bun', [[-112, -278], [40, -210]], -6)}
<!-- tea and laughter on the bench -->
<g>
  <ellipse cx="1080" cy="1232" rx="290" ry="22" fill="#0B3B22" opacity=".18"/>
  <rect x="830" y="985" width="500" height="20" rx="9" fill="#B07A4A"/><rect x="830" y="1022" width="500" height="20" rx="9" fill="#C58B57"/><path d="M850 980 V1230 M1310 980 V1230" stroke="#8A5A34" stroke-width="18" stroke-linecap="round"/><rect x="815" y="1096" width="530" height="26" rx="11" fill="#C58B57"/><rect x="815" y="1118" width="530" height="8" rx="4" fill="#8A5A34"/>
</g>
${seated(945, 1232, 0.86, SKIN[0], 'url(#waxC)', 'wrap', 'url(#waxC)', [40, -186], 5)}
${seated(1180, 1232, 0.86, SKIN[2], '#F7F3EA', 'grey', '', [-74, -190], -5)}
<g transform="translate(1098 1040)"><path d="M-22 0 h44 l-6 32 h-32Z" fill="#FFFFFF"/><path d="M22 6 q18 8 -4 20" fill="none" stroke="#FFFFFF" stroke-width="6"/><path d="M-8 -10 q8 -14 0 -28 M8 -10 q8 -14 0 -28" fill="none" stroke="#FFFFFF" stroke-opacity=".8" stroke-width="5" stroke-linecap="round"/></g>
<!-- strolling in the wheelchair -->
${nurse(2262, 1262, 0.86, SKIN[1], '#FFFFFF', 'short', [[-68, -318], [52, -300]], -8)}
${wheelchair(2136, 1268, 0.86, SKIN[0], 'url(#waxA)', 'wrap', 'url(#waxA)')}
${nurse(1940, 1256, 0.82, SKIN[3], '#8CCBFA', 'bun', [[-40, -230], [206, -236]], 8)}
<!-- flowers in the foreground, softly out of focus -->
<g filter="url(#soft)">${clump(240, 1330, 330, 70, GREENS, 70, 46)}${clump(260, 1310, 320, 60, ['#FF5C8A', '#FFD60A', '#FF9DB9', '#FFFFFF'], 60, 20)}</g>
<g filter="url(#far)">${clump(1500, 1345, 210, 46, GREENS, 60, 30)}${clump(1500, 1325, 200, 38, ['#FFD60A', '#FF5C8A', '#FFFFFF', '#FFC400'], 60, 12)}${clump(2340, 1340, 110, 60, GREENS, 40, 30)}${clump(2340, 1320, 110, 50, ['#FF5C8A', '#FFD60A', '#FFFFFF'], 34, 12)}</g>
</svg>`;

(async () => {
  const base = await sharp(Buffer.from(svg)).png().toBuffer();
  const dir = 'public/images/site/';
  const a = await sharp(base).webp({ quality: 80, effort: 6 }).toFile(`${dir}app-garden-care.webp`);
  // Phones: the people on the right-hand side of the same scene
  const b = await sharp(base).extract({ left: 1180, top: 435, width: 1220, height: 915 }).resize(1200, 900).webp({ quality: 80, effort: 6 }).toFile(`${dir}app-garden-care-mobile.webp`);
  console.log(`desktop ${Math.round(a.size / 1024)} KB, mobile ${Math.round(b.size / 1024)} KB`);
})();
