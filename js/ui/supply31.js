// VECTOR WARFARE v2.7.0 — Crates and the Operator tab of Deploy, laid out like the newer screens: a shelf to pick from, one large panel below.
// Both read the finished screen (ui3/ui7/ui10 for crates, ui4 for operators) and move its live buttons, so every action stays where it was coded.
// Loads after codex31.js.
(function (LL) {
  const { UI, U, Pic } = LL, A = UI.A, S = () => LL.Save.data, esc = U.esc, play = n => LL.Audio.play(n), pc = v => Math.round(v * 1000) / 10 + '%';
  const mk = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };

  // the two crate notes still quoted chances from before the long-term balance pass
  Object.assign(LL.CRATES.sgrade, { desc: 'Military-grade. Epic+ within ' + LL.PITY_EPIC + ', Mythic within ' + LL.PITY_MYTHIC + ', an S-Grade weapon within ' + LL.PITY_S + ' (wishlist applies).' });
  Object.assign(LL.CRATES.vault, { desc: 'Epic+ only. Mythic within ' + LL.PITY_VAULT + ' pulls, and it shares the ' + LL.PITY_S + '-pull S-Grade guarantee.' });

  // ================================================================ Crates ================================================================
  const TYPES = ['ordnance', 'sgrade', 'vault', 'techc'];
  const std = () => Object.keys(LL.WEAPONS).filter(k => { const w = LL.WEAPONS[k]; return !w.retired && !w.sgrade && !w.ss && !w.sss && !w.ult && !LL.S_WEAPONS.includes(k) && !(LL.SS_WEAPONS || []).includes(k) && k !== 'nullmeridian' && k !== 'escapement'; });
  const inside = k => k === 'techc' ? Object.keys(LL.TECH_PARTS).map(p => ['part:' + p, LL.TECH_PARTS[p].name]) : k === 'ordnance' ? std().slice(0, 8).map(w => ['gun:' + w, LL.WEAPONS[w].name])
    : LL.S_WEAPONS.map(w => ['gun:' + w, LL.WEAPONS[w].name]).concat(Object.entries(k === 'vault' ? LL.UNIQUES : LL.SETS).slice(0, 4).map(([q, d], i) => k === 'vault' ? ['piece:u_' + q + '/' + d.slot, d.name] : ['piece:' + q + '/' + ['core', 'plating', 'gauntlets', 'optics'][i], d.pieces[['core', 'plating', 'gauntlets', 'optics'][i]]]));
  const share = k => { // what one pull turns into, from the same numbers the roll uses
    if (k === 'techc') return [[LL.V16.TECH_CRATE.per + '', 'Tech-Parts per crate'], ['8', 'designs, any socket']]; const d = LL.CRATES[k], s = LL.SGRADE_CHANCE[k] || 0, c = (1 - s) * LL.CHARM_CRATE_CHANCE, w = (1 - s - c) * (d.weaponChance || LL.CRATE_WEAPON_CHANCE);
    return [...(s ? [[pc(s), 'S-Grade weapon']] : []), [pc(w), 'Weapon blueprint'], [pc(1 - s - c - w), 'Gear'], [pc(c), 'Charm'], ['+' + (d.designs || (k === 'sgrade' ? 2 : 1)), 'Weapon Designs']];
  };
  const crates = f => {
    const q = s => f.querySelector(s), host = q('.cbanners'), B = Object.fromEntries(TYPES.map(k => [k, q('.cbanner.' + k)])); if (!host || !B.sgrade) return; const w = S().crates.wishlist; if (!TYPES.includes(UI.crSel)) UI.crSel = 'sgrade';
    const bal = q('.cbal'); if (bal) for (const e of [...bal.children]) if (e.tagName === 'SPAN') e.remove(); // the top bar already shows both
    const shelf = mk('div', 'cs31s', TYPES.map(k => { const d = k === 'techc' ? LL.V16.TECH_CRATE : LL.CRATES[k], p = k === 'techc' ? LL.V16.techPrice(1) : LL.Crates.price(k, 1); return '<button data-act="crPick" data-id="' + k + '" class="c-' + k + '">' + Pic.html('bay:' + k, 'csp31') + '<span><b>' + esc(d.name) + '</b><small' + (p.ok ? '' : ' class="no"') + '>' + (p.keys ? p.keys + ' Key' + (p.keys > 1 ? 's' : '') : U.fmt(p.scrap) + ' Scrap') + '</small></span></button>'; }).join(''));
    const stage = mk('div', 'cst31'), row = s => { const r = mk('div', 'crw31'); r.append(...[...s].filter(Boolean)); return r; };
    for (const k of TYPES) {
      const b = B[k], z = s => b.querySelector(s), all = s => [...b.querySelectorAll(s)], p = mk('section', 'cpn31 c-' + k); p.dataset.k = k; const d = k === 'techc' ? LL.V16.TECH_CRATE : LL.CRATES[k];
      const a = mk('div', 'cin31', '<h3>' + esc(d.name) + '</h3><p>' + esc(d.desc) + '</p><div class="cig31">' + inside(k).map(([pic, n]) => '<span title="' + esc(n) + '">' + Pic.html(pic, 'cip31', ' data-idle="1"') + '<b>' + esc(n) + '</b></span>').join('') + '</div><div class="csh31">' + share(k).map(([v, l]) => '<span><b>' + v + '</b>' + l + '</span>').join('') + '</div>');
      const o = mk('div', 'cod31', '<h4>Rarity per pull</h4>'); const od = z('.odds2'); if (od) o.append(od); const pit = all('.cpity,.pity'); if (pit.length) { o.append(mk('h4', '', 'Guarantees'), row(pit)); } else o.append(mk('p', 'note', 'No guarantee counter on this crate.'));
      const g = mk('div', 'cgo31'), bt = z('.cbtns'); if (bt) g.append(bt); p.append(a, o, g); stage.append(p);
      const au = z('.auto18') || (bt && bt.querySelector('.auto18')), stop = q('.ao18'); if (au && stop) { const c = k === UI.crSel || !UI.crSel ? stop : null; g.append(au); if (c) g.append(c); }
    }
    const stop = q('.ao18') || stage.querySelector('.ao18'), pick = k => { UI.crSel = k; for (const b of shelf.children) { const on = b.dataset.id === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } for (const p of stage.children) { p.hidden = p.dataset.k !== k; if (!p.hidden && stop && k !== 'techc') p.querySelector('.cgo31').append(stop); } if (stop && k === 'techc') stop.remove(); }; crates.pick = pick;
    const wish = q('.wish2'); if (wish) { for (const b of wish.querySelectorAll('.wcard')) { const g = b.querySelector('.g'), t = b.querySelector('.gtag'), e = b.querySelector('em'); if (g) g.outerHTML = Pic.html('gun:' + b.dataset.id, 'wgp31'); if (t) t.remove(); if (e) e.textContent = b.dataset.id === w ? 'Your wish' : 'Set as wish'; } }
    const src = [...f.querySelectorAll('.note')].pop(); host.replaceWith(shelf, stage); if (wish) stage.after(wish); if (src && src.parentElement === f) { src.classList.add('csn31'); const h = q('.row.spread'); if (h) h.querySelector('h2').after(src); } pick(UI.crSel);
  };
  A.crPick = el => { if (crates.pick) { crates.pick(el.dataset.id); play('ui'); } };

  // ================================================================ Operators ================================================================
  const cap = s => s[0] + s.slice(1).toLowerCase();
  const operators = f => {
    const ops = f.querySelector('.dops'); if (!ops) return; const sv = S(), cur = sv.armory.operator, IDS = Object.keys(LL.OPERATORS), O = {};
    for (const c of [...ops.querySelectorAll('.dop')]) { const b = c.querySelector('[data-id]'); if (b) O[b.dataset.id] = c; } if (!UI.opSee || !O[UI.opSee] || LL.Save.opUnlocked(UI.opSee)) UI.opSee = cur;
    const row = mk('div', 'ows31', IDS.filter(k => O[k]).map(k => { const o = LL.OPERATORS[k], un = LL.Save.opUnlocked(k); return '<button class="dop31' + (k === cur ? ' dep' : '') + (un ? '' : ' lock') + '" style="--oc:' + o.color + '" data-act="' + (un && k !== cur ? 'setOp' : 'opSee') + '" data-id="' + k + '">' + Pic.html('op:' + k, 'owp31') + '<span><b>' + esc(cap(o.name)) + '</b><small>' + (k === cur ? 'Deployed' : un ? 'Lv.' + LL.B19.opLevel(k) : 'Locked') + '</small></span></button>'; }).join('')), box = mk('div', 'owd31');
    const see = k => {
      UI.opSee = k; const o = LL.OPERATORS[k], c = O[k], ab = LL.Q23 && LL.Q23.ABIL[k], perks = [...c._p || (c._p = [...c.querySelectorAll('.perk')])], btn = c._b || (c._b = c.querySelector('.btn')), note = c._n || (c._n = c.querySelector('.note')), prof = c._o || (c._o = c.querySelector('.oprof')); for (const b of row.children) { b.classList.toggle('on', b.dataset.id === k); b.setAttribute('aria-pressed', b.dataset.id === k); }
      const lv = LL.B19.opLevel(k), un = LL.Save.opUnlocked(k), skill = perks.find(p => p.matches('.ab23')), rest = perks.filter(p => p !== skill);
      box.style.setProperty('--oc', o.color); box.innerHTML = '<div class="owv31">' + Pic.html('op:' + k, 'owb31') + '<div class="own31"><h3>' + esc(cap(o.name)) + '</h3><small>' + esc(o.rig) + '</small></div></div><div class="owm31"><div class="owt31"></div><div class="owk31">' + Pic.html('abil:' + k, 'owa31') + '</div></div><div class="owr31"></div>';
      const T = box.querySelector('.owt31'), K = box.querySelector('.owk31'), R = box.querySelector('.owr31'); if (prof) T.append(prof); T.append(mk('div', 'owl31', '<b>Lv.' + lv + '</b><span>Specialization level</span><button class="btn small" data-act="opSpec" data-id="' + k + '">Open tree</button>')); if (skill) K.append(skill); R.append(...rest);
      if (!un && btn) { const w = mk('div', 'owu31'); w.append(btn); if (note) w.append(note); R.append(w); }
    };
    operators.see = see; ops.replaceChildren(row, box); see(UI.opSee);
  };
  A.opSee = el => { if (operators.see) { operators.see(el.dataset.id); play('ui'); } };
  A.opSpec = el => { UI.specOp = el.dataset.id; UI.tab253.build = 'class'; UI.armTab = 'build'; play('navswipe'); UI.showArmory(); };

  const base = UI.arr26; UI.arr26 = (scr, f) => { if (base) base(scr, f); if (f.classList.contains('crates2')) crates(f); else if (f.classList.contains('dep3')) operators(f); };
})(window.LL);
