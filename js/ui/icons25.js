// VECTOR WARFARE v2.5.0 — reworked icon set. One construction for every glyph: a faceted silhouette on a 48 grid, a lit face (full
// currentColor), a shaded face (the same colour at 42%) and engraved cut lines. Corners are mitred, diagonals run at 45 degrees where
// the object allows it. Replaces weapons, modules, slots, modes, classes and stat glyphs, adds navigation and currency glyphs, and
// draws the new item plate. Loads after the last file that registers glyphs (ui23.js).
(function (LL) {
  const I = LL.Icons, UI = LL.UI, INK = '#0b0a09';
  const a = d => '<path d="' + d + '" fill="currentColor"/>', b = d => '<path d="' + d + '" fill="currentColor" fill-opacity=".42"/>';
  const l = (d, w = 2.5) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linejoin="miter"/>', s = (d, w = 2) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="' + w + '"/>';
  const k = (d, w = 2) => '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' + w + '"/>', h = d => '<path d="' + d + '" fill="' + INK + '"/>';
  const poly = (n, r, rot = 0, x = 24, y = 24) => { let d = ''; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 + rot; d += (i ? 'L' : 'M') + (x + Math.cos(t) * r).toFixed(1) + ' ' + (y + Math.sin(t) * r).toFixed(1); } return d + 'Z'; };
  const saw = (n, r0, r1, lean = 0) => { let d = ''; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 - Math.PI / 2, u = (Math.PI / n), p = (r, q) => (24 + Math.cos(q) * r).toFixed(1) + ' ' + (24 + Math.sin(q) * r).toFixed(1); d += (i ? 'L' : 'M') + p(r0, t - u * 0.9) + 'L' + p(r1, t - u * (0.45 - lean)) + 'L' + p(r1, t + u * (0.45 + lean)) + 'L' + p(r0, t + u * 0.9); } return d + 'Z'; };
  const spin = (g, n) => Array.from({ length: n }, (_, i) => '<g transform="rotate(' + (360 / n) * i + ' 24 24)">' + g + '</g>').join('');
  const hexL = 'M24 3L42 13.500V34.500L24 45', HEX = 'M24 3L42 13.500V34.500L24 45 6 34.500V13.500Z', SHIELD = 'M24 3L42 9V23C42 34 35 41 24 45 13 41 6 34 6 23V9Z', SHR = 'M24 3L42 9V23C42 34 35 41 24 45Z';

  const X = {
    // ---- weapons ----
    pulse: a('M3 19H31L34 15H45V22H37L34 26H21L18 36H10L13 26H3Z') + b('M7 19V14H27V19Z') + k('M8 22.500H30M34 18.500H45', 1.600) + a('M38 9l3 3-3 3-3-3z'),
    scatter: a('M3 17H25V24H3Z') + b('M3 25H25V31H3Z') + a('M25 14H31V34H25Z') + l('M34 19L45 10M35 24H46M34 29L45 38', 3) + k('M7 20.500H21M28 14V34', 1.600),
    tri: a('M4 7H28L36 12 28 17H4Z') + b('M4 19H34L43 24 34 29H4Z') + a('M4 31H28L36 36 28 41H4Z') + k('M9 12H26M9 36H26', 1.600) + a('M4 22.500H31L34 24 31 25.500H4Z'),
    arcwelder: b('M29 3L9 27H21L15 45 24 27 29 3Z') + a('M29 3L16 27H25L15 45 39 19H27Z') + l('M6 12L12 15M36 36L42 39', 2.200),
    razor: b(saw(8, 15, 22, 0.35)) + a(poly(8, 14.500, Math.PI / 8)) + h(poly(8, 5, Math.PI / 8)) + k('M24 9.500V17M24 31V38.500M9.500 24H17M31 24H38.500', 1.600),
    cryo: spin(l('M24 24V4M18 7L24 13 30 7', 2.600), 6) + a(poly(6, 6.500, Math.PI / 6)) + h('M24 21l3 3-3 3-3-3z'),
    magspike: a('M45 3L39 21 29 29 19 19 27 9Z') + b('M45 3L29 29 19 19Z') + l('M22 26L5 43', 4) + l('M9 32L16 39M14 27L21 34', 2.500) + k('M43 5L27 21', 1.600),
    ionbeacon: a('M20 3H28L30 31H24V3Z') + b('M20 3H24V31H18Z') + a('M8 35H40L45 44H3Z') + k('M12 39.500H36', 1.800) + l('M12 14L6 26M36 14L42 26', 2.200) + a('M24 28l5 5-5 5-5-5z'),
    seeker: a('M44 4C34 5 26 10 20 19L29 28C38 22 43 14 44 4Z') + b('M19 20L10 21 5 29 15 28ZM28 29L27 38 19 43 20 33Z') + h('M34 10l4 4-4 4-4-4z') + l('M16 32L5 43M12 30L6 36M18 36L12 42', 2.500),
    repulsor: a('M24 15L33 24 24 33 15 24Z') + h('M24 20l4 4-4 4-4-4z') + l('M13 12L5 24 13 36M35 12L43 24 35 36', 3) + s('M17 5L9 12M31 5L39 12M17 43L9 36M31 43L39 36', 2.500),
    voidcore: s('M24 3L45 24 24 45 3 24Z', 2.200) + l('M3 24L24 14 45 24 24 34Z', 2.500) + a('M24 15L33 24 24 33 15 24Z') + b('M24 15L33 24H15Z') + h('M24 20.500l3.500 3.500-3.500 3.500-3.500-3.500z'),
    glaive: a('M4 27C8 13 23 5 42 8 30 11 21 16 17 28L10 30Z') + b('M44 21C40 35 25 43 6 40 18 37 27 32 31 20L38 18Z') + k('M9 25C14 17 23 11 33 10', 1.500) + a('M24 21l3 3-3 3-3-3z'),
    chrono: a('M2 20H27L31 14H37L33 20H46V28H33L37 34H31L27 28H2Z') + k('M6 24H42', 2) + b('M11 5H25L18 15ZM11 43H25L18 33Z') + s('M11 5H25M11 43H25', 2.500),
    mortar: a('M15 34L22 15 31 18 25 34Z') + b('M22 15L25 6 34 9 31 18Z') + a('M8 36H40V41H44V45H4V41H8Z') + k('M12 40.500H36M20 20.500L29 23.500', 1.800) + l('M34 6L38 3M37 11H43M36 14L41 18', 2.200),
    sovereign: a('M29 10L34 14 13 45H5Z') + b('M19 10L14 14 35 45H43Z') + a('M24 2L30 8 24 14 18 8Z') + h('M24 5.500L26.500 8 24 10.500 21.500 8Z') + k('M29 15L10 43M19 15L38 43', 1.500),
    cataclysm: spin(a('M22 2H26L27 10H21Z'), 8) + b(poly(8, 14, Math.PI / 8)) + a(poly(8, 10.500, Math.PI / 8)) + h('M26 15L18 26H23L21 33 30 22H25Z'),
    nullmeridian: l('M24 3V45', 2.500) + b('M24 6A18 18 0 0 0 24 42Z') + l('M24 6A18 18 0 0 1 24 42', 2.500) + a('M24 13L35 24 24 35Z') + h('M13 24L24 13V35Z') + l('M4 24H13M35 24H44', 2.500),
    orbit: a(poly(6, 7)) + l('M24 5L43 24 24 43 5 24Z', 2.200) + a('M24 1l4 4-4 4-4-4zM43 20l4 4-4 4-4-4z') + b('M24 39l4 4-4 4-4-4zM5 20l4 4-4 4-4-4z'),
    // ---- support modules ----
    coil: b('M5 12H9V36H5ZM39 12H43V36H39Z') + l('M9 24H12L15 13 20 35 25 13 30 35 34 20 36 24H39', 3),
    thermite: a('M25 2C27 12 39 17 39 30 39 39 32 45 24 45V25C29 20 28 11 25 2Z') + b('M24 45C16 45 9 39 9 30 9 23 13 19 16 16 16 21 18 24 21 24 25 20 21 10 25 2L24 25Z') + h('M24 28L29 35 24 42 19 35Z'),
    optics: l(poly(8, 15.500, Math.PI / 8), 3) + spin(a('M22.500 2H25.500V13L24 15 22.500 13Z'), 4) + a('M24 20l4 4-4 4-4-4z') + s(poly(8, 9.500, Math.PI / 8), 1.500),
    magnet: a('M7 14V25A17 17 0 0 0 24 43V34A8.500 8.500 0 0 1 16 25V14Z') + b('M41 14V25A17 17 0 0 1 24 43V34A8.500 8.500 0 0 0 32 25V14Z') + a('M7 4H16V11H7ZM32 4H41V11H32Z') + l('M21 5L24 11 27 5', 2),
    mesh: l(HEX, 2.500) + a('M24 11L35 17.500 24 24 13 17.500Z') + b('M13 20L22.500 25.500V37L13 31Z') + b('M35 20L25.500 25.500V37L35 31Z'),
    servo: a(saw(8, 14.500, 20.500)) + h(poly(8, 8.500, Math.PI / 8)) + b(poly(8, 8.500, Math.PI / 8)) + a('M24 19l5 5-5 5-5-5z') + k('M24 5.500V13M24 35V42.500M5.500 24H13M35 24H42.500', 1.500),
    containment: l(HEX, 2.500) + b(poly(6, 13, Math.PI / 6)) + a('M24 15L33 24 24 33 15 24Z') + h('M24 20l4 4-4 4-4-4z') + a('M22.500 3H25.500V9H22.500ZM22.500 39H25.500V45H22.500Z'),
    capacitor: a('M16 7H21V41H16Z') + b('M27 7H32V41H27Z') + l('M3 24H16M32 24H45', 3.500) + l('M38 7V17M33.500 12H42.500', 2.500) + s('M5 12H13', 2.500),
    gyro: s(poly(8, 19.500, Math.PI / 8), 2.500) + l('M24 5C15 12 15 36 24 43 33 36 33 12 24 5Z', 2.500) + l('M5 24C12 17 36 17 43 24 36 31 12 31 5 24Z', 2.500) + a('M24 19l5 5-5 5-5-5z'),
    tank: a('M14 12L18 8H24V45H18L14 41Z') + b('M24 8H30L34 12V41L30 45H24Z') + a('M21 2H27V6H21ZM15 2H33V4.500H15Z') + h(poly(8, 6.500, Math.PI / 8, 24, 26)) + l('M24 26L28 22', 2) + k('M14 16H34M14 37H34', 1.600),
    sensor: s(poly(8, 19.500, Math.PI / 8), 2.500) + b('M24 24L37 11A18.500 18.500 0 0 1 42.500 24Z') + l('M24 24L38 10', 2.800) + a('M24 20l4 4-4 4-4-4zM14 13l3 3-3 3-3-3zM31 30l3 3-3 3-3-3z'),
    // ---- equipment slots ----
    slot_weapon: a('M3 18H27L31 13H45V21H36L32 25H20L17 36H9L12 25H3Z') + b('M8 13H24V18H8Z') + k('M7 21.500H28M33 17H45', 1.600) + s('M4 42H44', 2),
    slot_core: l(HEX, 2.500) + a('M24 11L28 20 37 24 28 28 24 37Z') + b('M24 11L20 20 11 24 20 28 24 37Z'),
    slot_plating: b(SHIELD) + a(SHR) + k('M12 17L24 23 36 17M12 26L24 32 36 26', 2.400) + k('M24 5V43', 1.200),
    slot_thruster: a('M16 4H24V32H12L16 19Z') + b('M24 4H32V19L36 32H24Z') + a('M17 34H31L28 40H20Z') + l('M19 42L18 46M24 41V47M29 42L30 46', 2.200) + k('M16 13H32M14.500 24H33.500', 1.600),
    slot_gauntlets: a('M12 23V9H18V20H19.500V5H25.500V20H27V7H33V21H34.500V12H39V28L34 38H24V23Z') + b('M12 23H24V38H17L7 25 10 22Z') + a('M16 40H35V45H16Z') + k('M20 27H34M22 32H33', 1.800),
    slot_optics: l('M3 24L14 13H34L45 24 34 35H14Z', 2.800) + a(poly(8, 8.500, Math.PI / 8)) + h('M24 19.500l4.500 4.500-4.500 4.500-4.500-4.500z') + b('M10 8H20L17 11H10ZM38 8H28L31 11H38ZM10 40H20L17 37H10ZM38 40H28L31 37H38Z'),
    slot_secondary: a('M4 13H24L28 9H40V16H31L28 19H14L12 26H6L8 19H4Z') + b('M12 30H32L36 26H46V33H39L36 36H22L20 43H14L16 36H12Z') + k('M8 16H26M16 33H34', 1.500),
    slot_ultimate: l('M24 3L45 24 24 45 3 24Z', 2.500) + a('M24 10L28 20 38 24 28 28 24 38Z') + b('M24 10L20 20 10 24 20 28 24 38Z') + h('M24 21l3 3-3 3-3-3z'),
    // ---- modes ----
    portal: l('M24 3L39 9 45 24 39 39 24 45 9 39 3 24 9 9Z', 2.500) + s('M24 10L34 14 38 24 34 34 24 38 14 34 10 24 14 14Z', 2) + a('M20 15L33 24 20 33Z'),
    swarm: spin(a('M24 2L29 12 24 10 19 12Z'), 8) + b(poly(8, 9, Math.PI / 8)) + a('M24 18L30 24 24 30 18 24Z'),
    dungeon: a('M4 44V19L24 5V13L14 20V44Z') + b('M44 44V19L24 5V13L34 20V44Z') + a('M18 44V27L24 21 30 27V44Z') + k('M24 25V44M4 30H14M34 30H44', 1.600),
    raid: a('M24 3L30 17 45 18 33 28 37 43 24 35Z') + b('M24 3L18 17 3 18 15 28 11 43 24 35Z') + h('M24 18L30 24 24 30 18 24Z') + a('M24 21.500l2.500 2.500-2.500 2.500-2.500-2.500z'),
    rush19: a('M4 8L17 24 4 40H12L25 24 12 8Z') + b('M20 8L33 24 20 40H28L41 24 28 8Z') + a('M42 8H46V40H42Z'),
    speed: a('M4 8L22 24 4 40Z') + b('M24 8L42 24 24 40Z') + k('M8 17L16 24 8 31', 1.800),
    arrow: a('M3 20H28L21 13 26 8 43 24H3Z') + b('M3 28H28L21 35 26 40 43 24H3Z'),
    lock19: l('M14 22V14L19 8H29L34 14V22', 4) + a('M8 21H24V44H8Z') + b('M24 21H40V44H24Z') + h('M24 27l4 4-2.500 3V39H22.500V34L20 31Z'),
    clock19: l(poly(8, 18, Math.PI / 8, 24, 26), 3) + a('M22.500 14H25.500V25L33 30 31 33 22.500 27.500Z') + a('M19 2H29V6H19Z'),
    lab21: l('M24 3L45 24 24 45 3 24Z', 2.200) + b('M24 10L38 24 24 38 10 24Z') + a('M24 17L31 24 24 31 17 24Z') + l('M24 3V13M24 35V45M3 24H13M35 24H45', 2.200),
    heat19: a('M24 3L30 14 27 23 33 20 39 32 33 43H24Z') + b('M24 3L16 18 18 25 12 22 9 32 15 43H24Z') + h('M24 27L30 35 24 42 18 35Z'),
    // ---- talismans ----
    charm_wartag: a('M24 3H34L39 8V35L24 45Z') + b('M24 3H14L9 8V35L24 45Z') + h('M24 7l3.500 3.500L24 14l-3.500-3.500z') + k('M15 20L24 27 33 20M15 28L24 35 33 28', 2.600),
    charm_capacitor: a('M8 10H24V38H8L4 34V14Z') + b('M24 10H36L40 14V34L36 38H24Z') + a('M41.500 19H45V29H41.500Z') + k('M15 24H29M22 17V31', 3.400),
    charm_siphon: l('M24 5L44 41H4Z', 2.800) + a('M24 15L31 26H27V36H24Z') + b('M24 15L17 26H21V36H24Z'),
    charm_glacial: spin(l('M24 24V4', 2.800), 6) + spin(b('M24 6L28 13 24 17 20 13Z'), 6) + a(poly(6, 8.500, Math.PI / 6)) + h('M24 20l4 4-4 4-4-4z'),
    charm_trauma: a('M14 4H34L44 14V34L34 44H24V4Z') + b('M14 4H24V44H14L4 34V14Z') + h('M20 12H28V20H36V28H28V36H20V28H12V20H20Z'),
    charm_salvager: a(saw(10, 17, 21)) + h(poly(10, 13)) + l(poly(10, 12.500), 1.500) + a('M20 15H30V19H24V22.500H28.500V26.500H24V33H20Z'),
    // ---- navigation and currencies ----
    nav_deploy: a('M24 3L34 13V25L24 20Z') + b('M24 3L14 13V25L24 20Z') + a('M24 24L38 31V36L24 30Z') + b('M24 24L10 31V36L24 30Z') + a('M24 34L42 43V46L24 39Z') + b('M24 34L6 43V46L24 39Z'),
    nav_armory: a('M7 5L13 5 40 34 35 39 7 10Z') + b('M41 5L35 5 8 34 13 39 41 10Z') + a('M31 40L41 30 44 33 34 43ZM40 39L45 44 43 46 38 41Z') + b('M17 40L7 30 4 33 14 43ZM8 39L3 44 5 46 10 41Z'),
    nav_crates: a('M24 4L44 13 24 22 4 13Z') + b('M4 16L22.500 24.500V45L4 36Z') + a('M44 16L25.500 24.500V45L44 36Z') + k('M13 8.500L33 17.500M36 20V40', 2),
    nav_skills: a('M24 3L30 9 24 15 18 9Z') + a('M9 21L15 27 9 33 3 27Z') + b('M39 21L45 27 39 33 33 27Z') + a('M24 33L30 39 24 45 18 39Z') + l('M21 12L12 24M27 12L36 24M12 30L21 36M36 30L27 36', 2.200),
    nav_codex: a('M24 9L42 5V38L24 43Z') + b('M24 9L6 5V38L24 43Z') + k('M29 15L37 13M29 22L37 20M29 29L37 27M11 13L19 15M11 20L19 22M11 27L19 29', 2),
    nav_record: a('M24 3L38 8V22L24 32Z') + b('M24 3L10 8V22L24 32Z') + a('M20 32H28L31 45 24 41 17 45Z') + h('M24 10L26.500 15.500 32 16.500 28 20.500 29 26 24 23.500 19 26 20 20.500 16 16.500 21.500 15.500Z'),
    nav_settings: a(saw(8, 15.500, 21)) + h(poly(8, 9, Math.PI / 8)) + l(poly(8, 8, Math.PI / 8), 2),
    cur_scrap: a('M24 4L41 13V24H24Z') + b('M24 4L7 13V35L24 44V24Z') + a('M27 27H41V35L27 42.500Z') + k('M24 24L8 14M24 24V44', 2),
    cur_keys: a('M14 5L24 12V22L14 29 4 22V12Z') + h('M14 12l5 5-5 5-5-5z') + b('M20 24L25 19 45 39 40 44Z') + a('M38 33L43 28 46 31 41 36Z'),
    cur_designs: b('M7 4H33L41 12V44H7Z') + a('M33 4L41 12H33Z') + l('M14 20H34M14 27H34M14 34H26', 2.500),
    cur_divine: a('M24 3L37 24 24 45Z') + b('M24 3L11 24 24 45Z') + k('M11 24H37', 1.800),
    cur_void: b('M24 4L42 24 24 44 6 24Z') + a('M24 13L34 24 24 35 14 24Z') + h('M24 20l4 4-4 4-4-4z'),
    cur_solaris: spin(b('M24 2L28 11H20Z'), 8) + a(poly(8, 12, Math.PI / 8)) + h('M24 17L31 24 24 31 17 24Z') + a('M24 20.500l3.500 3.500-3.500 3.500-3.500-3.500z')
  };
  for (const n in X) I.add(n, X[n], '0 0 48 48');

  // ---------------- classes ----------------
  const OP = {
    baseline: l('M24 3L43 14V34L24 45 5 34V14Z', 2.200) + a('M24 12L35 23V31L24 22Z') + b('M24 12L13 23V31L24 22Z') + a('M24 27L32 34V38L24 32Z') + b('M24 27L16 34V38L24 32Z'),
    deadeye: l(poly(8, 16.500, Math.PI / 8), 3) + spin(a('M22 1H26V14L24 17 22 14Z'), 4) + a('M24 19l5 5-5 5-5-5z') + h('M24 22l2 2-2 2-2-2z'),
    vulcan: a('M4 14H32L38 18V22H4Z') + b('M4 24H38V28L32 32H4Z') + a('M40 14H45V32H40Z') + k('M8 18H33M8 28H33', 1.800) + a('M10 34H20L17 45H7Z') + s('M26 8H36M30 38H38', 2.500),
    bulwark: b(SHIELD) + a(SHR) + h('M24 11L34 15V23C34 29 30 34 24 37 18 34 14 29 14 23V15Z') + a('M24 16L29 24 24 32Z') + b('M24 16L19 24 24 32Z'),
    spectre: a('M24 2L45 26 24 45V30L33 25Z') + b('M24 2L3 26 24 45V30L15 25Z') + a('M24 18l4 5-4 5-4-5z'),
    sapper: a('M17 14H31L36 19V35L31 41H24V14Z') + b('M17 14H24V41H17L12 35V19Z') + a('M22 3H26V11H22ZM16 5H32V8H16Z') + h('M24 21L30 27.500 24 34 18 27.500Z') + a('M24 24.500l3 3-3 3-3-3z') + l('M3 27H9M39 27H45M6 14L10 18M42 14L38 18', 2.500)
  };
  const wrap = g => '<svg class="ic" viewBox="0 0 48 48" aria-hidden="true">' + g + '</svg>';
  UI.opIcon = id => wrap(OP[id] || OP.deadeye);
  // ---------------- stat and tree glyphs ----------------
  const GL = {
    dmg: a('M4 20H26V12L44 24H4Z') + b('M4 28H26V36L44 24H4Z'), hull: b(SHIELD) + a(SHR) + k('M24 14V34M14 24H34', 4), armor: a('M6 6H24V44L12 36 6 26Z') + b('M42 6H24V44L36 36 42 26Z') + k('M6 17H42M9 28H39', 2.200),
    crit: a('M24 2L29 19 46 24 29 29 24 46Z') + b('M24 2L19 19 2 24 19 29 24 46Z') + h('M24 20l4 4-4 4-4-4z'), dash: a('M24 8L44 24 24 40V30L32 24 24 18Z') + b('M3 14H20V19H3ZM3 29H20V34H3Z') + a('M3 21.500H26V26.500H3Z'), magnet: X.magnet,
    reroll: l('M39 17L33 9H17L8 18M9 31L15 39H31L40 30', 3.200) + a('M42 7V20H29ZM6 41V28H19Z'), scrap: X.cur_scrap, luck: X.cur_void, start: a('M9 3H14V45H9Z') + a('M16 6H41L35 15H16Z') + b('M16 15H35L41 24H16Z'),
    amp: a('M24 4L43 14 24 24 5 14Z') + b('M5 20L24 30 43 20V25L24 35 5 25Z') + b('M5 30L24 40 43 30V35L24 45 5 35Z'), relic: X.slot_core, core: X.containment,
    hostile: a('M24 4L45 42H24Z') + b('M24 4L3 42H24Z') + h('M22 17H26V30H22ZM24 32l3 3-3 3-3-3z'), boss: a('M24 6L33 21 44 12 39 38H24Z') + b('M24 6L15 21 4 12 9 38H24Z') + a('M9 40H39V44H9Z') + h('M24 24l4 5-4 5-4-5z'), status: X.clock19
  };
  const baseGlyph = UI.glyph; UI.glyph = n => GL[n] ? wrap(GL[n]) : baseGlyph(n);

  // =====================================================================================================
  // Item plate: a stepped, double-railed tile in the rarity colour. Rarity marks sit on the lower rail, the Grade on a tab at the top.
  // =====================================================================================================
  const RCOL = { common: '#8e96a0', rare: '#3b82f6', epic: '#a855f7', legendary: '#eab308', mythic: '#ef4444' }; let uid = 0;
  const OUT = 'M10 2H54V6H58V10H62V54H58V58H54V62H10V58H6V54H2V10H6V6H10Z', IN = 'M12 8H52L56 12V52L52 56H12L8 52V12Z';
  I.plate = (key, it) => {
    it = it || {}; const g0 = I.has(key) ? key : 'slot_core', raw = I.raw(g0), vb = (I.VB[g0] || '0 0 24 24').split(' ').map(Number), ri = Math.max(0, (LL.RARITIES || []).indexOf(it.rarity)), g = LL.Grade ? LL.Grade.of(it) : null, ss = g === 'ss' || g === 'sss';
    const rim = g === 'sss' ? '#e8183a' : g === 'ss' ? '#fff1b8' : RCOL[it.rarity] || RCOL.common, glyph = ri === 0 && !g ? '#cfc9bc' : rim, id = 'pl' + (++uid);
    const sc = 37 / Math.max(vb[2], vb[3]), tf = 'translate(' + (32 - (vb[0] + vb[2] / 2) * sc).toFixed(2) + ' ' + (32 - (vb[1] + vb[3] / 2) * sc).toFixed(2) + ') scale(' + sc.toFixed(3) + ')', edge = ss ? 'url(#' + id + 's)' : rim;
    const grad = g === 'sss' ? ['#ff3355', '#b0123a', '#8a1c2e'] : ['#fff1b8', '#ffb3a0', '#ff4d6d'];
    let o = '<svg class="ic plated" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="' + id + 'g" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="' + rim + '" stop-opacity="' + (0.14 + ri * 0.05 + (g ? 0.08 : 0)).toFixed(2) + '"/><stop offset="1" stop-color="' + rim + '" stop-opacity="0"/></radialGradient>' +
      (ss ? '<linearGradient id="' + id + 's" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + grad[0] + '"/><stop offset=".5" stop-color="' + grad[1] + '"/><stop offset="1" stop-color="' + grad[2] + '"/></linearGradient>' : '') + '</defs>' +
      '<path d="' + OUT + '" fill="#0c0b0a" stroke="' + edge + '" stroke-width="' + (ri >= 3 || g ? 2.4 : 1.8) + '" stroke-opacity="' + (ri === 0 && !g ? 0.7 : 1) + '"/><path d="' + IN + '" fill="url(#' + id + 'g)" stroke="' + rim + '" stroke-opacity=".38" stroke-width="1"/>' +
      '<g transform="' + tf + '" style="color:' + glyph + '">' + raw + '</g>';
    const n = ri + 1, x0 = 32 - (n - 1) * 3.6; for (let i = 0; i < n; i++) o += '<path d="M' + (x0 + i * 7.2).toFixed(1) + ' 54.6l3 3-3 3-3-3z" fill="' + rim + '" stroke="#0c0b0a" stroke-width="1.2"/>'; // rarity marks, 1 to 5
    if (it.set && LL.SETS && LL.SETS[it.set]) o += '<path d="M9 3L15 9 9 15 3 9Z" fill="' + LL.SETS[it.set].color + '" stroke="#0c0b0a" stroke-width="1.6"/>';
    const cr = g === 'sss' ? ['SSS', edge, '#fff1f1'] : g === 'ss' ? ['SS', edge, '#120606'] : g === 's' ? ['S', '#d9a227', '#141006'] : it.unique ? ['M', '#ef4444', '#fff'] : null;
    if (cr) o += '<g class="icrest"><path d="M37 0H64V16L60 19H41L37 16Z" fill="#0c0b0a"/><path d="M39 1.800H62.200V15L59.300 17.300H41.900L39 15Z" fill="' + cr[1] + '"/><text x="50.600" y="14.600" text-anchor="middle" font-family="Big Shoulders,Bahnschrift,sans-serif" font-weight="800" font-size="' + (cr[0].length > 2 ? 12.5 : 14.5) + '" fill="' + cr[2] + '">' + cr[0] + '</text></g>';
    return o + '</svg>';
  };

  // ---------------- navigation and currencies in the page chrome ----------------
  const NAV = { deploy: 'nav_deploy', armory: 'nav_armory', crates: 'nav_crates', skills: 'nav_skills', codex: 'nav_codex', record: 'nav_record' }, CUR = [null, null, 'cur_scrap', 'cur_keys', 'cur_designs', 'cur_divine', 'cur_void', 'cur_solaris'];
  const baseChrome = UI.chrome;
  UI.chrome = on => {
    baseChrome(on); if (!on) return; const d = document.getElementById('dock'), t = document.getElementById('topbar'); if (!d || !d.querySelectorAll || !t || !t.querySelectorAll) return;
    for (const el of d.querySelectorAll('.dk')) if (NAV[el.dataset.act]) el.insertAdjacentHTML('afterbegin', I.svg(NAV[el.dataset.act]));
    t.querySelectorAll('.tb-item').forEach((el, i) => { if (!CUR[i]) return; const v = el.querySelector('b'); el.classList.add('cur25'); if (v) el.style.color = v.style.color || ''; el.insertAdjacentHTML('afterbegin', I.svg(CUR[i])); });
    const g = t.querySelector('.tb-gear'); if (g) g.innerHTML = I.svg('nav_settings');
  };
})(window.LL);
