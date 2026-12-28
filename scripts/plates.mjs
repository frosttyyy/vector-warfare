// Draws the menu plates of v2.5.0 (css/img/*.svg). Run `node scripts/plates.mjs` after changing a shape or a livery; the SVG files
// are committed, so neither the browser build nor the desktop build needs this step.
// frame-*  9-slice, 120 units, slice 40: stepped corners, two engraved rails, the livery band between them
// panel-*  9-slice, 48 units, slice 16: the same corner, one rail
// crest-*  the ornament on the top edge of a frame: vectors converging on a diamond
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('../css/img/', import.meta.url)); mkdirSync(out, { recursive: true });
const save = (n, w, h, body, defs = '') => writeFileSync(out + n + '.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 4}" height="${h * 4}" viewBox="0 0 ${w} ${h}">${defs ? '<defs>' + defs + '</defs>' : ''}${body}</svg>\n`);
const metal = (id, a, b, c) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="120" y2="120"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
// one quarter, mirrored into the other three corners
const four = (g, s = 120) => `<g>${g}</g><g transform="translate(${s} 0) scale(-1 1)">${g}</g><g transform="translate(0 ${s}) scale(1 -1)">${g}</g><g transform="translate(${s} ${s}) scale(-1 -1)">${g}</g>`;
// stepped outline: corner cut in two steps of k, inset i
const step = (s, i, k) => { const a = i + 2 * k, q = i + k, e = s - i, f = s - i - k, g = s - i - 2 * k; return `M${a} ${i}H${g}V${q}H${f}V${a}H${e}V${g}H${f}V${f}H${g}V${e}H${a}V${f}H${q}V${g}H${i}V${a}H${q}V${q}H${a}Z`; };
const LIV = {
  gold: { band: '#0a0908', fill: '#0d0c0b', rail: ['#ffecb0', '#d19c3c', '#a2732a'], thin: '#b98a35', mark: '#e8ae40', edge: 'tick' },
  ivory: { band: '#ece4d0', fill: '#0f0e0c', rail: ['#e6b13f', '#b07f24', '#a2732a'], thin: '#b07f24', mark: '#b07f24', edge: 'tick' },
  hazard: { band: '#12100b', fill: '#0d0b09', rail: ['#ffd05a', '#e0a016', '#9a6a08'], thin: '#a5760f', mark: '#ffc22e', edge: 'stripe' },
};
for (const [k, L] of Object.entries(LIV)) {
  const defs = metal('m', ...L.rail) + `<clipPath id="b"><path clip-rule="evenodd" d="${step(120, 3, 6)}M16 16H104V104H16Z"/></clipPath>`;
  let edge = '';
  if (L.edge === 'stripe') { // 10 unit period, so the 40 unit edge tile repeats without a seam
    for (let x = 40; x < 80; x += 10) edge += `<path d="M${x} 13l5-8h5l-5 8z"/>`;
    edge = `<g fill="${L.mark}">${edge}</g>`; edge += `<g transform="translate(120 120) rotate(180)">${edge}</g>`; edge += `<g transform="rotate(90 60 60)">${edge}</g>`;
  } else { // engraved ticks: a long one per tile between short ones
    const t = `<path d="M60 5.500v6.500M50 7v3.500M70 7v3.500M45 8v1.500M55 8v1.500M65 8v1.500M75 8v1.500M40 7v3.500M80 7v3.500" stroke="${L.thin}" stroke-width=".9" fill="none" opacity=".8"/>`;
    edge = [0, 90, 180, 270].map(r => `<g transform="rotate(${r} 60 60)">${t}</g>`).join('');
  }
  // corner: a diamond rivet with three vectors running out of it along the diagonal
  const c = `<path d="M23.500 18.500l5 5-5 5-5-5z" fill="url(#m)"/><path d="M23.500 21.200l2.300 2.300-2.300 2.300-2.300-2.300z" fill="${L.fill}"/>` +
    `<path d="M31 16.500v8.500l-6.500 6.500H16.500M35.500 16.500v10.500L27 35.500H16.500" fill="none" stroke="${L.mark}" stroke-width="1.100"/><path d="M16.500 39.500H28.800L39.500 28.800V16.500" fill="none" stroke="${L.thin}" stroke-width=".7"/>`;
  save('frame-' + k, 120, 120,
    `<path d="${step(120, 1, 6)}" fill="${L.band}"/><path d="M16 16H104V104H16Z" fill="${L.fill}"/><g clip-path="url(#b)">${edge}</g>` + (L.edge === 'stripe' ? four(`<path d="M13 13H40V3H13V13H3V40H13Z" fill="${L.band}"/>`) : '') +
    `<path d="${step(120, 1.2, 6)}" fill="none" stroke="url(#m)" stroke-width="2.200"/><path d="M15.500 15.500H104.500V104.500H15.500Z" fill="none" stroke="url(#m)" stroke-width="1.500"/>` + `<g transform="translate(0 120) scale(1 -1)">${c}</g><g transform="translate(120 120) scale(-1 -1)">${c}</g>`, defs);
  // the two top corners are laid over the masthead, on its own colour, so no block of frame fill shows through
  const top = c.replace(` fill="${L.fill}"/>`, ` fill="${L.band}"/>`);
  save('corner-' + k + '-l', 28, 28, `<g transform="translate(-15.500 -15.500)">${top}</g>`, defs.split('<clipPath')[0]);
  save('corner-' + k + '-r', 28, 28, `<g transform="translate(28 0) scale(-1 1) translate(-15.500 -15.500)">${top}</g>`, defs.split('<clipPath')[0]);
  // crest, 160 × 24
  const wing = `<path d="M66 12L58 3H8l5 5H52l4 4-4 4H13l-5 5H58Z" fill="${L.band}" stroke="url(#m)" stroke-width="1.100"/><path d="M50 12l-3-2.500H20M50 12l-3 2.500H20" fill="none" stroke="${L.mark}" stroke-width=".9"/>`;
  save('crest-' + k, 160, 24, `${wing}<g transform="translate(160 0) scale(-1 1)">${wing}</g><path d="M80 .8L93 12 80 23.200 67 12Z" fill="${L.band}" stroke="url(#m)" stroke-width="1.400"/><path d="M80 5.500L87.500 12 80 18.500 72.500 12Z" fill="url(#m)"/><path d="M80 9l3.500 3-3.500 3-3.500-3z" fill="${L.fill}"/>`, metal('m', ...L.rail));
}
const PAN = { gold: ['#100f0d', '#a2782f', '#d19c3c'], on: ['#1d170b', '#f0bd52', '#ffecb0'], hazard: ['#15100a', '#b57c10', '#ffc22e'], red: ['#160b09', '#8f3425', '#e2503a'], dim: ['#0f0e0d', '#38342e', '#5d564b'] };
for (const [k, [fill, rail, mark]] of Object.entries(PAN))
  save('panel-' + k, 48, 48, `<path d="${step(48, .6, 2.500)}" fill="${fill}" stroke="${rail}" stroke-width="1.150"/>` + four(`<path d="M5 13V8.500L8.500 5H13" fill="none" stroke="${mark}" stroke-width="1"/><path d="M8.800 7.600l1.200 1.200-1.200 1.200-1.200-1.200z" fill="${mark}"/>`, 48));
