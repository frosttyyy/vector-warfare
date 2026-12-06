// LAST LIGHT v0.3.3 — procedural vector icon set (inline SVG, currentColor). Replaces 3-letter text codes in HUD, Armory, Draft and Crates.
(function (LL) {
  const F = d => '<path d="' + d + '" fill="currentColor"/>';
  const S = (d, w = 1.8) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const C = (x, y, r, fill) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" ' + (fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8"') + '/>';
  const teeth = (n, r0, r1) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? r0 : r1; d += (i ? 'L' : 'M') + (12 + Math.cos(a) * r).toFixed(1) + ' ' + (12 + Math.sin(a) * r).toFixed(1); } return d + 'Z'; };

  const I = {
    // ---- weapons ----
    pulse: F('M2 10.5h12.5l1.8-1.8H22v3.1h-4.2l-1.9 1.9H9.4l-1.1 5H5.2l1.1-5H2z') + C(20.5, 6, 1.2, 1),
    scatter: F('M2 11h9.5v3.4H2z') + F('M11.5 10h3.6v5.4h-3.6z') + S('M17 12.6l4.6-3.6M17 12.7h5M17 12.8l4.6 3.6'),
    tri: F('M3 5h11l4 2-4 2H3z') + F('M3 10.5h13l4 2-4 2H3z') + F('M3 16h11l4 2-4 2H3z'),
    orbit: C(12, 12, 3.2, 1) + S('M12 3.5a8.5 8.5 0 1 1-0.1 0', 1.4) + C(12, 3.5, 2, 1) + C(19.4, 16.2, 1.6, 1),
    singularity: C(12, 12, 2.4, 1) + S('M12 12m-4.6 0a4.6 4.6 0 1 0 9.2 0M7.4 12a6.6 6.6 0 0 1 13.2 0M3.4 12a8.6 8.6 0 0 0 17.2 0', 1.6),
    arcwelder: F('M13.5 1.5L4.8 13.4h5.9l-2 9.1 9.5-12.6h-6.1z'),
    razor: F(teeth(8, 7.2, 10.4)) + '<circle cx="12" cy="12" r="2.6" fill="#0c0d0d"/>',
    cryo: S('M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5M4.2 10.6l3.2-.9-.8-3.3M19.8 13.4l-3.2.9.8 3.3'),
    magspike: F('M2.5 21.5L13 11l1.6-5.8L21.5 2.5l-2.7 6.9L13 11z') + S('M5.5 13.5l5 5', 1.6),
    ionbeacon: F('M10.4 1.5h3.2l.9 15.5h-5z') + S('M4.5 20.5h15M6.5 17.5c1.6-1.6 9.4-1.6 11 0M4 9.5l3 1.5M20 9.5l-3 1.5'),
    seeker: F('M20.8 3.2c-4.8.3-8.6 2.4-11.2 6.4l4.8 4.8c4-2.6 6.1-6.4 6.4-11.2z') + F('M8.6 10.6l-4.4.5-1.7 3.4 4.2-.2zM13.4 15.4l-.5 4.4-3.4 1.7.2-4.2z') + S('M7.2 16.8l-3.8 3.8', 2.2),
    repulsor: C(12, 12, 2.2, 1) + S('M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.6 4.6a10.5 10.5 0 0 0 0 14.8M19.4 4.6a10.5 10.5 0 0 1 0 14.8'),
    // ---- support modules ----
    coil: S('M3 12h2.5M18.5 12H21M5.5 12c0-4 3-4 3 0s3 4 3 0 3-4 3 0 3 4 3 0', 1.8),
    thermite: F('M12 2c1 4 6 6.5 6 12a6 6 0 0 1-12 0c0-3 1.6-4.8 3-6 0 2 1 3.4 2.4 3.4C12.4 9 10.6 6.3 12 2z'),
    optics: C(12, 12, 7) + S('M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5') + C(12, 12, 1.5, 1),
    magnet: S('M6 3.5v8a6 6 0 0 0 12 0v-8', 3) + F('M4.3 2.5h3.4v3H4.3zM16.3 2.5h3.4v3h-3.4z'),
    mesh: S('M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2zM12 7.5l4 2.3v4.6l-4 2.3-4-2.3V9.8z', 1.6),
    servo: F(teeth(8, 7.6, 10)) + '<circle cx="12" cy="12" r="3.4" fill="#0c0d0d"/>',
    containment: S('M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2z', 1.6) + C(12, 12, 4.2) + C(12, 12, 1.6, 1),
    capacitor: S('M2.5 12h7M14.5 12h7M9.5 5.5v13M14.5 5.5v13', 2.2) + S('M17.5 3.5v4M15.5 5.5h4', 1.4),
    gyro: C(12, 12, 8.5) + S('M12 3.5c-3 2.4-3 14.6 0 17M3.5 12c2.4-3 14.6-3 17 0', 1.4) + C(12, 12, 1.8, 1),
    tank: S('M7.5 6.5a4.5 2 0 0 1 9 0v12a4.5 2 0 0 1-9 0z', 1.8) + S('M12 2.5v2M10 2.5h4') + C(12, 12.5, 2.4) + S('M12 12.5l1.3-1.3', 1.3),
    sensor: C(12, 12, 9) + S('M12 12L18.4 5.6M12 12a4.5 4.5 0 0 1 4.5-4.5', 1.6) + C(15.5, 15.5, 1.3, 1) + C(8, 9, 1, 1),
    // ---- gear slots ----
    slot_weapon: F('M2 10h12l2-2h6v3h-4l-2 2H9.5l-1 5H5.5l1-5H2z') + S('M2.5 20.5h19', 1.2),
    slot_core: S('M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2z', 1.6) + F('M12 7.2l1.5 3.3 3.6.4-2.7 2.4.8 3.5L12 15l-3.2 1.8.8-3.5-2.7-2.4 3.6-.4z'),
    slot_plating: F('M12 2l8.5 3.2v6.4c0 5-3.6 8.6-8.5 10.4C7.1 20.2 3.5 16.6 3.5 11.6V5.2z') + '<path d="M7.5 9.5l4.5 2.5 4.5-2.5M7.5 13.5l4.5 2.5 4.5-2.5" fill="none" stroke="#0c0d0d" stroke-width="1.6" stroke-linejoin="round"/>',
    slot_thruster: F('M8 2.5h8v4l2 7H6l2-7z') + F('M9 15h6l-1.4 3h-3.2z') + S('M10.2 19.5L9.5 22M12 19.5V22.5M13.8 19.5l.7 2.5', 1.4),
    slot_gauntlets: F('M6.5 10V5.2a1.6 1.6 0 0 1 3.2 0V9h.6V3.7a1.6 1.6 0 0 1 3.2 0V9h.6V4.7a1.6 1.6 0 0 1 3.2 0V9.5h.2a1.6 1.6 0 0 1 1.6 1.6v3.4c0 3.4-2.3 6-5.6 6h-1.6c-2.6 0-4.6-1.6-5.4-3.9L4.4 12a1.5 1.5 0 0 1 2.1-2z') + F('M8 21h8v1.8H8z'),
    slot_optics: S('M2 12c2.8-4.6 6.2-6.8 10-6.8s7.2 2.2 10 6.8c-2.8 4.6-6.2 6.8-10 6.8S4.8 16.6 2 12z', 1.6) + C(12, 12, 3.6) + C(12, 12, 1.4, 1),
    // ---- misc HUD ----
    speed: F('M3 5l8 7-8 7zM12 5l8 7-8 7z'),
    raid: F('M12 2l3 6.5 7 .8-5.3 4.7 1.6 7L12 17.3 5.7 21l1.6-7L2 9.3l7-.8z'),
    dungeon: F('M3 21V9.5L12 3l9 6.5V21h-6v-6.5a3 3 0 0 0-6 0V21z') + '<path d="M10.2 17h3.6v1.6h-3.6z" fill="#0c0d0d"/>',
    swarm: F('M12 3l2.2 3.8h-4.4zM12 21l-2.2-3.8h4.4zM3 12l3.8-2.2v4.4zM21 12l-3.8 2.2V9.8z') + F('M5.6 5.6l3.9 1.3-2.6 2.6zM18.4 18.4l-3.9-1.3 2.6-2.6zM18.4 5.6l-1.3 3.9-2.6-2.6zM5.6 18.4l1.3-3.9 2.6 2.6z') + C(12, 12, 2.6, 1),
    // ---- v1.0 Aegis Bastion set (shield / hex motif) ----
    set_aegis_core: S('M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2z', 1.6) + F('M12 7l4.5 1.7v3.6c0 2.6-2 4.4-4.5 5.4-2.5-1-4.5-2.8-4.5-5.4V8.7z'),
    set_aegis_plating: F('M5 3h14v8.5c0 5-3.2 8.2-7 9.8-3.8-1.6-7-4.8-7-9.8z') + '<path d="M12 4.5v15M7 8h10" stroke="#0c0d0d" stroke-width="1.6"/>',
    set_aegis_thruster: F('M6 3h5v6l1 3H5l1-3zM13 3h5v6l1 3h-7l1-3z') + S('M5 15c2 4 12 4 14 0', 2) + S('M9 18.5v2.5M15 18.5v2.5', 1.4),
    set_aegis_gauntlets: F('M5 7h10v4h3a2 2 0 0 1 2 2v3c0 3.3-2.7 5-6 5H9c-2.4 0-4-1.6-4-4z') + F('M5 3h10v3H5z') + '<path d="M8 12.5l3 1.6 3-1.6" fill="none" stroke="#0c0d0d" stroke-width="1.5"/>',
    set_aegis_optics: F('M2 9h20v5c0 1.7-1.3 3-3 3H5c-1.7 0-3-1.3-3-3z') + F('M10 3.5h4L13 9h-2z') + '<path d="M5 12h5M14 12h5" stroke="#0c0d0d" stroke-width="2" stroke-linecap="round"/>',
    // ---- Void-Strider set (angular / void motif) ----
    set_void_core: S('M12 2l9 10-9 10-9-10z', 1.6) + C(12, 12, 3.6) + C(12, 12, 1.2, 1),
    set_void_plating: F('M12 2l8 5-2 12-6 3-6-3-2-12z') + '<path d="M12 6l3.5 2.2-1 6.3L12 16l-2.5-1.5-1-6.3z" fill="#0c0d0d"/>',
    set_void_thruster: F('M12 2l3 7 7 3-7 1.5L12 22l-3-8.5L2 12l7-3z'),
    set_void_gauntlets: F('M4 21l3-9 2-9 2 9-1 4zM10 21l2-10 2-9 1.5 9-2 10zM15.5 21l2.5-8 2.5-8 .5 9-3 7z'),
    set_void_optics: F('M1.5 12L12 5l10.5 7L12 19z') + '<path d="M7 12h10" stroke="#0c0d0d" stroke-width="2.4" stroke-linecap="round"/>',
    // ---- Thermobaric Siege set (rounded tanks / flame motif) ----
    set_thermo_core: C(12, 12, 9.5) + F('M12 5c.8 3 4.5 4.7 4.5 8.6a4.5 4.5 0 0 1-9 0c0-2.2 1.2-3.5 2.2-4.4 0 1.4.8 2.5 1.8 2.5C11.5 9.6 10.9 7.4 12 5z'),
    set_thermo_plating: F('M4 5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z') + '<path d="M4 8h16M4 12h16M4 16h16" stroke="#0c0d0d" stroke-width="1.5"/>',
    set_thermo_thruster: F('M7 2h10v5a5 5 0 0 1-10 0z') + F('M9 13c1 2 1.2 4-1 7 3 .2 4-1.6 4-1.6s1 1.8 4 1.6c-2.2-3-2-5-1-7z'),
    set_thermo_gauntlets: C(12, 12, 6, 1) + S('M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M19.4 4.6l-2.1 2.1M6.7 17.3l-2.1 2.1', 2),
    set_thermo_optics: C(12, 13, 8) + C(12, 13, 4.5) + S('M12 2.5v4M7 2.5l1.5 3.5M17 2.5l-1.5 3.5', 1.6) + F('M12 10.5c.6 1.6 2 2.2 2 3.7a2 2 0 0 1-4 0c0-1.4 1.4-2.1 2-3.7z'),
    // ---- Arc-Conduit set (coil / lightning motif) ----
    set_arc_core: C(12, 12, 9.5) + F('M13.5 4.5L7.5 13h4l-1.5 6.5 6.5-9h-4.2z'),
    set_arc_plating: F('M4 3h16v12c0 3.5-3.6 6-8 7-4.4-1-8-3.5-8-7z') + '<path d="M7 8l3 3-2 2 4 4M17 8l-3 3 2 2" fill="none" stroke="#0c0d0d" stroke-width="1.7" stroke-linejoin="round"/>',
    set_arc_thruster: S('M6 4c0 2 3 2 3 4s-3 2-3 4 3 2 3 4M15 4c0 2 3 2 3 4s-3 2-3 4 3 2 3 4', 2) + F('M8 19h8l-1.5 3h-5z'),
    set_arc_gauntlets: F('M5 10h11v3h2.5a2 2 0 0 1 2 2v1c0 3-2.5 5-5.5 5H9c-2.2 0-4-1.8-4-4z') + F('M6.5 2.5L9 6l-1.6.4L10 9.5 5 6l1.8-.3zM12.5 2l2 3.5-1.4.3 2.4 3.2-4.6-3.2 1.6-.4z'),
    set_arc_optics: C(12, 12, 5.5) + C(12, 12, 2, 1) + C(12, 2.8, 1.5, 1) + C(12, 21.2, 1.5, 1) + C(2.8, 12, 1.5, 1) + C(21.2, 12, 1.5, 1) + S('M12 4.5v2M12 17.5v2M4.5 12h2M17.5 12h2', 1.4),
    // ---- Talismans / Charms (geometric tags) ----
    charm_wartag: F('M7 2h10a2 2 0 0 1 2 2v13l-7 5-7-5V4a2 2 0 0 1 2-2z') + '<circle cx="12" cy="5.5" r="1.4" fill="#0c0d0d"/><path d="M8 11l4 3 4-3M8 15l4 3 4-3" fill="none" stroke="#0c0d0d" stroke-width="1.6"/>',
    charm_capacitor: F('M6 5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z') + '<path d="M9 12h6M12 9v6" stroke="#0c0d0d" stroke-width="2"/>' + F('M21 10h1.5v4H21z'),
    charm_siphon: S('M12 2.5L21.5 20h-19z', 1.8) + F('M12 9l2.5 4h-1.5v4h-2v-4H9.5z'),
    charm_glacial: S('M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9', 1.8) + F('M12 8.5l3 1.75v3.5L12 15.5l-3-1.75v-3.5z'),
    charm_trauma: C(12, 12, 9.5, 1) + '<path d="M10 6.5h4v3.5h3.5v4H14v3.5h-4V14H6.5v-4H10z" fill="#0c0d0d"/>',
    charm_salvager: F(teeth(10, 8.3, 10.2)) + '<circle cx="12" cy="12" r="6.2" fill="#0c0d0d"/>' + F('M10.4 8h3.2v1.4h-1.8v1.6h1.6v1.4h-1.6v3.6h-1.4z'),
    // ---- S-Grade weapons ----
    voidcore: C(12, 12, 3.6, 1) + S('M3 12c0-2.2 4-4 9-4s9 1.8 9 4-4 4-9 4-9-1.8-9-4z', 1.4) + S('M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19z', 1.2),
    glaive: F('M3 13c3-7 11-10 18-8-6 1-11 4-13 9-1.2.3-3.4.3-5-1z') + F('M21 11c-3 7-11 10-18 8 6-1 11-4 13-9 1.2-.3 3.4-.3 5 1z'),
    chrono: F('M2 11h11l2-3h3l-2 3h6v2h-6l2 3h-3l-2-3H2z') + S('M6 4h6l-3 4zM6 20h6l-3-4z', 1.4),
    mortar: F('M5 21h14v-2.5H5zM8 18.5l2.5-9 4 1.2-1.6 7.8z') + F('M10.6 9.2l1.4-4.8 4.6 1.4-1.6 4.6z') + S('M16.5 4.5c2-1.8 4-1.8 5.5-1', 1.4),
    // ---- v1.1 SS-Grade weapons + UI glyphs ----
    sovereign: F('M4 20L13.5 6.5l2.2 2.2L5.5 21.5z') + F('M20 20L10.5 6.5 8.3 8.7l10.2 12.8z') + C(12, 4.2, 2, 1),
    cataclysm: C(12, 12, 5.2, 1) + S('M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1', 1.6) + '<path d="M11.2 9l-1.6 3.4h2.2l-1 3 3-4h-2.2l1.2-2.4z" fill="#0c0d0d"/>',
    arrow: F('M3 10.6h12.2L11.4 6.8l2-2L20.2 12l-6.8 7.2-2-2 3.8-3.8H3z'),
    portal: S('M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM12 6.5a5.5 5.5 0 1 1 0 11') + F('M10 9l5 3-5 3z')
  };
  const Icons = LL.Icons = {
    VB: {}, keys: () => Object.keys(I), raw: k => I[k],
    add: (k, svg, vb) => { I[k] = svg; if (vb) Icons.VB[k] = vb; }, // v1.4: later files register glyphs (Tech-Parts, Foundry tree)
    // v0.3.4: per-icon viewBox centred on its measured bounds (Icons.VB, generated offline) so every glyph sits dead-centre
    svg: (key, cls) => { const k = I[key] ? key : 'slot_core'; return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="' + (Icons.VB[k] || '0 0 24 24') + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + I[k] + '</svg>'; },
    weapon: (id, evo) => Icons.svg(LL.WEAPONS[id] ? id : (LL.EVOLVED[id] ? LL.EVOLVED[id].base : 'pulse'), evo ? 'evo' : ''),
    passive: id => Icons.svg(id),
    slot: slot => Icons.svg('slot_' + slot),
    itemKey: it => {
      if (it.slot === 'weapon') { const id = LL.WEAPONS[it.weapon] ? it.weapon : 'pulse'; return I[id] ? id : 'slot_weapon'; }
      if (it.slot === 'charm') return I['charm_' + it.charm] ? 'charm_' + it.charm : 'charm_wartag';
      const sk = it.set && LL.SETS[it.set] ? 'set_' + LL.SETS[it.set].icon + '_' + it.slot : null;
      return sk && I[sk] ? sk : 'slot_' + it.slot;
    },
    flat: it => Icons.svg(Icons.itemKey(it)),
    item: it => Icons.plate(Icons.itemKey(it), it),
    has: key => !!I[key]
  };
  // ---- v1.1 layered item plates: beveled octagon backing, rarity rim + pips, recessed well with panel detail,
  // glyph with a dilated dark contour and a top-half specular pass, set diamond and S / SS / MYTHIC corner crest ----
  const RCOL = { common: '#8e96a0', rare: '#3b82f6', epic: '#a855f7', legendary: '#eab308', mythic: '#ef4444' };
  const OCT = 'M14 3H50L61 14V50L50 61H14L3 50V14Z', WELL = 'M17 9H47L55 17V47L47 55H17L9 47V17Z';
  let uid = 0;
  Icons.plate = (key, it) => {
    it = it || {};
    const k = I[key] ? key : 'slot_core', vb = (Icons.VB[k] || '0 0 24 24').split(' ').map(Number);
    const ri = Math.max(0, (LL.RARITIES || []).indexOf(it.rarity)), g = LL.Grade ? LL.Grade.of(it) : null;
    const ss = g === 'ss' || g === 'sss', rim = g === 'sss' ? '#e8183a' : g === 'ss' ? '#fff1b8' : RCOL[it.rarity] || RCOL.common, glyph = ri === 0 && !g ? '#c9c6bb' : rim;
    const sc = 38 / Math.max(vb[2], vb[3]), tx = 32 - (vb[0] + vb[2] / 2) * sc, ty = 32 - (vb[1] + vb[3] / 2) * sc, id = 'ip' + (++uid);
    const tf = 'translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + sc.toFixed(3) + ')';
    let o = '<svg class="ic plated" viewBox="0 0 64 64" aria-hidden="true"><defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3233"/><stop offset="1" stop-color="#0e1011"/></linearGradient>' +
      '<radialGradient id="' + id + 'r"><stop offset="0" stop-color="' + rim + '" stop-opacity="' + (0.1 + ri * 0.07 + (g ? 0.12 : 0)).toFixed(2) + '"/><stop offset="1" stop-color="' + rim + '" stop-opacity="0"/></radialGradient>' +
      '<filter id="' + id + 'o" x="-20%" y="-20%" width="140%" height="140%"><feMorphology operator="dilate" radius="' + (1.15 / sc * 1.6).toFixed(2) + '"/></filter>' +
      '<clipPath id="' + id + 'c"><rect x="0" y="0" width="64" height="30"/></clipPath>' +
      (g === 'sss' ? '<linearGradient id="' + id + 's" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff3355"/><stop offset=".5" stop-color="#b0123a"/><stop offset="1" stop-color="#8a2a78"/></linearGradient>' : ss ? '<linearGradient id="' + id + 's" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff1b8"/><stop offset=".55" stop-color="#ff4d6d"/><stop offset="1" stop-color="#fff1b8"/></linearGradient>' : '') +
      '</defs>' +
      '<path d="' + OCT + '" fill="#050606" transform="translate(1.2 1.6)"/>' +
      '<path d="' + OCT + '" fill="url(#' + id + 'b)" stroke="' + (ss ? 'url(#' + id + 's)' : rim) + '" stroke-width="' + (ri >= 3 || g ? 2.6 : 2) + '" stroke-opacity="' + (ri === 0 && !g ? 0.55 : 0.95) + '"/>' +
      '<path d="M5 14L14 5H50L59 14" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="1.4"/>' +
      '<path d="M59 50L50 59H14L5 50" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.4"/>' +
      '<path d="' + WELL + '" fill="#0a0c0d" stroke="#000" stroke-width="1.2"/>' +
      '<path d="M17 9H47L55 17" fill="none" stroke="#000" stroke-opacity=".7" stroke-width="1.6"/>' +
      '<path d="M32 9.5v3.5M32 51v3.5M9.5 32H13M51 32h3.5" stroke="' + rim + '" stroke-opacity=".35" stroke-width="1.2"/>' +
      '<path d="M12.5 20.5L20.5 12.5M43.5 51.5L51.5 43.5" stroke="#ffffff" stroke-opacity=".05" stroke-width="3"/>' +
      [[8.5, 8.5], [55.5, 8.5], [8.5, 55.5], [55.5, 55.5]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="1.5" fill="#3d4344" stroke="#000" stroke-width=".6"/>').join('') +
      '<circle cx="32" cy="32" r="21" fill="url(#' + id + 'r)"/>' +
      '<g transform="' + tf + '" filter="url(#' + id + 'o)" style="color:#040505">' + I[k] + '</g>' +
      '<g transform="' + tf + '" style="color:' + glyph + '">' + I[k] + '</g>' +
      '<g clip-path="url(#' + id + 'c)" opacity=".28"><g transform="' + tf + '" style="color:#fff">' + I[k] + '</g></g>';
    // rarity pips along the lower bevel (1..5)
    const n = ri + 1, w = 4.2, gap = 2, x0 = 32 - (n * w + (n - 1) * gap) / 2;
    for (let i = 0; i < n; i++) o += '<rect x="' + (x0 + i * (w + gap)).toFixed(1) + '" y="57.6" width="' + w + '" height="2.2" fill="' + rim + '" transform="skewX(-20)" transform-origin="' + (x0 + i * (w + gap) + w / 2).toFixed(1) + ' 58.7"/>';
    // set diamond (top-left)
    if (it.set && LL.SETS && LL.SETS[it.set]) o += '<path d="M9 2.5L14.5 8 9 13.5 3.5 8Z" fill="' + LL.SETS[it.set].color + '" stroke="#050606" stroke-width="1.2"/>';
    // grade / unique crest (top-right)
    const cr = g === 'sss' ? ['SSS', 'url(#' + id + 's)', '#fff1f1'] : g === 'ss' ? ['SS', 'url(#' + id + 's)', '#120606'] : g === 's' ? ['S', '#d9a227', '#141006'] : it.unique ? ['M', '#ef4444', '#fff'] : null;
    if (cr) o += '<g class="icrest"><path d="M37 0.8H63.2V15L59 19.2H41L37 15Z" fill="#050606"/><path d="M38.6 2.2H61.8V14.2L58.4 17.6H41.8L38.6 14.4Z" fill="' + cr[1] + '"/>' +
      '<text x="50.2" y="14" text-anchor="middle" font-family="Bahnschrift,DIN Alternate,Segoe UI,sans-serif" font-weight="900" font-size="' + (cr[0].length > 2 ? 8.6 : cr[0].length > 1 ? 11 : 12.5) + '" fill="' + cr[2] + '">' + cr[0] + '</text></g>';
    return o + '</svg>';
  };
  Icons.VB = {"pulse":"1.4 1.15 21.2 21.2","scatter":"1.37 1.64 22.12 22.12","tri":"2.49 3.49 18.02 18.02","orbit":"1.51 0.91 20.88 20.88","singularity":"2.04 3.05 19.9 19.9","arcwelder":"0.37 0.87 22.26 22.26","razor":"0.98 0.98 22.05 22.05","cryo":"0.46 0.45 22.95 22.95","magspike":"1.93 1.93 20.14 20.14","ionbeacon":"1.45 0.9 21.09 21.09","seeker":"1.77 2.65 19.58 19.58","repulsor":"-0.03 -0.35 24.06 24.06","coil":"1.51 1.52 20.97 20.97","thermite":"2.46 1.46 19.08 19.08","optics":"0.98 0.98 22.01 22.01","magnet":"2.99 1.49 18.02 18.02","mesh":"1.08 1.08 21.84 21.84","servo":"1.4 1.4 21.2 21.2","containment":"1.08 1.08 21.84 21.84","capacitor":"0.77 -0.06 22.42 22.42","gyro":"2.04 2.04 19.93 19.93","tank":"1.51 1.01 20.99 20.99","sensor":"1.51 1.51 20.99 20.99","slot_weapon":"1.3 3.9 21.31 21.31","slot_core":"1.08 1.08 21.84 21.84","slot_plating":"1.4 1.4 21.2 21.2","slot_thruster":"1.04 1.88 21.92 21.92","slot_gauntlets":"0.69 1.48 21.94 21.94","slot_optics":"0.55 0.55 22.9 22.9","speed":"2.49 2.99 18.02 18.02","raid":"1.4 0.9 21.2 21.2","dungeon":"2.46 2.46 19.08 19.08","swarm":"2.46 2.46 19.08 19.08","set_aegis_core":"1.08 1.08 21.84 21.84","set_aegis_plating":"2.3 2.45 19.4 19.4","set_aegis_thruster":"1.92 2.44 19.8 19.8","set_aegis_gauntlets":"2.96 2.46 19.08 19.08","set_aegis_optics":"1.4 -0.35 21.2 21.2","set_void_core":"0.55 0.55 22.9 22.9","set_void_plating":"1.4 1.4 21.2 21.2","set_void_thruster":"1.4 1.4 21.2 21.2","set_void_gauntlets":"2.43 1.43 20.14 20.14","set_void_optics":"0.87 0.87 22.26 22.26","set_thermo_core":"0.98 0.98 22.05 22.05","set_thermo_plating":"1.4 1.4 21.2 21.2","set_thermo_thruster":"2.45 1.46 19.1 19.1","set_thermo_gauntlets":"-0.19 -0.19 24.36 24.36","set_thermo_optics":"1.29 1.09 21.41 21.41","set_arc_core":"0.98 0.98 22.05 22.05","set_arc_plating":"1.93 2.43 20.14 20.14","set_arc_thruster":"1.93 2.43 20.14 20.14","set_arc_gauntlets":"2.68 1.43 20.14 20.14","set_arc_optics":"0.66 0.66 22.68 22.68","charm_wartag":"1.4 1.4 21.2 21.2","charm_capacitor":"2.41 1.66 20.67 20.67","charm_siphon":"0.98 0.23 22.05 22.05","charm_glacial":"1.52 1.51 20.85 20.85","charm_trauma":"1.93 1.93 20.14 20.14","charm_salvager":"1.19 1.19 21.62 21.62","voidcore":"1.29 1.29 21.41 21.41","glaive":"2.46 2.46 19.08 19.08","chrono":"1.4 1.4 21.2 21.2","mortar":"3.82 1.73 19.83 19.83","portal":"0.98 0.98 22.05 22.05"};
})(window.LL);
