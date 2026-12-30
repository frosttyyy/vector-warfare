// VECTOR WARFARE v2.7.0 — the Codex as an index: sections on the left, every entry as a picture tile, one large entry on the right.
// The pages themselves (UI.codexPages) stay plain HTML written by many files; this file reads a finished page and lays it out,
// so an entry added to any page shows up here by itself. A picture is found by name (picOf); entries without one use their icon.
// Loads after scene31.js.
(function (LL) {
  const { UI, U, Pic } = LL, A = UI.A, esc = U.esc, low = s => String(s || '').toLowerCase().replace(/[’']/g, '').trim(), play = n => LL.Audio.play(n);
  const mk = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html) e.innerHTML = html; return e; };
  const sel = UI.cxSel = {}; // page id -> { s: section title, e: { section title: entry name } }

  // ---------------- name -> picture ----------------
  let NAMES = null;
  const names = () => {
    if (NAMES) return NAMES; const N = NAMES = {}, put = (n, p) => { n = low(n); if (n && !N[n]) N[n] = p; }, cap = s => 'foe:' + s;
    for (const k in LL.WEAPONS) put(LL.WEAPONS[k].name, 'gun:' + k); for (const k in LL.PASSIVES) put(LL.PASSIVES[k].name, 'mod:' + k);
    for (const k in LL.B19.ARTS) put(LL.B19.ARTS[k].name, 'arti:' + k); for (const k in LL.SETS) put(LL.SETS[k].name, 'suit:' + k); for (const k in LL.UNIQUES) put(LL.UNIQUES[k].name, 'piece:u_' + k + '/' + LL.UNIQUES[k].slot);
    for (const k in LL.TECH_PARTS) put(LL.TECH_PARTS[k].name, 'part:' + k); for (const k in LL.OVERDRIVE) put(LL.OVERDRIVE[k].name, 'gun:' + LL.OVERDRIVE[k].w);
    for (const b of LL.BOSSES) put(b.name, 'boss:' + b.id); for (const s of LL.SECTORS) put(s.name, 'sector:' + s.id);
    for (const k in LL.ENEMIES) put(LL.ENEMIES[k].name, cap(k)); for (const k in LL.VARIANTS) put(LL.VARIANTS[k].name, cap(LL.VARIANTS[k].base + '@' + LL.VARIANTS[k].color));
    for (const k in LL.B19.SPEC) put(LL.B19.SPEC[k].name, 'spec:' + k); for (const k in LL.F22.SQUADS) put(LL.F22.SQUADS[k].name, 'foes:' + k); for (const k in LL.F22.TANK) put(LL.F22.TANK[k].name, 'field:' + k); for (const k in LL.F22.OBJ) put(LL.F22.OBJ[k].name, 'field:' + k);
    for (const k in LL.H32.DEF) put(LL.H32.DEF[k].name, 'haz:' + k);
    for (const [n, p] of [['Mag-Rail Currents', 'tele:line'], ['Slag Surges', 'tele:line'], ['Distortion Rifts', 'tele:circle'], ['Crown Guard', 'gun:sovereign'], ['Meridian Triad', 'gun:nullmeridian'], ['Terminus', 'sat:x'], ['Rotation', 'mode:rush'], ['Raid clock', 'mode:raid'], ['Dungeon Expedition', 'mode:dungeon'], ['Supply Crates', 'bay:techc'], ['Secondary slot', 'gun:scatter'], ['Line / lane', 'tele:line'], ['Circle / safe cell', 'tele:circle'], ['Ring / wave', 'tele:ring'], ['Sweep beam', 'tele:sweep'], ['Seeker missile', 'tele:seek'], ['Canister rewards', 'field:can'], ['MINI-BOSSES', 'boss:mini'], ['Artifact strength', 'arti:gunsight'], ['Extinction', 'threat:5'], ['Swarm Mode', 'mode:swarm'], ['Raid cycles', 'mode:raid']]) put(n, p);
    return N;
  };
  const SLOTS = { 'primary weapon': 'gun:pulse', core: 'piece:std/core', plating: 'piece:std/plating', thruster: 'piece:std/thruster', gauntlets: 'piece:std/gauntlets', optics: 'piece:std/optics' };
  // sections whose entries share names with something else, or have no art of their own: the thing each one is about
  const kv = t => { const o = {}; for (const l of t.split(';')) { const i = l.indexOf('='); o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } return o; };
  const ABOUT = [
    [/weekly/, kv('hardened plating=foe:aegis;forced march=foes:hunters;packed front=foes:line;officer corps=boss:toll;iron officers=boss:juggernaut;volatile cores=foe:hopper;field rationing=mod:tank;stripped armor=part:breach;hot bus=mod:capacitor;supply windfall=field:can;hot barrels=mod:coil;light frame=mod:servo;combat study=mod:sensor')],
    [/dungeon expedition/, kv('hardened cells=mod:containment;chain feed=mod:coil;hot-loaded rounds=mod:thermite;keen-eye optics=mod:optics;field plating=piece:std/plating;breaching charge=part:breach;salvage drip=mod:magnet;overpressure=mod:tank;finisher protocol=card:s/execute;bulkhead field=field:wall;scrappers cut=card:s/fieldsalvage;overclocked servos=mod:servo;volatile atmosphere=field:fuel;reinforced bulkheads=field:wall;emergency lighting=mode:dungeon;short rations=field:crate;elite cell=foe:aegis;quiet deck=foe:stalker')],
    [/marked/, kv('bracket fire=tele:circle;pinning lances=tele:line;seeker pack=tele:seek')],
    [/^overdrive/, kv('charging=card:s/overloop;burst=card:s/overflow')],
    [/./, kv('segmented armor gates=boss:colossus;adaptive frequency shields=foe:aegis;null field=boss:nullarch;apex commander=boss:vulcan9;commander armour=boss:juggernaut;sector 04–06 commanders=boss:halberd;twin fusion=gun:nullmeridian;overcrit=mod:optics;fragments and drops=arti:tungsten;tree layout=spec:baseline+;build presets=gun:sovereign;end-game xp=mode:raid;threat lock=threat:4;operation length=mode:swarm')]
  ];
  const picOf = (sec, name, card) => {
    const n = low(name), s = low(sec);
    if (/status|debuff/.test(s)) { if (!Pic.hasStat(n)) return null; const c = /#[0-9a-f]{6}/i.exec(card.getAttribute('style') || ''); return 'stat:' + n + '@' + (c ? c[0].slice(1) : 'd23a50') + (/operator/.test(s) ? '@op' : ''); }
    if (/command ranks/.test(s)) { const T = LL.T18.TRACKS, k = Object.keys(T).find(x => low(T[x].name) === n); return k ? 'rank:' + k : null; }
    if (/operator classes|class mastery/.test(s)) { const k = Object.keys(LL.OPERATORS).find(x => n.startsWith(low(LL.OPERATORS[x].name))); return k ? 'op:' + k : null; }
    if (/slot (perks|mastery)|gear modifiers/.test(s)) return SLOTS[n] || null;
    if (/named mythic kits/.test(s)) return SLOTS[card.dataset.slot] || null;
    if (s === 'cover') { if (n === 'blast screen') return 'field:wall'; if (n === 'supply crate') return 'field:crate'; }
    if (/routes|deployment terms/.test(s)) return null; // these keep the icons they have on Deploy
    if (/ascendant perks/.test(s)) { const c = card.querySelector('.cls'); return SLOTS[low((c ? c.textContent : '').split(' · ')[0])] || null; }
    for (const [re, M] of ABOUT) if (re.test(s) && M[n]) return M[n];
    if (/synerg|kill chain/.test(s)) { const k = Object.keys(LL.SYNERGIES).find(x => low(LL.SYNERGIES[x].name) === n); return k ? 'card:s/' + k : null; }
    const p = names()[n]; return p ? (/^(suit|spec):/.test(p) ? p + '+' : p) : null; // "+": shown complete, whatever you own
  };

  // ---------------- reading a page ----------------
  const card = (name, sub, body, col) => { const c = mk('div', 'ccard'); if (col) c.style.setProperty('--bc', col); c.innerHTML = '<div class="cch"><div><b>' + name + '</b>' + (sub ? '<small class="cls">' + sub + '</small>' : '') + '</div></div>' + body; return c; };
  const entry = (c, over) => { const b = c.querySelector('.cch b') || c.querySelector('b'), raw = b ? b.textContent.trim() : '', nm = raw === raw.toUpperCase() && raw.length > 3 ? raw.toLowerCase().replace(/(^|[\s"“(-])([a-z])/g, (m, p, x) => p + x.toUpperCase()).replace(/"/g, '').replace(/\bIx\b/, 'IX') : raw, cl = c.querySelector('.cls'), ic = c.querySelector('.ccic svg,.stdot20 svg'); if (b && nm !== raw) b.textContent = nm; return Object.assign({ el: c, name: nm, raw, sub: cl ? cl.textContent.trim() : '', ic: ic ? ic.outerHTML : '', col: c.style.getPropertyValue('--bc') || '#c9a45c' }, over); };
  function read(body, page) {
    const S = []; let cur = null; const open = (t, sub) => { cur = { t, sub: sub || '', ents: [], rest: [] }; S.push(cur); return cur; };
    for (const e of [...body.children]) {
      if (e.matches('.sort20')) { body._sort = e; continue; }
      if (e.matches('.cxsec')) { const h = e.querySelector('h3'), n = e.querySelector('.note'); open(h ? h.textContent.trim() : '', n ? n.innerHTML : ''); continue; }
      if (e.tagName === 'H3') { open(e.textContent.trim()); continue; }
      if (!cur) open('Overview');
      if (e.matches('.cgrid')) for (const c of [...e.children]) cur.ents.push(entry(c));
      else if (e.matches('.cx-row')) { const h = e.querySelector('.cx-h'), b = h.querySelector('b'), nm = (b || h).textContent.trim().replace(/^(MYTHIC|LEGENDARY|EPIC)(?=\S)/, ''), sl = Object.keys(LL.MYTHIC_NAMES).find(k => LL.MYTHIC_NAMES[k].some(x => low(x) === low(nm))), c = card(esc(nm), sl ? LL.SLOT_NAME[sl] : '', '<div class="cxr31">' + e.querySelector('.cx-b').innerHTML + '</div>', e.style.getPropertyValue('--bc')); if (sl) c.dataset.slot = sl; cur.ents.push(entry(c)); }
      else if (e.matches('.recipe')) for (const x of e.querySelectorAll('.rb')) { const b = x.querySelector('b'), nm = b ? b.textContent.trim() : '', k = Object.keys(LL.PASSIVES).find(q => LL.PASSIVES[q].name === nm), i = x.querySelector('i'); cur.ents.push(entry(card(esc(nm), i ? i.textContent : 'Support Module', '<p>' + esc(k ? LL.PASSIVES[k].desc : '') + '</p>'))); }
      else if (e.matches('.wkm24')) for (const li of e.children) { const b = li.querySelector('b'), t = li.querySelector('small'), bad = li.matches('.bad'); cur.ents.push(entry(card(b.textContent, bad ? 'Helps the hostiles' : 'Helps you', '<p>' + (t ? t.innerHTML : '') + '</p>', bad ? '#d23a50' : '#8fbf4a'), { ic: UI.glyph('core') })); }
      else if (e.matches('.tl20t')) { // a tier list row becomes a tile with its letter; the numbers go into the entry
        const head = [...e.rows[0].cells].map(x => x.textContent); for (const r of [...e.rows].slice(1)) { const t = [...r.cells].map(x => x.textContent.trim()), id = Object.keys(LL.WEAPONS).find(k => LL.WEAPONS[k].name === t[1]), w = LL.WEAPONS[id] || {}; cur.ents.push(entry(card(esc(t[1]), esc(w.cls || ''), '<p>' + (t[0] === '—' ? 'Not ranked yet. Finish a run with it.' : 'Tier ' + t[0] + ' in its group.') + '</p>' + UI.cx.kt(head.slice(2).map((h, i) => [h, t[i + 2]])), w.color), { tier: t[0], sub: t[2] === '—' ? 'Your runs only' : t[2] })); }
      } else cur.rest.push(e);
    }
    for (const s of S) for (const r of s.rest) for (const td of r.querySelectorAll('td:first-child')) { const [x, y] = td.children; if (y && low(x.textContent) === low(y.textContent)) x.remove(); } // the rarity badge next to the same word
    return S.filter(s => s.ents.length || s.rest.length || s.sub);
  }

  // ---------------- the screen ----------------
  let now = null;
  const pic = (s, e, cls) => { const p = e.pic === undefined ? (e.pic = picOf(s.t, e.raw, e.el)) : e.pic; return p ? Pic.html(p, cls, cls === 'cxp31' ? ' data-idle="1"' : '') : '<span class="cxg31 ' + cls + '">' + (e.ic || UI.glyph('core')) + '</span>'; };
  const colsFor = n => n <= 3 ? 3 : n <= 8 ? 4 : n <= 15 ? 5 : 6;
  function showEntry() {
    const { root, sec, st } = now, d = root.querySelector('.cxd31'); if (!d) return; const e = sec.ents.find(x => x.name === st.e[sec.t]) || sec.ents[0]; if (!e) return; st.e[sec.t] = e.name;
    for (const b of root.querySelectorAll('.cxt31 button')) { const on = b.dataset.id === e.name; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    d.innerHTML = '<div class="cxv31">' + pic(sec, e, 'cxb31') + '</div>'; d.style.setProperty('--bc', e.col); const c = e.el; c.classList.add('cxe31'); c.style.zoom = ''; d.append(c);
    const v = d.firstChild; let H = root.matches('.sheet') ? 220 : 474; v.style.height = H + 'px'; while (d.scrollHeight > d.clientHeight + 1 && H > 96) { H -= 16; v.style.height = H + 'px'; } let z = 1; while (d.scrollHeight > d.clientHeight + 1 && z > 0.72) c.style.zoom = z -= 0.04;
  }
  function showSection() {
    const { root, S, st, sort, page } = now, i = Math.max(0, S.findIndex(s => s.t === st.s)), sec = now.sec = S[i], main = root.querySelector('.cxm31'), n = sec.ents.length, cols = colsFor(n); st.s = sec.t;
    for (const b of root.querySelectorAll('.cxn31 button')) { const on = b.dataset.id === sec.t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    main.innerHTML = '<header><h3>' + esc(sec.t) + '</h3>' + (sec.sub ? '<p>' + sec.sub + '</p>' : '') + '</header>'; if (sort && (i === 0 || page === 'tier')) main.firstChild.append(sort);
    if (n) { const subs = n <= 18 && (n < 2 || sec.ents.some(e => e.sub !== sec.ents[0].sub)); /* one word on every tile says nothing */ const g = mk('div', 'cxt31' + (n > 18 ? ' many' : n <= 4 ? ' few' : '')); g.style.setProperty('--n', cols); g.style.setProperty('--r', Math.ceil(n / cols)); g.innerHTML = sec.ents.map(e => '<button data-act="cxEnt" data-id="' + esc(e.name) + '" style="--bc:' + e.col + '" aria-pressed="false">' + pic(sec, e, 'cxp31') + (e.tier ? '<em class="t-' + (e.tier === '—' ? 'x' : e.tier) + '">' + e.tier + '</em>' : '') + '<span><b>' + esc(e.name) + '</b>' + (subs && e.sub ? '<small>' + esc(e.sub.split(' · ')[0]) + '</small>' : '') + '</span></button>').join(''); main.append(g); }
    if (sec.rest.length) { const r = mk('div', 'cxx31'); r.append(...sec.rest); main.append(r); }
    root.classList.toggle('wide', !n); root.querySelector('.cxd31').hidden = !n; if (n) showEntry();
  }
  A.cxSec = el => { if (!now) return; now.st.s = el.dataset.id; play('navswipe'); showSection(); };
  A.cxEnt = el => { if (!now) return; now.st.e[now.sec.t] = el.dataset.id; play('ui'); showEntry(); };

  const base = UI.arr26; UI.arr26 = (scr, f) => {
    if (base) base(scr, f); if (!f.classList.contains('codex3')) return; const body = f.querySelector('.cxbody'); if (!body) return;
    const page = UI.codexTab, S = read(body, page); if (!S.length) return; const root = mk('div', 'cx31' + (S.length < 2 ? ' solo' : '') + (scr.classList.contains('docked') ? '' : ' sheet'));
    root.innerHTML = '<nav class="cxn31" role="tablist" aria-label="Sections">' + S.map(s => '<button role="tab" data-act="cxSec" data-id="' + esc(s.t) + '"><span>' + esc(s.t) + '</span>' + (s.ents.length ? '<i>' + s.ents.length + '</i>' : '') + '</button>').join('') + '</nav><div class="cxm31"></div><aside class="cxd31"></aside>';
    const st = sel[page] || (sel[page] = { s: '', e: {} }), sort = body._sort; body.replaceWith(root); now = { root, S, st, sort, page }; showSection();
  };
})(window.LL);
