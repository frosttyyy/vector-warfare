// VECTOR WARFARE v1.1 — UI extension: roulette crate reveal, S-Grade wishlist + pity, Relic Forge,
// 3-column Armory (Loadout | Inspector + Forge | Grid) and the expanded Codex. Builds on helpers exposed by ui.js (UI.h, UI.A).
(function (LL) {
  const UI = LL.UI, G = LL.G, U = LL.U, I = LL.Icons, H = UI.h, A = UI.A;
  const { show, esc, rc, slotHTML, tileHTML, rackHTML, detailHTML, fusionHTML, GLYPH } = H;
  const S = () => LL.Save.data;
  const RI = r => LL.RARITIES.indexOf(r);
  const $ = id => document.getElementById(id);
  const crestOf = it => UI.gradeCrest(it);
  const gradeOf = it => LL.Grade.fam(it); // v1.7: SSS behaves as SS here (tracks, reveal glow, sort)
  const cnt = (a, k) => a[k] || 0;

  // ================= Supply Crates: wishlist, S-Grade pity, roulette =================
  const CRATE_GLYPH = { field: 'F', sgrade: 'S', ordnance: 'O', vault: 'A' };
  const pityBar = (label, n, max, cls) => '<div class="pity"><label>' + label + '</label><div class="pbar ' + cls + '"><i style="width:' + Math.min(100, n / max * 100) + '%"></i></div><small>' + n + '/' + max + '</small></div>';
  function wishHTML() {
    const cr = S().crates, w = cr.wishlist;
    const opts = LL.S_WEAPONS.map(id => { const wd = LL.WEAPONS[id]; return '<button class="wopt' + (w === id ? ' on' : '') + '" data-act="wish" data-id="' + id + '" style="--bc:' + wd.color + '"><span class="g">' + I.weapon(id) + '</span><span class="gcrest s">S</span><b>' + esc(wd.name) + '</b><small>' + esc(wd.cls || '') + '</small></button>'; }).join('');
    return '<div class="wish"><div class="wish-head"><div><label>S-Grade Wishlist</label><small>' + Math.round(LL.WISHLIST_SHARE * 100) + '% of S-Grade results from S-Grade and Apex Vault crates become your pick. Click again to clear.</small></div>' +
      pityBar('S-Grade guarantee', cr.pityS || 0, LL.PITY_S, 's') + '</div><div class="wopts">' + opts + '</div></div>';
  }
  UI.showCrates = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'crates';
    const cr = S().crates;
    const card = type => {
      const d = LL.CRATES[type], p1 = LL.Crates.price(type, 1), p10 = LL.Crates.price(type, 10);
      const price = p => p.keys ? p.keys + ' key' + (p.keys > 1 ? 's' : '') : U.fmt(p.scrap) + ' scrap';
      const sch = LL.SGRADE_CHANCE[type];
      return '<div class="crate ' + type + '"><div class="crate-art"><i></i><span>' + CRATE_GLYPH[type] + '</span></div><div class="crate-body"><b>' + d.name + '</b><small>' + d.desc + '</small>' +
        '<div class="odds">' + LL.RARITIES.filter(r => d.odds[r]).map(r => '<span class="' + rc(r) + '">' + LL.RARITY_NAME[r] + ' ' + d.odds[r] + '%</span>').join('') + '</div>' +
        (sch ? '<div class="note"><span class="gcrest s">S</span> S-Grade weapon ' + Math.round(sch * 100) + '% per pull, any rarity</div>' : '') +
        (d.weaponChance ? '<div class="note">' + Math.round(d.weaponChance * 100) + '% weapon blueprints · +' + d.designs + ' Designs per pull</div>' : '') +
        (d.pity === 'vault' ? pityBar('Mythic guarantee', cr.pityVault || 0, LL.PITY_VAULT, 'm') : '') +
        (d.pity === true ? pityBar('Epic+ guarantee', cr.pityEpic, LL.PITY_EPIC, '') + pityBar('Mythic guarantee', cr.pityMythic, LL.PITY_MYTHIC, 'm') : '') +
        '<div class="row" style="margin-top:10px"><button class="btn primary" data-act="openCrate" data-id="' + type + ':1"' + (p1.ok ? '' : ' disabled') + '>Open ×1 · ' + price(p1) + '</button><button class="btn" data-act="openCrate" data-id="' + type + ':10"' + (p10.ok ? '' : ' disabled') + '>Open ×10 · ' + price(p10) + '</button></div></div></div>';
    };
    show('<div class="frame wide"><h2>Supply Crates</h2>' + wishHTML() + '<div class="crates four">' + card('ordnance') + card('sgrade') + card('vault') + '</div>' +
      '<p class="note" style="margin-top:12px">Keys come from commander kills, first-time sector clears and every 5th swarm cleared. Salvaging S-Grade blueprints yields Divine and Void Cores for the Forge.</p></div>', '', true);
  };

  // ---- roulette strip ----
  const STEP = 124, CW = 116, CELLS = 54, TARGET = 46;
  const score = it => (LL.Grade.isSSS(it) ? 30 : gradeOf(it) === 'ss' ? 20 : gradeOf(it) ? 10 : 0) + (it.unique ? 5 : 0) + RI(it.rarity);
  const FILL_ICONS = () => Object.keys(LL.WEAPONS).filter(k => !LL.WEAPONS[k].retired && !LL.WEAPONS[k].ss).map(k => () => I.weapon(k)).concat(LL.GEAR_SLOTS.filter(s => s !== 'weapon').map(s => () => I.slot(s)));
  function cellHTML(it, rar, icon, target) {
    const sg = it ? gradeOf(it) : null;
    return '<div class="rl-cell r-b-' + rar + (sg === 'ss' ? ' r-b-ss' : '') + (target ? ' tgt' : '') + '"><span class="g">' + icon + '</span>' + (it ? crestOf(it) : '') + (target && it ? '<span class="rl-tag">' + UI.rarityTag(it, true) + UI.gradeTag(it) + '</span>' : '') + '</div>';
  }
  let rl = null; // active roulette state
  UI.showReveal = res => {
    if (!res || !res.items.length) return UI.showCrates();
    const items = res.items, best = items.reduce((b, it) => score(it) > score(b) ? it : b, items[0]);
    const odds = (LL.CRATES[res.type] || LL.CRATES.sgrade).odds, icons = FILL_ICONS();
    const fillR = () => LL.RARITIES[U.weighted(LL.RARITIES.map((k, i) => [i, odds[k] || 0]))];
    const near = LL.RARITIES[Math.min(4, RI(best.rarity) + 1)];
    let strip = '';
    for (let i = 0; i < CELLS; i++) {
      if (i === TARGET) { strip += cellHTML(best, best.rarity, I.item(best), true); continue; }
      const r = (i === TARGET + 1 || i === TARGET - 2) ? near : fillR(); // near-miss teasers either side of the landing cell
      strip += cellHTML(null, r, U.pick(icons)(), false);
    }
    const nm = (LL.CRATES[res.type] || {}).name || 'Supply Crate';
    show('<div class="frame wide"><h2>Requisition</h2><div class="roul" id="rlBox"><div class="rl-strip" id="rlStrip">' + strip + '</div><i class="rl-mark"></i><i class="rl-fade l"></i><i class="rl-fade r"></i></div>' +
      '<div class="row spread rl-foot"><span class="note">' + (res.demo ? 'TEST SPIN · ' : '') + 'Opening ' + items.length + '× ' + esc(nm) + (items.length > 1 ? ' · the strip lands on your best pull' : '') + '</span><button class="btn small" data-act="rlSkip">Skip</button></div></div>', '', false);
    LL.Audio.play('crate');
    const el = $('rlStrip'), box = $('rlBox'); if (!el || !box) return UI.showRevealGrid(res, best);
    const vw = box.clientWidth || 900, jit = U.rand(-(CW / 2 - 14), CW / 2 - 14);
    const x1 = -(TARGET * STEP + CW / 2 - vw / 2) + jit;
    const dur = 2600 + Math.min(1100, score(best) * 70);
    const st = rl = { skip: false, done: false };
    let t0 = 0, last = -1, lastTick = 0;
    const land = () => {
      if (st.done) return; st.done = true;
      el.style.transform = 'translateX(' + x1 + 'px)';
      const tc = el.children && el.children[TARGET]; if (tc) tc.classList.add('landed');
      box.classList.add('landed'); box.style.setProperty('--lc', gradeOf(best) === 'ss' ? 'var(--ss1)' : 'var(--' + best.rarity + ')');
      LL.Audio.play('land', Math.min(5, RI(best.rarity) + (gradeOf(best) ? 1 : 0)));
      setTimeout(() => { if (rl === st && document.body.contains(el)) UI.showRevealGrid(res, best); }, 800);
    };
    const tick = now => {
      if (rl !== st || !document.body.contains(el)) return; // navigated away: stop silently, items are already banked
      if (!t0) t0 = now;
      const t = st.skip ? 1 : Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4), x = x1 * e;
      el.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
      const idx = Math.floor((vw / 2 - x) / STEP);
      if (idx !== last) { last = idx; if (now - lastTick > 30 && t < 1) { lastTick = now; LL.Audio.play('tick', e); } }
      if (t >= 1) land(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  UI.showRevealGrid = (res, best) => {
    rl = null;
    const ten = res.items.length > 1;
    const cards = res.items.map((it, i) => {
      const g = gradeOf(it), hot = RI(it.rarity) >= 3 || g;
      return '<div class="rcard r-b-' + it.rarity + (g === 'ss' ? ' r-b-ss' : '') + (hot ? ' hot' : '') + (ten && it === best ? ' best' : '') + '" style="animation-delay:' + (i * 0.07) + 's"><div class="rface"><span class="g">' + I.item(it) + '</span>' +
        '<div class="rtags">' + UI.badges(it) + '</div>' +
        '<b class="' + UI.rarityClass(it) + '">' + esc(it.name) + '</b><small class="note">' + LL.SLOT_NAME[it.slot] + (it.mods.length ? ' · ' + it.mods.map(m => LL.MODS[m].name).join(', ') : '') + (it.autoSalvaged ? ' · inventory full: salvaged' : '') + '</small></div></div>';
    }).join('');
    show('<div class="frame wide"><h2>Requisition Received</h2><div class="reveal' + (ten ? ' ten' : '') + '">' + cards + '</div><p class="note">' + (res.demo ? 'Test spin: nothing was banked and no pity counter moved.' : '+' + res.designs + ' Weapon Designs') + '</p><div class="row"><button class="btn primary" data-act="crates">' + (res.demo ? 'Back to Crates' : 'Collect') + '</button><button class="btn" data-act="armory">Go to Armory</button></div></div>', '', false);
  };

  // ================= Armory: 3 columns =================
  function setTrackerHTML() {
    const c = LL.Loadout.setCounts(), eq = LL.Loadout.equippedItems();
    const tgt = S().crates.setTarget, shown = Object.entries(LL.SETS).filter(([k]) => cnt(c, k) || tgt === k); // v1.5: 7 sets, so only live / targeted sets are listed
    if (!shown.length) return '<div class="settrk"><label class="cap">Set Tracker</label><div class="note">No set pieces equipped. Browse all ' + Object.keys(LL.SETS).length + ' sets and pick a drop target in <button class="linkb" data-act="armTab" data-id="sets">Sets &amp; Uniques</button>.</div></div>';
    return '<div class="settrk"><label class="cap">Set Tracker</label>' + shown.map(([k, d]) => {
      const n = cnt(c, k), pips = Object.keys(d.pieces).map(sl => { const on = eq.some(it => it.slot === sl && it.set === k); return '<span class="stpip' + (on ? ' on' : '') + '" title="' + esc(d.pieces[sl]) + '">' + I.slot(sl) + '</span>'; }).join('') + (p => '<span class="stpip' + (p.weapon ? ' on' : '') + '" title="' + esc(LL.WEAPONS[d.wep].name) + '">' + I.slot('weapon') + '</span><span class="stpip' + (p.art ? ' on' : '') + '" title="' + esc(LL.B19.ARTS[d.art].name) + '">' + I.svg(LL.B19.ARTS[d.art].icon) + '</span>')(LL.Loadout.setParts(k));
      return '<div class="strow' + (n ? ' live' : '') + '" style="--sc:' + d.color + '"><div class="sthead"><span class="stic">' + I.svg('set_' + d.icon + '_core') + '</span><b>' + esc(d.name) + (tgt === k ? ' <span class="tgtpip">TARGET</span>' : '') + '</b><span class="stn">' + n + '/7</span></div><div class="stpips">' + pips + '</div>' +
        LL.Loadout.setTiers(d).map(([k2, t]) => '<div class="stb' + (n >= k2 ? ' on' : '') + '"><span class="pc">' + k2 + '-PC</span>' + esc(t) + '</div>').join('') + '</div>';
    }).join('') + '</div>';
  }
  function perksHTML(it) {
    if (!it || !LL.SLOT_PERKS[it.slot]) return '';
    const P = LL.SLOT_PERKS[it.slot], have = LL.Loadout.itemPerks(it), ri = RI(it.rarity);
    const rows = have.map(p => '<div class="perk' + (p.tier === 'Mythic Unique' ? ' uq' : p.tier === 'Tactical' ? ' tac' : p.tier === 'Minor' ? ' mnr' : p.tier === 'Apex' ? ' apx' : '') + '"><span class="ptier">' + p.tier + '</span><b>' + esc(p.name) + '</b><small>' + esc(p.desc) + '</small></div>');
    if (ri < 1 && P.minor) rows.push('<div class="perk lock"><span class="ptier">Rare</span><b>' + esc(P.minor.name) + '</b><small>Unlocks at Rare rarity.</small></div>');
    if (ri < 2) rows.push('<div class="perk lock"><span class="ptier">Epic</span><b>' + esc(P.sig.name) + '</b><small>Unlocks at Epic rarity.</small></div>');
    if (ri < 3) rows.push('<div class="perk lock"><span class="ptier">Legendary</span><b>' + esc(P.tac.name) + '</b><small>Unlocks at Legendary rarity.</small></div>');
    if (ri < 4 && P.apex) rows.push('<div class="perk lock"><span class="ptier">Mythic</span><b>' + esc(P.apex.name) + '</b><small>Unlocks at Mythic rarity.</small></div>');
    return '<div class="perks"><label class="cap">Slot Perks</label>' + rows.join('') + '</div>';
  }
  const pips = n => '<span class="evp">' + [0, 1, 2, 3, 4].map(i => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</span>';
  function forgeHTML(sel) {
    const a = S().account, c = LL.SS_FORGE, ok = LL.Forge.canForge();
    let tracks = '';
    if (sel && gradeOf(sel) === 'ss') {
      const ev = sel.ev || { e: 0, v: 0 };
      const row = (k, nm, cls, desc) => {
        const cost = LL.Forge.trackCost(sel, k), can = LL.Forge.canTrack(sel, k), r = ev[k] | 0;
        return '<div class="trk ' + cls + '"><div class="trk-h"><b>' + nm + ' ' + LL.rank(r) + '</b>' + pips(r) + '</div><small>' + desc + '</small>' +
          '<button class="btn small" data-act="ssTrack" data-id="' + sel.id + ':' + k + '"' + (can ? '' : ' disabled') + '>' + (cost ? 'Advance · ' + (cost.solar || cost.voidc) + (k === 'e' ? ' Divine' : ' Void') : 'Track complete') + '</button></div>';
      };
      tracks = '<div class="tracks">' + row('e', 'Divine', 'sol', (LL.Grade.isSSS && LL.Grade.isSSS(sel) ? LL.sssTxt(sel) : LL.SS_TRACK_TXT).e) + row('v', 'Void', 'vd', (LL.Grade.isSSS && LL.Grade.isSSS(sel) ? LL.sssTxt(sel) : LL.SS_TRACK_TXT).v) + '</div>';
    }
    const opts = LL.SS_WEAPONS.map(id => { const wd = LL.WEAPONS[id]; return '<button class="fopt" data-act="ssForge" data-id="' + id + '"' + (ok ? '' : ' disabled') + ' style="--bc:' + wd.color + '"><span class="g">' + I.weapon(id) + '</span><span class="gcrest ss">SS</span><b>' + esc(wd.name) + '</b><small>' + esc(wd.cls || '') + '</small></button>'; }).join('');
    const have = (v, need) => '<b class="' + (v >= need ? 'okc' : 'noc') + '">' + U.fmt(v) + '</b>/' + U.fmt(need);
    return '<div class="forge"><div class="fhead"><label class="cap">Forge</label><span class="fcost">Divine ' + have(a.solar || 0, c.solar) + ' · Void ' + have(a.voidc || 0, c.voidc) + ' · Scrap ' + have(a.scrap, c.scrap) + '</span></div>' + tracks +
      '<div class="fopts">' + opts + '</div><small class="note">SS-Grade weapons are forged, never dropped: Mythic rarity, 12.5× stat curve, Lv.100 cap. Salvage S-Grade blueprints for Divine and Void Cores.</small></div>';
  }
  UI.showArmory = () => {
    G.state = 'menu'; UI.showHUD(false); UI.tab = 'armory';
    const sv = S(), g = LL.Gear.aggregate(sv), st = LL.Meta.preRunStats(), b = LL.Meta.bonus(), op = LL.Meta.operator();
    const atk = Math.round(100 * st.dmg * st.rate / (1 - st.cdr)), spd = Math.round(LL.MOVE * (1 + g.move + b.move));
    const f = UI.armFilter;
    const inv = LL.A18 ? LL.A18.sortInv(sv.inventory.slice(), sv.settings.invSort, score) : sv.inventory.slice().sort((x, y) => (score(y) - score(x)) || (y.lvl - x.lvl) || y.roll - x.roll); // v1.8: sort modes
    const list = inv.filter(i => f === 'all' || (f === 'grade' ? !!gradeOf(i) : f === 'set' ? !!(i.set || i.unique) : i.slot === f));
    const sel = sv.inventory.find(i => i.id === UI.armSel);
    const chip = (id, inner, title) => '<button class="chipb' + (f === id ? ' on' : '') + '" data-act="armFilter" data-id="' + id + '" title="' + title + '">' + inner + '</button>';
    const filt = chip('all', 'All', 'All') + LL.GEAR_SLOTS.map(s => chip(s, I.slot(s), GLYPH[s])).join('') + chip('charm', I.svg('charm_wartag'), 'Charms') + chip('grade', '<span class="gcrest s">S</span>', 'S / SS-Grade only') + chip('set', 'Sets', 'Set pieces and Mythic Uniques');
    const fusable = LL.V19 ? LL.V19.fusableCount() : ['common', 'rare'].reduce((n, r) => n + sv.inventory.filter(i => i.rarity === r && !LL.Gear.isEquipped(sv, i.id)).length, 0); // v1.9: Fuse All covers every unlocked item
    const doll = '<svg viewBox="-60 -70 120 140" class="dollsvg"><ellipse cx="4" cy="58" rx="40" ry="9" fill="#0008"/><polygon points="0,-46 40,-23 40,23 0,46 -40,23 -40,-23" fill="#16130c"/><polygon points="0,-40 34,-20 34,20 0,40 -34,20 -34,-20" fill="' + op.color + '"/><polygon points="0,-24 21,-12 21,12 0,24 -21,12 -21,-12" fill="#0004"/><rect x="10" y="-6" width="44" height="12" fill="#2a2414"/><circle r="7" fill="#fff4d6"/></svg>';
    const colL = '<div class="a3 a3-l"><label class="cap">Loadout</label><div class="paperdoll"><div class="col">' + ['weapon', 'core', 'plating'].map(slotHTML).join('') + '</div><div class="doll">' + doll + '<div class="opname">' + op.name + '<small>' + op.rig + '</small></div></div><div class="col">' + ['thruster', 'gauntlets', 'optics'].map(slotHTML).join('') + '</div></div>' +
      '<div class="ldock">' + rackHTML(true) + '<div class="totals ldt"><div><label>ATK</label><b>' + atk + '</b></div><div><label>HP</label><b>' + st.maxHp + '</b></div><div><label>SPD</label><b>' + spd + '</b></div><div><label>CRIT</label><b>' + Math.round(st.crit * 100) + '%</b></div><div><label>DR</label><b>' + Math.round(st.armor * 100) + '%</b></div><div class="pw"><label>POWER</label><b>' + LL.Meta.power(st) + '</b></div></div></div>' + // v1.6: stats beside the Talisman rack (v1.4 plate reverted)
      (UI.cmdTrackerHTML ? UI.cmdTrackerHTML() : '') + setTrackerHTML() + '</div>'; // v1.7: command sets (Crown Guard, Meridian Triad)
    const colM = '<div class="a3 a3-m"><label class="cap">Inspector</label>' + (UI.armMode === 'fuse' ? fusionHTML() : detailHTML(sel) + perksHTML(sel) + (UI.h.extraInspector ? UI.h.extraInspector(sel) : '')) + (sel && gradeOf(sel) === 'ss' ? '<button class="btn small" data-act="armTab" data-id="forge">Open Forge: Divine / Void tracks</button>' : '') + (UI.loadoutSheet ? UI.loadoutSheet(st, g, b) : '') + '</div>'; // v1.6: Loadout sheet fills the Inspector's open space
    const colR = '<div class="a3 a3-r"><div class="row spread"><label class="cap">Inventory</label><div class="row" style="gap:6px"><button class="btn small' + (UI.armMode === 'fuse' ? ' primary' : '') + '" data-act="armMode" data-id="' + (UI.armMode === 'fuse' ? 'gear' : 'fuse') + '">Fusion</button><button class="btn small" data-act="fuseAll"' + (fusable >= 3 ? '' : ' disabled') + ' title="Fuses everything it can: gear triples of any rarity, matching Talismans, Tech-Parts and Twin pairs. Equipped, locked and S / SS / SSS gear is never used.">Fuse All</button></div></div>' +
      '<div class="row filt">' + filt + '</div><div class="note" style="margin:6px 0">' + sv.inventory.length + ' items · Designs ' + sv.account.designs + '</div>' +
      '<div class="grid">' + (list.length ? list.map(tileHTML).join('') : '<div class="note">Nothing here. Open Supply Crates or extract with loot.</div>') + '</div></div>';
    // v1.2: dedicated Armory sub-tabs (Gear & Loadout | Relic Forge | Sets & Uniques)
    const at = UI.armTab || 'gear', tab = (id, n, extra) => '<button class="atab' + (at === id ? ' on' : '') + '" data-act="armTab" data-id="' + id + '">' + n + (extra || '') + '</button>';
    const tabs = '<div class="atabs"><h2>Armory</h2>' + tab('gear', 'Gear &amp; Loadout') + tab('forge', 'Forge', LL.Forge.canForge() ? '<i class="adot"></i>' : '') + tab('sets', 'Sets &amp; Uniques') + tab('tech', 'Tech-Parts', UI.techDot && UI.techDot() ? '<i class="adot"></i>' : '') + '</div>'; // v1.4: Weapon Mod Sockets
    const body = at === 'tech' && UI.techTabHTML ? UI.techTabHTML() : at === 'forge' && UI.forgeTabHTML ? UI.forgeTabHTML() : at === 'sets' && UI.setsTabHTML ? UI.setsTabHTML() : '<div class="arm3">' + colL + colM + colR + '</div>';
    show('<div class="frame wide armory">' + tabs + body + '</div>', '', true);
  };
  UI.h.forgeHTML = forgeHTML; UI.h.perksHTML = perksHTML; UI.h.setTrackerHTML = setTrackerHTML;

  // ================= Codex =================
  UI.codexTabs = [['evo', 'Evolution Recipes'], ['rarity', 'Rarity & Grade'], ['sets', 'Set Bonuses'], ['uniques', 'Mythic Uniques'], ['classes', 'Classes'], ['status', 'Status Effects'], ['bosses', 'Boss Mechanics'], ['enemies', 'Hostiles'], ['syn', 'Synergies'], ['mods', 'Gear Modifiers']];
  const STATUS_TXT = {
    grav: 'Level I: ×0.7 move and −10% max Hull. Level II: ×0.5 move and −25% max Hull (bosses take 40% of the Hull cut).',
    rupture: '+6% damage taken per stack, up to 5 stacks.',
    corrode: '+20% damage taken.',
    bleed: 'Damage over time that scales with wave, stacks up to 8.',
    shock: '+12% damage taken while active.'
  };
  const crow = (head, body, color, cls) => '<div class="cx-row' + (cls ? ' ' + cls : '') + '" style="--bc:' + (color || 'var(--line2)') + '"><div class="cx-h">' + head + '</div><div class="cx-b">' + body + '</div></div>';
  UI.codexBody = {
    evo: () => '<p class="note">Max a weapon to Lv.5 while holding its paired Support Module. Your next level-up draft offers the evolution. S and SS weapons evolve only as your equipped Primary.</p><div class="cx-evo">' +
      Object.values(LL.WEAPONS).filter(w => !w.retired).map(w => { const g = w.ss ? 'ss' : w.sgrade ? 's' : null; return '<div class="cx-evorow">' + (g ? UI.gradeCrest({ grade: g }) : '<span class="gcrest b">BASE</span>') + LL.Drafts.recipeHTML(w.id) + '</div>'; }).join('') + '</div>' +
      '<h3>Retired</h3>' + Object.values(LL.WEAPONS).filter(w => w.retired).map(w => '<div class="note">' + esc(w.name) + ': no longer offered in drafts; existing blueprints still work.</div>').join('') +
      '<h3>Unpaired Support Modules</h3><div class="recipe cx-chips">' + Object.values(LL.PASSIVES).filter(p => !LL.pairsOf(p.id).length).map(p => '<span class="rb p">' + I.passive(p.id) + '<b>' + esc(p.name) + '</b><i>' + esc(p.tag) + '</i></span>').join('') + '</div>',
    rarity: () => '<p class="note">Rarity sets the stat curve and level cap. Grade is a separate classification layered on top.</p>' +
      LL.RARITIES.map(r => crow('<span class="rsw" style="background:var(--' + r + ')"></span><b class="' + rc(r) + '">' + LL.RARITY_NAME[r] + '</b>', '<span class="kv"><i>Stats</i>×' + LL.RARITY_MUL[r].toFixed(2) + '</span><span class="kv"><i>Max Lv</i>' + LL.RARITY_MAXLVL[r] + '</span><span class="kv w"><i>Perks</i>' + esc(LL.RARITY_PERKS[r]) + '</span>', 'var(--' + r + ')')).join('') +
      '<h3>Equipment Grade</h3>' +
      crow(UI.gradeCrest({ grade: 's' }) + '<b>S-Grade</b>', '<span class="kv"><i>Stats</i>×' + LL.GRADES.s.mulBonus + ' on top of rarity</span><span class="kv"><i>Max Lv</i>+' + LL.GRADES.s.lvlBonus + '</span><span class="kv w"><i>Source</i>S-Grade and Apex Vault crates at any rarity, 50-pull guarantee, wishlist.</span>', LL.GRADES.s.color) +
      crow(UI.gradeCrest({ grade: 'ss' }) + '<b>SS-Grade</b>', '<span class="kv"><i>Stats</i>×' + LL.GRADES.ss.mul + '</span><span class="kv"><i>Max Lv</i>' + LL.GRADES.ss.maxLvl + '</span><span class="kv w"><i>Source</i>Forge only (' + LL.SS_FORGE.solar + ' Divine, ' + LL.SS_FORGE.voidc + ' Void, ' + U.fmt(LL.SS_FORGE.scrap) + ' Scrap). Always Mythic rarity. Divine and Void ranks I–V.</span>', LL.GRADES.ss.color),
    sets: () => '<p class="note">Sets roll on Epic+ gear. Bonuses count the five gear pieces. The signature weapon and artifact join once you wear two of them.</p>' +
      Object.values(LL.SETS).map(d => crow('<span class="stic" style="color:' + d.color + '">' + I.svg('set_' + d.icon + '_core') + '</span><b style="color:' + d.color + '">' + esc(d.name) + '</b>',
        '<div class="cx-pieces">' + Object.entries(d.pieces).map(([sl, n]) => '<span class="piece">' + I.slot(sl) + esc(n) + '</span>').join('') + '<span class="piece">' + I.slot('weapon') + esc(LL.WEAPONS[d.wep].name) + '</span><span class="piece">' + I.svg(LL.B19.ARTS[d.art].icon) + esc(LL.B19.ARTS[d.art].name) + '</span>' + '</div>' + LL.Loadout.setTiers(d).map(([k2, t]) => '<div class="stb on"><span class="pc">' + k2 + '-PC</span>' + esc(t) + '</div>').join(''), d.color)).join(''),
    uniques: () => '<p class="note">Mythic Uniques are Mythic rarity items with a named power. They replace the Awakened perk in their slot. ' + Math.round(LL.UNIQUE_CHANCE * 100) + '% of Mythic drops in a matching slot roll as the Unique.</p>' +
      Object.values(LL.UNIQUES).map(u => crow('<span class="stic" style="color:var(--mythic)">' + I.slot(u.slot) + '</span><span class="gcrest my">MYTHIC</span><b class="r-mythic">' + esc(u.name) + '</b>', '<span class="kv"><i>Slot</i>' + LL.SLOT_NAME[u.slot] + '</span><span class="kv w">' + esc(u.desc) + '</span>', 'var(--mythic)')).join(''),
    classes: () => Object.values(LL.OPERATORS).map(o => crow('<span class="rsw hex" style="background:' + o.color + '"></span><b>' + o.name + '</b><small>' + o.rig + '</small>', '<span class="kv w"><i>Base</i>' + esc(o.desc) + '</span><span class="kv w"><i>Trait</i>' + esc(o.trait || '') + '</span><span class="kv"><i>Unlock</i>' + (o.unlockLv > 1 ? 'Account Lv.' + o.unlockLv + ' or ' + o.cost + ' Scrap' : 'Available') + '</span>', o.color)).join(''),
    status: () => '<h3>Hostile Statuses</h3>' + Object.entries(LL.Status.DEF).map(([k, d]) => crow('<span class="rsw" style="background:' + d.color + '"></span><b>' + d.name + '</b>', '<span class="kv w">' + (STATUS_TXT[k] || '') + '</span>', d.color)).join('') +
      crow('<span class="rsw" style="background:#ff7a2a"></span><b>Scorched</b>', '<span class="kv w">Burn damage over time, scales with wave and your damage.</span>', '#ff7a2a') +
      crow('<span class="rsw" style="background:#c9ddd2"></span><b>Chilled / Frozen</b>', '<span class="kv w">Chilled slows movement. Frozen stops non-boss hostiles entirely.</span>', '#c9ddd2') +
      '<h3>Operator Debuffs</h3>' + Object.values(LL.Status.PDEF).map(d => crow('<span class="rsw" style="background:' + d.color + '"></span><b>' + d.name + '</b>', '<span class="kv w">' + esc(d.desc) + '. Cleansed by dashing or a Med-Pack.</span>', d.color)).join(''),
    bosses: () => '<h3>Commanders (every 5 waves)</h3>' + LL.BOSSES.filter(b => b.id !== 'crucible').map(b => crow('<b>' + esc(b.name) + '</b><small>Commander</small>', '<span class="kv w">' + esc(b.desc) + '</span><span class="kv"><i>Reward</i>Epic+ gear (Legendary+ from wave 10)</span>', b.color)).join('') +
      '<h3>Apex Commander (every ' + LL.APEX.every + ' waves)</h3>' + crow('<b>Apex</b><small>Scheduled</small>', '<span class="kv"><i>HP</i>×' + LL.APEX.hpMul + '</span><span class="kv"><i>DR</i>+' + Math.round(LL.APEX.dr * 100) + '%</span><span class="kv"><i>Cadence</i>' + Math.round((1 - LL.APEX.cadence) * 100) + '% faster</span><span class="kv w"><i>Reward</i>+' + LL.APEX.keys + ' Keys, +' + LL.APEX.designs + ' Designs, ' + LL.APEX.gear + ' Legendary+ drops</span>', 'var(--mythic)') +
      '<h3>Raid Boss</h3>' + LL.BOSSES.filter(b => b.id === 'crucible').map(b => crow('<b>' + esc(b.name) + '</b><small>Raid</small>', '<span class="kv w">' + esc(b.desc) + '</span>', b.color)).join('') +
      '<p class="note">After a commander kill: Extract Now, or Push Deeper for +25% higher-rarity weighting (stacking). All bosses carry ' + Math.round(LL.BOSS_ARMOR * 100) + '% flat damage reduction.</p>'
  };

  // ================= actions =================
  Object.assign(A, {
    rlSkip: () => { if (rl) rl.skip = true; },
    wish: el => { const cr = S().crates, id = el.dataset.id; cr.wishlist = cr.wishlist === id ? null : (LL.S_WEAPONS.includes(id) ? id : null); LL.Save.save(); LL.Audio.play('perk'); UI.showCrates(); },
    openCrate: el => { const [t, n] = el.dataset.id.split(':'); const res = LL.Crates.open(t, +n); if (res) { res.type = t; UI.showReveal(res); } else { LL.Audio.play('deny'); UI.showCrates(); } },
    ssForge: el => { const it = LL.Forge.forge(el.dataset.id); if (it) { LL.Audio.play('forge'); UI.toast('Forged: ' + it.name); UI.armSel = it.id; UI.armMode = 'gear'; } else { LL.Audio.play('deny'); UI.toast(S().inventory.length >= LL.Gear.INV_CAP ? 'Inventory full' : 'Not enough Cores or Scrap'); } UI.showArmory(); },
    ssTrack: el => { const [id, k] = el.dataset.id.split(':'), it = S().inventory.find(i => i.id === id); if (it && LL.Forge.upTrack(it, k)) LL.Audio.play('forge'); else LL.Audio.play('deny'); UI.showArmory(); },
    armFilter: el => { UI.armFilter = el.dataset.id; UI.armMode = UI.armMode === 'fuse' ? 'fuse' : 'gear'; UI.showArmory(); }
  });
})(window.LL);
