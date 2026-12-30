# Vector Warfare

A top-down roguelite survival shooter for Windows and the browser. Pilot an armoured Operator through waves of industrial war machines, draft weapons and modules mid-run, evolve them into heavier hardware, and bring the loot home to build a stronger loadout for the next deployment.

Install the Windows app, or download the files and open `index.html` in any modern browser. Neither needs an internet connection to play.

- [About](#about)
- [How to install and play](#how-to-install-and-play)
- [Controls](#controls)
- [Versions and downloads](#versions-and-downloads)
- [Save data](#save-data)
- [For developers](#for-developers)
- [Changelog](#changelog)
- [Known issues](#known-issues)

## About

Vector Warfare is a survivor-style shooter with a grounded, military-industrial look: black lacquer and gold plating, stencil markings, hazard stripes, an amber and brass Operator, and warm additive glow on every shot and blast. The battlefield is drawn and every sound is synthesized in code. The menus use bundled vector frames and fonts.

### The core loop

1. **Deploy.** Pick a mode, a sector, a difficulty and an Operator class.
2. **Survive and draft.** Hostiles come in waves. Collect XP orbs to level up and choose from draft cards: new weapons, weapon upgrades and passive modules. Every weapon you own fires at the same time on its own cooldown.
3. **Evolve.** A weapon at Lv.5 paired with its matching module becomes an Evolved weapon.
4. **Extract or push.** Bank your Scrap, Keys, Designs and gear, or push deeper for better rewards at higher risk.
5. **Build.** Spend your haul in the Armory, Supply Crates, Forge and skill trees, then deploy again.

### Game modes

- **Sector Ops:** wave survival across ten sectors, each with its own floor, hazards and commander. Sectors 04 and above add endgame hazards and segmented commanders.
- **Boss Raid:** fight raid bosses back to back across Raid Tiers I to X, with a raid clock and repeatable raid cycles.
- **Swarm Mode:** dense, fast waves built for high kill counts.
- **Dungeon Expedition:** room-by-room floors with a minimap, special rooms, Run Augments, Floor Conditions and a Sanctum boss at the bottom of each floor.
- **Weekly Operation:** a fixed sector, difficulty and three modifiers that change every Monday, with your own best score.
- **Boss Rush:** boss after boss with no minions; a raid boss every fifth fight and an apex commander every third.

### Loadout and progression

- **Operators:** six classes (BASELINE, DEADEYE, VULCAN, BULWARK, SPECTRE and SAPPER), each with its own strengths, trade-offs, trait and Specialization tree.
- **Gear:** a Primary weapon, a Secondary weapon, five equipment slots (Core, Plating, Thruster, Gauntlets, Optics), an Ultimate module, a Talisman rack and an Artifact.
- **Rarity and Grade:** rarity runs Common, Rare, Epic, Legendary and Mythic. Equipment Grade (S, SS and SSS) is a separate classification on top of rarity.
- **Sets and Uniques:** seven equipment sets, two command sets and nine Mythic Uniques.
- **Crafting:** Supply Crates with pity, 3-to-1 Fusion, Twin Fusion, the Forge and Celestial Forge, Tech-Parts, Surge mods and Field Calibrations.
- **Orders:** Deployment Terms and Draft Favor set the shape of a run before it starts.
- **Progression:** Class Mastery with talents, the Foundry Skill Tree, Core Ascension, Command Ranks, Operator Specializations, Slot Mastery and build presets.
- **Build lab and goals:** a Proving Ground that measures real DPS, contracts, milestones, run history and a Power breakdown.
- **Codex:** an in-game reference for every weapon, evolution, set, enemy, boss and mechanic, with values read from live game data.

## How to install and play

### Windows app

1. **Download the installer.** Open the [latest release](https://github.com/frosttyyy/vector-warfare/releases/latest) and download the file named `Vector-Warfare-Setup`.
2. **Run it.** The installer is not code signed yet, so Windows may show "Windows protected your PC". Choose **More info**, then **Run anyway**. No administrator rights are needed.
3. **Bring your save over.** On the first launch the app offers to import a save. In the browser version, open **Settings > Save Data** and choose **Export JSON**, then import that file in the app.

To update, run the newer installer over the old one. Your save is kept.

### Browser version

1. **Download the .zip.** Open the [latest release](https://github.com/frosttyyy/vector-warfare/releases/latest) and download the file named `Vector-Warfare-Browser`. For versions before v2.5.3, use the links in [Versions and downloads](#versions-and-downloads).
2. **Extract the .zip.** Right-click the downloaded file and choose **Extract All** (Windows) or double-click it (macOS). On Linux, use your file manager or `unzip`.
3. **Double-click `index.html`.** Open the extracted folder and double-click `index.html`.
4. **Play in your browser.** The game opens in your default web browser. Click once inside the page to enable sound.

The game runs fully offline from your own computer. A current version of Chrome, Edge, Firefox or Safari is recommended. If `index.html` opens in a text editor instead, right-click it and choose **Open with** and then your browser.

#### Downsides of the browser version

The game content is the same, but the browser version runs worse:

- **Lower performance:** frame rate is less steady than in the app, most of all in late waves, Swarm Mode and at 4x or 5x speed. Other tabs, extensions and a browser with hardware acceleration turned off all make it slower. Chrome or Edge works best. Firefox and Safari can be slower.
- **Weaker save safety:** the save lives in the browser's site data. Clearing that data deletes it, there is no automatic backup, and moving the folder or changing browser can start a new save. Export your save in **Settings > Save Data** now and then.
- **Separate save:** progress is not shared with the Windows app. Move it with Export and Import.
- **Sound:** nothing plays until the first click or key press. A controller button does not count.
- **Browser keys and window:** shortcuts such as Ctrl+W still close the tab, and the tab bar takes up space unless you go fullscreen.
- **Background tabs:** the browser stops the game while its tab is hidden.
- **No installer or shortcut:** each new version is a new download.

If it runs slowly, close other tabs, turn on hardware acceleration, and lower **Projectile & VFX intensity** and the resolution in **Settings**.

## Controls

| Action | Key | Controller |
|---|---|---|
| Move | W A S D or arrow keys | Left stick |
| Dash | Space | A or RB |
| Aim (Manual targeting mode) | Mouse | Right stick, RT to fire |
| Active skills | 1 to 4 | D-pad |
| Pick a draft card | 1 to 7 | D-pad to choose, A to pick |
| Pick a dungeon shrine or Augment | 1 to 3 | D-pad to choose, A to pick |
| Pause | P or Esc | Start |
| Fullscreen (Windows app) | F11 | |
| Open the Codex in a run | Tab | Back |
| Class ability | Q | X or LB |
| Overdrive | E | B or LT |
| Reroll a draft | R | D-pad to choose, A to pick |
| Toggle Auto-Draft | G | R3 |
| Cycle game speed (1x to 5x) | F | L3 |
| Tactical map (Dungeon Expedition) | M | Y |
| Crossfire and Foundry trees | Tab to focus, arrow keys to move, Enter or Space to take a node, right click to take back a rank in the Foundry | D-pad to move, A to take a node |

Every key in the table except the arrow keys, Esc, F11, R and the draft digits can be changed in **Settings**, **Controls**. In menus, B goes back, LB and RB change the main tab, LT and RT change tabs inside a screen, and the right stick scrolls. Page Up, Page Down and the mouse wheel turn the pages of a long list.

Targeting (Auto, Autofire or Manual), sound, display, resolution, UI scale and draft rules are all in **Settings**.

## Versions and downloads

`main` holds the last version merged through review. Newer versions live on their own branches until they are merged. Each link downloads the browser version as a .zip. Windows installers are on the [releases page](https://github.com/frosttyyy/vector-warfare/releases), starting with v2.0.7. From v2.5.3 each release also has a browser zip with only the game files.

| Version | Branch | Download |
|---|---|---|
| v3.0.0 and v2.7.0 (in progress, not released) | `v2.7.0-skill-web` | [vector-warfare-v2.7.0-skill-web.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.7.0-skill-web.zip) |
| v2.6.2 (in progress, not released) | `v2.6.2-sss-rework` | [vector-warfare-v2.6.2-sss-rework.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.6.2-sss-rework.zip) |
| v2.6.1 (in progress, not released) | `v2.6.1-polish` | [vector-warfare-v2.6.1-polish.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.6.1-polish.zip) |
| v2.6.0 (newest release) | `v2.6.0-blackout` | [vector-warfare-v2.6.0-blackout.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.6.0-blackout.zip) |
| v2.5.4 | `v2.5.4-frame-polish` | [vector-warfare-v2.5.4-frame-polish.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.5.4-frame-polish.zip) |
| v2.5.3 | `v2.5.3-match-visuals` | [vector-warfare-v2.5.3-match-visuals.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.5.3-match-visuals.zip) |
| v2.5.2 | `v2.5.2-icons` | [vector-warfare-v2.5.2-icons.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.5.2-icons.zip) |
| v2.5.1 | `v2.5.1-bugfix` | [vector-warfare-v2.5.1-bugfix.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.5.1-bugfix.zip) |
| v2.5.0 | `v2.5-command-doctrine` | [vector-warfare-v2.5-command-doctrine.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.5-command-doctrine.zip) |
| v2.4.0 | `v2.4-field-kit` | [vector-warfare-v2.4-field-kit.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.4-field-kit.zip) |
| v2.3.0 | `v2.3-class-identity` | [vector-warfare-v2.3-class-identity.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.3-class-identity.zip) |
| v2.2.0 | `v2.2-living-battlefield` | [vector-warfare-v2.2-living-battlefield.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.2-living-battlefield.zip) |
| v2.1.0 | `v2.1-build-lab` | [vector-warfare-v2.1-build-lab.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.1-build-lab.zip) |
| v2.0.7 | `v2.0-overhaul` | [vector-warfare-v2.0-overhaul.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v2.0-overhaul.zip) |
| v1.9.4 | `v1.9-buildcraft` | [vector-warfare-v1.9-buildcraft.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v1.9-buildcraft.zip) |
| v1.8.4 | `v1.8-content-overhaul` | [vector-warfare-v1.8-content-overhaul.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v1.8-content-overhaul.zip) |
| v1.7.0 | `v1.7-sss-tree-forge` | [vector-warfare-v1.7-sss-tree-forge.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v1.7-sss-tree-forge.zip) |
| v1.6.0 | `v1.6-overhaul` | [vector-warfare-v1.6-overhaul.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v1.6-overhaul.zip) |
| v1.5.0 | `v1.5-sets-ss-gear-hud` | [vector-warfare-v1.5-sets-ss-gear-hud.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v1.5-sets-ss-gear-hud.zip) |
| v1.4.2 | `v1.4-endgame-techparts-tree` | [vector-warfare-v1.4-endgame-techparts-tree.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v1.4-endgame-techparts-tree.zip) |
| v1.3.1 | `v1.3-menus-balance` | [vector-warfare-v1.3-menus-balance.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/v1.3-menus-balance.zip) |
| v1.2.2 | `main` | [vector-warfare-main.zip](https://github.com/frosttyyy/vector-warfare/archive/refs/heads/main.zip) |

## Save data

The Windows app and the browser version keep separate saves. The app stores its save in `%APPDATA%\com.frosttyyy.vectorwarfare\saves`, with a backup of the previous save beside it. The rest of this section describes the browser version.

Progress saves automatically in your browser's local storage, so it stays with the browser you play in. Each version reads saves from every earlier version and upgrades them; older saves are never overwritten. Use **Settings > Save Data** to export your save as `vector-warfare-save.json` or import one, for example to move progress to another browser or computer. Clearing your browser's site data deletes the save, so export it first.

## For developers

- **Windows app:** `src-tauri/` wraps the unchanged game with Tauri 2. With Node.js and Rust installed, run `npm ci` and then `npm run app:dev` to start it or `npm run app:build` to make the installer. Every push builds and tests the installer, and a new version number publishes it as a release.
- **Stack:** HTML5 Canvas 2D and classic `<script>` files that share one `window.LL` namespace. The game has no build step, no module system and no external dependency. The script order in `index.html` matters.
- **Layout:** `js/core/` (data, save, input), `js/game/` (simulation, weapons, enemies, modes, progression), `js/render/` (drawing and effects), `js/audio/` (live Web Audio and the recorded sound in `data/`, made with `tools/audio/`) and `js/ui/` (menus, HUD, Codex), plus `css/style.css`.
- **Rules:** `AGENTS.md` documents the architecture, save schema, design rules and the full technical notes for every version. Read it before changing anything.

## Changelog

Versions are numbered `v<major>.<minor>.<patch>`. Each minor version shipped in checkpoints, and each checkpoint is a patch version. Newest first.

- [v3.0.0](#v300-update)
- [v2.7.0](#v270-update)
- [v2.6.2](#v262-update)
- [v2.6.1](#v261-update)
- [v2.6.0](#v260-update)
- [v2.5.4](#v254-update) · [v2.5.3](#v253-update) · [v2.5.2](#v252-update) · [v2.5.1](#v251-update) · [v2.5.0](#v250-update)
- [v2.4.0](#v240-update)
- [v2.3.0](#v230-update)
- [v2.2.0](#v220-update)
- [v2.1.0](#v210-update)
- [v2.0.7](#v207-update) · [v2.0.6](#v206-update) · [v2.0.5](#v205-update) · [v2.0.4](#v204-update) · [v2.0.3](#v203-update) · [v2.0.2](#v202-update) · [v2.0.1](#v201-update) · [v2.0.0](#v200-update)
- [v1.9.4](#v194-update) · [v1.9.3](#v193-update) · [v1.9.2](#v192-update) · [v1.9.1](#v191-update) · [v1.9.0](#v190-update)
- [v1.8.4](#v184-update) · [v1.8.3](#v183-update) · [v1.8.2](#v182-update) · [v1.8.1](#v181-update) · [v1.8.0](#v180-update)
- [v1.7.0](#v170-update) · [v1.6.0](#v160-update) · [v1.5.0](#v150-update)
- [v1.4.2](#v142-update) · [v1.4.1](#v141-update) · [v1.4.0](#v140-update)
- [v1.3.1](#v131-update) · [v1.3.0](#v130-update)
- [v1.2.2](#v122-update) · [v1.2.1](#v121-update) · [v1.2.0](#v120-update)
- [v1.1.0](#v110-update)

### v3.0.0 Update

A new battlefield and a polish pass over the other modes: every sector has its own hazard, cover no longer gets in the way, Boss Raid and the Dungeon have their own arenas, and Swarm Mode and Boss Rush show what is coming. Not released yet.

**Operators**
- **Order of strength:** Vulcan is the strongest damage Operator, Deadeye is second, the best at critical hits and level with Vulcan late in the game. Nothing was made weaker.
- **Vulcan:** +60% critical damage (was +35%), up to +75% more from full Heat (was +45%), and +17% damage per Overcrit tier at full Heat. Critical hits push the cooldown of every weapon forward by up to 0.1s, and the hit limit of commanders is up to 80% higher.
- **Deadeye:** +23% critical chance, 2.4× critical damage, +15% Overcrit chance, and critical hits fire three splinters.
- **Rifleman, Bulwark, Spectre and Sapper:** 5% to 25% more damage, so their other strengths cost less.
- **Unlocks:** new saves start with the Rifleman. Bulwark opens at Account Level 4 or for 400 Scrap, Spectre at 10 or 1,500, Sapper at 18 or 4,000, Deadeye at 26 or 9,000, and Vulcan at 35 or 18,000. An Operator you already had stays open, also after a Core Ascension.
- **Fast forward:** the Operator walks, turns and recoils at a normal pace at 2x to 5x speed. Hits, dashes and gauges still follow the game speed.

**Drafts**
- **Smart picks:** auto-draft compares every card. It takes a strong weapon first, then weapons, modules and synergies that complement it, and keeps slots free for the modules your evolutions need.
- **Your order still counts:** the priority list settles close calls. Turn Smart picks off in Settings, Drafts to go back to the plain list.

**Cover**
- **Blast screens:** the heavy bulkheads are gone. A blast screen is a thin mesh between two posts that stops hostile rounds. You, hostiles and your own rounds pass through it, so nothing blocks a run at 5x speed.
- **Fewer objects:** each map has three screens, three tanks and four crates, and the Hollowline Front has six, five and seven.
- **Tanks:** they still burst when shot, but no longer hurt you and are not solid.
- **Crates:** walk over a crate to open it.
- **Rammers:** a Rammer that charges into a screen is still stunned.

**Sector hazards**
- **One event at a time:** a sector runs one hazard event at once, the Hollowline Front two. Events are aimed at the crowd and never start on top of you.
- **No pushing:** no hazard moves you. Mag-rail currents still carry off hostiles and rounds, and the slippery ground in Cryo-Refinery is gone.
- **Game speed:** warnings and pauses get longer at higher speeds, so a warning at 5x still leaves time to react.
- **Useful to you:** hazards take a share of the Hull of every hostile they hit. Elites lose half as much, commanders only get the status.
- **Foundry Bay 07, Ladle Pour:** a crane ladle tips over the crowd and leaves a pool of molten iron.
- **Cryo-Refinery, Frost Vents:** three floor vents burst with coolant and freeze hostiles.
- **Reactor Core, Coil Discharge:** two coils rise and discharge into each other.
- **Orbital Drydock, Mag-Rail Currents:** one lane pulses at a time.
- **Munitions & Plasma Foundry, Slag Surges:** one channel floods at a time.
- **Shipbreaker Gantry, Gantry Cutter:** a plasma cutter sweeps one marked strip of deck.
- **Deep-Bore Magma Tap, Magma Vein:** a vein cracks open and erupts point by point.
- **Zero-Point Relay, Relay Collapse:** a relay node drags hostiles together and collapses.
- **Hollowline Front, Creeping Barrage:** two rows of shells walk across the front.
- **All field modes:** the new hazards also run in Swarm Mode, Boss Raid and Boss Rush, less often while a commander is alive.
- **Codex:** Battlefield has a new Sector hazards section with a moving picture of each new hazard.

**Boss Raid**
- **Smelter pit:** the raid is fought over a round pit with six molten channels. They fill as the Crucible loses Hull and glow red when it is enraged.

**Swarm Mode**
- **Incoming wave:** arrows close in on the ring where the wave lands, with a countdown.
- **Wave strip:** hostiles left, a progress bar and the par time.
- **Clean sweep:** clear a wave within its par time for half of its Scrap again.

**Boss Rush**
- **Next three:** a strip shows the portrait, type and name of the next three bosses.

**Dungeon Expedition**
- **Rooms:** all nine room types have their own floor, such as weapon racks and a vault seal, laser emitters, a broken cage, market stalls and the Sanctum furnace. Combat rooms come in three versions.
- **Door signs:** each open door names the room behind it and marks cleared rooms.
- **Tactical map:** it opens beside the Hull panel instead of underneath it, takes the place of the minimap, and lists only the room types on this floor, now with Elite Dens, Requisition Caches and Black Markets.

**Interface**
- **Settings:** the title and tabs share one bar that keeps its size and place on every tab. Panels follow the look of the top bar, stand in two columns that end on one line, and every slider and switch lines up.
- **First launch:** the page for bringing a save over is centred and fills the window, without a strip of the menu above it.
- **Level icons:** the Account Level has a service plate that gains a chevron at levels 25, 50 and 75, and Paragon has a winged star. Both appear in the top bar and on the results.
- **Results:** the last row of Lost gear is no longer cut off.
- **Titles and tabs:** they keep their size on every tab of the other menus too, and the Proving Ground columns end on one line.
- **Commander bar:** it keeps its full width above 1080p, appears in the right place at once, and long names no longer slip under the portrait.
- **Banners:** the Dungeon and Swarm Mode banners fit on one line.

### v2.7.0 Update

A new passive tree, a redesigned Foundry, redesigned Operator Specializations, Paragon levels, a rebuilt Forge, a livelier Deploy screen, a redesigned Codex, Operator tab and Crates, a rebuilt Reactor Core, milestones for Command Ranks, live pictures across the game, four soundtracks, rebuilt sound effects, a harder early game and a test mode. This version is not released yet.

**Codex**
- **Layout:** sections are listed on the left, every entry is a picture tile in the middle, and the chosen entry opens large on the right. Nothing scrolls or splits into pages any more. It works the same from Pause.
- **Pictures:** weapons, evolutions, gear, artifacts, sets, Tech-Parts, sectors, commanders and Operators use the same art as the rest of the game. Hostiles are drawn by the fight itself, so they look exactly as they do in a run.
- **New scenes:** hostile squads in formation, cover and tanks, field objectives, each telegraph with its warning and strike, and every status shown on a hostile or on your Operator.
- **Tier List:** weapons are tiles with their tier letter. Measured DPS and your run numbers are in the entry, and sorting works as before.
- **Corrected icons:** entries without their own icon no longer show a stopwatch, because the clock look belongs to Borrowed Time.

**Deploy: Operator tab**
- **Portrait row:** all six Operators are shown side by side. One click deploys an unlocked Operator. A locked one opens its details with the price and the level that unlocks it.
- **Details:** a large portrait, the four profile bars, the Specialization level with a button to its tree, and the class bonus, Active Trait and Signature next to each other.
- **Abilities in motion:** each class ability is shown as a small live scene.

**Crates**
- **Shelf:** the four crates stand side by side with their price, and the chosen one opens its lid.
- **What is inside:** each crate shows examples of its contents, the share of weapons, gear and charms per pull, the odds by rarity and the guarantee counters.
- **Opening:** Open x1, Open x10, Auto-Open and the rule that stops it are in one place.
- **S-Grade Wishlist:** the four weapons are shown with their art.
- **Corrected text:** the S-Grade guarantee is described as 120 pulls everywhere. Some lines still said 90.

**Tactical Sets with the new equipment**
- **Seven pieces:** every Tactical Set now has a signature weapon and a signature artifact next to its five gear pieces, the way Meridian Triad mixes equipment. The weapon counts as Primary or Secondary, the artifact as Primary or support.
- **When they count:** the weapon and artifact join once you wear two gear pieces of the set.
- **New bonuses:** each set has a new bonus at 6 pieces, which also makes its signature weapon deal +60% damage, and a new effect at 7. The bonuses at 2 and 4 pieces are unchanged.
- **Brimstone:** Hammerfall and Short Fuse. At 7, a Firestorm drops 10 shells around you every 12s.
- **Sable:** Ballista and Cold Eye. At 7, a dash marks the 5 toughest hostiles for a certain crit.
- **Live Wire:** Stray Current and Fault Finder. At 7, lightning hits everything near you that carries a status, every 8s.
- **Ironclad:** Stand Clear and Watertight. At 7, each shield renewal sends out a stunning shockwave that grows with your Max Hull.
- **Overrun:** Doorkicker and Hungry Belt. At 6, Momentum stacks up to 35. At 7, the nova fires 24 more rounds and gives the Dash back.
- **Hive:** Hornet Nest and Metronome. At 6, four escort drones instead of two. At 7, each drone launches 4 missiles every 10s.
- **Permafrost:** Cold Snap and Shed Skin. At 7, a Cold Front freezes everything near you every 12s.
- **Sets screen:** all seven pieces are shown as large tiles, and the suit holds its signature weapon.

**Gear & Loadout**
- **Weapon preview:** your Primary and Secondary are shown as large pictures with their fitted Tech-Parts.
- **Inspector:** the selected weapon or gear piece is shown as a picture above its stats.

**Sets, artifacts, Tech-Parts and level-up cards**
- **Pictures:** all 20 weapons, every set piece, Mythic Unique, SS-Grade piece, artifact, Tech-Part and Support Module now have their own detailed picture.
- **Tactical Sets:** each set shows its full suit of gear. Pieces you wear are lit, pieces you own are dimmer, and missing pieces are dark outlines. All seven sets stay in view at the top.
- **Set pieces:** you can now equip a set piece or a Unique right from this screen.
- **Mythic Uniques and Command Sets:** all nine Uniques fit on one page, and both Command Sets show which pieces count and which are missing.
- **Artifact rack:** your three equipped artifacts stand on a rack, with a cable that lights up when a Link is active. The selected artifact gets a large picture with its level, effect and next level.
- **Slot Mastery and presets:** each slot shows the gear you wear in it, with its level and both milestones on one bar.
- **Tech-Parts:** the weapon lies on a bench with its three sockets on it, and fitted parts sit on the weapon. Equal parts share one tile with a count.
- **Level-up cards:** each card shows the weapon or module, one short line, the numbers that change from now to next, and what it evolves into. The full text is in the hover pop-up. Upgrades that you can take once have moving scenes.

**Account levels and Paragon**
- **Level cap:** Account Level ends at 100. After that your XP fills Paragon levels, which have no end and cost far more: Paragon 1 needs 75,000 XP, Paragon 10 about 242,000 and Paragon 50 about 1.64 million.
- **More points:** every Account Level gives 2 Perk Points instead of 1, and every Paragon level gives 3. Points for the levels you already have are added at once.
- **Paragon rewards:** each level also gives +1% damage, 2 Keys and 10 Designs. Every 5th one gives 1 Reset Core and 1 Solaris Core.
- **Dedication stays:** Core Ascension resets Account Level but never your Paragon level.
- **Old saves:** levels above 100 become Paragon levels, together with the Reset Cores they would have paid.
- **Display:** the top bar shows your Paragon level once you reach level 100, and the results screen lists what each new one paid.

**Icons for everything you own**
- **New icons:** Power, Scrap, Keys, Designs, Divine Cores, Void Cores and Solaris Cores each have their own detailed icon.
- **Where:** the top bar, the Forge, upgrade buttons, crate prices, contracts, milestones and the results screen.

**Inventory**
- **Scrolling items:** the item grid scrolls and no longer has pages. Nothing around it moves, and it keeps its place when you select or equip an item.
- **Fusion bench:** Fusion now shows the chosen pieces in sockets with the result and its price below. Click a socket to take a piece out.

**Forge (redesigned)**
- **The furnace:** the recipe is a working picture. Your cores hang over the furnace, their channels fill as far as your supply reaches, and the piece waits over the anvil. Forging lights the whole hall.
- **One layout for all three views:** Weapons, Equipment and Celestial show their pieces in one row with one detail panel below. It lists what is missing.
- **Core supply and upgrade nodes:** these share the right side. Pick any SS or SSS piece to see both of its tracks with the price of every rank.

**Deploy**
- **A view per mode:** a gunship over the city, a closing swarm, a bunker corridor, the raid boss, a line of commanders and the weekly orders.
- **Sector view:** the chosen sector fills a wide, moving picture with its description, best wave and loot.
- **Effects:** embers rise on the difficulty plates and grow with the difficulty, a charge runs along the open insertion waves, and the launch plate has hazard rails and a passing light.

**Foundry (redesigned skill tree)**
- **New screen:** the tree runs from left to right. Central Ignition feeds three lines: Ballistics (guns and critical hits), Reactor (status and cooldowns) and Hull (Hull, shield and salvage). Each line has six steps: Groundwork, Upgrades, Doctrine, Keystone, Mastery and Capstone.
- **Machines:** each line has a picture of its machine. It starts as a blueprint, and every step you invest in adds a finished part.
- **Doctrines change the keystone:** Sustained Fire makes the Apex salvo come every 7th volley instead of every 10th. Heavy Calibre raises salvo hits from +40% to +75% damage. Overcharge gives +10% damage to hostiles with 2 or more statuses. Precision Reactor raises the Zero-Point refund from 0.06 s to 0.1 s. Fortress raises the overcharge shield cap from 25% to 40% of Max Hull. Interceptor makes each dash charge the shield by 4% of Max Hull.
- **Free swaps:** changing to the other Doctrine of a line costs nothing. You only pay for nodes that are still missing on the way to it.
- **Take back:** right click takes back a rank, as long as no other node needs it. The panel on the right has a button for it.
- **Buy the way:** clicking a locked node buys every node on the way to it if you have the points. The way lights up when you point at it.
- **Clearer links:** links now run only between neighbouring steps. If a node in your save lost its link, its points are free again.
- **Names:** Doctrines no longer carry a prefix, and the Hull keystone is now Salvage Protocol.
- **Unchanged:** all 51 nodes, their ranks, their costs and their other effects.

**Operator Specializations (redesigned)**
- **New screen:** each class tree runs from left to right in four steps: Drills, Courses, Method and Capstone. A bar between the steps lights up when enough points are in the tree.
- **Machines:** every class has a machine that is built as you invest: a service rifle, a long rifle, a rotary cannon, a tower shield, a phase blade and a Breach Sentry.
- **Methods change the capstone:** each Method now also strengthens the capstone beside it while you hold both.
- **Rifleman:** Combined Arms gives Standard Issue another +5% damage and +5% fire rate. Field Logistics raises Field Adaptation from +4% to +6% damage per weapon.
- **Deadeye:** Relay Shot raises Ricochet Doctrine from 35% to 50% of the hit. Fault Finder raises the Killshot Protocol execute from 30% to 40% Hull.
- **Vulcan:** Fast Feed raises the Sustained Burn Heat floor from 60 to 75. Thermal Bloom makes the Slag Vent blast reach 30% further.
- **Bulwark:** Anchor Line raises Iron Retort from +12% to +16% damage per Retort. Shock Ram raises Siegebreaker from +6% to +9% damage to commanders per Vengeance stack.
- **Spectre:** Slipstream raises Echo Strike from 6 to 8 lances. Predator Window raises the Ghost Step dash cooldown cut from 0.3 s to 0.5 s.
- **Sapper:** Fourth Emplacement gives Overmind Grid another +20% sentry damage. Breaching Doctrine gives Shaped Charge another +25% detonation and Cascade damage.
- **Free swaps and take back:** changing to the other capstone costs nothing, and right click takes back a rank as long as later steps do not need the points.
- **Unchanged:** all nodes, ranks, costs, point gates and saved points.

**Crossfire**
- **Machines:** each of the four paths has its own machine beside the web: a twin autocannon, a siege mortar, an incinerator and a jump pack. They are built as you invest.
- **Detail panel:** it now matches the Foundry. It shows what a node does now, its next rank, what opens it, and how a corner changes its bridge.

**Menu layouts**
- **Larger text and controls:** Codex, Settings, Record contracts and Command Ranks use the space they have.
- **Armory:** the item panel fits without paging, the inventory keeps a steady grid of 8 tiles per row, Tech-Part sockets line up, and the Talisman and Class pages fill their height.
- **Fuller pages:** paged lists fill every row before they start a new page, and a heading no longer sits alone at the foot of a page.
- **Empty lists:** Run history, Proving Ground and Tech-Parts say what is missing and how to get it.
- **Fixed:** a list on the Loadout pages showed on every page and pushed text under the page buttons.

**Live pictures**
- **Commander portraits:** every commander has a face at the left of its Hull bar. It follows you with its eyes, flinches when hit and cracks as its Hull falls.
- **Operators:** the living portrait from the vital signs panel is now on the Operator cards, in the Armory and on the results screen. Operators breathe, blink and look toward the pointer, and look hurt after a lost run.
- **Sectors:** every sector tile shows a scene of its own place, which moves when the sector is selected or pointed at.
- **Crates, Command Ranks and the Reactor Core:** crates, the six rank tracks and the reactor are drawn as real machines.
- **Motion setting:** turning off screen and action animations keeps all pictures still.

**Reactor Core (rebuilt)**
- **Refund:** all Cores spent in the old Core tree are free again the first time you load your save.
- **Rods:** six rods with 10 ranks each, 1 Core per rank. Output: ×1.13 damage. Casing: +8% Max Hull and +1% damage reduction. Focus: +2% crit chance and +8% crit damage. Breach: +5% damage to commanders. Purge: +1% dodge chance and 0.1% Max Hull repaired per second. Reclaim: +6% Scrap and +3% higher-rarity drops.
- **Stages:** ranks in rods are fuel. The reactor reaches stage I at 6 fuel, II at 18, III at 36 and IV at 60. Each stage gives ×1.1 damage and +5% Max Hull.
- **Cells:** stages I, II and IV each open a port for one cell. A cell costs 3 Cores, and taking it out gives them back.
- **Surge:** ×1.2 damage. Hits deal 35% more for 2 seconds after a dash.
- **Bastion:** +25% Max Hull and +6% damage reduction. Hits deal 20% more while you are above 80% Hull.
- **Harvest:** ×1.1 damage, +25% Scrap, +20% XP and +20% higher-rarity drops.
- **Relic:** +50% Mythic drop weight, and gear never rolls a stat in the lower half of its range.
- **Vanguard:** weapons start a run 3 levels higher, and you get 1 more free reroll.
- **Meltdown:** falling below 30% Hull vents the reactor for 1200% ATK and a 1.5 second stun around you. 30 second cooldown.
- **Overburn:** opens at stage IV. 50 ranks at 2 Cores each, with ×1.02 damage and +2% Max Hull per rank.

**Command Ranks**
- **Milestones:** every 10th rank in a track pays extra. Firepower: +5% damage. Cadence: +3% fire rate. Lethality: +10% crit damage. Bulwark: +5% Max Hull. Mobility: +5% pickup radius. Fortune: +5% Scrap.
- **Mobility:** each rank also gives +2% pickup radius, so ranks past the speed limit still count.
- **Buying:** a second button buys up to the next milestone. Each track shows its total bonus and what comes next.

**Music and sound**
- **Menu music:** a slower, calmer version of Iron March over a soft heartbeat, with bells from the older menu music.
- **Night Shift (regular waves):** darker and slower at 90 beats per minute, with lower synths and without the bright chords. It alternates between a full drive, a stripped stretch and a dark turn.
- **Siege Engine (commanders):** 97 seconds instead of 32. The slow opening plays once and never returns. After it come full weight, a hollow half-speed stretch, a climb that starts heavy and gathers speed, a second peak with its own tune and a way down that lands on the first peak. Low strings and a heavy bass riff drive the fast parts, and the end slows down into the loop.
- **Last Rites (raids):** 144 seconds instead of 44. A slow hymn on low strings, a climb that speeds up, a beat of silence, then one heavy drop. After it the track goes quiet, rises into a full-speed charge, turns solemn and thins out into the loop.
- **Raid boss pressure:** the raid music plays up to 4% faster as the boss loses Hull.
- **Choosing music:** Settings, Audio has a Soundtrack list. Auto plays Night Shift for waves, Siege Engine for commanders and Last Rites for raids. A chosen track plays in every fight. The faster Iron March can still be chosen.
- **Layers:** each track adds instruments as the fight gets harder, and the commander and raid music grows as the commander's Hull falls.
- **No cymbals:** the cymbals and bright hi-hats are gone, and the snare is darker.
- **Sound effects (rebuilt):** 243 effects with 624 takes replace the shared sounds. Weapons, evolutions, skills, Siege Cores, hostiles, commander attacks, hazards, objectives and menu actions have their own sounds, with 2 to 6 takes each.
- **Gunfire and blasts:** starting weapons fire real gunshots and cannons that match their look and name. An explosion is one deep blast with a smooth rumble, without ringing, sparkling or shaking parts.
- **Borrowed Time and Null Meridian:** zones tick like a real clock, the hands strike like swords, and the hour hand is wound up, swings and slams. A zone opens on a low clock strike. A mode switch hits at once and then time runs down like a stopped tape. The Reality Tear is a deep rip without crackle.
- **Operator:** dashing, blocking and taking damage are armor, cloth and breath sounds.
- **Detail by importance:** a button is one short tick and an early weapon has one or two parts. SS and SSS weapons, commander attacks and big blasts are built from many layers.
- **Ambience:** each sector has its own background sound with distant events.
- **Mix:** the music leads and effects sit under it. Basic attacks are quietest, crowded fights ease off further, and effects drop again against commanders and in raids. Major commander attacks stay at full strength.
- **Volume:** Settings has Master, Sound effects, Music, Menu music, UI and Ambience, each with a live level meter.
- **Fallback:** if a recording cannot be loaded, the game plays the old live sound instead.
- **Size:** the sound adds about 28 MB to the game folder.

**Early game and routes**
- **Hostile Hull:** in Sector Ops and Swarm Mode, Hull now also grows by 22% per wave up to wave 12, 12% up to wave 30 and 5% after that. Before, hostiles fell on contact from about wave 8, even on a new save.
- **Commanders:** they have 3 times the Hull in these modes, and 6% more for every wave after 5.
- **Speed:** hostiles in these modes move 8% faster.
- **Levels:** levels after 8 need more XP, up to 2.5 times as much, so one run no longer fills every upgrade.
- **Main Road:** loot rises by 15% instead of 25%, and nothing changes on the way.
- **Breaker Yards:** +45% Scrap. Hostiles have 25% more Hull and the commander 50% more.
- **Officer Quarter:** 20% more hostiles are Elites, and all hostiles deal 20% more damage.
- **Supply Depot:** repairs 40% Hull and gives 1 free reroll. Hostiles move 10% faster.
- **Flank Road:** the commander has 30% less Hull and deals 15% less damage, but 25% more hostiles arrive.
- **Armored Column:** 50% more hostiles with 30% more Hull, for 30% more XP.
- **Vault Road:** the commander has 80% more Hull, deals 40% more damage and drops 2 extra items: Epic or better before wave 15, Legendary or better after it.

**Runaway damage (fixed)**
- **Cause:** effects sized from your DPS, such as Siege Cores and Chain Detonator, counted their own hits. They grew without limit, and Threat Lock raised commander Hull to match until it could not be killed.
- **Fix:** these effects are now sized from your weapons only.
- **Damage report:** these effects are listed by name instead of under "Other sources".

**Less clutter**
- **Damage numbers:** small hits next to a much larger number are not written, and OVERCRIT is written once per area.
- **Pickups:** pickups that lie close together merge, and nothing is lost.
- **Synergies:** the list above the weapon slots is now one line with the count and the newest one.
- **Skill bar:** Kill Lane no longer covers the sixth weapon slot, and long skill names wrap instead of being cut.
- **Commander name:** it no longer runs into the numbers beside it.

**Performance**
- **GPU effects:** sparks, flames, smoke and pickups are drawn in batches on the graphics card. It can be turned off in Settings.
- **Automatic sharpness:** when frames run late, the picture gets less sharp for a while and recovers when there is room. It can be turned off in Settings.
- **Target search:** shots without a target looked for one in every step instead of a few times per second. This and a faster search table cut the calculation of a maxed fight by about 30%.
- **Labels and Hull panel:** countdown labels are drawn once and reused, and the Hull panel no longer makes the browser lay out the page on every frame.
- **FPS line:** it now shows how many milliseconds the fight and the drawing take per frame, and sits under the weapon slots.
- **Fast-forward:** 5x speed at 60 FPS now calculates the fight 3 times per frame instead of 5.

**Test mode**
- **Where:** Settings, Controls and data, Save Data. It needs a code that changes with every build.
- **Own save:** it runs on a copy of your save, so real progress is never touched. Restarting the game leaves test mode.
- **Tools:** unlock everything, fill supplies, set Account Level and Cores, add gear, turn on invincibility or full charges, and call commanders or skip waves from the pause menu.

**Crossfire (replaces the Atlas)**
- **Four paths:** direct damage at the top, area damage on the right, damage over time at the bottom, and Hull, shield and speed on the left.
- **48 nodes, 103 points:** most nodes hold 1 to 3 ranks and every rank costs 1 Perk Point.
- **Four bridges:** each joins two paths next to each other and opens from either side.
- **Four corners:** a stronger version of each bridge, with a price. A corner needs the full bridge and 6 points in both paths.
- **Look:** the tree has no coloured areas behind the paths.
- **Buying:** click a node for a rank, or click a locked node to buy the way to it. Right click takes a rank back. The panel shows the current rank and the next one.
- **Refund:** points spent in the old Atlas are free again the first time you load your save.
- **After-Action Report:** a new Field Logistics node in the Foundry with +6% XP and +4% scrap per rank, 3 ranks. It replaces the XP and scrap nodes of the old Atlas.
- **Removed with the Atlas:** its loot luck, pickup radius and cooldown nodes, and its keystones. The Foundry still has loot luck, pickup radius and cooldown nodes.

**Firing Line (direct damage)**
- **First Round:** +10% damage.
- **Steady Aim (3 ranks):** +4% crit chance, per rank.
- **Quick Hands (3 ranks):** +5% fire rate, per rank.
- **Hollow Points (3 ranks):** +15% crit damage, per rank.
- **Follow-Up (3 ranks):** Each hit on the same hostile adds 2% damage to the next one, up to 3 times, per rank.
- **Between the Eyes:** Crits deal 40% more damage to hostiles above 80% Hull.
- **Lucky Eight:** Every 8th hit deals double damage.
- **Red Mist:** Each kill gives +2% fire rate for 5 seconds, up to 30%.
- **Headhunter (3 ranks):** +8% damage to commanders, per rank.
- **Long Reach (3 ranks):** +8% damage to targets beyond 300px, per rank.

**Blast Radius (area damage)**
- **Wide Berth:** +10% area.
- **Packed Charge (3 ranks):** +8% explosion damage, per rank.
- **Through and Through (2 ranks):** +1 pierce, per rank.
- **Ricochet (3 ranks):** 8% chance for a hit to jump to a nearby hostile for 40% damage, per rank.
- **Crowd Work (3 ranks):** +2% damage for each other hostile close to the target, up to 6, per rank.
- **Aftershock:** Explosions go off again after 0.4 seconds for 35% damage.
- **Domino:** Killed hostiles explode for 30% of the killing hit.
- **Overbuilt:** +30% area, −8% fire rate.
- **Shaped Charge (3 ranks):** +10% explosion damage, per rank.
- **Blast Doors (3 ranks):** +6% area, per rank.

**Slow Burn (damage over time)**
- **Pilot Light:** Hits set hostiles smouldering for 20% of the damage dealt, over 3 seconds.
- **Fuel Mix (3 ranks):** +10% damage over time, per rank.
- **Long Fuse (3 ranks):** +10% effect duration, per rank.
- **Open Wounds (3 ranks):** 8% chance for a hit to open a wound: 80% of the damage dealt again, over 3 seconds, per rank.
- **Kindling (3 ranks):** Damage over time is 4% stronger for each different status on the hostile, per rank.
- **Fever Pitch:** Damage over time can crit, for double damage.
- **Incubation:** When a hostile dies, the damage over time left on it moves to the 3 nearest hostiles.
- **Terminal:** Damage over time is 60% stronger on hostiles below 35% Hull.
- **Slow Poison (3 ranks):** +5% damage to targets with a status, per rank.
- **Hot Coals (3 ranks):** +12% damage over time, per rank.

**Staying Power (hull, shield and speed)**
- **Thick Skin:** +10% Max Hull.
- **Laminate (3 ranks):** +5% Max Hull, +1% damage reduction, per rank.
- **Light Feet (3 ranks):** +5% move speed, per rank.
- **Spare Shield (3 ranks):** After 4 seconds without a hit, a shield charges up to 8% of Max Hull, per rank.
- **Side Step (3 ranks):** +2% dodge chance, -4% dash cooldown, per rank.
- **Shatterglass:** When your shield breaks it explodes for 600% ATK around you. 3 second cooldown.
- **Second Wind:** Dropping below 35% Hull repairs 25% of it over 3 seconds. 25 second cooldown.
- **Never Stop:** You take 15% less damage while moving.
- **Deep Reserves (3 ranks):** +6% Max Hull, per rank.
- **Overtime (3 ranks):** Regenerate 0.2% Max Hull per second, per rank.

**Bridges**
- **Shatter (Firing Line and Blast Radius):** Crits burst for 18% of the hit in a small area, at 3 ranks.
- **Contagion (Blast Radius and Slow Burn):** Smouldering and wounded hostiles pass 18% of each tick to 4 others close by, at 3 ranks.
- **Slash and Burn (Slow Burn and Staying Power):** Moving leaves burning ground for 180% ATK per second. Damage over time restores up to 1.5% Max Hull as shield per second, at 3 ranks.
- **Momentum (Staying Power and Firing Line):** While moving, +15% damage per 300 move speed, up to 36%. While shielded, +12% damage, at 3 ranks.

**Corners**
- **Glass Storm (Firing Line and Blast Radius):** Shatter bursts are 60% wider, 50% stronger, and also hit the first target. −15% Max Hull.
- **Epidemic (Blast Radius and Slow Burn):** Contagion reaches twice as far, and infected hostiles take 20% more damage. −10% damage.
- **Walking Fire (Slow Burn and Staying Power):** Burning ground is 60% wider, lasts twice as long and slows hostiles by 30%. −10% Max Hull.
- **Full Tilt (Staying Power and Firing Line):** Momentum counts twice while you move. After 1 second of standing still you take 25% more damage.


### v2.6.2 Update

A third SSS item, reworked older weapons, and new effects for every weapon. This version is not released yet.

**Borrowed Time (SSS weapon)**
- **New weapon:** a time weapon, forged in the Celestial Forge for the same cost as the Null Meridian. It has its own Divine and Void ranks and three Overdrive designs.
- **Stasis Field (support mode):** a blast of temporal energy hits for 500% ATK, freezes hostiles and leaves a glowing clock on the ground. Hostiles on the clock are slowed and take damage over time, you fire 15% faster on it, and it strikes twelve for 400% ATK when it runs out.
- **Time left on a clock:** one hand on each clock zone jumps forward with every tick and reaches twelve as the clock runs out. The bright band on the rim is the time left, and the dark part of the face is spent. The band turns white in the last second.
- **Lost in Time:** hostiles caught by the clock move at 40% speed and take 20% more damage. Commanders keep 80% of their speed. A small watch marks them.
- **Clock Hands (damage mode):** three separate hands circle you, fly out and hunt on their own. Each picks its own targets, keeps its own distance and goes around walls.
- **Second hand:** the fastest. It swings at the nearest hostile every 0.5 seconds for 130% ATK plus 0.3% of the target's Max Hull, and causes Rupture.
- **Minute hand:** two times slower. It sweeps a wide arc through the densest crowd every second for 400% ATK plus 0.6% Max Hull, and applies Lost in Time.
- **Hour hand:** five times slower. It rises over the toughest hostile, marks the strip it will hit, and slams into the ground every 2.5 seconds for 1,300% ATK plus 1.5% Max Hull. The tip deals another 500% ATK in an area and stuns for 0.9 seconds. It leaves a glowing trench.
- **Hand design:** the hands look like real clock hands. The second hand is steel with a ring counterweight and a red tip, the minute hand is gilt with a moon-shaped eye, and the hour hand is a pierced bronze spade. The light stays in place as they turn, and each casts its own shadow.
- **Max Hull damage:** commanders take one sixth of the Max Hull part. Fire rate speeds up all three hands and keeps their 1, 2 and 5 rhythm.
- **Ticking:** the clock ticks and tocks twice a second while the hands or a clock on the ground are active. Each hand has its own swing, wind-up and impact sound.
- **Dead Hour:** the evolution adds stronger clocks and a full strike of all three hands every 12 seconds.

**Temporal Energy**
- **Charge:** kills fill it, a kill chain fills it faster, and so does hitting commanders. It never fills without combat, and the mode never changes by itself.
- **Global slow:** every hostile is slowed as it builds, from 5% up to 28%. Commanders are slowed by half as much.
- **Switching modes:** the panel on the left shows the current mode, the charge and the key. At full charge, press C, click the panel or press Y on a controller. The key can be changed in Settings.
- **Release:** switching spends the charge and stuns every hostile for 2 seconds. Commanders are Staggered, and hostile rounds hang in the air for a moment.

**Two SSS weapons at once**
- **Either slot:** SS and SSS weapons now fit in the Secondary slot as well as the Primary slot. You cannot carry two of the same weapon.
- **Own ranks:** each weapon uses the Divine and Void ranks of its own blueprint.
- **Secondary strength:** an SS or SSS weapon in the Secondary slot deals 80% damage at Lv.0 and 100% at Lv.100.
- **Meridian Triad:** any SSS weapon in either slot counts as the weapon piece.

**SSS and SS weapons**
- **Null Meridian lances:** the lances are black splinters with burning edges. They leave the Reality Tear behind.
- **Reality Tear:** every 6th volley opens a wound in the floor for 4 seconds, and the ground sags towards it. Hostiles near it are lightly pulled in, take 250% ATK on contact and 50% ATK every 0.4 seconds, are slowed by 40% (commanders by 15%) and take 15% more damage. A tear on the same spot rips the old one open again.
- **Null Meridian wells:** the Void Well is an eclipse with a burning rim and debris falling in.
- **Eclipse Sentence:** a black sun falls on the target while four blades close in, and the ground stays torn.
- **Terminus:** the satellite, its targeting grid, its strike and its killbox are now visible. None of them were drawn before.
- **Sovereign:** the two blades are a gold sabre and a crimson pike with hilts and heat trails.
- **Captive Star:** the sphere is a caged star held by three clamps, and it bursts into branching plasma.

**Older weapons**
- **Needlework:** flechettes stay in the target. At 12 they are ripped out for 360% damage and fly at 4 other hostiles.
- **Doorkicker:** every 3rd blast adds a breaching slug for 500% damage that pierces, knocks back and Staggers.
- **Three Count:** 3 rounds on one target within half a second detonate for 150% damage.
- **Watchdogs:** the drones are real machines now, and they fire cutting beams for 60% damage.
- **Sinkhole:** each implosion throws out 5 heavy shards for 45% damage.
- **Stray Current:** arcs stay lit between targets for 0.9 seconds and burn whatever crosses them.
- **Loose Teeth:** discs dig into elites and commanders for extra hits before they move on.
- **Cold Snap:** coolant freezes to the floor in sheets that Chill hostiles.
- **Coffin Nails:** Sabots nail a hostile to the floor and reel in the nearest one.
- **Lightning Rod:** rods stay standing for 2.4 seconds with current running between them.
- **Hornet Nest:** 4 warheads on one spot set off a 150px saturation blast for 180% damage.
- **Stand Clear:** the kinetic pulse slams hostiles close to you for 170% damage and Staggers them.

**Effects**
- **Hammerfall and Hellstorm:** craters are broken ground with glowing cracks, and corner brackets with arrowheads mark where shells land. The old ones looked like clock faces.
- **Blast shapes:** each weapon has its own shape in place of the same rings: flying debris, floor cracks, ice shards, crossing cuts, live current, torn crescents, plasma or a locked triangle.
- **Rolling Thunder and Killbox:** incoming shells and the killbox are now marked on the ground. They were described but not drawn.
- **Weapon crest:** a crest of small plates replaces the spinning rings under the Operator.

**Operator and HUD**
- **Operator:** all six classes have new art with armour plates, arms, boots that walk, a helmet with a lit visor, and a backpack for each class. Plating rarity and set colours show on the shoulders. The hit area has not changed.
- **Operator marker:** four corner brackets replace the ring, which would cut through the armour.
- **Commander bar:** the bar sits slightly higher.

**Move speed**
- **Base speed:** the Operator moves 25% faster.
- **Bonuses:** every move speed bonus is 1.5 times as large: gear, sets, classes, modules, skills, ranks, chain and weekly rules. Penalties are unchanged.
- **Dash:** a dash is always at least 1.5 times as fast as running, so a very fast build never slows down by dashing.

**Version numbers and ranks**
- **Version format:** versions now read main, large change, small change and build, such as 2.6.2.44. The full number stands under the title in every menu.
- **Ranks:** Divine and Void ranks are written in Roman numerals, such as Divine III, in place of E3 and V3.

**Names**
- **No more code prefixes:** weapons, Siege Cores, artifacts, uniques and SS gear lost codes such as VX-99, K-9 and TK-5.
- **New names:** weapons and gear have new names that describe what they feel like to use. The weapon type stands under the name on draft cards, in the Inspector and in the Codex.
- **Your items:** items you already own take the new names when you load your save. Nothing else about them changes.

| Weapon | Was | Evolution | Was |
|---|---|---|---|
| Needlework | Viper Gauss-Carbine | Seamripper | RS-4 Rail-Storm |
| Doorkicker | Scattergun | House Fire | Hellfire Airburst Cannon |
| Three Count | Tri-Burst Carbine | Full Spectrum | Prism Lance Array |
| Watchdogs | Orbit Drone | Live Fence | Tesla Pylon Grid |
| Sinkhole | Singularity Projector | No Return | Event Horizon Launcher |
| Stray Current | Arc-Welder Coil | Grid Failure | Storm-Grid Pylon |
| Loose Teeth | Razor-Disc Launcher | Sawmill | Ripper Saw-Storm |
| Cold Snap | Cryo-Chem Sprayer | Dead Winter | Absolute-Zero Torrent |
| Coffin Nails | Mag-Spike Launcher | Pallbearer | Hydra Ordnance Array |
| Lightning Rod | Ion Beacon | Steel Rain | Solstice Kinetic Barrage |
| Hornet Nest | Seeker Micro-Pod | Kicked Hive | Hellstorm Cluster Barrage |
| Stand Clear | Repulsor Shock-Wave | Safe Distance | Bastion Field Emitter |
| Blackwell | X-12 Blackwell | Long Drop | Event Horizon |
| Maelstrom | K-9 Maelstrom | Ninth Wave | Tempest Saw-Array |
| Ballista | M84 Ballista | Split Decision | Bifurcation Rail-Cannon |
| Hammerfall | G7 Hammerfall | Falling Sky | Hellstorm Orbital Array |
| Sovereign | VX-00 Sovereign | Two Crowns | Zero-Meridian Cross-Cut |
| Captive Star | VX-09 Cataclysm | Last Daylight | Zero-Hour Payload |
| Null Meridian | VX-99 Null Meridian | Longest Night | Null Meridian: Absolute |
| Borrowed Time | New in this version | Dead Hour | New in this version |

- **Siege Cores:** Dead Short (ARC-7 Overload Battery), Iron Lung (HX-3 Hardline Frame), Killbox (TK-5 Killbox Beacon), Rolling Thunder (MR-9 Barrage Uplink), Full Throttle (OV-2 Surge Governor) and Terminus (VX-100 Terminus Array).
- **SS gear:** Furnace Heart (VX-21), Last Wall (VX-32 Bulkhead Monolith), Comet Tail (VX-43 Slipstream Drive), Wrecking Hands (VX-54 Breaker Fists) and High Watch (VX-65 Overwatch Array). SS charms are now called Crowned.
- **Uniques:** Commander’s Eye (APEX-01 Command Optic), Gilded Cage (RP-7 Gilded Reactive Plate), Blackline (BL-0 Blackline Coil Core), Butcher’s Grip (TC-4 Cleaver Gauntlets), Afterimage (KS-9 Afterimage Drive), Sunhouse (HX-3 Heliostat Reactor), Stone Wall (BW-11 Bastion Lattice), Headsman (EX-2 Headsman Rig) and Oracle (OR-5 Oracle Array).
- **Artifacts:** Cold Eye (AR-1 Gunsight Relay), Fault Finder (BX-7 Breaker Lens), Metronome (RG-3 Rate Governor), Hungry Belt (CY-9 Cyclic Feed), Dead Weight (TK-5 Tungsten Breech), Door Knocker (HD-2 Hardpoint Driver), Watertight (BK-4 Bulkhead Matrix), Shed Skin (AB-6 Ablative Weave), Short Fuse (DC-8 Demolition Governor) and Empty Quarter (NX-0 Null Lattice).
- **Sets:** Brimstone, Sable, Live Wire (Arc-Grid), Ironclad, Overrun, Hive (Hive-Link) and Permafrost (Glacier). VX Command Protocol is now Crown Guard. Set pieces follow their set.
- **Charms:** Commander’s Tag, Spare Fuse (Capacitor Charm), Blood Magnet (Kinetic Siphon Relic), Cold Shoulder (Glacial Ward Charm) and Field Stitches (Trauma Kit Charm). Salvager's Coin keeps its name.

**Fixes**
- **Move speed bonuses that did nothing:** bonuses from Command Rank multipliers, the growing part of Servo Actuators, the ×50 kill chain, Slipstream-type links, terms and weekly rules were lost during a match. All of them work now.
- **Overclocked Servos:** the dungeon augment now gives its move speed.
- **Armory tiles:** the grade tag no longer covers the item icon.
- **HUD weapon tiles:** the EVO and READY tags no longer cover the weapon icon.

### v2.6.1 Update

One consistent square style, a rebuilt top-left block and new weapon effects. This version is not released yet.

**Top-left block**
- **Vital signs panel:** the whole top-left sector is new. An operator portrait, drawn for each class, sits beside the Hull and shield inside a metal frame.
- **Portrait reactions:** the visor flickers when you are hit and cracks as Hull drops.
- **Hull tank:** Hull is a ten-cell tank of moving fluid. Lost Hull glows before it drains, and the glass cracks at low Hull.
- **Shield bar:** the shield is a hex mesh with its own bar and value.
- **Heartbeat trace:** the trace speeds up and turns red as Hull drops.
- **Buff chips:** chips are a tidy two-column grid with an icon, a name, a value and a timer bar.

**Health bars**
- **Commander bar:** commanders use the same tank style, with phase marks and cracks as they weaken.
- **Hostile bars:** bars above hostiles are small segmented tanks that match the HUD.
- **Armory Hull bar:** the bar uses the same cells, and its percentage is readable.

**Weapon effects**
- **Projectiles:** each kind of round has its own body and tracer: darts, slugs, sabots, shells, scrap, missiles, canisters, saws, ice shards and crescents.
- **Muzzle flashes:** flashes are shaped and coloured for each weapon.
- **Explosions:** blasts have a flash, a pressure wave, fire that turns to smoke, tapered sparks and metal scrap. Overlapping blasts keep their colour instead of turning white.
- **Beams:** lasers, orbital strikes and commander beams have a bright core and a rough, tapered edge.
- **Wells and sweeps:** gravity wells are layered swirls, and blade sweeps are solid arcs with a hot leading edge.
- **Lightning:** arcs fork and taper.
- **Hostile rounds:** enemy rounds are red with a dark rim that matches their hit area, and they are always drawn on top of your own effects.
- **Commander beams:** the warning lane and the beam now share the same red.

**Consistency**
- **Square edges:** rounded corners are gone from every menu, button, bar and marker. Skill nodes are diamonds and hexes, and graph points are squares.
- **Outlines:** panels share one outline colour.
- **Run screens:** Level up, Pause, extraction and results share the same fonts, headings and main button.

**Fixes**
- **Long banners:** a long evolution banner no longer covers the buff chips.
- **Loadout tiles:** the Secondary and Siege core tiles in the Armory no longer spill out of their frames.
- **Unused art:** the old v2.5 frame art, its generator script and one unused font are removed from the project.

### v2.6.0 Update

The Blackout redesign: a black field where light and colour mark what matters, new layouts for every screen, plus the kill chain and Overdrive.

**Kill chain**
- **Counter:** every kill within 2 seconds of the last one adds to the chain. It has its own readout in the bottom right corner, with a timer bar and four stages at ×10, ×25, ×50 and ×100. The count alone gives nothing.
- **Upgrades:** four new one-time draft cards turn the stages into buffs. They are offered in order, and each works only while the chain is at its stage or higher.
- **Chain Magnet (×10):** +10% pickup radius.
- **Chain Optics (×25):** +8% crit damage.
- **Chain Servos (×50):** +8% move speed.
- **Chain Payload (×100):** +10% damage.

**Overdrive**
- **Charge:** kills made on a chain fill the bar at the bottom of the screen, and elites fill it faster. Hull taken from a commander fills it too, so it also works in raids. A full charge takes at least 22 seconds.
- **Burst:** press E, or B or LT on a controller. Attack speed climbs to +60%, then eases back over 6 seconds. It counts on top of the fire rate limit.
- **Controls:** the key can be changed in Settings.
- **Suspended runs:** the chain record, the charge and the damage per wave are kept when you suspend a run.

**Match**
- **HUD:** Hull is in the top left in crimson, run numbers are in the top right, weapons are in the bottom left with their names, and the ability and Overdrive are in the bottom middle. Nothing overlaps.
- **Objectives:** each objective has a number that is the same in the HUD and on the field. A large numbered arrow beside your Operator shows the direction and distance, a column of light and a label mark the place, and a plate at the edge of the screen points to it when it is out of view. The markers pulse in real time, so they stay readable at 5× speed.
- **Attack warnings:** every warning is red. The outline shows where the attack lands, the fill shows when, and circles count down the seconds.
- **Hostiles:** dark hulls with a bright outline and a soft glow. Each type has its own colour.
- **Operator:** a blue and white light, so you find yourself in a crowd.
- **Threat:** the arena changes with the difficulty. Medium is calm, Hard has amber strips, Extreme has embers, Cataclysmic has a cracked deck with a red edge, and Extinction has ash and a hazard frame. Raids have a gold arena.
- **Weapon effects:** X-12 Blackwell is blue with a corkscrew trail and a four-point spark where it lands. Ion Beacon is a green planted emitter with pulse rings and forked arcs. Prism Lance splits a pink beam into gold, green and blue. VX-00 Sovereign flashes a gold diamond. G7 Hammerfall leaves a glowing scorch ring. Damage and behavior are unchanged.

**Level up, Pause and extraction**
- **Level up:** each card is coloured by its weapon or module, with its key number at the foot. R rerolls.
- **Pause:** the damage of every weapon with exact numbers and shares, a recap (kills, biggest hit, damage taken, Hull repaired, best wave, highest kill chain, upgrades, commanders), your loadout stats, and a line graph of damage by wave with one line for the total and one for each weapon.
- **Extraction:** the main numbers, banked gear and the damage report are on one screen, above a graph of damage by wave with the boss waves marked. Boss Raids show DPS over time instead.

**Menus**
- **Layouts:** Deploy, Armory, Crates, Skills, Codex, Record, Settings and Orders are rebuilt on black with gold outlines. Navigation is in the top bar.
- **Tabs:** at most three on every screen. Armory keeps six, because each one is its own workshop. Skills, Codex, Record and Settings have a second row for related pages.
- **Weekly Operation:** the briefing and its launch button are on Deploy.
- **Rarity:** rarity colours fade into items instead of framing them.
- **Type:** new typefaces for titles, menus and the match. All of them are bundled with the game.
- **Motion:** embers drift only behind Deploy and a successful extraction, and only the main button glows. Both stop when animations are turned off.
- **Codex:** new entries for the kill chain and Overdrive on the Battlefield page.

**Names**
- **Class:** Baseline is now Rifleman.
- **Older "Overdrive" names:** these changed so that Overdrive means one thing. The Tech-Part designs are Surge mods, the Dungeon bonus is Dungeon surge, the Mythic bonus is Mythic surge, and the Double-Fire and Barrage effects lost the word.
- **Ultimate modules:** now Siege Cores.
- **Talents and skills:** the two older "Kill Chain" entries are now Relay Shot and Relay Fire, Breach Reader is Fault Finder, and Quick Scope is Snap Sight.
- **Deployment terms:** Reinforced Command is now Iron Officers, Full Deployment is Packed Front, and Rapid Systems is Hot Bus.
- **Deploy:** Deployment Portal is now Insertion wave, and Draft Favor is Supply priority.

### v2.5.4 Update

Cleaner frames, stronger gold, and fewer tabs.

**Frames and colour**
- **Black corners:** the dark blocks in the top corners of the light frames are gone, on the results screen, Codex, Record, Settings and Crates. The same blocks are gone from the dark frames, along with the faint boxes behind the Armory columns.
- **Gold:** frames, plates, dividers and buttons use a brighter, warmer gold with slightly heavier lines. Titles on dark frames have a gold gradient.
- **Foundry Atlas:** the web is back to its true proportions instead of being stretched sideways, and the inspector beside it is wider.

**Fewer tabs**
- **Deploy:** two tabs instead of four. Mission holds the mode, sector, difficulty and portal together, and Operator holds the classes.
- **Sectors:** ten small plates. One line below them describes the sector you point at or have chosen.
- **Weekly Operation:** a card beside the other modes. It opens the briefing on the Record screen, where you can start the operation.
- **Build:** two tabs instead of four. Class holds Class Mastery and Specialization side by side, and Artifacts and slots holds the artifact rack, Slot Mastery and presets.
- **Sets & Uniques:** two tabs instead of three.
- **Milestones:** one list with pages instead of six tabs.

**Less clutter**
- **Deploy:** mode and portal explanations and the smaller difficulty and raid tier figures appear when you point at them.
- **Build:** the build stats are one slim line instead of eight boxes.

### v2.5.3 Update

Matches now share the look of the menus, every screen fits the window without scrolling, and releases include a browser version.

**In a match**
- **HUD:** the Hull bar, stats, weapon slots, status chips, commander bar, objectives and banners use the same lacquer and gold plates as the menus. Experience is a gold rail along the top edge.
- **Hazard striping:** striped tape marks what can hurt you: attack warnings, bulkhead ends, the arena border, a low Hull bar and commander banners.
- **Arena:** floors have plating, seams, stencils and lit border lamps, with warmer colours in every sector.
- **Effects:** warning circles, beams, damage numbers and off-screen arrows are redrawn with soft gradients and short animations. Turning off animations in Settings still removes the movement.
- **Quieter screen:** the key hints fade after 25 seconds, and the HUD dims behind a draft or pause screen.

**Menus without scrolling**
- **Every screen fits:** menus are laid out for the whole window and scale with it. Long lists have pages, turned with the arrows, the mouse wheel or Page Up and Page Down.
- **Deploy:** Mission, Sector, Operator and Weekly Operation are tabs. The readout and Launch stay beside all four. Pointing at an Operator shows its full dossier.
- **Armory:** Build has tabs for Class Mastery, Artifacts, Specialization, and slots and presets. Sets & Uniques has tabs for Tactical Sets, Mythic Uniques and Command Sets.
- **Foundry Atlas:** the whole web is in view when it opens, spread wider, with sector names that no longer cover nodes.
- **Foundry Skill Tree:** all rows are visible at once, and names no longer run into links or tags. Locked nodes are easier to read.
- **Command Ranks:** rebuilt as six large plates, each with its own symbol.
- **Crates, Orders and Milestones:** crates stand in one row, Orders fits on one screen, and Milestones are split by mode.
- **Codex:** each status effect has its own symbol, and the ones without a description now have one.
- **Messages:** pop-up messages in menus appear in the top bar, so they no longer cover buttons.

**Fixed**
- **Results:** the white scrollbar, the cropped Banked Gear list and the uneven stat tiles.
- **Names:** long item names wrap instead of being cut.
- **Next goal:** progress no longer shows more than its target, such as 9 of 3.

**Releases**
- **Browser version:** each release has a zip of the browser version. Its lower performance and other downsides are listed under [Browser version](#browser-version).

### v2.5.2 Update

The remaining older icons are redrawn to match the v2.5 set.

- **Equipment:** set pieces, SS equipment and Ultimates have new symbols. Each set is now the slot symbol with its set emblem.
- **Gear systems:** Tech-Parts, sockets, artifacts and Field Calibrations are redrawn.
- **Trees:** Foundry and Atlas symbols are redrawn.
- **Combat and menus:** class abilities, Deployment Terms, Routes, the HUD strip and the hostiles in the Codex are redrawn.

### v2.5.1 Update

A bug-fix patch for the open issues from earlier versions.

- **Deploy Threat:** the Threat readout now includes your Deployment Terms, so hostile drawbacks raise it and terms that strengthen you lower it.
- **Hull card:** a sector and difficulty you have not fought on now shows an estimated lifetime from your runs on nearby fronts, and says that it is an estimate.
- **Bulkheads:** hostiles start walking around a bulkhead before they run into it, so they no longer bunch up behind it.
- **Commander armour:** plates restored by a repair now flash as they return.
- **Hostile shading:** shading on Skitterers and Stalkers stays inside the body.
- **Viper Gauss-Carbine:** the Lv.5 Signature rail now plays its sound.
- **Controller text entry:** text and number fields can be filled in with on-screen keys.

### v2.5.0 Update

Class mastery, boons and drawbacks, draft favor and routes, then a new look for every menu and a redrawn icon set.

**Class Mastery**
- **Five ranks per class:** each class ranks up at Operator levels 4, 10, 18, 27 and 36. Levels you already have count at once.
- **Every rank:** strengthens the class bonuses and wins back a fifth of the class drawback.
- **Perks:** ranks III and V add a perk that fits the class, such as Second Lens for DEADEYE or one more Breach Sentry for SAPPER.
- **Talents:** three tiers with one of two picks each, 36 talents in total. They open at ranks I, II and IV and can be changed between runs for free.
- **Where:** Armory, Build. The class picker on that tab now drives Mastery and Specialization together.

**Signature traits**
- **One habit per class:** each class now builds up to 24% extra damage by playing to its strength, more with Mastery. The meter is a chip under your Hull bar.
- **BASELINE, Unbroken March:** keep moving without being hit. A hit takes half of it away.
- **DEADEYE, Stand-off:** keep hostiles more than 220 px away.
- **VULCAN, Belt Discipline:** keep Heat at 50 or more.
- **BULWARK, Close Order:** stand among hostiles. A commander counts as four.
- **SPECTRE, Cut Through:** dash through hostiles.
- **SAPPER, Massed Charges:** kill with explosions.

**Deployment Terms**
- **Boons and drawbacks:** before a run, take up to three drawbacks to earn points and spend them on up to three boons. There are nine of each.
- **Trades:** one extra term with its own price, such as Stripped Hull: 35% more damage for 30% less Max Hull.
- **Where they apply:** every mode except the Weekly Operation and the Proving Ground. They stay set until you change them.

**Draft Favor**
- **Six points:** make weapons and modules appear twice as often (one point), 3.5 times as often (two points) or a quarter as often (one point).
- **In drafts:** favored cards are marked. Evolutions and Synergies keep their own odds.

**Routes**
- **Three roads after a commander:** in Sector Ops and Swarm Mode, pushing on is now a choice between Main Road and two of six others. The road lasts until the next commander falls.
- **The roads:** Breaker Yards, Officer Quarter, Supply Depot, Flank Road, Armored Column and Vault Road trade danger, loot, Scrap, XP and repairs.
- **Suspended runs:** a run on hold keeps its road and its Deployment Terms.

**New look**
- **Ornate frames:** every menu has a stepped, double-railed frame with a crest and a title plate, in one of three liveries. Gold on black for Deploy, Armory, Skills and drafts. Gold on ivory for Codex, Record, Settings, Supply Crates and a successful extraction. Hazard stripes for Pause, the choice after a commander, raids and lost runs.
- **One system:** cards, panels, buttons, tabs, badges, the top bar, the bottom bar, messages and the HUD use the same drawing. The green tint is gone from the dark surfaces.
- **Typefaces:** Big Shoulders for titles and labels, Barlow for text. Both are included with the game, so it still needs no connection.

**Icons**
- **Redrawn set:** weapons, modules, equipment slots, modes, classes, Talismans and stat symbols share one engraved, two-tone style.
- **New icons:** the bottom bar, every currency in the top bar and the Supply Crates.
- **Item plates:** new tiles with rarity marks on the lower edge and the Grade on a tab at the top.

**Layout fixes**
- **Deploy:** sectors are a grid, so none is cut off and hazard tags no longer cover the number. The readout and Launch stay in view while you scroll.
- **Armory:** equipped gear no longer overlaps the Operator or the inventory.
- **Bottom bar:** content no longer scrolls behind it.
- **Codex:** all tabs fit on one row from 1280 pixels wide.
- **Settings:** two columns on wide screens.

### v2.4.0 Update

Field kit. A new operation every week, runs you can put on hold, full controller play and your own keys.

**Weekly Operation**
- **A new one every Monday:** a fixed sector, difficulty and three modifiers. It is worked out from the date on your PC, so it needs no connection.
- **Thirteen modifiers:** each week draws two that help the hostiles and one that helps you. Hostile side: Hardened plating, Forced march, Full deployment, Officer corps, Reinforced command, Volatile cores and Field rationing. Your side: Stripped armor, Rapid systems, Supply windfall, Hot barrels, Light frame and Combat study.
- **Open to everyone:** the sector does not need to be unlocked. If it is out of reach, hostile Hull and damage come down to your Power. Sectors and difficulties you have not reached stay locked afterwards.
- **Your own best score:** 100 per wave, 1 per hostile, 500 per commander and 200 per objective. The run is Endless, and it scores the same if you extract or fall.
- **Weekly reward:** reaching wave 10 pays 5 Keys, 10 Designs, 2 Divine Cores and 2 Void Cores once per week.
- **Where to find it:** a panel on Deploy with the modifiers, your best score and the time left. The Record tab keeps the last eight weeks, the pause menu shows the running score, and Results shows how the score was made.

**Suspend and resume**
- **Suspend Run:** a new button in the pause menu for Sector Ops and Swarm Mode. The run is saved and waits on Deploy, even after you close the game.
- **What is kept:** Hull, weapons, Evolutions, modules, synergies, run level, Scrap, gear, kills, loot multiplier, rerolls, the locked draft card and the damage report. Loot on the floor is collected.
- **What restarts:** the current wave starts over with a clear field. On a commander wave the commander arrives again.
- **Your build comes with it:** the gear and class you deployed with are equipped again when you resume.
- **One run at a time:** suspending a second run asks before it replaces the first. Resuming uses the saved run up. Boss Raid, Boss Rush, Dungeon Expedition and the Weekly Operation cannot be suspended.

**Controller**
- **In a run:** left stick moves at any speed from a walk to full, right stick aims, RT fires in Full Manual, A or RB dashes, X or LB uses the class ability, the D-pad fires skills 1 to 4, Start pauses, Back opens the Codex.
- **In menus:** the D-pad or left stick moves a highlight to the nearest control, A selects, B goes back, LB and RB change the main tab, LT and RT change tabs inside a screen, and the right stick scrolls. Page Up, Page Down and the mouse wheel turn the pages of a long list. Sliders, dropdowns, draft cards and the Foundry Atlas all work.
- **Labels follow you:** the skill bar, ability chip, draft screen and hint line show controller buttons while you use one, with PlayStation symbols for a PlayStation pad. Touching the mouse or keyboard switches back.
- **Safe by default:** the game pauses if the controller disconnects during a run, and a dash press cannot pick a draft card that has just appeared.
- **Settings:** stick dead zone and vibration.

**Custom keys**
- **Settings, Controls:** a new tab where all 15 actions can have their own key. Select a key, press the new one. A key that is already in use swaps places, so no action is left without one.
- **Always available:** the arrow keys move, Esc pauses and 1 to 6 pick draft cards whatever you change.
- **Typing is safe:** letters typed into a text field no longer trigger game keys behind the menu.

**Sound**
- **New cues:** suspending, resuming, assigning a key and starting a Weekly Operation.

### v2.3.0 Update

Class identity. Every Operator class has its own ability, the commander that beat you remembers it, and your Operator shows the gear it wears and the damage it has taken.

**Class abilities (Q)**
- **BASELINE, Forward Post (22 s):** plants a post for 8 seconds. Inside its ring you deal 20% more damage and repair 2.5% Hull per second.
- **DEADEYE, Kill Lane (18 s):** marks a lane in your aim direction for 6 seconds. Hostiles in it take an opening critical shot worth 10 Primary hits, then 35% more damage while they stay inside.
- **VULCAN, Barrage Vent (16 s):** empties your Heat into 3 seconds of extra fire. 60 rounds at half a Primary hit each, up to double at full Heat.
- **BULWARK, Field Barrier (18 s):** plants a barrier for 8 seconds that stops up to 60 hostile rounds and holds ground units back, then bursts for 8 Primary hits. Commanders push through it.
- **SPECTRE, Blackout (18 s):** nothing can hit you for 2.5 seconds and you move 40% faster. When it ends you land 8 strikes on hostiles nearby for 10 Primary hits each, at most 4 on one target.
- **SAPPER, Charge Line (14 s):** lays six shaped charges in your aim direction. They go off in sequence for 7 Primary hits each and Rupture what they hit.
- **Works everywhere:** abilities are available from the first wave in every mode, and in the Proving Ground. Damage scales with your Primary, so an ability stays useful at every Power level. The four evolution skills on 1 to 4 are unchanged.
- **HUD:** the ability has its own chip next to the skill bar, with its cooldown, a bright frame while it is active and a quiet cue when it is ready.
- **Class cards:** the Deploy screen and the Codex show each ability with its cooldown.

**Marked Commanders (Sector Ops, Swarm Mode and Dungeon Expedition)**
- **It remembers:** a commander that destroys you takes a callsign, a scar and one extra attack: Bracket fire, Pinning lances or a Seeker pack. All three are marked on the field before they land.
- **It returns:** you meet it again in a later run, with 10% more Hull plus 10% for each time it has beaten you. If its turn does not come up, it can take another commander's place.
- **It pays:** destroying it pays Scrap, Keys, Designs, Divine Cores and Void Cores. Every win it holds over you raises the bounty.
- **Record tab:** a new Marked Commanders page lists up to five of them, with where they first beat you, their extra attack and their bounty.
- **Results:** the run report tells you when a commander has taken a mark and when a bounty was paid.
- **Milestone:** "Settled scores" for destroying five of them.

**Look**
- **Visible Primary:** the Operator now carries the weapon you equipped, with a different barrel for each of the 16 Primaries. An evolved Primary is larger or brighter.
- **Visible gear:** Plating, Thruster and Core show in their rarity colour, and two or more pieces of a set paint its stripe on your plates. SS-Grade gear adds a gold trim, and an SSS-Grade weapon adds crimson shards around the Operator.
- **Hull damage:** below 70% Hull the Operator is scored and sparks, below 45% it smokes and loses a plate, and below 25% it loses the second one and burns.
- **Screen edge:** the edge warms to crimson as Hull drops below 50%. This replaces the flat red tint over the whole screen, so the field stays readable.
- **Commander scars:** a Marked Commander carries a burned gash and one tally mark for each win.

**Sound**
- **New cues:** one for each ability, the ability ready cue, thrown plates, a marked commander's arrival and the bounty.

**Fixed**
- **Dungeon nameplate:** Sanctum commanders arrived under the name of a different commander. The nameplate now shows the right one.

### v2.2.0 Update

Living battlefield. The field now has cover, tasks, formations, weather and music, so a run is about where you stand as well as what you drafted.

**Cover and breakables (Sector Ops and Swarm Mode)**
- **Bulkheads:** stop hostile rounds and ground units. Your own rounds pass over them, so they never cost you damage. A bulkhead breaks after 45 hits, and commanders walk straight through.
- **Rammers:** a charge that hits a bulkhead stuns the Rammer for 1.2 seconds.
- **Tanks:** burst 0.8 seconds after enough hits, and the blast ring is marked on the floor. Fuel tanks burn, coolant tanks freeze, and capacitor banks stun. The sector decides which kind you find. The blast can hurt you too.
- **Supply crates:** open when you touch or shoot them, for Scrap, XP shards or a Med-Pack.
- **Layout:** each sector has its own mix. The field is restocked out of sight after every commander.
- **Hollowline landmarks:** the largest map now has a Crawler Wreck, a Relay Mast, a Gun Pit and a Supply Yard, each with cover around it.

**Hostile squads (Sector Ops)**
- **Five formations:** Ram wedge (from wave 3), Shield line (4), Hunter cell (7), Siege nest (9) and Carrier screen (11). They hold formation as they close in and scatter when half of them are gone.
- **Same Hull:** a squad is paid for out of the normal spawns, so waves get smarter, not heavier.
- **Scrap:** destroying a whole squad drops a little extra Scrap.

**Field objectives (Sector Ops)**
- **One optional task** on waves 2, 7, 12 and so on: hold a relay for 14 seconds, escort a supply crawler, or stop a courier before it leaves.
- **Pick your reward:** success drops three canisters around you, and walking onto one takes it. They offer Scrap, 50% Hull, +25% damage for 30 seconds, an extra level draft, or an item of Rare or better. After 14 seconds the first one is taken for you.
- **No penalty:** missing an objective costs nothing.
- **Record:** one new contract, plus two new milestones for objectives and squads.

**Commanders**
- **Arrival:** every commander, lieutenant and raid boss now drops in over one second with a stencilled nameplate. It cannot move or attack until it lands.
- **Breakup:** a destroyed commander comes apart in stages and leaves a wreck, instead of one single blast.

**Look**
- **Battlefield wear:** wrecks, scorch marks, rubble and shell casings stay on the floor for the whole run.
- **Atmosphere:** each sector has its own air (ash, sleet, sparks or dust) and a slow change of light.
- **Hit marks by damage type:** ballistic hits throw sparks back, thermal hits puff embers, cryo hits splinter, and arc hits jump.

**Sound**
- **Reactive score:** the game now has music. It builds with the number of hostiles near you and the sector's Threat, shifts for commanders, and closes down when your Hull is low or a menu is open. Each sector plays in its own key.
- **New cues:** cover, tanks, crates, squads, objectives, canisters and commander landings.

**Settings and Codex**
- **Music volume:** a new slider under Settings, Audio. 0 turns the score off.
- **Battlefield detail:** a new switch under Settings, Display, for wear and atmosphere.
- **Battlefield tab:** the Codex now lists cover, tanks, squads, objectives and canister rewards.

### v2.1.0 Update

Build lab and goals. You can now measure a build instead of guessing from its Power, and there is always something specific to work toward.

**Proving Ground (new Armory tab)**
- **Test any build:** fire the build you have equipped, or any saved preset, for 20 seconds and get its real DPS.
- **Three targets:** a single stationary hull with no armor, a pack of 24 hostiles that is refilled at once, or a commander with its real armor and hit limits.
- **Three stages:** the build as you drop, a wave 10 build or a wave 20 build. Drafts use the same offers in every test, so two builds are compared fairly.
- **Saved results:** each test is saved and ranked against your other builds for the same target, stage and difficulty. The last 16 results are kept.
- **No strings:** nothing is earned, spent or lost, and hostiles cannot hurt you. Targets do not adapt to your Power there.

**Service Record (new Record tab in the bottom bar)**
- **Contracts:** three at a time, one each for Field, Operations and Command. They progress in every run and pay when the run ends, in Scrap, Keys, Divine and Void Cores. Command contracts also pay 1 Solaris. A finished contract is replaced at once, and each slot can be swapped once a day.
- **Milestones:** 26 permanent goals across every mode, such as clearing Raid Tier VI without falling below 50% Hull. Together they hold 56 Solaris, enough for one SSS-Grade forge, so the first one no longer depends on luck. Progress you already have is credited the first time you open the menu.
- **Run history:** your last 20 runs with mode, build, DPS, peak DPS, Power, time and cause of death. Load build equips what you deployed with.

**Menus**
- **Next goal:** one line on Deploy shows the upgrade you are closest to, what is missing and where to earn it. Select it to go there.
- **Power breakdown:** select your Power in the top bar, on Deploy or in the Armory to see how much you would lose without each source: weapon, equipment, Talismans, artifacts, trees, Atlas, Reactor Core, Command Ranks and more.
- **Armory search:** search your inventory by name, set, perk, modifier or stat. It works together with the filters and sorting.
- **Results:** contracts and milestones paid by the run are listed under the run summary.

### v2.0.7 Update

Vector Warfare is now a Windows app. The game itself plays the same, and the browser version still works.

**Windows app**
- **Installer:** one download that installs without administrator rights and adds a Start menu entry. Run a newer installer over it to update.
- **Save import:** the first launch offers to import the save you exported from the browser version.
- **Saves on disk:** progress is stored in a file on your PC, so clearing browser data can no longer delete it. The previous save is kept as a backup and used automatically if the current one is damaged.
- **Unreadable saves:** if a save and its backup are both damaged, the game says so and leaves the files untouched.
- **Fullscreen:** F11 or the new switch in Settings > Display. The app remembers your choice.
- **Export:** Export JSON opens a normal "Save as" window.
- **Quit and version:** both are in Settings > Save Data.
- **Fewer accidents:** browser shortcuts such as F5 cannot reload the game in the middle of a run, and starting the game twice brings the open window forward.

**Browser version**
- **Fullscreen:** the same switch is in Settings > Display. Press Esc to leave.

### v2.0.6 Update

The clarity patch: see what killed you, see where your damage came from, and read everything on the way there. It also closes six known issues.

**Results screen**
- **Death recap:** the Results screen names what killed you and how it hit you, then lists every source of damage from your last five seconds. Slag, laser grids and other hazards are named too.
- **What would have helped:** the recap points to the kind of defence that fits the death, and shows how much more Hull or Damage reduction the last hit needed. If the hits were sized as a share of your Max Hull, it says so, because more Hull would not have saved you.
- **Other endings:** an expired raid clock and an abandoned run each have their own explanation.
- **Damage report:** the per-weapon damage report from the Pause menu now also appears on Results, with your damage per second over the whole run and its peak.

**Readability**
- **Larger small text:** no menu or HUD label is smaller than 10 pixels. Before this patch, 76 style rules went as low as 7 pixels.
- **Combat clarity:** a new switch in Settings > Display > Effects, off by default. Each target shows one running damage number instead of a stack, your own effects dim while hostile warnings are on the field, and floor warnings are drawn above your effects.

**Sound**
- **Separate volume sliders:** Settings > Audio has Effects and Interface sliders under the master volume. Your levels are saved.

**Known issues fixed**
- **Build presets:** a saved build now includes both support artifact slots. Builds saved before this patch keep whatever supports you have equipped.
- **Damage over time:** Burn, Bleeding, Frostburn and Severed damage now counts in the damage report, the DPS readout, boss damage and the tier list, credited to the weapon that applied it.
- **Swarm on the Hollowline Front:** waves are 50% larger, matching the other modes there.
- **Boss Rush:** the choice after each boss now offers the next boss and names its type, instead of using the "Push Deeper" wording.
- **Focal Supernova:** the Solstice skill drops four tungsten rods around the target and then a Kinetic Lance, matching the reworked weapon.
- **Foundry Atlas:** the map works from the keyboard. Tab to it, move with the arrow keys, and press Enter or Space to take a path.

**Other fixes**
- **Very large hits:** single hits above 1 quadrillion were missing from the damage report and the DPS readout. They are now counted.

### v2.0.5 Update

The Hollowline Front becomes an endless scaling front.

**Hollowline Front**
- **Endless front:** Sector Ops on the Hollowline Front (Sector 10) no longer ends at wave 30. Hostiles match your damage output and the field grows 3.5% stronger every wave until it breaks you.
- **Rising pressure:** past wave 10, every hostile hit takes a growing minimum share of your Max Hull.
- **Best wave:** your best wave on the front is saved and shown on Deploy, and every 10th wave is announced.
- **Difficulty:** Medium and Hard are no longer offered on the Hollowline Front. Runs there start on Extreme or higher.

### v2.0.4 Update

A full UI pass: Hull readouts, pop-ups, Deploy, Armory, Codex and animations.

**Health bars**
- **Your Hull bar:** shows a large percentage of Hull left and how long you would last under the fire you are taking right now.
- **Boss bar:** larger percentage and a time-to-kill estimate based on your current damage.
- **Floating bars:** mini-bosses, lieutenants, elites and heavies have clearer bars with a damage trail and quarter marks. Named bosses also show their percentage left.
- **Outside a match:** Deploy and the Armory show a Hull card with Hull, damage reduction, effective Hull and your expected lifetime on the selected front, measured from your own recent runs there.

**Pop-ups**
- **Cursor pop-ups:** hovering anything with extra detail opens a styled card that follows your cursor. You can turn it off in Settings > Gameplay > Interface.

**Deploy**
- **New layout:** difficulty sits at the top with larger cards, raid tiers and mode options follow, and sectors run along a scrolling front line.
- **Launch column:** the readout, your Primary, your Secondary and the Hull card sit above a much larger Launch button.

**Armory**
- **New layout:** your loadout is on the left, the inventory takes the wide middle column and the item inspector stays in view on the right.

**Codex**
- **Tier List:** a weapon tier list that starts from measured damage and shifts toward your own results after every run. S, SS and SSS Primaries are ranked separately.
- **Status Effects:** a page listing every status effect and what it does.
- **Sorting:** the Tier List, Status Effects and Weapons pages can be sorted.

**Animations**
- **Tab changes:** switching tabs drops the current screen away and pushes the new one up, quickly.
- **Actions:** every button has a press response, selections pulse, and Launch has its own send-off.
- **Extinction:** selecting Extinction plays an impact animation with its own sound.
- **Motion setting:** Settings > Gameplay > Interface turns screen and action animations off.

**Text**
- **Shorter notes:** the Endless, wave cap, Raid Cycle and Command Ranks notes are shorter and plainer.

### v2.0.3 Update

A much bigger skill tree, stronger capstones and a rebuilt Core tree.

**Foundry Atlas**
- **New passive web:** the Skills screen has a new Foundry Atlas with 132 nodes in six sectors: Gunnery, Ordnance, Mobility, Armour, Reactor and Logistics. Each sector has small nodes, four notables and a keystone at the end.
- **Free pathing:** you can take any node that touches the start or a node you already own. Lanes cross inside each sector, and bridges connect neighbouring sectors, so builds can mix themes.
- **Path planning:** hovering a node shows the shortest path to it and what it costs. One click takes the whole path.
- **Refunds:** you can refund any node that nothing else depends on, or reset the whole Atlas for free.
- **Shared points:** the Atlas uses the same Perk Points as the Foundry tree (one per account level).
- **Keystones:** Fire Superiority (Overcrit converts 50% faster, more crit damage, less fire rate), Saturation Doctrine (stronger and wider explosions, weaker other hits), Ghost Protocol (dodge, and bonus damage after dashing or dodging, less Max Hull), Bastion Hull (much more Hull and damage reduction, a single hit takes at most 20% of your Max Hull, slower movement), Cascade Reactor (longer statuses and bonus damage per status on the target, less area) and Quartermaster General (more Scrap, XP, drop quality and a free reroll).

**Capstones**
- **Sovereign Fire-Control:** now +30% damage, +50% crit damage and +10% Overcrit chance.
- **Singularity Reactor:** now +30% area, and +25% damage to targets with a status and +25% damage over time on top of its old effects.
- **Juggernaut Chassis:** now +35% Max Hull, +10% damage reduction and +15% damage. Once per run, a lethal hit leaves you at 30% Hull instead.
- **Keystones:** Apex Fire-Control adds +6% fire rate, Zero-Point Feedback adds +10% effect duration and Tactical Salvage Protocol adds +6% Max Hull.

**Reactor Core**
- **Rebuilt Core tree:** Core Ascension now spends Cores on the Reactor Core tree. It has three foundations (damage, Hull and salvage), six second-tier nodes (crit, commander damage, dodge, regeneration, Mythic drops and starting level), three capstones you choose between (Overdrive, Bastion and Harvest) and a 20-rank Core Mastery.
- **Refund:** every Core you had invested in the old tree was refunded.

**Skills screen**
- **Views:** the Skills screen now switches between Atlas, Foundry, Command and Cores instead of stacking everything on one long page.

### v2.0.2 Update

Weapon reworks, new status effects and the artifact rack.

**Weapons**
- **Ion Beacon:** reworked into an orbital strike. It marks the ground and drops tungsten rods from orbit. Each impact explodes and sends out a shockwave that stuns enemies and leaves them Concussed.
- **Solstice Kinetic Barrage:** the evolved Ion Beacon walks a salvo of rods from you onto the target, then drops one heavy Kinetic Lance with a larger blast and a longer stun.
- **Cryo-Chem Sprayer:** now sprays constantly in a much wider and longer cone. Chill lasts longer and builds Frost until the target Freezes, with a small chance to Stun on every tick.
- **Absolute-Zero Torrent:** now inflicts Frostburn on everything it touches.
- **Repulsor Shock-Wave and Bastion Field Emitter:** much more damage, and hits leave enemies Concussed.
- **Arc-Welder Coil:** much more damage.
- **Prism Lance Array:** much more damage, and hits Shred.
- **Tri-Burst Carbine, Ripper Saw-Storm, Seeker Micro-Pod, Hellstorm Cluster Barrage, Mag-Spike Launcher and Hydra Ordnance Array:** more damage.

**Status effects**
- **Frostburn:** cold damage over time that burns 50% harder on Chilled or Frozen targets.
- **Stunned:** the target cannot move or attack. Commanders cannot be stunned and are Staggered instead.
- **Staggered:** commanders take 15% more damage.
- **Concussed:** the target moves 25% slower and takes 10% more damage.
- **Shredded:** the target takes 3% more damage per stack, up to 10 stacks.

**Artifacts**
- **Stronger artifacts:** every artifact effect is twice as strong.
- **Artifact rack:** you can now equip three artifacts, one primary and two support. Support artifacts work at 70% strength. Racked artifacts cannot be dismantled.
- **Links:** pairing artifact kinds opens a Link bonus, shown under the rack. Kill Chain (Crit and Crit Damage), Cyclic Overdrive (Attack and Fire Rate), Iron Juggernaut (Attack and Damage Reduction), Suppression Net (Crit and Fire Rate), Counter-Battery (Crit Damage and Damage Reduction), Steady Aim (Crit and Damage Reduction), Breach Charge (Attack and Crit Damage), Marksman Feed (Attack and Crit), Hot Barrels (Fire Rate and Crit Damage) and Rolling Fortress (Fire Rate and Damage Reduction).
- **Doubled Down and Full Spectrum:** two artifacts of the same kind are both 25% stronger. Three different kinds give +6% damage and +6% damage reduction.
- **Equip Best:** now also fills the two support slots.

### v2.0.1 Update

Version rename and desktop readiness.

**Versions**
- **v2.0:** this overhaul is now numbered v2.0. The patch released as v1.10.0 is v2.0.0, and the download folder, zip and branch use the v2.0 name.

**Desktop readiness**
- **One platform layer:** saving, loading, save export and import, fullscreen, focus loss and the first-click sound unlock now go through a single platform module. A future desktop version can swap that one module without touching the game.
- **Safer start-up:** the game waits for your save to finish loading before it draws the first screen. If the save cannot be read, the game starts a fresh profile and leaves the stored save untouched.
- **Fully offline:** the game makes no network requests and uses no external fonts, images or sounds.

**Text**
- **Save Data:** Settings > Save Data now says your save is kept on this device.

### v2.0.0 Update

Numbers, Threat and progression.

**Numbers and Threat**
- **Bigger number suffixes:** large values now read in k, M, B, T, Qa, Qi, Sx, Sp, Oc, No and Dc, then in scientific notation. A damage total of 436069.56B now reads 436.1T, and floating damage numbers, the damage report and the HUD use the same format.
- **Threat Lock goes higher:** the field's Hull multiplier was capped at ×100M, so at around 150,000B DPS hostiles stopped scaling with you. The cap is now high enough that it never limits a build.
- **Measured Threat in boss fights:** while a commander or raid boss is on the field, Threat compares the damage you deal to that boss with the damage you would need to finish it before the raid clock (or within 45 seconds for a commander), together with how much damage you are taking. The label now matches the fight you are in.
- **Smoother Threat label:** the in-run Threat value is smoothed over about 1.5 seconds, so phase guards and burst windows no longer flip the label every frame.
- **No more base-Power comparisons:** Raid mode and the Pause screen no longer compare your live Power with the Power of your loadout before the run. Before you deploy, the Raid readout compares the raid with your estimated in-run Power.
- **Raid Lock:** on Extinction and Cataclysmic, raid bosses adapt to the damage you actually deal to them. From 6 seconds into each boss, the boss's Hull rises so the rest of the fight lasts about 55% (Extinction) or 40% (Cataclysmic) of the raid clock. Hull only ever goes up, and the share you have already removed stays removed. The per-hit damage cap on that boss shrinks by the same factor, so capped hits cannot skip the fight. Results show the total Raid Lock factor.

**Builds and progression**
- **Overcrit has no cap:** Overcrit tiers keep going past X5. Past X5, extra crit chance adds tiers more slowly, and each tier past the fifth multiplies damage at 60% of the normal step. Overcrit tags above X5 draw in white.
- **Command Ranks multiply:** every 10 ranks in a Command Rank track multiplies that track's main stat by ×1.03 on top of its flat bonus. Firepower boosts damage, Cadence boosts fire rate, Lethality boosts crit damage, Bulwark boosts Max Hull and Mobility boosts move speed. Fortune stays flat.
- **In-run upgrades scale late:** every module level now also multiplies its stat, and the multiplier grows with your run level, so modules still matter when your attack is ×60. For example, each Thermite Rounds level adds ×(1 + 5% × (1 + run level ÷ 60)) damage on top of its flat bonus.
- **Module Masteries:** a module at level 5 unlocks a Mastery. Thermite Rounds: burning hostiles take +20% damage. Accelerator Coil: every 8th volley of each weapon fires twice. Targeting Optics: +25% damage beyond 350 px. Ballistic Sensor: crits mark the target for +15% crit damage. Ablative Mesh: the first hit every 5 seconds is cut by 60%. Servo Actuators: dashing grants 1.5 seconds of +30% damage and 20% dodge. Containment Core: statuses last 40% longer and blasts are 15% larger. High-Voltage Capacitor: lightning chains once more. Gyro-Stabilizer: +2 pierce. Pressurized Tank: Chill also applies Frostburn. Magnet Core: XP shards heal 0.2% Max Hull.

**BASELINE is now a movement class**
- **Pathfinder Rig:** BASELINE gains +15% move speed, −20% dash cooldown and 2 dash charges, at −10% Max Hull.
- **Evasion:** BASELINE dodges 12% of hits, or 30% while moving at full speed. A dodge grants a brief moment of invulnerability and a Momentum stack (+5% damage, up to 6 stacks, 4 seconds).
- **Bullet-clearing dash:** dashing deletes hostile rounds that touch your Operator.

**Loot and loadout**
- **SS drops for every slot:** every item you bank from a run has a fixed chance to become SS-Grade: 0.035% in Boss Raid and Boss Rush, 0.015% in Swarm and in Dungeon Expedition at depth V, and 0.005% in every other mode. A weapon becomes VX-00 Sovereign or VX-09 Cataclysm, equipment becomes the VX piece of its slot, and a Talisman becomes an SS Talisman.
- **SS Talismans:** a new SS-Grade Talisman with a VX-88 designation. Its effect is ×2.5, and each Void track rank adds 15%.
- **Equip Best:** a new Armory button equips the highest-Power item in every slot: Primary, equipment, Secondary, Talismans and artifact. Locked equipped items are never swapped.
- **Auto-equip:** after every run, your loadout is upgraded to the best Power items automatically. Turn it off in Settings > Gameplay > Interface. Results list the slots that changed.
- **More hostiles:** Sector Ops and Boss Raid spawn 50% more hostiles (up to 320 on the field, 480 on Hollowline Front), and Swarm waves are 1.5× larger.

**Settings and sound**
- **Interface panel:** Settings > Gameplay has new toggles for auto-equip, hover pop-ups and screen animations.
- **New sounds:** dodge, Equip Best, tungsten rod descent and impact, Frostburn, Stun, tab swipe, Extinction select, skill tree node and tier change.

**Save data**
- **Save format 20:** saves move to a new storage key and upgrade automatically from every earlier version. The v1.9 save is left untouched as a backup.

### v1.9.4 Update

Hostile detail, UI motion and the Codex.

**Hostile detail**
- **Volume shading:** every hostile is shaded with a warm light from the top left and shadow at the bottom right. Small hostiles, phasing Stalkers and the Low glow quality setting skip it.
- **Hit rims:** hostiles flash a thin warm rim when hit.
- **Deploy-in ring:** a ring marks the first frame a hostile appears on screen.

**Commander armour**
- **Armour plates:** commanders carry 12 armour plates around the hull. One plate shears off for every twelfth of Hull lost, with debris, sparks, a ring and an impact sound.
- **Exposed seams:** the seams left behind flicker hot.
- **Radar wedge:** a radar wedge on the commander tracks your Operator.
- **Venting core:** below 34% Hull, the commander's core vents embers.
- **Raid clock outline:** raid bosses gain a marching crimson outline while the raid clock is under 30 seconds, and it moves faster under 10 seconds.
- Mini-bosses and lieutenants do not get armour plates.

**UI motion**
- **Build tab:** the summary and columns settle in one after another. The equipped artifact tile breathes, artifact plates lift on hover, available Specialization nodes pulse, and lit nodes carry a slow sheen.
- **Mastery and presets:** mastery rows and build presets get hover and selected states.
- **Deploy:** the Boss Rush card nudges its icon on hover, the mega map slot has a warm corner gradient, and its explainer lines appear one after another.
- **Raid clock:** the clock warms through a warning colour before it turns critical.
- **Reduced motion:** all decorative motion turns off when your system asks for reduced motion.

**Codex**
- **Build Crafting tab:** a new tab covering artifact strength and Fragments, every artifact with its class and weapon synergy, the Specialization layout and each class's capstones, Slot Mastery milestones, build presets and the End-game XP table.
- **Sectors & Bosses:** the tab now opens with the Boss Rush rotation, the raid clock rules, the Raid Tiers VI to X table and the Hollowline Front cards (field size, spawns, loot, hazards and commander armour).
- All Codex values are read from live game data.

**Fixes**
- **Dungeon minimap crash (critical):** the minimap did not know the room types added in v1.8.1 (Requisition Cache, Elite Den and Black Market). Whenever the route pointed at one of them, the game stopped rendering. Fixed.

### v1.9.3 Update

Boss Rush, the raid clock, Raid Tiers VI to X and the first mega map.

**Raid clock**
- **Per-cycle timer:** every raid boss now has a clock equal to its enrage time plus 60 seconds. If the clock runs out, the run ends as a death, and Results show "Raid clock EXPIRED".
- **Warnings:** warnings sound at 30 seconds and 10 seconds. The clock sits in the boss bar header and changes colour as time runs low.
- **Compensation:** raid bosses have 90% of their previous Hull and deal 70% of their previous damage.

**Raid Tiers VI to X**
- **New tiers:** Scorched Earth, Iron Curtain, Zero Hour, Dead Reckoning and Final Protocol.
- **Scaling:** Hull ×60, ×110, ×200, ×360 and ×650; damage ×3.0 to ×4.6; enrage timers from 180 to 140 seconds.
- **Recommended Power:** follows the same curve as Tiers I to V. Drops, XP and tier unlocks work the same way as the earlier tiers.

**Sector 10: Hollowline Front (mega map)**
- **Bigger field:** a 3200 × 3200 arena (other sectors are 2400 × 2400; Dungeon Expedition is unchanged).
- **More of everything:** +50% spawn rate, a higher hostile cap of 360, and more Cores and Mythic loot.
- **Two hazards at once:** slag pools and rail sweeps. Hazards now damage hostiles as well as you.
- **Deploy card:** the sector card takes up two grid slots, followed by an explainer slot.
- **Unlock:** after clearing Sector 09.

**Boss Rush**
- **New mode:** the fifth mode card on Deploy. Fight boss after boss with no minions.
- **Rotation:** a raid boss every fifth boss, an apex commander every third, and a commander otherwise.
- **Pacing:** starts at run level 11 and gains 6 levels and a 2.5-second break per kill.
- **Scaling:** raid bosses are always at least 1.5× as tough as the strongest commander before them, so late bosses never get easier.
- **Raid boss kills:** open the extract or continue choice.
- **XP:** +0.75 to the End-game XP multiplier, plus 0.1 per boss defeated.
- **Best run:** your best rush is saved and shown on the Boss Rush card.
- **Progress:** a rush never clears or changes your sector progress.

**Save**
- The save format stays at version 19. Boss Rush and the best rush record are validated on load.

### v1.9.2 Update

Build crafting: Artifacts, Operator Specializations, Slot Mastery, End-game XP and build presets.

**Artifacts**
- **New slot:** one Artifact can be equipped at a time. Artifacts are strong passives that scale with your build.
- **Ten designs:** AR-1 Gunsight Relay and NX-0 Null Lattice (crit chance), BX-7 Breaker Lens (crit damage), RG-3 Rate Governor (fire rate), TK-5 Tungsten Breech, HD-2 Hardpoint Driver, CY-9 Cyclic Feed and DC-8 Demolition Governor (attack), BK-4 Bulkhead Matrix and AB-6 Ablative Weave (damage reduction).
- **Rarities:** Rare to Mythic only. NX-0 Null Lattice is Legendary or higher. No new rarity was added.
- **Scaling:** passives add a share of your own stat. Tungsten Breech grows with run level, Ablative Weave with missing Hull, and Cyclic Feed with kill Feed.
- **Strength:** rarity (×1 / ×1.4 / ×1.9 / ×2.6) × +8% per level (max Lv.10 / 15 / 20 / 25 by rarity) × Resonance in a run (+0.5% per Specialization level of the deployed Operator, max +50%).
- **Synergies:** each artifact has one class synergy and one weapon synergy (with your Primary), shown as LIVE or OFF.
- **Upgrading:** levels cost Fragments and Scrap. Dismantling refunds 6 / 14 / 32 / 70 Fragments plus half the Fragments spent. Assemble a new artifact for 60 Fragments. Artifacts can be locked.
- **Drops:** Boss Raid, 60% per boss cycle won plus 8% per tier (Epic or better from Tier III, Legendary or better from Tier V); Dungeon depth III and deeper, 25% plus 5% per depth; Swarm wave 25 and later, 20% plus 1% per wave; Sector Ops on Extreme or higher, 8% per commander kill. Dying halves the chances and Fragments. Every end-game run pays Fragments.
- **Starter artifact:** existing saves receive a Rare TK-5 Tungsten Breech.

**Operator Specializations**
- **Six trees:** Line Infantry (BASELINE), Precision Marksman (DEADEYE), Heavy Gunner (VULCAN), Siege Wall (BULWARK), Phase Raider (SPECTRE) and Breach Engineer (SAPPER).
- **Layout:** 10 nodes per tree. Row I has 3 nodes with 5 ranks at 1 point each. Row II has 3 nodes with 3 ranks at 2 points each and needs 5 points in the tree. Row III has 2 nodes with 1 rank at 4 points each and needs 12 points. The capstone is a choice of 1 of 2 at 6 points and needs 22 points.
- **Operator level:** levels 1 to 40 from Operator XP. Each level gives 1 point. A full tree costs 47 points, so every build has to choose.
- **Capstones:** Standard Issue or Field Adaptation; Killshot Protocol (Overcrit tiers +12% each against commanders, and X3 or higher executes other hostiles under 30% Hull) or Ricochet Doctrine; Sustained Burn (Heat stays at 60 or higher after the first full Heat) or Slag Vent (a 280px blast worth 25 Primary hits with 5 Rupture on every vent, plus +15% Overcrit while venting); Iron Retort or Siegebreaker; Ghost Step or Echo Strike; Overmind Grid or Shaped Charge.
- **Respec:** free, per tree.

**End-game XP**
- **Multiplier (max ×6):** Boss Raid +0.5 per tier and +0.25 per cycle; Swarm +0.04 per wave past 15; Dungeon +0.3 per depth past I; +0.1 per push.
- **Applies to:** account XP, Command XP and Operator XP. Operator XP equals the account XP gained, credited to the deployed Operator.

**Slot Mastery**
- **Mastery XP:** each equipment slot gains Mastery XP from manual salvage, auto-salvage and fusion inputs (2 / 5 / 12 / 30 / 80 by rarity; S-Grade ×3, SS-Grade ×6).
- **Levels 1 to 25:** each level gives +1.5% stat values to every item in that slot, with milestone bonuses at Lv.10 and Lv.20.

**Build presets**
- **Three preset slots:** each stores your Operator, every equipped item, Talismans and Artifact. Loading a preset reports any pieces you no longer own.

**Armory: Build tab**
- **Summary strip:** Power, attack, fire rate, crit, crit damage, expected Overcrit tier, damage reduction, Hull and synergy chips.
- **Artifact column:** inspector with current and next level text, synergies, and Equip, Level, Lock and two-click Dismantle buttons; tile grid, Fragments and Assemble.
- **Specialization column:** Operator chips with levels, an XP bar, free points and the node grid with rank pips, costs and locked rows.
- **Slot Mastery and presets column.**
- **Tab dot:** shows when points are free or an Assemble is ready.
- **Results:** new tiles for Operator XP, End-game XP multiplier, Fragments and artifacts found.

**Save**
- New save data for artifacts, Specializations, Slot Mastery and build presets. Invalid entries are dropped on load, levels are clamped, duplicate artifacts are re-issued, and an over-spent tree or a tree with two capstones is refunded.

### v1.9.1 Update

The SSS forge choice, command set changes, Overcrit tiers and class identity for VULCAN and SAPPER.

**SSS forge choice**
- **One selection:** the Celestial Forge now shows the two SSS options side by side: VX-99 Null Meridian for **50 Solaris and 1,000,000 Scrap** (was 80 and 1,500,000) or VX-100 Terminus Array for **40 Solaris and 750,000 Scrap** (was 120 and 2,500,000 plus a Mythic Ultimate, which is no longer needed).
- **Removed:** the old "Forge VX-100" card at the bottom of the Forge.

**VX-100 Terminus Array**
- **Passive:** +20% damage, +10% damage reduction and +20% crit damage (was +12% and +8%).
- **Lance:** fires every 8 seconds (was 10) for 4 seconds of your live DPS (was 3) plus 6% Max Hull (commanders 2%; was 4% and 1.5%).
- **Killbox:** +50% (was +40%).
- **Divine (E) track:** +20% lance damage, +3% damage and +6% module stats per rank. At E5 the lance splits into 3 strikes.
- **Void (V) track:** −0.6 seconds cooldown and +10% killbox per rank. At V5 lances apply Severed and 5 Unmade.
- **Inspector:** a new upgrade panel for the tracks.

**Command sets**
- **VX Command Protocol:** an SS Primary (VX-00 Sovereign or VX-09 Cataclysm) now counts as a sixth piece. Bonuses now trigger at **4 pieces** (the old 2-piece and 4-piece bonuses combined) and **6 pieces** (+20% damage, +10% crit chance, and Command Uplink every 7 seconds for 4 seconds at +45% fire rate plus a 6-seeker salvo). Two or three pieces no longer give a bonus.
- **Meridian Triad:** VX-100 Terminus Array joins as the fourth piece. The 4-piece bonus makes Terminus lances apply 5 Unmade and Severed, cuts the Terminus cooldown by 25%, adds +15% damage and raises the Ascendant cap to 25.

**Overcrit tiers**
- **Tiers X1 to X5:** crit chance above 100% (times conversion, plus flat Overcrit chance) now gives guaranteed Overcrit tiers for every whole 100% and a chance at one more tier from the remainder.
- **Damage:** tier X1 multiplies the crit by Crit Damage × (1 + Overcrit damage). Each further tier multiplies again at half strength.
- **Display:** damage numbers show `OVERCRIT X1` to `OVERCRIT X5`, with hotter colours from X3. The HUD chip shows your expected tier, and Power uses the expected value.
- **Sound:** the Overcrit sound rises with the tier.

**VULCAN: crit identity**
- **Base bonus:** +8% crit chance and +35% crit damage.
- **Heat:** each Primary volley adds Heat, which cools after 1.2 seconds. Heat gives up to +15% crit chance and +45% crit damage.
- **Vent:** at full Heat, an Overdrive Barrage vents for 3.5 seconds. Every hit crits and gains +20% Overcrit.
- **HUD:** HEAT and VENT chips. VULCAN Power ×1.12.

**SAPPER rework: Breach Engineer**
- **Base bonus:** +15% damage, +35% explosion damage and +25% area, with −5% fire rate (was −10%).
- **Breach Sentries:** up to 3 sentries (14 seconds each) firing homing shaped charges (80px burst, Rupture). Sentry damage scales with your Primary's hit, not measured DPS.
- **Det-Cord:** explosions build Det-Cord (0.6 per blast hit, 3 per kill). At 100, your next dash fires a **Demolition Cascade**: every sentry detonates at double strength and redeploys.
- **HUD:** DET-CORD and CASCADE chips. SAPPER Power ×1.1.

### v1.9.0 Update

Fixes and quality of life.

**HUD**
- **Health bars no longer clip over the HUD:** the boss bar was fixed in place under the stat strip and beside the taller Hull block, and the dungeon minimap was drawn at a fixed height. The boss bar now measures the HUD and sits in the free space below the stat strip (left of the minimap in Dungeon Expedition), and the minimap moves down with it.
- **Boss damage:** the boss bar shows your damage dealt, DPS and the boss's Hull. Results add Boss Damage, Command XP and Top Overcrit tiles.

**Tags**
- **Tag sizing:** rarity, grade, set, Handcrafted and Twin tags now fit their container in every menu except the Codex, with compact plates in equip slots, Forge rows, loot tiles and reveal cells. The Codex keeps the full-size plates.

**Balance**
- **Base Hull 150:** Operators start with 150 Hull (was 100).
- **Core reset every 5 levels:** Core Ascension now pays 1 Core per 5 account levels (was 1 per 5 levels above Lv.10).

**Gear management**
- **Locked gear:** lock any item from the Inspector. Locked items show a lock badge and never fuse, salvage, auto-salvage, dissolve in the Celestial Forge or feed the SS equipment forge. Core Ascension keeps locked items of any rarity.
- **Fusion without rules:** any 3 unlocked items without a grade can be fused. The result is one rarity above the lowest input; three Mythics reforge into a fresh Mythic (minimum quality 35%, cost ×4). The most common slot, weapon or Talisman wins. Ultimates fuse only with Ultimates. Twin Fusion is unchanged.
- **Fuse All (was Fuse All C/R):** fuses everything it can in one press: gear triples from Common to Legendary (same slot first, then mixed leftovers), 3 identical Talismans, Tech-Part merges and Twin pairs. It skips equipped, locked, S, SS and SSS items, Mythic Uniques and Twin-forged pieces. A toast shows what was fused.

**Fixes from the v1.8.4 known issues**
- **Magnet Core:** now pairs with Arc-Welder Coil (Arc storm evolution) instead of the retired Orbit Drone.
- **Elite Den:** now a single wave, and forced elites are capped at 4 + 2 per depth (max 12). The rest spawn as normal hostiles.
- **Results:** now show Command XP gained.
- **Codex:** the Arsenal page lists retired weapons with a RETIRED tag.

### v1.8.4 Update

Codex update for all v1.8 content.

- **Enemies & Bosses:** new Sector Variant cards and a telegraph legend (line, safe cell, ring and wave, sweep beam, seeker). New commanders, Sectors 07 to 09 and the Extinction difficulty appear automatically.
- **Gear:** the Secondary slot, Ultimate modules and Ascendant perks.
- **Tech-Parts:** every Overdrive Tech-Mod design.
- **Mechanics:** Extinction, Threat Lock, wave caps and Endless, raid cycles, Run Augments, Floor Conditions and Command Ranks.

### v1.8.3 Update

Skill tree, Command Ranks, Armory panel styling and audio.

**Skill tree**
- **Field drones removed from the tree:** Drone Overclock is now Field Emitter Overclock (+12% Field weapon damage per rank: Arc-Welder Coil, Cryo-Chem Sprayer and Repulsor Shock-Wave). No refund was needed.
- **Capstones buffed:** Sovereign Fire-Control +25% damage and +35% crit damage (was +15% and +25%). Singularity Reactor adds +10% damage. Juggernaut Chassis +25% Hull, +8% damage reduction and +12% damage (was +20%, +6% and +8%).
- **Six new Legendary nodes** (row 4, 3 points, 1 rank, each needs its branch's row 3 centre node):
  - **Penetrator Cores:** +15% damage to commanders, lieutenants and elites, and +10% crit damage.
  - **Overkill Transfer:** 35% of overkill damage jumps to the nearest hostile within 300px.
  - **Cascade Fuse:** +6% damage per status on the target, up to +24%.
  - **Secondary Linkage:** +20% Secondary damage and +8% fire rate for every non-Primary weapon.
  - **Bulkhead Reflex:** −25% damage taken for 1.5 seconds after a hit, 6-second cooldown.
  - **Adrenal Surge:** kills while below 50% Hull heal 0.5% Max Hull.

**Command Ranks**
- **Uncapped progression:** every point of account XP earned in a run also fills Command XP. A rank costs 2,500 × 1.09 per rank already owned.
- **Six tracks:** Firepower (+2% damage), Cadence (+1.5% fire rate), Lethality (+1% crit for the first 30 ranks, +3% crit damage), Bulwark (+3% Hull, +0.3% damage reduction up to 15%), Mobility (+1.5% move speed, −1% dash cooldown up to 30%) and Fortune (+2% Scrap, +1% luck).
- **Respec:** a full refund at any time.
- **Panel:** on the Skills screen, above Core Ascension.

**Armory panel styling**
- Styled Secondary and Ultimate slots, inventory sort and auto-fuse strip, Inspector boxes, Overdrive section, SSS Ultimate card, Auto-Open panel and Command Ranks panel, with hover, focus, active and disabled states and reduced-motion support.

**Audio**
- **Telegraph warning:** a two-tone warning when a damaging telegraph appears.
- **Rank chime:** a chime when you buy a Command Rank.

### v1.8.2 Update

Arms and Armory: Secondary weapon, Ultimate slot, Overdrive Tech-Mods, Ascendant perks and automation.

**Secondary weapon**
- **New slot:** equip any standard or S-Grade blueprint other than your Primary as a Secondary. SS and SSS weapons stay Primary-only.
- **In a run:** the Secondary starts as an extra weapon (Lv.1, or Lv.2 from Epic) and deals 55% (Common) to 90% (Mythic) damage, +15% for S-Grade, +0.2% per level.
- **Stats:** adds 40% of its blueprint stats and raises Power.
- **Trade-off:** hostile density is ×1.3 while a Secondary is equipped, including wave counts and the Threat readout.
- **Safety:** an equipped Secondary is never fused or salvaged.

**Ultimate slot**
- **Ultimate modules:** ARC-7 Overload Battery, HX-3 Hardline Frame, TK-5 Killbox Beacon, MR-9 Barrage Uplink and OV-2 Surge Governor (Legendary and Mythic), plus the SSS VX-100 Terminus Array, forged in the Forge.
- **Strength:** rarity (×1 / ×1.35 / SSS ×2.2) × +1% per level. Ultimate damage is measured in seconds of your live DPS.
- **Drops:** raid boss kills 8% plus 4% per tier; Sector 07 to 09 commanders on Cataclysmic or higher 4%; Sanctum at depth III or deeper 6%.

**Overdrive Tech-Mods**
- **New socket:** each weapon gets one Overdrive socket. Every design is made for one weapon: 1 per standard weapon, 2 per S-Grade, 2 per SS and 3 for SSS.
- **Ranks:** duplicates rank a design from I to III (+25% effect per rank). Past rank III, duplicates convert to 5,000 Scrap.
- **Drops:** raid kills 35% plus 5% per tier, Sector 07 to 09 commanders 10%, Sanctum depth III or deeper 20% (half the time for your Primary).
- **Power:** Overdrive counts toward Power.

**Ascendant perks**
- **Fifth perk tier for SS and SSS weapons and equipment:** Null Dominion, Singular Reactor, Last Bulkhead, Vector Override, Breaker Protocol and Hunter Lattice.

**Modifiers**
- **Modifier v2:** fixed-number procs now scale with live DPS or a share of Max Hull: Thermite Wake (was Smelter Trail), Afterburner, Breach Kick, Salvage Recycler, Chain Detonator, Static Lattice, Redline, Overclocked Capacitor, Reactive ERA, Siphon, Seismic Anchor and Spall.
- **Talismans:** ×1.5 stronger.
- **Inventory:** no more inventory caps for gear or Tech-Parts.

**Automation**
- **Auto-Fuse:** separate settings for gear (off, or up to Common, Rare, Epic or Legendary), Talismans (3 identical into the next rarity, new), Tech-Parts and Twin pairs (Epic or better, into the equipped or better copy). It runs after each run and after Auto-Open. Equipped, graded, set, Unique, Twin and Handcrafted items are protected. The Armory has a strip with toggles and a Fuse Now button.
- **Crate Auto-Open:** opens ×10 batches until your funds run out, a stop rule triggers (S-Grade, Mythic or none) or 25 batches are opened. Auto-salvage applies.
- **Sorting:** sort the inventory by power, rarity, level, newest or slot.

**Longevity (SSS in a couple of hours was too fast)**
- **Forge costs:** SS weapon 45 Divine, 35 Void and 150,000 Scrap; SS equipment 36 Divine, 36 Void and 120,000 Scrap; SSS Null Meridian 80 Solaris and 1,500,000 Scrap.
- **E and V track ranks:** 6 / 10 / 16 / 24 / 34 Cores.
- **S-Grade odds:** 4% on S-Grade Military Crates and 10% on Apex Vaults, with S-Grade pity at 120.
- **Item upgrades:** costs past Lv.50 rise faster.
- **Raids:** S-Grade drops at 3% plus 1.5% per tier, and fewer raid Cores.

**Save**
- Secondary, Ultimate, Overdrive, Auto-Fuse, inventory sort and Auto-Open settings are validated on load (save format unchanged).

### v1.8.1 Update

Maps, hostiles, telegraphed bosses, the raid roster and a dungeon overhaul.

**Sectors 07 to 09**
- **07 Shipbreaker Gantry:** recommended Power 750k, Hull ×700, damage ×2.5, loot ×8, rail hazard.
- **08 Deep-Bore Magma Tap:** recommended Power 1.6M, Hull ×1,800, damage ×2.9, loot ×10, slag hazard.
- **09 Zero-Point Relay:** recommended Power 3.4M, Hull ×4,600, damage ×3.4, loot ×13, rift hazard.
- They unlock in order after Sector 06.

**Hostile variants**
- **One per sector:** Furnace Ram, Rime Hopper, Cinder Tick, Rail Marksman, Shell Press, Null Stalker, Cutter Crew, Magma Hive and Relay Warden. They make up 30% to 50% of their base chassis.
- **Traits:** telegraphed death blasts, death mines, telegraphed cutting lines on death, and blinking (a 0.6-second flare, then a 180px blink).

**Telegraphs**
- **Readable attacks:** boss and variant attacks now use telegraphs: lines, circles (or safe cells), rings, cones, expanding waves with marked gaps and turn-limited seeker missiles. Each warning fills to its full shape before it fires, and circles show a countdown arc. Telegraphs from a dead caster are cancelled.
- **Beams:** every rotating boss beam now paints the arc it will sweep and moving chevrons for its direction while it charges.

**New bosses**
- **SIEGE CRAWLER "MAULWERK":** hammer lanes aimed as they are drawn, two quake rings with two marked gaps each, a 5 × 5 mortar carpet with three marked safe cells and, in Phase II, a charge along a marked lane.
- **ORBITAL LANCE "HALBERD":** a lance that tracks you and locks 0.4 seconds before firing, a 120° sweep beam with a painted wedge, plus-shaped then cross-shaped strikes and, in Phase II, orbital drops along your heading.
- **HIVE TENDER "MOTHERLODE":** brood launches (capped at 30 drones), seekers that turn slowly, a 430px nova with a marked edge and, in Phase II, bullet walls with one 150px gap.
- They are the Sector 07 to 09 commanders, and they also appear as raid bosses and Sanctum bosses.

**Boss Raid**
- **Roster:** Crucible, then MAULWERK, HALBERD and MOTHERLODE, advancing by tier and cycle. Raid-class bosses have 5× their commander Hull.
- **Raid Tier V Blackout:** Hull ×32, damage ×2.6, enrage at 190 seconds, rewards ×11, recommended Power 6,500, Legendary or better drops.

**Dungeon Expedition**
- **New rooms:** Requisition Cache (pick 1 of 3 Run Augments, no fight), Elite Den (every spawn is a forced-affix elite; pays a Legendary or better item and an Augment pick) and Black Market (depth II and deeper; spend run Scrap on Field Repair, a Contraband Augment or a Sealed Cache).
- **Run Augments:** 12 Augments that stack, carry down floors and trigger on dash, kill, hit or room entry.
- **Floor Conditions (depth II and deeper):** Volatile Atmosphere, Reinforced Bulkheads, Emergency Lighting, Short Rations, Elite Cell and Quiet Deck.
- **Sanctum rotation:** Architect, then MAULWERK, HALBERD and MOTHERLODE by depth.
- **Pick screen:** choose Augments with keys 1 to 3. Esc closes it.
- **Eclipse Sentence in Dungeon Expedition:** 40% Max Hull, commanders 21% (elsewhere 15% and 6%). Sentence strikes ignore the commander per-hit cap; armour gates and the Phase I floor still apply.

### v1.8.0 Update

Extinction difficulty, Threat Lock, wave caps and Endless, raid cycles and a HUD rework.

**Extinction difficulty**
- **Sixth difficulty, above Cataclysmic:** hostile Hull ×18 with 24% plating (×23.7 effective at wave 1), +6% Hull growth per wave, damage ×2.3, spawns ×2.0, commander Hull ×6.5, commander armour 50% (+4%), elite chance +13%, loot ×4, XP ×2.9 and luck ×2.6.
- **Unlock:** clear Cataclysmic or reach 400,000 Power.

**Threat Lock**
- **Adaptive hostile Hull:** every half second, the game compares your damage per second with the hostile Hull spawned per second and eases the hostile Hull multiplier toward a target ratio (never below ×1). The ratio is 1.0 on Extinction, 0.55 on Cataclysmic and 0.5 on Endless (rising 2.5% per wave, up to 1.6).
- **Start of a run:** for the first 3 seconds, the multiplier is seeded from your Power estimate.
- **Commanders:** the multiplier holds while a commander is up. Commanders and mini-bosses spawn with a slightly reduced share of it.
- **Excluded:** Dungeon Expedition (floors already adapt).

**Hit floor and invulnerability**
- **Hit floor:** on Extinction every hostile hit removes at least 9% Max Hull after armour (Cataclysmic 3.5%; Endless past the wave cap 2% plus 0.4% per wave, max 12%).
- **Post-hit invulnerability:** 0.25 seconds on Extinction and 0.35 seconds on Cataclysmic (base 0.5 seconds). Dash invulnerability is unchanged.

**Measured Threat**
- **Threat reflects the run:** in a run, Threat is now based on your actual damage dealt, DPS and Hull lost, not only on the formula. The formula is used until 5 seconds of samples are collected or while a commander is up.
- **Deploy readout:** locked tiers read Power against the lock target.
- **Boss Raid:** raid Hull adapts to Power on Extinction and Cataclysmic, uncapped.

**Wave caps and Endless**
- **Wave caps:** Sector Ops ends at wave 30 and Swarm at wave 50. Boss Raid has no cap and Dungeon Expedition is unchanged.
- **Operation Complete:** killing the cap-wave commander completes the operation for +6 Keys, +10 Designs, Cores on Extreme or higher and ×1.5 Scrap. The Extract screen is skipped and Results read "Operation Complete".
- **Endless:** a toggle on Deploy removes the cap, turns on Threat Lock for every difficulty and turns on the past-cap hit floor. The HUD shows an ENDLESS chip.

**Raid cycles**
- **No limit:** killing a raid boss no longer ends the run. It banks its payout, drops loot (S-Grade blueprint 6% plus 3% per tier, 1 to 3 Talismans, 2 to 6 Tech-Parts, 0 to 2 Divine and 1 to 3 Void Cores, and 18 Scrap piles) and offers Extract or Next Raid Cycle.
- **Each cycle:** ×1.3 boss Hull, ×1.1 damage and ×1.25 loot.
- **Raid Scrap:** doubled.

**HUD (clipping and flicker at 1M+ Power)**
- **Cause:** two parts of the HUD wrote Power in different formats on separate timers, so the value flickered between widths and the stat strip shifted. 1.2M was also shown as "1200.0k".
- **Fix:** numbers now use k, M, B and T. The stat strip is a fixed 5-column grid (3 or 2 columns on narrow windows) and only updates when a value changes.
- **Bigger Hull bar:** 26px tall with segment ticks, current and max Hull plus shield shown above it, and an Operator and level label.
- **More readable chips:** bigger buff and debuff chips. The Power and Threat block shows both numbers. The wave block shows `/ 30`, `/ 50 ∞`, `ENDLESS` or `CYCLE n`. The THREAT LOCK chip shows the live Hull multiplier.

**Game speed**
- **1× to 5×:** press F to cycle, or set it in Settings.

**Per-hit cap**
- **Dying in a few hits while crushing hostiles:** the per-hit damage cap is now 20%, 22%, 24%, 26% and 28% from Medium to Extinction (was 25% to 50%), and armour shrinks it further at half strength. Post-hit invulnerability is 0.32 seconds on Extinction and 0.4 seconds on Cataclysmic.

**Retired**
- **Orbit Drone** (and its Tesla Pylon Grid evolution) no longer appears in drafts or drops. Existing blueprints still work.

**Fixes**
- **Raid bosses could be deleted in one hit (major):** raid bosses lacked the commander damage gates, so a crit or Overcrit chain could remove their whole Hull at once. They now share the 5% per-hit cap and the Phase I to Phase II guard.

### v1.7.0 Update

A real SSS grade, a tiered skill tree, Twin Fusion, command sets and Overcrit.

**SSS grade**
- **Real grade tier:** SSS is now its own grade (always Mythic rarity): ×16.875 stats, Lv.100, the SS upgrade tracks and the Forge, equip-only.
- **VX-99 Null Meridian:** costs 24 Solaris and **250,000 Scrap**. Eclipse Sentence now deals **15% Max Hull (commanders 6%)** (was 10% and 3%).
- **Ascendant:** +5% damage and +3% fire rate per stack, max 15 (20 with the 3-piece Meridian Triad), 8-second window (was 3%, 2%, 10 stacks and 6 seconds).
- **Display:** a single `SSS-GRADE | MYTHIC UNIQUE` plate plus `HANDCRAFTED`. The tile ribbon says UNIQUE and the crest says SSS. Codex cards and icon plates use a crimson to violet rim.
- **Tech-Parts:** Null Meridian now has a weapon family (rail, gravity, plasma), so more Tech-Parts fit it.

**SS forge cost**
- SS weapons and SS equipment cost 35,000 Scrap to forge (was 12,000 and 9,000).

**Operators**
- **BASELINE:** a new class with no bonuses or penalties, always unlocked and listed first.
- **SAPPER:** +15% damage.
- **Deploy:** the Operator grid is now 3 × 2.

**Difficulty ladder (Medium, Hard, Extreme, Cataclysmic)**
- **Effective hostile Hull at wave 1:** 1, 3.5, 7.3 and 13.2 (was 1, 1.6, 10.6 and 48).
- **Hull growth per wave:** 0%, 1.5%, 3% and 4.5%.
- **Damage:** ×1, ×1.3, ×1.6 and ×1.9.
- **Commander Hull:** ×1, ×1.8, ×3 and ×4.5. **Commander armour:** 26%, 32%, 38% and 44%.
- **Spawns:** ×1, ×1.25, ×1.5 and ×1.75. **Scrap:** ×1, ×1.6, ×2.3 and ×3.
- Dungeon and commander scaling were flattened to match. Difficulty unlock requirements are unchanged.

**Supply Crates**
- **Removed:** the Standard Field Crate.
- **Ordnance Supply Crate:** 240 Scrap, odds 22% / 44% / 26% / 6.5% / 1.5% (Common to Mythic), 75% weapons, +3 Designs.
- **S-Grade Military Crate:** 0% / 46% / 37% / 13.5% / 3.5%.
- **Apex Vault:** 36% / 47% / 17%.
- Pity and S-Grade odds are unchanged.

**Weapons**
- The 11 base weapons deal +25% damage (levels and evolutions). S and SS weapons deal +10%.

**Handcrafted**
- Mythic Uniques, set pieces, named kits and SS and SSS items are marked Handcrafted. SS and SSS weapon stat rolls have a minimum quality of 80%.

**Command sets** (counted from equipped items)
- **VX Command Protocol** (any SS-Grade equipment or Mythic Unique): 2-piece +12% damage and +10% Max Hull; 4-piece +25% crit damage, +6% damage reduction and Command Uplink every 10 seconds (+30% fire rate for 3 seconds).
- **Meridian Triad** (VX-99, VX-54 and VX-65): 1-piece +8% damage and +10% crit damage; 2-piece crits apply Unmade and the Unmade cap rises to 15; 3-piece Sentence cooldown −30%, Sentence blasts add 6 Fracture, and the Ascendant cap rises to 20.
- Shown in the Armory tracker, Sets tab, Codex and HUD (UPLINK and TRIAD chips).

**Twin Fusion**
- **Fuse two of a kind:** two copies of the same weapon, or the same set, Unique, SS pattern or slot, with the same rarity and grade. The equipped or better copy survives.
- **Result:** the best roll of each stat +10%, +8% base stats per Twin rank and one extra modifier per rank, up to Twin III.
- **Cost:** scales with grade (S ×3, SS ×10, SSS ×20) and rank.
- 3-to-1 Fusion is unchanged.

**Forge**
- **Astral respec:** refunds every Divine and Void Core spent on an SS or SSS item and resets its tracks (two-click confirm).
- "Relic Forge" is now "Forge" everywhere.

**Tech-Parts**
- **Auto-fit:** a button fills the selected weapon's sockets with the best free parts, and a toggle auto-fits new parts into your Primary.

**Skill tree**
- **New layout:** a 9-column grid with 3 columns per branch and rows 1 to 6.
- **Tiers:** Common (3 ranks, 1 point), Rare (2 ranks, 2 points), Legendary (1 rank; Doctrines 3 points, keystones 4) and a Mythic capstone (1 rank, 6 points).
- **New nodes** in every branch. Masteries are now Rare 2-rank nodes, and per-rank values were raised to keep totals.
- **Refund:** a one-time full refund.
- **Look:** node tiles shaped by tier, a branch header row, a legend and a Node Inspector on hover or focus. Field Logistics uses flat tiles.

**Core Ascension**
- Uses the same tile look on a 6-column grid with the shared inspector. Data is unchanged.

**UI**
- **Topbar:** a Solaris counter that is always shown.
- **Grade plates:** in the Inspector, lists, Forge cards, Celestial Forge and Codex.
- **Fusion panel:** Twin and 3-to-1 modes.
- **HUD chips:** ASCENDANT, PHASE STRIKE, UPLINK and TRIAD. The BULWARK Vengeance chip now shows 12% per stack.

**Overcrit**
- **New mechanic:** every crit rolls again. Overcrit chance = crit chance above 100% × conversion + flat Overcrit chance (DEADEYE +10%, Breaker Overcrit +15%; Overwatch Lattice raises conversion to 1.5).
- **Damage:** an Overcrit multiplies the crit hit again by Crit Damage × (1 + Overcrit damage).
- **Display:** crimson 30px damage numbers, a sound and a small ring. Power, the Loadout Sheet, a HUD chip and the Codex all account for it.

**Slot perks (four tiers)**
- **Minor (Rare and up, scaling ×1 / ×1.25 / ×1.5 / ×2 by rarity):** Tuned Cell +3% fire rate, Laminate Layer +1.5% damage reduction, Vector Trim +3% move speed, Heavy Rounds +3% damage and Ranging Lens +2% crit.
- **Apex (Mythic, including Uniques and SS gear):** Cascade Reactor (+8% fire rate, +20% damage to hostiles above 80% Hull), Reactive Lattice (−20% damage taken for 2 seconds after a hit, 6-second cooldown), Afterburn Wake (+8% move speed, −15% dash cooldown, +25% damage for 2 seconds after a dash), Breaker Overcrit and Overwatch Lattice (+8% crit).
- Perks come from rarity, so every existing item gains them with no save change.

**Fixes**
- Null Meridian had no Tech-Part family.
- The BULWARK HUD chip showed 8% per stack instead of 12%.
- The Core Ascension over-spend check ignored node costs.
- The S-Grade pity text said 50 instead of 90.
- The Solaris counter appeared twice in the topbar.

### v1.6.0 Update

A commander Hull fix, SSS Null Meridian, Solaris and Divine Cores, Doctrines and the Ascension tree.

**Commander Hull fix (bosses were sponges at 530k Power against 150k Threat)**
- **Cause:** commander Hull scaled with your Power over Threat, up to ×24 on Extreme and Cataclysmic, so out-powering a sector made its bosses tankier.
- **Fix:** adaptation now starts only past 2× Threat and is capped at ×2. Cataclysmic commander Hull ×8 is now ×5 and armour 50% is now 45%. Raid adaptation is halved (caps ×4 and ×3). Sanctum commanders are ×2.2 on Cataclysmic and ×1.8 on Extreme.

**Armory**
- **Operator doll:** the v1.4.2 operator plate is reverted to the original doll.
- **Stats:** moved beside the Talisman rack and now include damage reduction.
- **Loadout Sheet:** a full stat sheet in the Inspector.

**Settings**
- **Segmented controls:** now buttons, so the lit option always matches the saved value. This fixes the flipped Damage Numbers control.
- **Dropdowns:** open lists are no longer cut off by panels.
- **Stable tabs:** Settings and Codex frames are top-aligned so the tabs never move, and re-opening the same screen skips the entrance animation.

**Tooltips**
- Every browser tooltip is replaced by a styled tooltip. Field Logistics cards show their text inline.

**Damage numbers**
- Bigger: 16px, and 24px for crits (was 12px and 17px), with a pop on spawn and k and M formatting.

**XP orbs**
- **Five tiers:** shard, prism, hex, star core and solar core, coloured green, arc-blue, amber, crimson and gold, and larger.
- **Pickup:** base radius 120 (was 90) and a stronger pull.

**Boss bar**
- A jagged lower edge, side fangs, crack lines that appear for every 12.5% Hull lost and an ember strip.

**Pause**
- **Damage Report:** damage by source (each weapon, skills and other), DPS, hits and crit rate.

**Skill tree**
- **Doctrines:** each branch has two mutually exclusive Doctrines (2 points, with trade-offs) that gate the keystone. Keystones moved to row 4, followed by a 10-rank Mastery.
- **Refund:** a one-time skill refund.

**Core Ascension tree**
- **Layout:** three roots, six second-tier nodes (crit, boss damage, luck, Scrap, rerolls and Hull) and a capstone (3 points).
- **Respec:** free.

**Operators**
- **BULWARK:** +12% attack; Kinetic Vengeance +12% per stack (max 60%) and 5 stacks stagger; −5% move speed.
- **SPECTRE:** +30% damage; Phase Strike (for 2 seconds after a dash: +35% damage, and crits refund cooldowns).

**SS upgrade tracks**
- E and V tracks give +20% per rank (was 12%). E3 Divine hits add 2 Rupture and V3 Void hits apply Shock for 3 seconds.
- **VX-09 Cataclysm:** cooldown 2.8 seconds (was 4.2; 2.0 at Lv.5), a chain hitting for 110% attack every 0.3 seconds and a 400% blast.

**Currencies**
- **Divine Cores:** Solar Cores are now displayed as Divine Cores (existing balances carry over).
- **Solaris Cores:** a new currency from dissolving SS gear in the new **Celestial Forge**: an SS weapon gives 6 plus its E and V ranks, SS equipment 4 plus half its E and V ranks.

**SSS: VX-99 Null Meridian**
- **First SSS weapon:** Mythic rarity and SS grade with SSS status (no new rarity), ×1.35 on the SS curve. Its crest and tag are dark crimson and violet at Frost's request.
- **Cost:** 24 Solaris and 20,000 Scrap.
- **Kit:** twin alternating lances (220% attack, pierce, Unmade), a Void Well every 3.8 seconds (90% attack every 0.4 seconds) and Eclipse Sentence every 10 seconds (10% Max Hull, commanders 3%, plus 600% attack in a 240px area, Severed).
- **New statuses:** Unmade (+5% damage taken and −3% move speed per stack, max 10) and Severed (1.5% Max Hull lost per second, bosses 0.15%).
- **Ascendant:** Unmade kills build stacks of +3% damage and +2% fire rate (max 10).

**Mythic Uniques**
- **Five new Uniques:** one each for Thruster, Core, Plating, Gauntlets and Optics. Drops pick randomly among a slot's Uniques.

**Base weapons**
- All 11 base weapons get +20% attack and a Signature effect at Lv.5 and when evolved.

**Tech-Mod Crate**
- **New crate:** 3 Tech-Parts per crate for 2 Keys or 1,800 Scrap (×10 for 18 Keys or 16,000 Scrap), with a guaranteed Legendary or better within 10 crates.

**Polish**
- Machined textures and gradients on frames, cards, icon wells and buttons (sheen sweep and press), tab glow, meter sheen, kill rings and crit sparks. Decorative motion turns off when your system asks for reduced motion.

### v1.5.0 Update

Economy, readout Threat, SS equipment, sets and set targeting, Field Calibrations, SAPPER, and a HUD and minimap revision.

**Economy (S and SS harder to get, less Scrap)**
- **Run Scrap:** reduced and flattened across difficulties and sectors (Cataclysmic Sector 06 pays ×6.4 instead of ×22).
- **Salvage:** ×0.75. **Raid Scrap:** ×0.6.
- **S-Grade odds:** 6% on S-Grade Military Crates (was 12%) and 14% on Apex Vaults (was 25%). S-Grade pity at 90 (was 50).
- **SS weapon forge:** 20 Solar, 14 Void and 12,000 Scrap.
- **S-Grade salvage:** Core yields reworked to scale with rarity and level.
- **Sector caches:** Sector 04 caches pay 1 Core, Sector 05 pays 1 to 2 and Sector 06 pays 2 to 3.

**Readout Threat**
- **Accurate Threat:** four fixes. Sectors 01 to 03 no longer inflate Threat with commander-only Hull; Dungeon Expedition uses the floor's real Hull instead of the selected sector's; Sector 04 to 06 damage now counts like difficulty damage; and the Boss Raid HUD uses the raid readout.
- **Gameplay unchanged:** portal gates and commander adaptation use the same numbers as before.
- **Recommended Power:** Sectors 04 to 06 now recommend 50,000, 140,000 and 350,000.

**SS-Grade equipment**
- **One SS piece for every slot,** forged from 16 Solar, 16 Void, 9,000 Scrap and an unequipped Mythic of that slot (level carries over, up to 70):
  - **VX-21 Furnace Heart (Core):** vents every 14 seconds for 4 seconds of +35% damage and +25% fire rate, plus a 260px thermal shock.
  - **VX-32 Bulkhead Monolith (Plating):** +12% damage reduction; hits over 6% Max Hull refund 40% as shield and fire a 300px retaliation ring (3-second cooldown).
  - **VX-43 Slipstream Drive (Thruster):** −30% dash cooldown, a 2.5-second plasma wake and +25% move speed for 2 seconds.
  - **VX-54 Breaker Fists (Gauntlets):** +40% crit damage; crits on bosses and elites stack Fracture (+3% per stack, max 12).
  - **VX-65 Overwatch Array (Optics):** +15% range; every 3 seconds, marks the 3 toughest hostiles within 700px, and the next hit on each deals +200%.
- **Stats:** Mythic rarity, the 12.5× SS curve, Lv.100, a fixed kit and a minimum stat quality of 80%.
- **Tracks:** E adds +6% base stats per rank and V adds +15% SS power per rank.
- **Salvage:** refunds half the forge cost.

**Sets 4 to 7**
- **Ironclad Bulkhead Rig (Dungeon):** 2-piece +25% Hull and +8% damage reduction; 4-piece 20% shield every 8 seconds and +30% damage while shielded.
- **Overrun Assault Rig (Swarm):** 2-piece +15% move speed and fire rate; 4-piece Momentum (+3% per kill, max 20); at full stacks, a dash fires a 12-round nova.
- **Hive-Link Drone Rig (Sector Ops):** 2-piece +25% non-Primary damage; 4-piece 2 escort drones firing 45% attack every 0.6 seconds.
- **Glacier Containment Rig (Boss Raid):** 2-piece +40% chill and +15% damage to Chilled hostiles; 4-piece Chilled kills shatter in 130px for 60% attack plus Chill.
- Each set piece has its own icon: the slot silhouette with the set emblem.

**Set targeting**
- **Target a set:** from the Sets & Uniques tab. A targeted set takes 50% of every set roll; the rest keeps the 3× home-mode weight. Set roll chances are unchanged.
- **Set Tracker:** now lists only live or targeted sets.

**Field Calibrations**
- **Player-chosen equipment mods:** 3 options per slot, each boosting one base stat. Power, Threat and combat all see them.
- **Sockets:** Epic and Legendary have 1; Mythic and SS have 2.
- **Value:** scales with tier (×1, ×1.35, ×1.7, SS ×2.2) and item level.
- **Cost:** Scrap and Designs (second socket ×1.6, SS ×2). Re-fitting costs again. One calibration of each kind per item. SS forging keeps the sacrificed Mythic's calibrations.

**Operators**
- **SAPPER (new):** +30% explosion damage, +20% area and −10% fire rate. Dashing deploys a sentry (max 2, 12 seconds, 4 rounds per second, 200% attack detonation when it expires or is replaced). Unlocks at Lv.8 or for 900 Scrap.
- **Trade-offs for every class:** DEADEYE −8% fire rate but +20% range and projectile speed; VULCAN −10% Max Hull; BULWARK −10% move speed; SPECTRE gets a 0.6-second dash phase.
- **Profiles:** Deploy cards show Offense, Defense, Mobility and Utility pips in a 5-column grid.

**HUD**
- **Icon strip** with new glyphs.
- **Power vs Threat gauge:** half width means parity.
- **Live DPS:** a rolling 3-second DPS measured from Hull actually removed.
- **Progress line:** wave, room or boss progress.
- **Feedback:** kill milestone bump and a low-Hull pulse.
- **Buff chips:** class, set and SS readouts (Overdrive, Vengeance, crit, regen and shield, sentries, Momentum, Bulkhead, Sable window, Furnace, Monolith, Double-Fire and Streak).

**Dungeon minimap**
- **Rebuilt:** a room-centred grid that scrolls with the active room, a chamfered panel and a cleared-room bar.
- **Live info:** hostile blips, a commander diamond and your heading.
- **Doors:** sealed doors show locks and open doors show gaps.
- **Route:** a dashed route to the Sanctum once you have seen it (otherwise to the nearest unexplored room), and a compass pip when the Sanctum is off the map.
- **Footer:** the active room, objective distance and remaining special rooms.
- **Tactical overlay (M):** uses the same renderer, with legend counts.

**Audio**
- New sounds for locking, sentries, calibrations, set targeting and mapping.

**Not changed**
- Crate rarity odds, rarity pity, Medium and Hard hostile values, the v1.4.0 Hull fix and Tech-Parts.

### v1.4.2 Update

The Foundry Skill Tree, menus and HUD.

**Foundry Skill Tree**
- **New tree:** three branches (Ballistics, Reactor and Hull) around a central Ignition node that gates everything, plus a Field Logistics strip. Nodes have tiers (tier I 1 point, tier II 2 points, keystones 4 points) and prerequisites.
- **Keystones:**
  - **Apex Fire-Control:** every 10th Primary volley resets every weapon's cooldown, and hits deal ×1.4 for 0.3 seconds.
  - **Zero-Point Feedback:** each status applied cuts 0.06 seconds from weapon and skill cooldowns (up to 1.5 seconds per second).
  - **Tactical Salvage Protocol:** Scrap ×1.25, +25% Designs from commanders, and collected XP charges a shield worth 25% of its value (up to 25% Max Hull).
- **New stats:** projectile speed, area, duration, burn damage, XP gain, Armor Shred, Drone Overclock and Shield Regen.
- **Refund:** a one-time full refund. A notice appears if you had points in the old tree. Full Respec is available any time.
- **Skills screen:** cards on a fixed layout with elbow connector lines (grey when locked, dashed amber when available, solid amber when lit).

**Codex**
- **New tab:** Tech-Part Mods.
- **Sectors & Bosses:** replaces the old hostiles tab with sector cards, endgame mechanics and the hostile list.

**Boss bar**
- Larger and lower on the screen, with a crest, a percent readout, a damage trail that drains after 0.45 seconds, hit shake and a low-Hull pulse.

**Dropdowns**
- Every dropdown in the menus is now a styled list with arrow key and Escape support.

**Armory**
- **Operator plate:** a hex icon in the Operator's colour with ring ticks for each equipped slot, replacing the old doll.
- **Stat tiles:** each stat has its own accent colour.

### v1.4.1 Update

Tech-Parts: weapon mods.

- **Eight Tech-Parts:** Barrel (Arc-Forking Coupler, Cluster Sub-Munition Rack, Echo-Cycle Breech), Chamber (Focused Containment Lens, Breaching Charge Chamber) and Capacitor (Cryo-Vent Shroud, Harmonic Over-Resonator, Surge-Dump Capacitor).
- **Fit:** each part fits one socket type and certain weapon families (or any weapon).
- **Rarities:** Rare, Epic, Legendary and Mythic. There are no Common parts.
- **Sockets:** every weapon class has 3 sockets (Barrel, Chamber, Capacitor). A part sits in one socket at a time.
- **Actions:** equip, unequip, merge (3 identical into the next rarity) and salvage for Scrap. Inventory holds up to 120 parts.
- **Drops:** Sector 04 to 06 commanders, the Dungeon Sanctum boss and a bonus roll on Supply Crates.
- **Power:** your Primary's sockets count toward Power and Threat.
- **Armory tab:** a weapon class list with socket pips, socket cards, a parts grid with filters (Fits, All, Barrel, Chamber, Capacitor), and an inspector with Socket, Merge 3 to 1 and Salvage. A red dot shows when a merge is ready.

### v1.4.0 Update

Endgame Sectors 04 to 06 and segmented commanders.

**Sectors**
- **04 Orbital Drydock:** recommended Power 45,000, Hull ×34, damage ×1.35, loot ×3.4, Mag-Rail Currents.
- **05 Munitions & Plasma Foundry:** recommended Power 115,000, Hull ×108, damage ×1.7, loot ×4.6, Slag Surges.
- **06 Black-Site Anomaly Vault:** recommended Power 260,000 or more, Hull ×285, damage ×2.1, loot ×6.2, Distortion Rifts.
- They unlock in order after Sector 03. Each commander kill pays from the sector loot table (Solar and Void Cores, Legendary or better gear and Tech-Parts).

**Hazards** (Sector Ops, Swarm and Boss Raid; never Dungeon Expedition)
- **Mag-Rail Currents:** three horizontal lanes cycle idle, warning (1.2 seconds) and pulse (2.6 seconds), pushing hostiles, rounds and your Operator. BULWARK is anchored.
- **Slag Surges:** four vertical channels; one or two flood after a 1.6-second warning, burning hostiles for 18% Max Hull per second and dealing ticking damage plus Corroded to you.
- **Distortion Rifts:** telegraphed tears that drop 3 to 5 double-affix Elites (max 10 alive, none while a commander is up).

**Commanders**
- **DREADNOUGHT TURRET-RIG "VALIANT":** port and starboard batteries (5% Hull each) keep it guarded (×0.25 damage taken) until destroyed and re-arm once at 50%. Attacks: broadsides, flak, lanes, salvos and barrages.
- **FORGE OVERLORD "VULCAN-IX":** shielded repair totems heal 0.8% per second (capped at the current segment) and plasma-cutter grids.
- **THE NULL ARCHITECT:** blinks with decoy projections, gravity pull then push, collapse rings and a Null Field lockdown (85% damage reduction unless interrupted by a skill hit).
- **Segmented armour gates:** Sector 04 to 06 commanders have gates at 75%, 50% and 25%. Each gate triggers a 1.2-second invulnerable phase shift that purges damage over time and statuses, fires a telegraphed shockwave (dash through it), speeds up attacks and unlocks the next attack pool.
- **Adaptive frequency shields:** first at 7 seconds, then every 16 seconds (2 seconds sooner per segment). Two orbiting pylons cut area and field damage by 60%. Destroy both pylons or land a skill strike to drop the shield and expose the hull (+25% damage taken for 3 seconds).
- **Auto-aim:** prefers live batteries, pylons and totems.

**Other**
- **Active skills (1 to 4):** now also work in Sectors 04 to 06.
- **Rendering:** baked floor art, hazard and telegraph layers, component art and hull detail. The boss bar shows 4 armour segments.
- **Audio:** new sounds for rails, slag, rifts, phase shifts, shields, blinks, gravity flips and cutters.

**Fixes**
- **Spongy Sector 04 to 06 bosses (major):** sector Hull multiplied only commanders and the raid Crucible, so they were ×34 to ×285 tankier while regular hostiles stayed at Sector 03 levels. Regular hostiles now take the sector Hull in Sector Ops and Swarm, commanders take a reduced share, and Dungeon and Boss Raid cap it at the Sector 03 value. Sanctum commander Hull is lowered to ×1.6 on Extreme and ×2.0 on Cataclysmic.

### v1.3.1 Update

Endgame scaling.

**Difficulty**
- **Extreme:** hostile Hull ×9 (was ×3), damage ×1.6, commander Hull ×4, commander armour 42% (+4%), hostile plating 15%, Hull growth 4% per wave and elite chance +7%. Unlocks at 2,000 Power.
- **Cataclysmic:** hostile Hull ×36 (was ×5.5), damage ×2.2, commander Hull ×8, commander armour 50% (+4%), hostile plating 25%, Hull growth 6% per wave and elite chance +12%. Unlocks at 5,500 Power.
- Effective Hull is ×10.6 on Extreme and ×48 on Cataclysmic. Medium and Hard are unchanged.

**Threat**
- **Calibrated Threat:** Threat now scales the way Power does, so a fresh Common loadout on Medium Sector 01 reads EVEN from wave 1 to 20 and HIGH by wave 30. The HUD badge, Deploy cards and Pause all use it.
- **Labels:** LOW, EVEN, HIGH and EXTREME are unchanged.

**Commanders, Boss Raid and Dungeon**
- **Commanders on Extreme and higher:** adapt more strongly to your Power (cap ×24). Per-hit caps, the Phase I floor and the Phase II guard still apply.
- **Boss Raid:** tier Hull ×1, ×3, ×7 and ×15 (was ×1, ×2.4, ×5 and ×10), recommended Power 400, 900, 1,800 and 3,400. Raid bosses adapt to your Power (Tier I never adapts).
- **Dungeon Expedition:** the Extreme and Cataclysmic Hull jump enters at a reduced rate because floors already adapt. Per-floor Hull growth and Sanctum commander Hull were tuned per difficulty.

**Codex**
- **Statuses & Mechanics:** a difficulty table (effective Hull, plating, damage, density, commander Hull and armour, loot).
- **Enemies & Bosses:** commander, raid and dungeon durability tables.

**Not changed**
- Rewards, crate odds, pity and Medium and Hard values.

### v1.3.0 Update

Unified menus and a 1080p default.

**Fixes**
- **Header clipping:** the top bar no longer scrolls, so focusing an off-screen button can't slide the title off to "CTOR ARFARE". Readouts shrink instead, and the seventh and eighth readouts hide under 900px.

**Display**
- **1080p native cap (on by default):** in Native mode the game renders at up to 1080 pixels tall and 2560 wide (4K 16:9 becomes 1920 × 1080, 2560 × 1600 becomes 1728 × 1080, and 3440 × 1440 becomes 2560 × 1072). Render Scale still applies on top, and a toggle in Display settings removes the cap.

**Menus**
- **One card language:** the chamfered card style from the Armory and Crates now covers every menu.
- **Deploy:** mode cards, sector cards with threat bars, difficulty cards, Portal and depth tracks, raid tier cards, a readout sidebar and Operator cards with class glyphs and perk badges.
- **Skills:** four branches with connector lines, segmented rank bars and a Core Ascension dashboard.
- **Codex:** four card-grid tabs with vector icons, a rarity and grade table and stat tables.
- **Settings:** tabbed panels (Gameplay, Display, Audio, Drafts, Auto-Salvage and Save Data) with toggle switches, segmented options and sliders with live values.
- **Pause:** live threat bars and a build strip.
- **Extract:** loot plates and Extract or Push choice cards.
- **Results:** stat tiles and loot grids.

### v1.2.2 Update

Wave 10 projection, commander durability, set bonuses and combat readability.

**Wave 10 projection**
- **Projected stats:** the Power projection now models weapon levels, evolutions, modules and equipped gear quality more closely. Strong S-Grade and Mythic loadouts project about 1.45× to 1.5× the old figure at wave 9; Common and Epic loadouts about 1.16×.

**Commander durability**
- **Adaptive Hull:** commanders scale with your Power against Threat, more strongly on higher difficulties. Dungeon commanders get a flat ×1.5.
- **Armour:** 26%, 31%, 38% and 45% by difficulty.
- **Per-hit cap:** a single hit removes at most 5% Max Hull.
- **Phases:** Phase I holds at 50% Hull until Phase II, which opens with a 2.2-second guard (80% damage reduction).
- Raid bosses, lieutenants and mini-bosses are unchanged.

**Set bonuses (buffed)**
- **Brimstone Artillery Rig:** 2-piece +40% explosion and damage over time, +15% area; 4-piece every 4th Primary volley fires 8 seekers.
- **Sable-9 Recon Rig:** 2-piece +40% crit damage, +8% crit and −25% dash cooldown; 4-piece dash resets every weapon cooldown and fires 8 piercing shots that always crit, plus +30% damage for 3 seconds.
- **Arc-Grid Capacitor Rig:** 2-piece +20% cooldown reduction, +35% status potency and +15% damage to statused hostiles; 4-piece any status hit triggers a 7-target surge.

**Combat readability**
- **Primary crest:** a ring under your Operator shows an S or SS Primary (gold for S, crimson and gold for SS), with rotating arcs when evolved.
- **Shell trails:** lobbed S-Grade shells leave fading ember trails.
- **Camera shake:** capped at 22px.
- **HUD weapon slots:** show S and SS crests, the Primary marker and evolution state.

### v1.2.1 Update

Armory tabs, display settings, universal Auto-Draft and Crate showcases.

**Armory**
- **Sub-tabs:** Gear (Loadout, Inspector and Inventory), Forge (recipe matrix, SS forge cards, E1 to E5 and V1 to V5 upgrade nodes and the S-Grade salvage list) and Sets (5-piece checklists, kits, 2-piece and 4-piece bonuses, target drops and Mythic Uniques).
- **Layout:** reflows to the window size, and equip slot names wrap instead of being cut off.

**Display**
- **Resolution modes:** Native, Snap and Custom.
- **Render Scale:** 25% to 400% (pixel density only).
- **UI Scale:** 75% to 150%.
- The game view keeps its framing at every size, with letterboxing, and the HUD stays pinned to the game area.

**Universal Auto-Draft**
- **Every mode:** toggle with G, the HUD button or the draft screen button.
- **Rules:** evolutions, weapon upgrades, pairings, new weapons, synergies and other picks, in an order you choose. Each rule can be turned off, and you can tag preferred weapons and modules. If every rule is off for the offered cards, you pick manually.
- The Deployment Portal's auto-draft uses the same priorities.

**Supply Crates**
- **Showcases:** banners with drop-rate bars, pity meters, S-Grade wishlist cards and the Starter Grant banner.
- **Test spin:** a free demo roulette that banks nothing and leaves pity untouched.

**Deploy and Skills**
- Chamfered cards, Active Trait callouts, aligned numbers, and hover, active and focus states.

### v1.2.0 Update

Unified weapon names, slot-locked modifiers, handcrafted kits and badges.

**Save**
- **New save version:** existing saves upgrade automatically and older saves are left untouched.
- **Starter Supply Grant:** a one-time 2,500 Scrap and 5 Keys.

**Weapons**
- **Unified names:** every blueprint uses its weapon's current name, so the Armory, Codex and HUD always match.
- **Retired:** Singularity Projector blueprints convert to Repulsor Shock-Wave.
- **Singularities:** only X-12 Blackwell and its Event Horizon evolution create gravity wells. The Void Tread module is now Seismic Anchor Tread (dash blast plus Rupture), and VX-09 Cataclysm collapses without pulling.

**Gear**
- **Slot-locked modifiers:** standard gear rolls modifiers only from its slot's pool: Core (power and cooldown), Plating (Hull and shield), Thruster (mobility), Gauntlets (crit, execution and ordnance), Optics (targeting, range and drafts) and Weapon (fire control).
- **New modifiers:** Spall Liner, Hollow-Point Loader, Laser Rangefinder, Ballistic Computer, Command Uplink and Fire-Control Triangulation.
- **Handcrafted kits:** set pieces, Mythic Uniques and named Mythics have fixed modifiers and stats. Uniques also get a +15% to 25% stat bonus and a minimum stat quality.
- **Set names:** Brimstone Artillery Rig, Sable-9 Recon Rig and Arc-Grid Capacitor Rig. Drops in a set's home mode are 3× more likely to be that set.
- **Unique names:** APEX-01 Command Optic, RP-7 Gilded Reactive Plate, BL-0 Blackline Coil Core and TC-4 Cleaver Gauntlets.

**Badges**
- Rarity, grade and set badges on equip slots, the Inspector, crate reveals and roulette landings. Inventory tiles carry a rarity ribbon.

### v1.1.0 Update

The first release under the Vector Warfare name (formerly the Last Light prototype).

- **Rarity and Grade:** five rarities (Common, Rare, Epic, Legendary and Mythic) with their own stat multipliers, level caps and perks, kept separate from Equipment Grade. S-Grade can sit on any rarity; SS-Grade is always Mythic.
- **S-Grade weapons:** X-12 Blackwell, K-9 Maelstrom, M84 Ballista and G7 Hammerfall. They are equip-only and enter drafts only as your Primary.
- **SS-Grade weapons:** VX-00 Sovereign and VX-09 Cataclysm, forged only, with Solar E1 to E5 and Void V1 to V5 upgrade tracks.
- **Relic Forge:** forge SS weapons and upgrade their tracks with Solar and Void Cores from salvaged S-Grade blueprints.
- **Operators:** DEADEYE, VULCAN, BULWARK and SPECTRE, each with its own bonuses and trait. BULWARK is anchored: immune to slows, ice drift and recoil.
- **Sets and Uniques:** equipment sets with 2-piece and 4-piece bonuses, and Mythic Uniques that replace the Awakened perk.
- **Supply Crates:** a decelerating roulette reveal with a Skip button, rarity pity, S-Grade pity and an S-Grade wishlist.
- **Save:** older Last Light saves are read once and upgraded.

## Known issues

Open minor and medium issues in v3.0.0. Critical and major bugs are fixed as they are found.

| Area | Issue | Expected |
|---|---|---|
| Results | The death recap estimates what the last hit needed from that hit alone. Dodge, revives and healing are not part of the estimate. | An estimate that covers the whole defence. |
| Windows app | Windows SmartScreen warns when you run the installer, because it is not code signed. | No warning. |
| Windows app | Updates are installed by running the new installer. | The app updates itself. |
| Controller | In a browser, sound can stay off until the first key press or mouse click, because browsers do not count controller buttons as a first interaction. | Sound from the first controller press. |
| Interface | At a UI scale of about 130% or more, some screens scroll again. | Every screen fits at every scale. |
| Performance | Crowded waves take about 25% longer to draw than in v2.6.0 when the browser has no graphics acceleration. | The same draw time as v2.6.0. |
| Performance | At 5x speed with a maxed build and a full field, the frame rate can still drop below 60 FPS. | A steady 60 FPS at every speed. |
| Balance | The new Operator damage order, unlock levels and smart picks are checked in simulation only. | Verified by playtesting. |
| Balance | The new hazards, thinner cover and clean sweep bonus are checked in simulation only. | Verified by playtesting. |
| Balance | The Foundry Doctrine and Specialization Method bonuses are checked in tests only, and displayed Power counts only a part of them. | Verified by playtesting, and counted in Power. |
| Balance | Two Perk Points per level make levels 1 to 100 stronger than before, and the Paragon XP curve is checked by calculation only. | Verified by playtesting. |
| Balance | The harder early game and routes are checked with a simulated player only. | Verified by playtesting. |
| Balance | Two SSS weapons, Temporal Energy and the reworked older weapons are checked in simulation only. | Verified by playtesting. |
| Balance | v2.0 to v2.6 numbers (kill chain upgrades, Overdrive, Class Mastery, signature traits, Deployment Terms, Routes, Atlas, Reactor Core, artifact Links, weapon reworks, Hollowline scaling, squads, objectives, class abilities, bounties, Weekly Operation modifiers and scaling) come from simulation and a damage benchmark only. | Verified by playtesting. |
