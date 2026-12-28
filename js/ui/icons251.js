// VECTOR WARFARE v2.5.2 — the remaining glyphs redrawn in the v2.5 construction: a faceted silhouette on a 48 grid, a lit face
// (full currentColor), a shaded face at 42% and engraved cut lines. Covers set pieces, SS equipment, Ultimates, Tech-Parts,
// artifacts, Field Calibrations, the HUD strip, the Foundry tree, the Atlas and hostiles. Loads after icons25.js.
(function (LL) {
  const I = LL.Icons, UI = LL.UI, INK = '#0b0a09';
  const a = d => '<path d="' + d + '" fill="currentColor"/>', b = d => '<path d="' + d + '" fill="currentColor" fill-opacity=".42"/>';
  const l = (d, w = 3) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linejoin="miter"/>', s = (d, w = 2) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="' + w + '"/>';
  const k = (d, w = 2) => '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + w + '"/>', h = d => '<path d="' + d + '" fill="' + INK + '"/>';
  const poly = (n, r, rot = 0, x = 24, y = 24) => { let d = ''; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 + rot; d += (i ? 'L' : 'M') + (x + Math.cos(t) * r).toFixed(1) + ' ' + (y + Math.sin(t) * r).toFixed(1); } return d + 'Z'; };
  const gem = (x, y, r) => 'M' + x + ' ' + (y - r) + 'L' + (x + r) + ' ' + y + ' ' + x + ' ' + (y + r) + ' ' + (x - r) + ' ' + y + 'Z';
  const spin = (g, n) => Array.from({ length: n }, (_, i) => '<g transform="rotate(' + (360 / n) * i + ' 24 24)">' + g + '</g>').join('');
  const OCT = poly(8, 19, Math.PI / 8), HEX = 'M24 3L42 13.500V34.500L24 45 6 34.500V13.500Z', SHIELD = 'M24 3L42 9V23C42 34 35 41 24 45 13 41 6 34 6 23V9Z', SHR = 'M24 3L42 9V23C42 34 35 41 24 45Z';
  const BOLT = 'M29 3L9 27H21L15 45 39 19H27Z', FLAME = a('M25 3C27 13 39 17 39 30 39 39 32 45 24 45V25C29 20 28 12 25 3Z') + b('M24 45C16 45 9 39 9 30 9 23 13 19 16 16 16 21 18 24 21 24 25 20 21 11 25 3L24 25Z');
  const shield = b(SHIELD) + a(SHR), chev = (x, f) => f('M' + x + ' 8L' + (x + 16) + ' 24 ' + x + ' 40H' + (x + 8) + 'L' + (x + 24) + ' 24 ' + (x + 8) + ' 8Z');

  const X = {
    singularity: s(OCT, 2.5) + l('M24 9A15 15 0 0 1 39 24M24 39A15 15 0 0 1 9 24', 3.5) + a(gem(24, 24, 9)) + h(gem(24, 24, 4)),
    // ---- SS equipment ----
    ssg_vx21: l(HEX, 2.5) + '<g transform="translate(24 24) scale(.62) translate(-24 -24)">' + FLAME + '</g>' + a('M1 22.500H6V25.500H1ZM42 22.500H47V25.500H42Z'),
    ssg_vx32: shield + k('M14 13H34M14 20H34M24 24V38', 3.2),
    ssg_vx43: a('M17 4H24V30H12L17 17Z') + b('M24 4H31V17L36 30H24Z') + l('M15 34L9 45M24 34V46M33 34L39 45', 3) + k('M17 18H31', 2),
    ssg_vx54: a('M8 15H15V22H8ZM17 11H24V22H17ZM26 11H33V22H26ZM35 15H40V22H35Z') + b('M8 24H40V35L31 45H17L8 35Z') + h('M27 25L20 34H26L21 43 32 31H26L30 25Z'),
    ssg_vx65: l(OCT, 3) + a('M24 3L29 13H19ZM6 35L17 33 12 42ZM42 35L31 33 36 42Z') + b(poly(6, 9)) + a(gem(24, 24, 5)) + l('M24 13V18M14 30L19 27M34 30L29 27', 2),
    // ---- Ultimates ----
    ult_arc7: b('M29 3L9 27H21L15 45 24 27 29 3Z') + a('M29 3L16 27H25L15 45 39 19H27Z') + l('M6 10L13 14M35 34L42 38', 2.2),
    ult_hx3: shield + h('M20 13H28V20H35V28H28V35H20V28H13V20H20Z') + a(gem(24, 24, 4)),
    ult_tk5: l('M6 16V6H16M32 6H42V16M42 32V42H32M16 42H6V32', 3.5) + a(gem(24, 24, 10)) + h(gem(24, 24, 4)) + s('M24 3V13M24 35V45M3 24H13M35 24H45'),
    ult_mr9: a(gem(24, 8, 6) + gem(11, 15, 5) + gem(37, 15, 5)) + l('M24 18V44M11 24L16 44M37 24L32 44', 3.5) + b('M8 40H40V45H8Z'),
    ult_ov2: b(poly(8, 17, Math.PI / 8, 24, 27)) + l(poly(8, 17, Math.PI / 8, 24, 27), 2.5) + l('M24 27L35 16', 4) + a(gem(24, 27, 5)) + l('M12 10L6 4M36 10L42 4', 3),
    ult_vx100: a('M21 2H27V17H21ZM21 31H27V46H21Z') + b(poly(8, 12, Math.PI / 8)) + a(gem(24, 24, 8)) + h(gem(24, 24, 3.5)) + l('M4 24H12M36 24H44M9 9L15 15M39 39L33 33M39 9L33 15M9 39L15 33', 2.5),
    // ---- Tech-Parts and sockets ----
    tp_fork: a('M3 20H20V28H3Z') + l('M20 24L28 14 32 20 40 8M20 24L28 34 32 29 40 40', 3) + a(gem(42, 10, 4) + gem(42, 38, 4)),
    tp_cluster: a('M4 18H21L28 24 21 30H4Z') + b('M4 24H28L21 30H4Z') + a(gem(36, 9, 6) + gem(41, 24, 6) + gem(36, 39, 6)) + s('M26 19L31 14M29 24H34M26 29L31 34'),
    tp_echo: a('M3 20H18V28H3Z') + l('M18 12H27L36 24 27 36H18', 3.5) + s('M32 9H36L47 24 36 39H32', 3),
    tp_lens: b(poly(8, 17, Math.PI / 8)) + l(poly(8, 17, Math.PI / 8), 2.5) + l(poly(8, 9, Math.PI / 8), 2.5) + a(gem(24, 24, 4)) + l('M24 1V10M24 38V47M1 24H10M38 24H47', 2.5),
    tp_breach: a('M6 9H24V39H6Z') + k('M10 17H20M10 24H20M10 31H20', 2.5) + l('M26 24H42M34 13L45 24 34 35', 4),
    tp_cryo: spin(l('M24 24V4M17 8L24 14 31 8', 2.8), 6) + a('M18 18H30V30H18Z') + h(gem(24, 24, 3.5)),
    tp_harmonic: a(gem(24, 24, 6)) + l('M16 15L10 24 16 33M32 15L38 24 32 33', 3) + s('M11 9L3 24 11 39M37 9L45 24 37 39', 3),
    tp_surge: l('M6 9H42V39H6Z', 2.5) + a('M28 11L16 27H23L19 38 33 22H25Z') + a('M11 3H15V9H11ZM33 3H37V9H33Z'),
    sock_barrel: a('M3 18H31L37 24 31 30H3Z') + b('M3 24H37L31 30H3Z') + a('M40 22H46V26H40Z') + k('M12 18V30M21 18V30', 2),
    sock_chamber: l('M9 7H39V41H9Z', 3) + b(poly(8, 10, Math.PI / 8)) + a(gem(24, 24, 7)) + l('M9 15H14M9 33H14M34 15H39M34 33H39', 2.5),
    sock_capacitor: a('M16 9H21V39H16Z') + b('M27 9H32V39H27Z') + l('M3 24H16M32 24H45', 4),
    // ---- artifacts ----
    art_gunsight: l(OCT, 2.5) + spin(a('M22 1H26V14L24 17 22 14Z'), 4) + a(gem(24, 24, 4)),
    art_breaker: a('M5 43L17 19 24 27 31 10 36 43Z') + b('M24 27L31 10 43 43H36Z') + l('M22 4L26 11M38 9L34 14M9 13L15 17', 2.5),
    art_governor: b(poly(8, 15, Math.PI / 8)) + l('M24 7L12 12 7 24 12 36 24 41 36 36 41 24', 3.5) + l('M24 24L37 11', 4) + a('M31 6H42V17Z') + h(gem(24, 24, 3)),
    art_cyclic: l('M10 22L16 12H32L36 16M38 26L32 36H16L12 32', 3.5) + a('M40 7V22H26ZM8 41V26H22Z') + a(gem(24, 24, 3)),
    art_tungsten: a('M20 3H28L31 14H17Z') + a('M16 17H24V45H18Z') + b('M24 17H32L30 45H24Z') + k('M17 27H31M17 33H31', 2),
    art_hammer: a('M6 9H30V23H6Z') + b('M6 16H30V23H6Z') + a('M15 23H21V45H15Z') + l('M30 13H40L44 21', 3.5) + a(gem(43, 26, 4)),
    art_bulkhead: shield + k('M13 16H35M13 25H35M16 34H32', 3),
    art_ablative: l(SHIELD, 3) + a('M13 23H35V27C35 33 31 37 24 39V23Z') + b('M13 23H24V39C17 37 13 33 13 27Z'),
    art_demo: a('M20 15H36L43 24 36 33H20Z') + b('M20 24H43L36 33H20Z') + l('M20 24H10M10 24L4 17M10 24L4 31', 3) + k('M28 15V33', 2),
    art_lattice: l(HEX, 2.5) + l('M24 3V45M6 13.500L42 34.500M42 13.500L6 34.500', 1.6) + a(gem(24, 24, 9)) + h(gem(24, 24, 3.5)),
    frag19: a('M24 3L31 17 24 24 17 17Z') + b('M11 22L19 28 15 45 6 31Z') + a('M37 22L43 31 34 45 29 28Z'),
    cord19: l('M3 36C10 36 10 30 16 30S22 36 28 36 36 30 45 30', 3) + a('M33 5L43 15 27 31 17 21Z') + b('M33 5L22 16 32 26 43 15Z') + l('M25 13L18 6', 3),
    mega19: l('M5 9H43V39H5Z', 2.5) + s('M24 9V39M5 24H43') + a('M9 13H20V20H9ZM28 28H39V35H28Z') + b('M28 13H39V20H28ZM9 28H20V35H9Z'),
    plus20: a('M20 6H28V20H42V28H28V42H20V28H6V20H20Z'),
    // ---- Field Calibrations ----
    cal_dmg: a('M24 3L31 14V34H24Z') + b('M24 3L17 14V34H24Z') + a('M14 37H34V45H14Z'),
    cal_rate: chev(3, a) + chev(18, b),
    cal_cdr: l(poly(8, 17, Math.PI / 8, 24, 26), 3) + a('M22.500 13H25.500V25L33 30 31 33 22.500 27.500Z') + a('M19 2H29V6H19Z'),
    cal_hp: shield + h('M21 13H27V21H35V27H27V35H21V27H13V21H21Z'),
    cal_armor: a('M6 7H42V21H6Z') + b('M6 24H42V38H6Z') + h(gem(13, 14, 3) + gem(35, 14, 3) + gem(13, 31, 3) + gem(35, 31, 3)) + a('M10 41H38V45H10Z'),
    cal_regen: b(gem(24, 24, 21)) + l('M3 24H13L18 14 25 36 31 19 34 24H45', 3.5),
    cal_move: a('M4 19H26V8L45 24 26 40V29H4Z') + b('M4 24H45L26 40V29H4Z'),
    cal_dash: a('M20 10L45 24 20 38 27 24Z') + l('M3 14H18M7 24H21M3 34H18', 3.5),
    cal_pickup: X_magnet(),
    cal_crit: l(OCT, 3) + spin(a('M22 1H26V14L24 17 22 14Z'), 4) + a(gem(24, 24, 3)),
    cal_critdmg: a('M24 2L29 19 46 24 29 29 24 46Z') + b('M24 2L19 19 2 24 19 29 24 46Z') + h(gem(24, 24, 5)),
    cal_elite: a('M24 9L33 24 44 13 40 36H24Z') + b('M24 9L15 24 4 13 8 36H24Z') + a('M8 39H40V44H8Z'),
    cal_range: l('M7 41L41 7', 3.5) + a('M31 3H45V17ZM17 45H3V31Z') + l('M14 27L20 33M21 20L27 26M28 13L34 19', 2.5),
    cal_speed: a('M18 16H35L45 24 35 32H18Z') + b('M18 24H45L35 32H18Z') + l('M4 17H14M2 24H13M4 31H14', 3),
    // ---- HUD strip ----
    hud_wave: l('M3 14L11 8 19 14 27 8 35 14 45 8', 3.5) + l('M3 27L11 21 19 27 27 21 35 27 45 21', 3.5) + s('M3 40L11 34 19 40 27 34 35 40 45 34', 3.5),
    hud_kills: l(OCT, 2.5) + a('M12 16L16 12 24 20 32 12 36 16 28 24 36 32 32 36 24 28 16 36 12 32 20 24Z'),
    hud_scrap: a('M24 4L41 13V24H24Z') + b('M24 4L7 13V35L24 44V24Z') + a('M27 27H41V35L27 42.500Z') + k('M24 24L8 14M24 24V44', 2),
    hud_gear: a('M24 4L43 14 24 24 5 14Z') + b('M4 17L22.500 26V45L4 35Z') + a('M44 17L25.500 26V45L44 35Z'),
    hud_power: a(BOLT),
    hud_loot: a('M24 4L42 18 24 45Z') + b('M24 4L6 18 24 45Z') + k('M7 18H41M16 18L24 40 32 18', 1.8),
    hud_dps: l('M5 36L9 20 19 11H29L39 20 43 36', 3.5) + l('M24 34L35 20', 4) + a(gem(24, 34, 6))
  };
  function X_magnet() { return a('M7 14V25A17 17 0 0 0 24 43V34A8.500 8.500 0 0 1 16 25V14Z') + b('M41 14V25A17 17 0 0 1 24 43V34A8.500 8.500 0 0 0 32 25V14Z') + a('M7 4H16V11H7ZM32 4H41V11H32Z'); }
  for (const n in X) I.add(n, X[n], '0 0 48 48');

  // ---------------- set pieces: the slot silhouette with the set emblem stamped in the lower right ----------------
  const em = (d, cut) => '<path d="' + d + '" fill="currentColor" stroke="' + INK + '" stroke-width="3" paint-order="stroke"/>' + (cut || '');
  const EMB = {
    thermo: em('M35 24C36 30 45 33 45 39 45 44 40 47 35 47S25 44 25 39C25 35 28 33 30 31 30 34 31 36 33 36 35 32 34 28 35 24Z'),
    void: em(gem(35, 35, 12), h(gem(35, 35, 4.5))),
    arc: em('M39 23L27 38H33L30 47 44 31H37Z'),
    aegis: em('M25 26H45V36L35 47 25 36Z', k('M35 29V42', 2.5)),
    ironclad: em(poly(6, 12, Math.PI / 2, 35, 35), h(gem(35, 35, 4))),
    overrun: em('M24 26L33 35 24 44H30L39 35 30 26ZM34 26L43 35 34 44H40L47 37V33L40 26Z'),
    hivelink: em(poly(6, 6.5, Math.PI / 2, 29.5, 30) + poly(6, 6.5, Math.PI / 2, 41, 30) + poly(6, 6.5, Math.PI / 2, 35, 41)),
    glacier: em(gem(35, 35, 12), k('M35 26V44M28 35H42', 2))
  };
  for (const set in EMB) for (const slot of ['core', 'plating', 'thruster', 'gauntlets', 'optics'])
    I.add('set_' + set + '_' + slot, '<g transform="scale(.78)">' + I.raw('slot_' + slot) + '</g>' + EMB[set], '0 0 48 48');

  // ---------------- Foundry tree and Atlas ----------------
  const star = a('M24 3L30 18 45 24 30 30 24 45 18 30 3 24 18 18Z'), myth = g => l(HEX, 2.5) + '<g transform="translate(24 24) scale(.6) translate(-24 -24)">' + g + '</g>';
  const T = {
    ignite: FLAME, velo: chev(3, b) + chev(18, a),
    shred: l('M8 40L28 8M18 42L38 10M28 44L44 18', 4) + s('M4 26L14 10', 3),
    lethal: a('M24 3L34 30 24 45 14 30Z') + b('M24 3L14 30 24 45Z') + k('M24 10V38', 2) + l('M6 34H14M34 34H42', 3),
    multi: a('M4 7H30L40 12 30 17H4Z') + b('M4 19H34L44 24 34 29H4Z') + a('M4 31H30L40 36 30 41H4Z'),
    apex: a('M24 3L45 42H33L24 25 15 42H3Z') + b('M24 29L32 45H16Z') + a(gem(24, 17, 4)),
    cool: spin(l('M24 24V5M18 9L24 15 30 9', 3), 4) + a(gem(24, 24, 7)) + s(OCT),
    radius: s(OCT, 2.5) + l(poly(8, 11, Math.PI / 8), 3) + a(gem(24, 24, 4)) + l('M24 2V9M24 39V46M2 24H9M39 24H46', 2.5),
    potency: a('M18 4H30V16L42 40 38 45H10L6 40 18 16Z') + h('M17 25H31L37 39H11Z') + a(gem(24, 33, 5)),
    drone: b(poly(8, 8, Math.PI / 8)) + a(gem(24, 24, 7)) + l('M19 19L10 10M29 19L38 10M19 29L10 38M29 29L38 38', 3) + a(gem(9, 9, 6) + gem(39, 9, 6) + gem(9, 39, 6) + gem(39, 39, 6)),
    zpf: l(OCT, 3) + l('M24 24L24 8M24 24L38 32M24 24L10 32', 3) + a(gem(24, 24, 7)),
    plate: a('M7 6H41V20L24 27 7 20Z') + b('M7 24L24 31 41 24V32L24 41 7 32Z') + a(gem(24, 15, 4)),
    regen: l('M38 18L32 9H16L7 20M10 30L16 39H32L41 28', 3.5) + a('M42 7V22H28ZM6 41V26H20Z'),
    vector: a('M24 3L42 40 24 31Z') + b('M24 3L6 40 24 31Z') + l('M24 35V46M13 41L11 46M35 41L37 46', 3),
    salvage: a(poly(8, 15, Math.PI / 8)) + spin(a('M20 3H28L29 11H19Z'), 4) + h(poly(8, 7, Math.PI / 8)) + a(gem(24, 24, 3)),
    d_sustain: shield + h('M21 13H27V21H35V27H27V35H21V27H13V21H21Z'),
    d_heavy: a('M15 20H33L41 45H7Z') + b('M24 20H33L41 45H24Z') + l('M17 20V9H31V20', 4) + k('M13 33H35', 3),
    d_over: a(BOLT) + l('M4 10L12 16M36 34L44 40', 3),
    d_prec: l(OCT, 2.5) + spin(l('M24 1V15', 2.5), 4) + a(gem(24, 24, 7)) + h(gem(24, 24, 2.5)),
    d_fort: a('M6 8H14V15H20V8H28V15H34V8H42V45H6Z') + b('M24 15H34V8H42V45H24Z') + h('M19 45V33L24 28 29 33V45Z'),
    d_intc: a('M20 8L45 24 20 40 28 24Z') + b('M3 10L22 24 3 38 10 24Z'),
    m_bal: a('M22 6H26V42H36V45H12V42H22Z') + l('M6 13H42', 3) + b('M2 27L9 14 16 27 12 31H6ZM32 27L39 14 46 27 42 31H36Z'),
    m_rea: l(poly(8, 16, Math.PI / 8), 3) + spin(a('M21 2H27V9H21Z'), 4) + b(poly(6, 10, Math.PI / 6)) + a(gem(24, 24, 7)),
    m_hul: l(HEX, 3) + a('M24 12L35 18V30L24 36Z') + b('M24 12L13 18V30L24 36Z'),
    b_cal: l(OCT, 3) + spin(a('M22 1H26V14L24 17 22 14Z'), 4) + a(gem(24, 24, 4)),
    b_range: l('M5 24H40M30 14L42 24 30 34', 3.5) + l('M5 14V34M13 18V30M21 20V28', 3),
    b_hard: a('M19 3H29L34 20 24 45 14 20Z') + b('M24 3H29L34 20 24 45Z') + k('M15 21H33', 2.5),
    b_exec: a('M6 6H42V16L24 34 6 16Z') + b('M24 6H42V16L24 34Z') + l('M10 42H38', 4) + h(gem(24, 16, 5)),
    b_myth: myth(a('M4 16H30L34 11H46V22H36L32 27H24L21 40H9L13 27H4Z')),
    b_pen: a('M3 21H32V13L46 24 32 35V27H3Z') + l('M17 6V16M17 32V42', 4) + s('M24 8V15M24 33V40', 3),
    b_over: star + h(gem(24, 24, 6)) + a(gem(24, 24, 3)),
    r_cap: a('M16 8H32V45H16Z') + b('M24 8H32V45H24Z') + a('M20 3H28V8H20Z') + h('M27 15L19 28H24L21 39 30 25H25Z'),
    r_amp: b(HEX) + a('M28 6L14 27H22L18 42 34 20H26Z'),
    r_coil: l('M3 24H8L12 12 18 36 24 12 30 36 36 12 40 24H45', 3),
    r_feed: l('M10 30V14L16 8H34', 3.5) + l('M38 18V34L32 40H14', 3.5) + a('M31 1L43 8 31 16ZM17 32L5 40 17 47Z') + a(gem(24, 24, 5)),
    r_myth: myth(a(BOLT)),
    r_casc: a(gem(13, 13, 9) + gem(35, 13, 9)) + b(gem(24, 34, 12)) + l('M13 13L24 34 35 13', 2.5),
    r_link: l('M4 17H20L27 10H44M4 31H20L27 24H44', 3.5) + l('M14 17V31', 3) + a(gem(42, 38, 5)),
    h_frame: l('M9 5H39V43H9Z', 3) + l('M9 5L39 43M39 5L9 43', 2.5) + a(gem(24, 24, 8)),
    h_kin: shield + h('M27 11L17 26H23L20 37 31 21H25Z'),
    h_med: a('M5 13H43V42H5Z') + b('M24 13H43V42H24Z') + l('M17 13V6H31V13', 3) + h('M21 18H27V24H33V30H27V36H21V30H15V24H21Z'),
    h_last: l('M24 3L42 9V23L36 36 24 45 12 36 6 23V9Z', 3) + a('M20 12H28L26 29H22Z') + a(gem(24, 35, 4)),
    h_myth: myth(shield),
    h_refl: l(SHIELD, 3) + l('M13 30L21 17 27 27 35 15', 3.5) + a('M29 12H39V22Z'),
    h_adr: l('M3 26H12L17 12 24 40 31 16 35 26H45', 4) + b(gem(24, 26, 20))
  };
  const wrap = g => '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true">' + g + '</svg>';
  const baseGlyph = UI.glyph; UI.glyph = n => T[n] ? wrap(T[n]) : baseGlyph(n);
  UI.treeGlyphs = Object.keys(T);

  // ---------------- class abilities ----------------
  const AB = {
    baseline: a('M12 22H32V41H12Z') + b('M22 22H32V41H22Z') + l('M31 22L38 5', 3.5) + h('M20 26H24V30H28V34H24V38H20V34H16V30H20Z') + l('M5 16L11 9 19 5', 3),
    deadeye: l('M5 11H43M5 37H43', 3.5) + a('M7 21H35L45 24 35 27H7Z') + b('M7 24H45L35 27H7Z') + l('M16 11V18M30 11V18M16 37V30M30 37V30', 2.5),
    vulcan: a('M4 17H17V31H4Z') + b('M4 24H17V31H4Z') + l('M19 24H45M19 18L40 8M19 30L40 40', 4) + l('M7 12V8M13 12V5', 2.5),
    bulwark: a('M17 5H24V43H17Z') + b('M24 5H31V43H24Z') + l('M9 12V36M3 18V30', 3) + l('M36 15L44 11M36 24H45M36 33L44 37', 3),
    spectre: l('M24 5L11 11 5 24 11 37 24 43 37 37 43 24', 3.5) + a('M24 13L28 20 35 24 28 28 24 35 20 28 13 24 20 20Z') + l('M33 6L37 11M41 14L45 16', 3),
    sapper: a(gem(9, 34, 7) + gem(24, 34, 7) + gem(39, 34, 7)) + l('M9 22V16M24 22V9M39 22V16', 3.5) + l('M3 22L7 25M45 22L41 25', 3)
  };
  UI.abilIcon = id => wrap(AB[id] || AB.baseline);

  // ---------------- Deployment Terms and Routes ----------------
  const S2 = {
    t_cards: a('M7 11H25V39H7Z') + b('M28 9L41 13 33 41 28 39Z') + h(gem(16, 25, 5)),
    t_life: a('M24 43L6 24V14L13 7H20L24 12V43Z') + b('M24 43L42 24V14L35 7H28L24 12V43Z') + h('M21 17H27V22H32V28H27V33H21V28H16V22H21Z'),
    t_dmg: spin(a('M21 2H27L24 18Z'), 4) + spin(b(gem(36, 12, 5)), 4) + a(gem(24, 24, 6)),
    t_hull: shield, t_abil: a(BOLT), t_level: a('M24 5L43 24H34L24 14 14 24H5Z') + b('M24 22L43 41H34L24 31 14 41H5Z'),
    t_scrap: T.salvage, t_gear: a('M6 18H42V42H6Z') + b('M24 18H42V42H24Z') + l('M16 18V8H32V18', 3.5) + k('M6 28H42', 2.5) + h('M21 24H27V33H21Z'),
    t_reroll: T.regen, t_boss: a('M24 6L33 21 44 12 39 38H24Z') + b('M24 6L15 21 4 12 9 38H24Z') + a('M9 41H39V45H9Z'),
    t_heal: a('M18 6H30V18H42V30H30V42H18V30H6V18H18Z') + k('M5 43L43 5', 5) + l('M6 42L42 6', 3),
    t_crack: shield + k('M28 5L19 20 29 26 20 43', 4), t_fast: chev(3, b) + chev(18, a),
    t_crowd: a(gem(15, 14, 8) + gem(33, 14, 8)) + a('M3 40L8 27H22L27 40Z') + b('M21 40L26 27H40L45 40Z'),
    t_elite: star + h(gem(24, 24, 5)), t_dash: chev(18, a) + l('M3 14H18M7 24H21M3 34H18', 3.5),
    t_seal: l('M14 22V13L19 7H29L34 13V22', 4) + a('M9 21H39V44H9Z') + b('M24 21H39V44H24Z') + h('M22 28H26V38H22Z'),
    t_off: l('M14 12L8 19V31L17 40H31L40 31V19L34 12', 4) + a('M21 3H27V24H21Z'),
    r_main: l('M15 44L20 4M33 44L28 4', 3.5) + a('M22.500 10H25.500V17H22.500ZM22.500 21H25.500V28H22.500ZM22.500 33H25.500V41H22.500Z'),
    r_salvage: T.salvage, r_officers: star + h(gem(24, 24, 5)),
    r_depot: a('M17 6H31V17H42V31H31V42H17V31H6V17H17Z') + b('M24 6H31V17H42V31H31V42H24Z'),
    r_flank: l('M8 43C8 22 15 17 34 17', 5) + a('M29 6L45 17 29 28Z'),
    r_column: a('M5 31H43L39 40H9Z') + a('M9 19H28V29H9Z') + b('M19 19H28V29H19Z') + l('M28 24H45M14 18V11H23V18', 3.5),
    r_vault: l('M6 6H42V42H6Z', 3) + b(poly(8, 11, Math.PI / 8)) + a(gem(24, 24, 6)) + l('M24 7V14M24 34V41M7 24H14M34 24H41', 3.5)
  };
  UI.smallGlyph = k => S2[k] ? '<svg class="ic tg25" viewBox="0 0 48 48" aria-hidden="true">' + S2[k] + '</svg>' : null;
  UI.drawnGlyphs = { ability: Object.keys(AB), small: Object.keys(S2) };

  // ---------------- hostiles (Codex) ----------------
  const E = {
    skitterer: a('M24 8L36 24 24 40Z') + b('M24 8L12 24 24 40Z') + l('M6 12L15 20M42 12L33 20M6 36L15 28M42 36L33 28', 3),
    rammer: a('M4 24L18 9H34V24Z') + b('M4 24L18 39H34V24Z') + l('M36 16H43V32H36', 3),
    hulk: a('M8 16H24V40H8Z') + b('M24 16H40V40H24Z') + l(poly(8, 8, Math.PI / 8, 24, 14), 3) + k('M12 28H36', 2.5),
    aegis: a('M11 8H28L36 24H11Z') + b('M11 24H36L28 40H11Z') + l('M39 5L45 16V32L39 43', 3.5),
    sniper: a('M3 21H30V27H3Z') + a(gem(36, 24, 9)) + h(gem(36, 24, 3)) + l('M12 15V33', 3),
    hopper: a('M24 14L37 27 24 40Z') + b('M24 14L11 27 24 40Z') + l('M17 17L11 5M31 17L37 5M14 36L7 45M34 36L41 45', 3),
    medic: l(OCT, 3) + a('M20 11H28V20H37V28H28V37H20V28H11V20H20Z'),
    stalker: a('M24 3L40 45 24 34Z') + b('M24 3L8 45 24 34Z') + h(gem(24, 24, 3.5)),
    turret: a('M9 26H24V42H9Z') + b('M24 26H39V42H24Z') + l('M24 26V8', 5) + a('M15 5H33V10H15Z'),
    brood: b(poly(8, 14, Math.PI / 8)) + a(gem(24, 24, 10)) + a(gem(8, 9, 5) + gem(40, 9, 5) + gem(24, 43, 5)),
    sapper: a(poly(8, 11, Math.PI / 8)) + h(gem(24, 24, 4)) + l('M24 3V13M24 35V45M3 24H13M35 24H45', 3.5),
    microdrone: a('M24 10L36 24 24 38Z') + b('M24 10L12 24 24 38Z')
  };
  UI.enemyGlyph = id => E[id] ? wrap(E[id]) : null;
})(window.LL);
