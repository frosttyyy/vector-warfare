// VECTOR WARFARE v1.2 — UI extension: handcrafted gear readouts, slot-locked modifier Codex, Starter Supply Grant notice.
// Builds on ui.js (UI.h helpers, UI.A actions) and ui2.js. Later v1.2 tiers extend this file.
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, H = UI.h, A = UI.A;
  const { show, esc, rc } = H;
  const S = () => LL.Save.data;
  const modChip = m => LL.MODS[m] ? '<span class="mchip" title="' + esc(LL.MODS[m].desc) + '"><b>' + esc(LL.MODS[m].name) + '</b><i class="' + rc(LL.RARITIES[LL.MODS[m].min]) + '">' + LL.RARITY_TAG[LL.RARITIES[LL.MODS[m].min]] + '+</i></span>' : '';
  UI.modChip = modChip;
  const crow = (head, body, color) => '<div class="cx-row" style="--bc:' + (color || 'var(--line2)') + '"><div class="cx-h">' + head + '</div><div class="cx-b">' + body + '</div></div>';

  // ---- Codex: slot-locked modifier pools + handcrafted kits ----
  UI.codexBody.mods = () => '<p class="note">Standard gear rolls modifiers only from its own slot pool: Epic 1, Legendary 1–2, Mythic 2–3. Named Set pieces, Mythic Uniques and named Mythics carry a fixed handcrafted kit instead of random rolls.</p>' +
    Object.entries(LL.SLOT_MODS).map(([sl, list]) => crow('<span class="stic">' + I.slot(sl) + '</span><b>' + LL.SLOT_NAME[sl] + '</b>',
      list.map(m => '<div class="cx-mod"><b class="mod">' + esc(LL.MODS[m].name) + '</b><span class="rtag mini rt-' + LL.RARITIES[LL.MODS[m].min] + '">' + LL.RARITY_TAG[LL.RARITIES[LL.MODS[m].min]] + '+</span><small>' + esc(LL.MODS[m].desc) + '</small></div>').join(''))).join('') +
    '<h3>Named Mythic Kits</h3>' + Object.entries(LL.MYTHIC_KITS).map(([n, kit]) => crow('<span class="rtag mini rt-mythic">MYTHIC</span><b class="r-mythic">' + esc(n) + '</b>', '<div class="mchips">' + kit.map(modChip).join('') + '</div>', 'var(--mythic)')).join('');
  UI.codexBody.uniques = () => '<p class="note">Mythic Uniques are Mythic rarity items with a named power and a fixed handcrafted kit. They replace the Awakened perk in their slot and roll a superior base-stat floor (+' + Math.round(LL.UNIQUE_STAT.lo * 100) + '–' + Math.round(LL.UNIQUE_STAT.hi * 100) + '% over standard Mythics). ' + Math.round(LL.UNIQUE_CHANCE * 100) + '% of Mythic drops in a matching slot roll as the Unique.</p>' +
    Object.values(LL.UNIQUES).map(u => crow('<span class="stic" style="color:var(--mythic)">' + I.slot(u.slot) + '</span><span class="rtag uq">MYTHIC UNIQUE</span><b class="r-mythic">' + esc(u.name) + '</b>',
      '<span class="kv"><i>Slot</i>' + LL.SLOT_NAME[u.slot] + '</span><span class="kv w">' + esc(u.desc) + '</span><div class="mchips">' + (u.kit || []).map(modChip).join('') + '</div>', 'var(--mythic)')).join('');

  // ---- one-time Starter Supply Grant notice ----
  const baseMenu = UI.showMenu;
  UI.showMenu = UI.showPrep = () => {
    baseMenu();
    const g = S().grants;
    if (g && g.v12 && !g.v12Seen) { g.v12Seen = true; LL.Save.save(); UI.toast('Starter Supply Grant: +' + U.fmt(LL.STARTER_GRANT.scrap) + ' Scrap, +' + LL.STARTER_GRANT.keys + ' Keys'); LL.Audio.play('perk'); }
  };

  // ======================= v1.2 P2 — Armory sub-tabs =======================
  const RI = r => LL.RARITIES.indexOf(r);
  const meter = (have, need, cls) => '<div class="mtr ' + (cls || '') + '"><i style="width:' + Math.min(100, have / Math.max(1, need) * 100) + '%"></i></div>';
  const nodeRow = (it, k) => {
    const ev = it.ev || { e: 0, v: 0 }, r = ev[k] | 0, costs = k === 'e' ? LL.SS_TRACK.solarCost : LL.SS_TRACK.voidCost, can = LL.Forge.canTrack(it, k);
    const nodes = costs.map((c, i) => {
      const done = i < r, next = i === r, cls = done ? ' done' : next ? (can ? ' next ok' : ' next') : '';
      return '<button class="anode' + cls + '"' + (next && can ? ' data-act="ssTrack" data-id="' + it.id + ':' + k + '"' : ' disabled') + ' title="' + (done ? 'Installed' : c + (k === 'e' ? ' Divine' : ' Void') + ' Cores') + '"><b>' + LL.rank(i + 1) + '</b><small>' + (done ? 'ONLINE' : c + (k === 'e' ? ' SOL' : ' VOID')) + '</small></button>' + (i < 4 ? '<i class="alink' + (done ? ' on' : '') + '"></i>' : '');
    }).join('');
    const desc = (LL.SS_TRACK_TXT || {})[k] || '';
    return '<div class="atrack ' + (k === 'e' ? 'sol' : 'vd') + '"><div class="atrack-h"><b>' + (k === 'e' ? 'Divine Track' : 'Void Track') + '</b><span>' + LL.rank(r) + ' / V</span></div><div class="anodes">' + nodes + '</div><small class="note">' + desc + '</small></div>';
  };
  UI.forgeTabHTML = () => {
    const sv = S(), a = sv.account, c = LL.SS_FORGE, ok = LL.Forge.canForge();
    const ing = (label, cls, have, need, note) => '<div class="ingr ' + cls + '"><span class="ingr-ic"></span><div><label>' + label + '</label><b class="' + (have >= need ? 'okc' : 'noc') + '">' + U.fmt(have) + '<small> / ' + U.fmt(need) + '</small></b>' + meter(have, need, cls) + '<small class="note">' + note + '</small></div></div>';
    const matrix = '<div class="fmatrix">' + ing('Divine Cores', 'sol', a.solar || 0, c.solar, 'Salvage S-Grade blueprints') + '<span class="fop">+</span>' + ing('Void Cores', 'vd', a.voidc || 0, c.voidc, 'Salvage S-Grade blueprints') + '<span class="fop">+</span>' + ing('Scrap', 'scr', a.scrap, c.scrap, 'Runs, salvage, Scrap Caches') + '<span class="fop">' + I.svg('arrow') + '</span>' +
      '<div class="ingr out' + (ok ? ' ready' : '') + '"><span class="gtag ss">SS-GRADE</span><b>Mythic Weapon</b><small class="note">12.5× curve · Lv.100 · Divine and Void I–V</small></div></div>';
    const opts = LL.SS_WEAPONS.map(id => { const wd = LL.WEAPONS[id], ev = LL.EVOLVED[wd.evo]; return '<div class="fcard" style="--bc:' + wd.color + '"><span class="g">' + I.weapon(id) + '</span><div class="fcard-b"><div class="badges"><span class="rtag rt-mythic">MYTHIC</span><span class="gtag ss">SS-GRADE</span></div><b>' + esc(wd.name) + '</b><small class="cls">' + esc(wd.cls || '') + '</small><p>' + esc(wd.desc) + '</p><small class="note">Evolves with ' + esc(LL.PASSIVES[wd.pair].name) + ' into ' + esc(ev.name) + '.</small></div><button class="btn primary" data-act="ssForge" data-id="' + id + '"' + (ok ? '' : ' disabled') + '>Forge</button></div>'; }).join('');
    const yrow = r => { const y = LL.Gear.coreYield({ slot: 'weapon', grade: 's', rarity: r, lvl: 0 }); return '<tr><td><span class="rtag mini rt-' + r + '">' + LL.RARITY_TAG[r] + '</span></td><td class="num sol">+' + y.solar + '</td><td class="num vd">+' + y.voidc + '</td></tr>'; };
    const salv = sv.inventory.filter(it => LL.Grade.of(it) === 's' && !LL.Gear.isEquipped(sv, it.id)).sort((x, y) => RI(x.rarity) - RI(y.rarity));
    const salvList = salv.length ? salv.map(it => { const y = LL.Gear.coreYield(it); return '<div class="srow"><span class="g">' + I.item(it) + '</span><div><b class="' + UI.rarityClass(it) + '">' + esc(it.name) + ' +' + it.lvl + '</b>' + UI.badges(it, true) + '</div><span class="num sol">+' + y.solar + '</span><span class="num vd">+' + y.voidc + '</span><button class="btn small danger" data-act="forgeSalvage" data-id="' + it.id + '">Salvage</button></div>'; }).join('') : '<div class="note">No unequipped S-Grade blueprints. S-Grade crates (12% per pull) and the Apex Vault (25%) drop them, with a 50-pull guarantee.</div>';
    const ss = sv.inventory.filter(it => LL.Grade.isSS(it) && it.slot !== 'ultimate');
    const ssList = ss.length ? ss.map(it => '<div class="sscard"><div class="sshead"><span class="g">' + I.item(it) + '</span><div><b class="r-ss">' + esc(it.name) + '</b>' + UI.badges(it, true) + '<small class="note">Lv.' + it.lvl + ' / ' + LL.Gear.maxLvl(it) + (LL.Gear.isEquipped(sv, it.id) ? ' · EQUIPPED' : '') + '</small></div></div>' + nodeRow(it, 'e') + nodeRow(it, 'v') + '</div>').join('') : '<div class="note">Forge an SS-Grade weapon to unlock its Astral Upgrade Nodes.</div>';
    return '<div class="ftab"><div class="fcol"><label class="cap">Forge Recipe</label>' + matrix + '<div class="fcards">' + opts + '</div>' +
      '<label class="cap">Astral Upgrade Nodes</label>' + ssList + '</div>' +
      '<div class="fcol side"><label class="cap">Core Supply</label><p class="note">Divine and Void Cores come only from salvaging S-Grade weapon blueprints. Higher rarity pays more Divine; every 10 blueprint levels adds +1 Void. Salvaging an SS-Grade weapon refunds half its forge cost.</p>' +
      '<table class="ytab"><thead><tr><th>S-Grade blueprint</th><th>Divine</th><th>Void</th></tr></thead><tbody>' + LL.RARITIES.map(yrow).join('') + '</tbody></table>' +
      '<label class="cap">Salvage for Cores</label><div class="slist">' + salvList + '</div></div></div>';
  };
  UI.setsTabHTML = () => {
    const sv = S(), eq = LL.Loadout.equippedItems(), counts = LL.Loadout.setCounts();
    const owned = (k, sl) => sv.inventory.filter(it => it.set === k && it.slot === sl);
    const sets = Object.entries(LL.SETS).map(([k, d]) => {
      const n = counts[k] || 0;
      const rows = Object.entries(d.pieces).map(([sl, name]) => {
        const on = eq.some(it => it.slot === sl && it.set === k), own = owned(k, sl), best = own.sort((x, y) => RI(y.rarity) - RI(x.rarity))[0];
        const state = on ? '<span class="pst on">EQUIPPED</span>' : best ? '<button class="pst own" data-act="setEquip" data-id="' + best.id + '">OWNED · EQUIP</button>' : '<span class="pst">MISSING</span>';
        return '<div class="prow' + (on ? ' on' : '') + '"><span class="pchk">' + (on ? '&#10003;' : '') + '</span><span class="g">' + I.slot(sl) + '</span><div class="pname"><b>' + esc(name) + '</b><div class="mchips">' + ((d.kit && d.kit[sl]) || []).map(modChip).join('') + '</div></div>' + state + '</div>';
      }).join('');
      return '<div class="scard' + (n ? ' live' : '') + '" style="--sc:' + d.color + '"><div class="schead"><span class="stic">' + I.svg('set_' + d.icon + '_core') + '</span><div><b>' + esc(d.name) + '</b><small>5-piece tactical set · Epic+ drops</small></div><span class="scount">' + n + '<small>/5</small></span></div>' +
        '<div class="spieces">' + rows + '</div><div class="sbon"><div class="stb' + (n >= 2 ? ' on' : '') + '"><span class="pc">2-PC</span>' + esc(d.b2) + '</div><div class="stb' + (n >= 4 ? ' on' : '') + '"><span class="pc">4-PC</span>' + esc(d.b4) + '</div></div>' +
        '<div class="ssrc"><label>Target drops</label>' + esc(d.src || 'Any Epic+ drop') + ' · roll chance ' + Object.entries(LL.SET_CHANCE).filter(e => e[1] > 0).map(([r, v]) => LL.RARITY_NAME[r] + ' ' + Math.round(v * 100) + '%').join(', ') + '</div></div>';
    }).join('');
    const uniq = Object.entries(LL.UNIQUES).map(([k, u]) => {
      const own = sv.inventory.filter(it => it.unique === k), on = eq.some(it => it.unique === k);
      return '<div class="ucard' + (on ? ' on' : '') + '"><div class="uhead"><span class="g">' + I.slot(u.slot) + '</span><div><span class="rtag uq">MYTHIC UNIQUE</span><b class="r-mythic">' + esc(u.name) + '</b><small class="note">' + LL.SLOT_NAME[u.slot] + ' · stat floor +' + Math.round(LL.UNIQUE_STAT.lo * 100) + '–' + Math.round(LL.UNIQUE_STAT.hi * 100) + '%</small></div>' +
        (on ? '<span class="pst on">EQUIPPED</span>' : own.length ? '<button class="pst own" data-act="setEquip" data-id="' + own[0].id + '">OWNED · EQUIP</button>' : '<span class="pst">NOT FOUND</span>') + '</div><p>' + esc(u.desc) + '</p><div class="mchips">' + (u.kit || []).map(modChip).join('') + '</div></div>';
    }).join('');
    return '<div class="stab"><div><label class="cap">Tactical Sets</label><p class="note">Set pieces carry a fixed handcrafted kit: Epic shows the first modifier, Legendary the first two, Mythic all three. Each set drops 3× more often in its home mode.</p><div class="scards">' + sets + '</div></div>' +
      '<div><label class="cap">Mythic Uniques</label><p class="note">' + Math.round(LL.UNIQUE_CHANCE * 100) + '% of Mythic drops in a matching slot roll as the Unique. They replace the Awakened perk.</p><div class="ucards">' + uniq + '</div></div></div>';
  };
  Object.assign(A, {
    armTab: el => { UI.armTab = el.dataset.id; UI.armMode = 'gear'; LL.Audio.play('ui'); UI.showArmory(); },
    setEquip: el => { const it = S().inventory.find(i => i.id === el.dataset.id); if (it) { S().armory.equipped[it.slot] = it.id; LL.Save.save(); LL.Audio.play('pickup'); UI.toast('Equipped: ' + it.name); } UI.showArmory(); },
    forgeSalvage: el => {
      const it = S().inventory.find(i => i.id === el.dataset.id); if (!it || LL.Gear.isEquipped(S(), it.id)) { LL.Audio.play('deny'); return; }
      const y = LL.Gear.coreYield(it), v = LL.Gear.salvage(S(), it.id);
      if (!v) { UI.toast('You must keep at least one weapon'); LL.Audio.play('deny'); return; }
      LL.Save.save(); LL.Audio.play('forge'); UI.toast('+' + y.solar + ' Divine, +' + y.voidc + ' Void, +' + v + ' Scrap'); UI.showArmory();
    }
  });

  // ======================= v1.2 P2 — Settings: Base Resolution / Render Scale / UI Scale =======================
  UI.displayHTML = st => {
    const R = LL.Render, base = R.base(), snap = R.snapRes(Math.round(innerWidth * (devicePixelRatio || 1)), Math.round(innerHeight * (devicePixelRatio || 1)));
    const mode = (k, n, d) => '<label class="rmode' + (st.resMode === k ? ' on' : '') + '"><input type="radio" name="resm" data-set="resmode" value="' + k + '"' + (st.resMode === k ? ' checked' : '') + '><b>' + n + '</b><small>' + d + '</small></label>';
    return '<div class="rmodes">' + mode('native', 'Native Window / Auto', 'Matches this window exactly: ' + Math.round(innerWidth * (devicePixelRatio || 1)) + '×' + Math.round(innerHeight * (devicePixelRatio || 1))) +
      mode('snap', 'Snap to Standard', 'Closest standard: ' + snap.join('×') + ', letterboxed to fit') + mode('custom', 'Manual Custom', 'Your own width × height, letterboxed to fit') + '</div>' +
      (st.resMode === 'custom' ? '<div class="opt resin"><input type="number" id="resW" min="640" max="7680" value="' + st.resW + '"><span>×</span><input type="number" id="resH" min="360" max="4320" value="' + st.resH + '"><button class="btn small primary" data-act="applyRes">Apply</button></div>' : '') +
      '<div class="note std">Standard list: ' + R.STD_RES.map(r => r.join('×')).join(' · ') + '</div>' +
      '<div class="srow2"><div class="srl"><b>Render scale</b><small id="rsi">Drawn at ' + (R.internal || base.join('×')) + ', shown at ' + base.join('×') + '</small></div><input type="range" min="25" max="400" step="25" data-set="rscale" value="' + Math.round(st.renderScale * 100) + '"><b class="num sval" id="rsv">' + Math.round(st.renderScale * 100) + '%</b></div>' +
      '<div class="srow2"><div class="srl"><b>UI scale</b><small>Menus and HUD, applies on release</small></div><input type="range" min="75" max="150" step="5" data-set="uiscale" value="' + Math.round(st.uiScale * 100) + '"><b class="num sval" id="uisv">' + Math.round(st.uiScale * 100) + '%</b></div>';
  };
  UI.autoDraftHTML = st => {
    const D = LL.Drafts, n = st.autoPri.length;
    const rows = st.autoPri.map((r, i) => '<div class="prow2' + (st.autoOff[r] ? ' off' : '') + '"><span class="pnum">' + (i + 1) + '</span><b>' + D.RULES[r] + '</b>' +
      '<button class="btn tiny" data-act="autoMove" data-id="' + r + ':-1"' + (i ? '' : ' disabled') + ' title="Raise priority">&#9650;</button><button class="btn tiny" data-act="autoMove" data-id="' + r + ':1"' + (i < n - 1 ? '' : ' disabled') + ' title="Lower priority">&#9660;</button>' +
      '<button class="btn tiny' + (st.autoOff[r] ? '' : ' on') + '" data-act="autoRule" data-id="' + r + '">' + (st.autoOff[r] ? 'OFF' : 'ON') + '</button></div>').join('');
    const wopts = '<option value="">None</option>' + Object.values(LL.WEAPONS).filter(w => !w.sgrade && !w.retired).map(w => '<option value="' + w.id + '"' + (st.prefW === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>').join('');
    const popts = '<option value="">None</option>' + Object.values(LL.PASSIVES).map(p => '<option value="' + p.id + '"' + (st.prefP === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
    return '<label class="opt"><input type="checkbox" data-set="autodraftall"' + (st.autoDraft ? ' checked' : '') + '> <b>Universal Auto-Draft</b> (all modes, toggle in-run with G or the HUD button)</label>' +
      '<label class="opt"><input type="checkbox" data-set="autosmart"' + (st.autoSmart !== false ? ' checked' : '') + '> <b>Smart picks</b> (strong weapons first, then whatever complements them)</label>' +
      '<div class="apri">' + rows + '</div><div class="opt tags">Preferred weapon <select data-set="prefw">' + wopts + '</select> Preferred module <select data-set="prefp">' + popts + '</select></div>' +
      '<div class="note" style="margin:-2px 0 8px">' + (st.autoSmart !== false ? 'Smart picks compare every card for your build. The order above only settles close calls.' : 'Highest enabled rule wins.') + ' If every card belongs to a disabled rule, the draft opens for a manual pick.</div>';
  };
  UI.onSetting2 = (k, el, st) => {
    if (k === 'resmode') { st.resMode = el.value; LL.Render.resize(); return true; }
    if (k === 'uiscale') { st.uiScale = U.clamp(Math.round(el.value / 5) * 5 / 100, 0.75, 1.5); LL.Render.resize(); return true; }
    if (k === 'autodraftall') { st.autoDraft = el.checked; return true; }
    if (k === 'autosmart') { st.autoSmart = el.checked; UI.showSettings(); return true; }
    if (k === 'prefw') { st.prefW = el.value || null; return true; }
    if (k === 'prefp') { st.prefP = el.value || null; return true; }
    return false;
  };
  Object.assign(A, {
    applyRes: () => {
      const st = S().settings, w = +($('resW') || {}).value, h = +($('resH') || {}).value;
      if (!(w >= 640 && w <= 7680 && h >= 360 && h <= 4320)) { UI.toast('Width 640–7680, height 360–4320'); LL.Audio.play('deny'); return; }
      st.resW = Math.round(w); st.resH = Math.round(h); st.resMode = 'custom'; LL.Save.save(); LL.Render.resize(); UI.toast('Resolution ' + st.resW + '×' + st.resH); UI.showSettings();
    },
    autoMove: el => { const [r, d] = el.dataset.id.split(':'), p = S().settings.autoPri, i = p.indexOf(r), j = i + +d; if (i >= 0 && j >= 0 && j < p.length) { p.splice(i, 1); p.splice(j, 0, r); LL.Save.save(); } UI.showSettings(); },
    autoRule: el => { const o = S().settings.autoOff, r = el.dataset.id; if (o[r]) delete o[r]; else o[r] = true; LL.Save.save(); UI.showSettings(); },
    autoDraftToggle: () => LL.Drafts.toggleAuto()
  });
  const $ = id => document.getElementById(id);
  // HUD toggle label
  UI.hudAuto = () => { const b = $('hud-auto'); if (!b) return; const on = !!S().settings.autoDraft; b.classList.toggle('on', on); b.innerHTML = '<label>Auto-Draft</label><b>' + (on ? 'ON' : 'OFF') + '</b>'; };
  const baseHUD = UI.showHUD; UI.showHUD = on => { baseHUD(on); if (on) UI.hudAuto(); };
  // re-apply display settings after an import or reset
  for (const k of ['importJSON', 'reset']) { const f = LL.Save[k]; LL.Save[k] = function () { const r = f.apply(this, arguments); if (LL.Render.resize) LL.Render.resize(); return r; }; }

  // ======================= v1.2 P2 — Supply Crates showcase =======================
  const CRATE_ART = { field: ['F', 'common'], sgrade: ['S', 'legendary'], ordnance: ['O', 'epic'], vault: ['A', 'mythic'] };
  const pity = (label, n, max, cls) => '<div class="cpity"><label>' + label + '</label>' + meter(n, max, cls) + '<small>' + n + ' / ' + max + '</small></div>';
  UI.showCrates = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'crates';
    const sv = S(), cr = sv.crates, acc = sv.account;
    const banner = type => {
      const d = LL.CRATES[type], p1 = LL.Crates.price(type, 1), p10 = LL.Crates.price(type, 10), [gl, top] = CRATE_ART[type], sch = LL.SGRADE_CHANCE[type];
      const price = p => p.keys ? p.keys + ' Key' + (p.keys > 1 ? 's' : '') : U.fmt(p.scrap) + ' Scrap';
      const max = Math.max(...LL.RARITIES.map(r => d.odds[r] || 0));
      const table = LL.RARITIES.filter(r => d.odds[r]).map(r => '<div class="odr"><span class="rtag mini rt-' + r + '">' + LL.RARITY_TAG[r] + '</span><div class="odb"><i class="ob-' + r + '" style="width:' + Math.max(2, d.odds[r] / max * 100) + '%"></i></div><b>' + d.odds[r] + '%</b></div>').join('');
      const extras = (sch ? '<div class="cx"><span class="gtag s">S-GRADE</span> ' + Math.round(sch * 100) + '% per pull, any rarity</div>' : '') + (d.weaponChance ? '<div class="cx">' + Math.round(d.weaponChance * 100) + '% weapon blueprints · +' + d.designs + ' Designs per pull</div>' : '') + (LL.CHARM_CRATE_CHANCE ? '' : '');
      const pities = (d.pity === 'vault' ? pity('Mythic guarantee', cr.pityVault || 0, LL.PITY_VAULT, 'my') : '') + (d.pity === true ? pity('Epic+ guarantee', cr.pityEpic, LL.PITY_EPIC, 'ep') + pity('Mythic guarantee', cr.pityMythic, LL.PITY_MYTHIC, 'my') : '') + (sch ? pity('S-Grade guarantee', cr.pityS || 0, LL.PITY_S, 'sg') : '');
      return '<div class="cbanner ' + type + '" style="--cg:var(--' + top + ')"><div class="cart"><i></i><span>' + LL.Icons.svg('nav_crates') + '</span></div><div class="cbody"><div class="chead"><b>' + esc(d.name) + '</b><span class="rtag mini rt-' + top + '">TOP ' + LL.RARITY_TAG[top] + '</span></div><small class="cdesc">' + esc(d.desc) + '</small>' +
        '<div class="odds2">' + table + '</div>' + extras + pities +
        '<div class="cbtns"><button class="btn primary" data-act="openCrate" data-id="' + type + ':1"' + (p1.ok ? '' : ' disabled') + '>Open ×1<small>' + price(p1) + '</small></button><button class="btn" data-act="openCrate" data-id="' + type + ':10"' + (p10.ok ? '' : ' disabled') + '>Open ×10<small>' + price(p10) + '</small></button></div></div></div>';
    };
    const w = cr.wishlist;
    const wish = LL.S_WEAPONS.map(id => { const wd = LL.WEAPONS[id]; return '<button class="wcard' + (w === id ? ' on' : '') + '" data-act="wish" data-id="' + id + '" style="--bc:' + wd.color + '"><span class="g">' + I.weapon(id) + '</span><span class="gtag s">S-GRADE</span><b>' + esc(wd.name) + '</b><small>' + esc(wd.cls || '') + '</small><em>' + (w === id ? 'WISHLISTED' : 'SET AS WISH') + '</em></button>'; }).join('');
    const grant = sv.grants && sv.grants.v12 && !cr.opened ? '<div class="grant"><b>Starter Supply Grant</b><span>+' + U.fmt(LL.STARTER_GRANT.scrap) + ' Scrap and +' + LL.STARTER_GRANT.keys + ' Keys have been added for the v1.2 roulette crates.</span></div>' : '';
    show('<div class="frame wide crates2"><div class="row spread"><h2>Supply Crates</h2><div class="cbal"><span>Scrap <b>' + U.fmt(acc.scrap) + '</b></span><span>Keys <b class="r-legendary">' + acc.keys + '</b></span><button class="btn small" data-act="testSpin" title="Free demo of the roulette strip. Nothing is banked.">Test Roulette Spin</button></div></div>' + grant +
      '<div class="wish2"><div><label class="cap">S-Grade Wishlist</label><small class="note">' + Math.round(LL.WISHLIST_SHARE * 100) + '% of S-Grade results from S-Grade and Apex Vault crates become your pick. Click again to clear.</small></div><div class="wcards">' + wish + '</div></div>' +
      '<div class="cbanners">' + (LL.V17 ? LL.V17.CRATE_ORDER : ['ordnance', 'sgrade', 'vault']).map(banner).join('') + '</div>' +
      '<p class="note" style="margin-top:12px">Keys come from commander kills, first-time sector clears and every 5th swarm cleared. Salvage S-Grade blueprints in the Forge tab for Divine and Void Cores.</p></div>', '', true);
  };
  A.testSpin = () => {
    const d = LL.CRATES.sgrade, r = LL.RARITIES[U.weighted(LL.RARITIES.map((k, i) => [i, d.odds[k] || 0]))];
    const sg = Math.random() < LL.SGRADE_CHANCE.sgrade ? U.pick(LL.S_WEAPONS) : null;
    const it = sg ? LL.Gear.makeWeapon(r, sg) : Math.random() < 0.3 ? LL.Gear.makeWeapon(r) : LL.Gear.make(r); // demo item: never banked
    UI.showReveal({ items: [it], designs: 0, type: 'sgrade', demo: true });
  };

  // ======================= v1.2 P3 — Codex: commander durability =======================
  const baseBosses = UI.codexBody.bosses;
  UI.codexBody.bosses = () => { const B = LL.BOSS_V12; return baseBosses() + '<h3>Commander Durability</h3>' +
    crow('<b>Armor</b><small>by difficulty</small>', Object.entries(LL.DIFFICULTIES).map(([k, d]) => '<span class="kv"><i>' + esc(d.name) + '</i>' + Math.round(((d.armor || LL.BOSS_ARMOR) + 0.04) * 100) + '% DR</span>').join('')) +
    crow('<b>Power-adaptive Hull</b><small>Sector / Swarm</small>', '<span class="kv w">Commanders spawn with ×' + B.hpMul + ' base Hull and gain ×(Power ÷ Threat)^k more when you out-power the wave (k ' + Object.values(B.adapt).join(' / ') + ', up to ×' + B.adaptCap + ').</span>') +
    crow('<b>Phase gates</b><small>all commanders</small>', '<span class="kv w">No single hit removes more than ' + Math.round(B.hitCap * 100) + '% of a commander\'s Hull. Phase I cannot be skipped: Hull holds at 50% until Phase II starts, which opens with a ' + B.phaseGuard + 's guard window (' + Math.round(B.phaseDR * 100) + '% damage reduction).</span>'); };
})(window.LL);
