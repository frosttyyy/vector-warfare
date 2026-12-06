# AGENTS.md — VECTOR WARFARE

**Locate the build first.** Current source lives in `vector-warfare/v1.3/` (v1.2 and v1.1 kept beside it as previous releases). The GitHub repo `frosttyyy/vector-warfare` mirrors the newest build at its root (index.html, js/, css/, AGENTS.md); `main` = last shipped version, new versions land through a branch + PR. Keep both this file and the repo updated on every task. If that folder is missing, check other `vector-warfare/v*.*/` folders (then `v0.*`, `v1.*`, `vector-warfare*`, legacy `last-light*`, `*.zip`) and work in the newest one. `last-light/v0.3` is retired. Never start a fresh rewrite because a folder name differs.

## 1. Protected (do not alter without explicit user permission)
- **Identity:** browser 2D top-down roguelite survival shooter titled `VECTOR WARFARE`. Grounded military-industrial sci-fi: charcoal steel plates, stencil markings, hazard stripes, amber/brass player, warm additive glow. Palette lives in `LL.PAL` (`js/core/defs.js`): charcoal, amber, crimson, arc-blue (lightning only), solar-gold. No purple/neon-cyan "AI-slop" UI palettes.
- **Naming:** punchy grounded designations (model numbers, unit names). Never Aegis, Void-Strider, Valkyrie, Phoenix or similar fantasy/cliché names for new content. Item ids stay stable for saves; display names are remapped in `sanitize()` (`SET_NAME_REMAP`, charm name refresh). Legacy ids such as `aegis`, `valkyrie`, `void` survive as internal keys only.
- **Clean UI:** never show raw markdown (`**`, `[x]`, brackets) in cards, tooltips or Codex. Use styled HTML badges and centred vector icons (`.recipe`/`.rb` badges, `.gcrest` crests, `.stb`/`.pc` set badges, `.perk`/`.ptier`).
- **Modes (all four must keep working):** Sector Ops (`settings.mode = 'sector'`), Boss Raid (`'raid'`), Swarm (`'swarm'`), Dungeon Expedition (`'dungeon'`).
- **Simultaneous weapons:** no manual switching. Primary = equipped weapon blueprint; drafted weapons fire alongside on their own cooldowns. Targeting `auto | autofire | manual` (`G.aim()`).
- **Evolutions:** `[Weapon Lv.5] + [paired module, any level] = [Evolved]`, offered as a forced draft card. Resolve pairings with `LL.pairsOf(passiveId)`. Cards and Codex render recipes with `LL.Drafts.recipeHTML(wid, {wOk, pOk, live})`. Singularity Projector is `retired` (excluded from drafts and random drops; old blueprints still work).

## 2. Rarity vs Grade (v1.1)
Rarity and Grade are separate. **Never add a new rarity tier.** New "unique/exotic" concepts convert to an existing rarity plus a grade or a Unique flag.

| Rarity | Colour | Stat mul (`RARITY_MUL`) | Max Lv (`RARITY_MAXLVL`) | Perks |
|---|---|---|---|---|
| Common | #8e96a0 | 1.00× | 10 | none |
| Rare | #3b82f6 | 1.65× | 20 | 1 minor roll |
| Epic | #a855f7 | 2.75× | 35 | Signature slot perk |
| Legendary | #eab308 | 4.60× | 50 | + Tactical slot perk |
| Mythic | #ef4444 | 7.80× | 70 | Awakened (Signature ×1.5) or a Mythic Unique |

- **S-Grade** (`item.grade = 's'`, `LL.GRADES.s`): classification on any rarity, ×1.18 on top of rarity, +10 max level. Weapons (`LL.S_WEAPONS`): X-12 Blackwell (`voidcore`), K-9 Maelstrom (`glaive`), M84 Ballista (`chrono`), G7 Hammerfall (`mortar`). Equip-only: they enter drafts only as the Primary.
- **SS-Grade** (`grade = 'ss'`, always Mythic rarity): 12.5× fixed curve, Lv.100. VX-00 Sovereign (`sovereign`) and VX-09 Cataclysm (`cataclysm`), `LL.SS_WEAPONS`. Never dropped, forged only. `item.ev = {e, v}` holds Solar E1–E5 and Void V1–V5 (`LL.SS_TRACK` costs 4/6/9/13/18 per rank). Runtime reads `G.ss`.
- Helpers: `LL.Grade.of(it)`, `LL.Grade.mul(it)`, `LL.Grade.maxLvl(it)`.
- UI: `UI.gradeCrest(it)` (S / SS / MYTHIC), `UI.rarityClass(it)` (`r-ss` shimmer for SS), `UI.borderClass(it)`.

## 3. Loadout systems
- **6 weapon/gear slots:** `weapon`, `core`, `plating`, `thruster`, `gauntlets`, `optics`, plus the Talisman rack (2 charm slots, 3rd at Account Lv.10 or after a Core Ascension).
- **Classes (`LL.OPERATORS`):** DEADEYE (crit specialist, default), VULCAN (pure DPS), BULWARK (tank; Lv.3 or 350 scrap; "anchored" = immune to slows, ice drift and recoil, since the game has no player knockback), SPECTRE (glass-cannon all-rounder; Lv.5 or 600 scrap). Legacy ids remap via `OPERATOR_REMAP` (vanguard→vulcan, breacher→bulwark, arctech→spectre, outrider→deadeye). Bonuses in `Meta.bonus()`, traits in `js/game/loadout.js`.
- **Slot perks (`LL.SLOT_PERKS[slot].sig/.tac`):** derived from slot + rarity at runtime (`Loadout.itemPerks`, `Loadout.perkMap`), never stored, so every existing item gains them.
- **Sets (`LL.SETS`):** Brimstone Artillery Rig (`harbinger`), Sable-9 Recon Rig (`sable`), Arc-Grid Capacitor Rig (`conduit`); 2-pc and 4-pc bonuses (buffed in v1.2, see §10); roll on Epic+ (`SET_CHANCE`). Legacy set ids remap (`SET_REMAP`: thermo→harbinger, void→sable, arc→conduit); the old aegis set is stripped. Icons use `set_<LL.SETS[k].icon>_<slot>`.
- **Mythic Uniques (`LL.UNIQUES`):** APEX-01 Command Optic (`apex01`), RP-7 Gilded Reactive Plate (`seraphim`), BL-0 Blackline Coil Core (`starless`), TC-4 Cleaver Gauntlets (`titan`). Mythic rarity with `item.unique`; replaces the Awakened perk; `UNIQUE_CHANCE` 0.3 of Mythic drops in the matching slot.
- **Runtime hooks (`LL.Loadout`):** `start`, `modHit`, `afterHit`, `onKill`, `onGem`, `onVolley`, `onDash`, `dmgTakenMul`, `onHurt`, `onLethal`, `healOverflow`, `blockDebuff`, `anchored`, `update`, `draw`. New perks hook here, not inside weapon files.

## 4. Economy
- **Supply Crates (`js/game/crates.js`, `LL.CRATES`):** Field, S-Grade, Ordnance, Apex Vault. Rarity pity: `pityEpic`/`pityMythic` (S-Grade crate), `pityVault`. **S-Grade roll** (`Crates.rollS`) on S-Grade (12%) and Vault (25%) crates at any rarity; shared pity `crates.pityS` forces an S weapon at `PITY_S` 50. `crates.wishlist` (one of `S_WEAPONS`) takes `WISHLIST_SHARE` 50% of S results. Never change odds or pity without permission.
- **Roulette reveal (`UI.showReveal`, `js/ui/ui2.js`):** decelerating strip (quartic ease-out, rAF), `tick(k)` cue rising in pitch per passed cell, `land(ri)` + glow on the landing cell, Skip button. ×10 lands on the best pull (grade > unique > rarity), then shows the grid (`UI.showRevealGrid`). Items are banked before the animation starts, so leaving mid-spin loses nothing.
- **Relic Forge (`LL.Forge`):** `forge(wid)` costs `SS_FORGE` (14 Solar, 10 Void, 6000 scrap); `upTrack(it, 'e'|'v')`. Solar/Void Cores come from salvaging S-Grade blueprints (`Gear.coreYield`); SS salvage refunds half the forge cost. Balances: `account.solar`, `account.voidc` (shown in the topbar).
- **Deployment Portal:** `LL.PORTAL_WAVES` 1/6/11/16/21/26, gated at `PORTAL_GATE` × Threat. Starting levels from `LL.PORTAL_SIM` (Wave 6 ≈ 38–44, Wave 11 ≈ 68–75) via `Meta.portalLevels`; auto-draft stops once the build is maxed and extra briefing levels are absorbed (no Scrap Cache farming).

## 5. Architecture
- **Stack:** HTML + Canvas 2D + classic `<script>` files sharing `window.LL`. No build, no modules, runs from `file://`. Zero external art/audio/fonts. Script order in `index.html` matters.
- **Files (`v1.3/`):** `js/core/` util, defs (all static data; later blocks patch earlier ones), save, input · `js/game/` gear, meta, crates (+Forge), ascension, game (`LL.G`), status, weapons–weapons5, arsenal (S/SS weapon handlers: sweeps, vortex, artillery, spheres, M84 marks), dungeon, affix, skills, loadout, enemies, drafts · `js/render/` fx, draw · `js/audio/audio.js` · `js/ui/` icons, ui (core screens; exposes `UI.h` helpers and `UI.A` actions), ui2 (v1.1 roulette, Armory shell + sub-tab switch, Codex) · ui3 (v1.2: modifier and Unique Codex pages, Forge/Sets tabs, display + auto-draft settings, Crates showcase, grant toast) · ui4 (v1.3: Deploy, Skills/Ascension, Codex, Settings, Pause/Extract/Results; overrides the ui.js screen renderers, reuses `UI.A` actions) · `js/main.js`.
- **Custom weapons:** register `LL.Weapons.custom[id] = (w, dt) => …`; use `Wp.ready(w, dt, cd, range)` or `G.cdTick` (respects `RATE_CAP`), never raw `fireRateMul`. Extend update/draw by wrapping (`Wp.update`, `Wp.drawUnder`, `Wp.drawSGrade`). Cap new lists in `LL.LIST_CAPS` and init them in a `G.newRun` wrapper.
- **Rendering:** fixed 1080-unit-tall reference view; base resolution from `settings.resMode` (§9), `settings.renderScale` 25–400% multiplies pixel density only, `settings.uiScale` zooms the DOM UI. Glow = cached radial sprites via `FX.drawGlow` with `lighter`, never per-frame `shadowBlur`. Pool projectiles, particles and damage numbers.
- **Audio:** procedural Web Audio in `audio.js` (`LL.Audio.play(name, arg)`), rate-gated per cue, shared jitter per call (musical cues in `STEADY` get ×0.25). New cues go in the sound table; the context unlocks on first gesture.
- **Icons (`LL.Icons`):** inline SVG glyphs with per-glyph `Icons.VB`. `Icons.item(it)` returns a layered plate (`Icons.plate`: beveled octagon, rarity rim + pips, recessed well, dark contour, specular pass, set diamond, S/SS/MYTHIC crest `.icrest`). `Icons.flat(it)` / `Icons.svg(key)` give plain glyphs. New weapons, modules, sets and charms must add a glyph key.
- **UI:** event delegation via `data-act` / `data-set`. Armory is 3 columns: Loadout (paperdoll, totals, Talisman rack, Set Tracker) | Inspector (detail, perk badges, Relic Forge) | Inventory (slot / grade / set filters, grid). Codex tabs (v1.3): Weapons & Evolutions, Sets & Uniques, Enemies & Bosses, Statuses & Mechanics (`UI.codexTabs`, page builders in ui4; legacy tab ids map through `LEGACY_TAB`; `UI.codexBody.mods` is still reused). Drafts show 5 cards, 6 with the Optics Tactical perk (`.cards.six`, keys 1–6).

## 6. Save (`localStorage['vectorwarfare.save.v12']`, schema `v: 12`)
```
{ v:12, grants:{v12,v12Seen}, account:{level,xp,scrap,keys,designs,solar,voidc},
  armory:{weapon(legacy), operator, equipped:{weapon,core,plating,thruster,gauntlets,optics}, charms:[ids]},
  crates:{pityEpic,pityMythic,pityVault,pityS,opened,wishlist},
  progress:{sector,sectors,cleared,bestPower,swarms,raid:{cleared,best},swarmBest,dungeon:{cleared,best}},
  skills, unlocks:{operators:[ids]}, ascension:{cores,count,nodes},
  inventory:[{id,slot,rarity,name,lvl,stats:[{k,q}],mods,roll, weapon?, grade?:'s'|'ss', ev?:{e,v}, set?, unique?, uqb?, charm?}],
  settings:{aimMode,volume,muted,shake,difficulty,damageNumbers,vfx,gameSpeed,mode,raidTier,portalWave,autoPickMaxed,autoDraftPortal,renderScale,resMode,nativeCap,resW,resH,uiScale,autoDraft,autoPri,autoOff,prefW,prefP,glowQ,dmgNums,showFps,depth,pacts,autoSalvage},
  stats:{runs,bestWave,kills,extractions,bossKills,raids,raidWins} }
```
- Legacy keys `vectorwarfare.save.v11` then `lastlight.save.v3` are read once as fallbacks and left untouched. Every load/import passes `sanitize()`: defaults deep-merge, grade/ev validation, level clamp by `Grade.maxLvl`, operator/unlock remap, set remap + aegis strip, unique validation, wishlist validation. Export file: `vector-warfare-save.json`. Add new fields to `defaults()`; bump `v` only for breaking changes.

## 7. Working rules
- **Anti-rewrite:** targeted edits; extend through wrappers and `UI.h`/`UI.A`. Do not regenerate core simulation files, rename `LL`, change the stack or restructure folders without permission.
- **Bug triage:** fix only Critical/Major (crash, softlock, wall clipping, save corruption, broken core loop). Log Minor/Medium issues in the hand-off as `[Area | Issue | Expected | Cause | Fix]`.
- **Verification:** `node --check` on changed files; Node VM smoke harness for logic. No headless browser runs unless the user asks.
- **Delivery:** zip as `vector-warfare-v1.3.zip` containing `vector-warfare/AGENTS.md` and `vector-warfare/v1.3/`, and push the same build to the GitHub repo (branch + PR).

## 8. v1.2 changes (P1)
- **Save v12:** key `vectorwarfare.save.v12` (falls back to `vectorwarfare.save.v11`, then `lastlight.save.v3`; old keys untouched). `grants.v12` = one-time Starter Supply Grant (`LL.STARTER_GRANT`: 2,500 Scrap + 5 Keys), `grants.v12Seen` = toast shown.
- **Unified weapon names:** `sanitize()` resyncs every blueprint `it.name` to `LL.WEAPONS[id].name` (Armory = Codex = HUD). `LL.WEAPON_NAME_REMAP` documents the old names. `LL.WEAPON_ID_REMAP` converts retired `singularity` blueprints to `repulsor`.
- **Slot-locked modifiers (`LL.SLOT_MODS`):** standard gear rolls mods only from its slot pool (Core power/cooldown, Plating hull/shield, Thruster mobility, Gauntlets crit/execution/ordnance, Optics targeting/range/draft, Weapon fire-control). New mods: `spall`, `hollowpoint`, `rangelaser`, `ballistic`, `uplink`, `triangulate` (hooks in `Loadout.applyStats` / `modHit` / `start`).
- **Handcrafted kits:** Set pieces (`LL.SETS[k].kit[slot]`), Mythic Uniques (`LL.UNIQUES[k].kit`) and named Mythics (`LL.MYTHIC_KITS[name]`) get fixed mods (first N by rarity cap) and fixed stat keys. `Gear.kitOf`, `Gear.handcraft(it, fresh)` (idempotent; run on every load). Uniques store `it.uqb` (+15–25% stat multiplier, `LL.UNIQUE_STAT`) and a 0.55 quality floor.
- **Set names:** Brimstone Artillery Rig (`harbinger`), Sable-9 Recon Rig (`sable`), Arc-Grid Capacitor Rig (`conduit`). Home-mode drops weight the matching set 3× (`LL.SETS[k].mode`). Uniques: APEX-01 Command Optic, RP-7 Gilded Reactive Plate, BL-0 Blackline Coil Core, TC-4 Cleaver Gauntlets.
- **Singularities:** only X-12 Blackwell / Event Horizon (`G.vortex`) create gravity wells. `voidtread` is now Seismic Anchor Tread (dash blast + Rupture); VX-09 Cataclysm collapses without pulling.
- **Badges:** `UI.rarityTag(it, mini)`, `UI.gradeTag(it)`, `UI.setTag(it)`, `UI.badges(it, mini)` on equip slots, Inspector, crate reveal and roulette landing; tiles carry a `.tribbon` rarity ribbon. v1.2 UI code lives in `js/ui/ui3.js`.

## 9. v1.2 changes (P2)
- **Armory sub-tabs:** `UI.armTab` = `gear` (3 columns: Loadout | Inspector | Inventory) · `forge` (`UI.forgeTabHTML`: recipe matrix, SS forge cards, Astral Upgrade Nodes E1–E5 / V1–V5 via `ssTrack`, S-Grade salvage list via `forgeSalvage`) · `sets` (`UI.setsTabHTML`: 5-piece checklists, kits, 2/4-pc bonuses, target drops, Mythic Uniques). Layout reflows with container queries on `.frame.wide`; equip-slot names wrap instead of truncating.
- **Display:** `settings.resMode` `native | snap | custom` (`resW`/`resH`), `renderScale` 0.25–4 (pixel density only), `uiScale` 0.75–1.5. `Render.resize()` computes the base resolution (`Render.base()`, `Render.STD_RES`, `Render.snapRes`), letterboxes the canvas inside the window (`Render.rect`), keeps the 1080-unit world view, and pins `#hud` to the game rect. UI Scale = CSS `zoom: var(--ui)` on `#screens/#topbar/#dock/#toast/#hud/#fps`; use `var(--vh)` instead of `100vh` inside zoomed UI. Mouse → world goes through `Render.rect` (`G.mouseWorld`).
- **Universal Auto-Draft:** `settings.autoDraft` (all modes; HUD `#hud-auto`, key G, draft-screen button). Rules `LL.Drafts.RULES` (`evo, wup, pair, wnew, syn, misc`), order `settings.autoPri`, disabled `settings.autoOff`, tags `settings.prefW` / `settings.prefP`. `Drafts.autoScore/autoIndex/autoPick/toggleAuto`; Portal auto-draft uses the same priorities. All rules off for the offered cards → manual draft.
- **Crates:** showcase banners with drop-rate bars, pity meters, S-Grade wishlist cards, Starter Grant banner, `testSpin` (free demo roulette, `res.demo`, nothing banked, pity untouched).
- **Deploy/Skills:** chamfered cards, Active Trait callouts, tabular numerals, hover/active/focus states (CSS only; logic unchanged).

## 10. v1.2 changes (P3)
- **Wave 10 projection (`Meta.projectStats`, `LL.PROJ`):** lv(w) = 3 + 2.7·(w−1) + startLv; weapon levels min(30, base + 0.6·lv); evolutions from wave 8, one per 3 waves (max 6, +3 each); modules min(30, 0.38·lv) give dmg ×(1+0.04m), rate ×(1+0.015m), crit +0.006m, Hull ×(1+0.035m); offense × `Meta.gearAmp()` = 1 + 0.014·Σ rarity index of equipped Legendary+ (×1.25 for set/unique pieces) + S 0.08 / SS 0.16. Strong S/Mythic loadouts project ~1.45–1.5× the v1.1 figure at wave 9; Common/Epic loadouts ~1.16×.
- **Commander durability (`LL.BOSS_V12`, `Enemies.spawnBoss` wrapper, `Enemies.bossGate`):** HP × (1+1.25·idx)/(1+0.9·idx) × 2.4 × adapt, adapt = clamp((Power/Threat)^k, 1, 14), k = 0.55 / 0.65 / 0.75 / 0.85 (Medium → Cataclysmic); Dungeon commanders get a flat ×1.5 (Dungeon already adapts). Difficulty armor 26 / 31 / 38 / 45% (+4% base). Per-hit cap 5% max HP; Phase I floors at 50% until Phase II, which opens with a 2.2s 80% DR guard. Raid boss, lieutenants and mini-bosses are unchanged.
- **Set bonuses:** Brimstone 2-pc +40% explosion/DoT, +15% area; 4-pc every 4th Primary volley fires 8 seekers. Sable-9 2-pc +40% crit damage, +8% crit, −25% dash cd; 4-pc dash resets all weapon cooldowns, 8 always-crit piercing shots, +30% damage for 3s. Arc-Grid 2-pc +20% CDR, +35% status potency, +15% damage to statused hostiles; 4-pc any-status hit → 7-target surge (0.6s per target, 0.15s global). Power multipliers 2-pc ×1.18–1.2, 4-pc ×1.25.
- **Combat readability:** S/SS Primary crest ring under the operator (gold S, crimson/gold SS, rotating arcs when evolved), fading ember trails on lobbed S-Grade shells, camera shake offsets clamped at 22px, HUD weapon slots show S/SS crests, Primary marker and EVO state (`.hgr`, `.prim`, `.g-s/.g-ss`).

## 11. v1.3 changes (P1)
- **Header clipping:** `#topbar` uses `overflow:clip` (not scrollable, so focusing the off-screen gear button can no longer slide the brand off to "CTOR ARFARE"); `.brand` is `flex:none`, readouts shrink instead, and the 7th/8th readouts hide under 900px.
- **1080p native cap:** `settings.nativeCap` (default `true`, sanitized as boolean, no save-key bump). In `native` mode `Render.base()` scales the physical window so height ≤ 1080 and width ≤ 2560 (`Render.NATIVE_CAP`, `Render.NATIVE_CAP_W`): 4K 16:9 → 1920×1080, 2560×1600 Retina → 1728×1080, 3440×1440 → 2560×1072. Render Scale 25–400% still multiplies density on top; the Display settings panel has a toggle to go uncapped.
- **Menu unification (`js/ui/ui4.js`, CSS block `v1.3 P1`):** chamfered card language from Armory/Crates applied to Deploy (mode cards, sector cards with threat bars, difficulty cards, portal / depth node tracks, raid tier cards, readout sidebar, operator cards with class glyphs `UI.opIcon` and BASE/TRAIT perk badges), Skills (4 branches with connector lines, segmented rank bars, Core Ascension dashboard), Codex (4 card-grid tabs with vector icons, rarity/grade table, stat tables), Settings (tabbed panels `UI.setTab`: Gameplay, Display, Audio, Drafts, Auto-Salvage, Save Data; toggle switches `.tgl`, segmented radios `.segsel`, styled sliders with live `.sval`), Pause (live threat bars + build strip), Extract (loot plates + Extract / Push choice cards), Results (stat tiles + loot plate grids).
- Shared helpers: `UI.tBadge(p, t)`, `UI.tBars(p, t, labelP, labelT)` (threat badge + comparison bars), `UI.glyph(key)`, `UI.h4 = {stat, seg, tgl, segRadio}`. Skill-tree connector lines are visual grouping only; ranks have no prerequisites.
