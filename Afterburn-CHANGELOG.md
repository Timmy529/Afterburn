# Afterburn changelog

Versions 1–38, newest first. These summaries were reconstructed from saved builds and their source changes. Each entry describes that release, including features later changed or removed. Commit dates follow the source history.

## v44 · Lock marks without words

2026-12-19

Gun lock and missile lock read at a glance. A thin diamond tracks the enemy you aim at. At gun lock it turns upright into a box of four L brackets, the crosshair lines cut from a square. A ring fills toward missile lock, and at missile lock a crosshair with a center dot appears on the target inside the box. The GUN and LOCK words are gone; the tag above the target shows only range once locked. Gun lock takes your primary's color and missile lock your secondary's, each weapon with its own (Minigun yellow, Scatter pink, Lance cyan, Ripper orange, Pulse violet, Twin cannon lime; Hellfire red, Sidewinder white, Micros blue, Blackout purple, Chain mint, Leech magenta). A pairing that would look alike shows missile lock in white. Arena supply pads now always place all eight.

Controllers that Steam copies are fixed. On the Deck, Steam often shows the browser two devices for one controller: the controller itself, read with a guessed layout, and Steam's virtual copy in the Xbox layout. Their buttons rarely matched, so the game never knew they were the same controller, counted the copy as part of the Deck's own controls, and read the controller with the wrong names (LT as View). The game now pairs a controller with its copy when their presses keep landing within 60 ms of each other, reads the controller through Steam's copy, and leaves the Deck's controls alone. 8BitDo-style pads with 15 buttons also read correctly on their own. Controls / Test controllers can record a report: it asks for each button in turn, writes down what every connected device sends and what the game reads, and lets you copy it, save it to Downloads or open it as a GitHub issue to share.

## v43 · Controller fixes, None bindings and a PvP missile cooldown

2026-12-19

Controllers read correctly with several connected. A controller's binding prompt now listens only to that pilot's own controller: the one at their lobby seat, or the controller that opened the prompt. A second controller, or Steam's virtual copy of the same one read with a different layout, can no longer slip a press in, and the result names the button and the controller it came from. Classic 12-button D-input pads were read with the Xbox layout, which turned LT into View and other buttons into the wrong names. They now read as D-input. A D-pad axis also counts only after it has been seen centered, so a controller that rests a trigger axis there no longer holds D-pad up, and whatever is bound to it, for a whole match.

Any control can be set to None: press Y on it with a controller, Delete on the keyboard, or choose Set to None in the binding prompt. Moving a button into a None slot leaves the other action on None instead of swapping. With pause on None, Menu still pauses. Controls has a new Test controllers page that shows, live, what each controller sends and how the game reads it, with a layout choice per controller model (Auto, Browser, Xbox (Linux), Linux, D-input / hat) for any pad that still reads wrong.

In PvP, a missile launch at another pilot starts a 2.4 second cooldown (PvP missile cooldown in tuning), longer than a parry takes to recover. Holding fire can no longer bury one parry under a stream of missiles. A successful parry still readies your own missile at once.

## v42 · Watched quick turn, longer dogfights and arena pads

2026-12-19

The quick turn is now a smooth, watched maneuver: a half Cuban eight. The jet pitches up past inverted, bleeding speed until it hangs over the top, then rolls upright on the dive back and eases level at the altitude it started from, picking its speed back up. Every rotation and the airspeed ease in and out. The camera stops chasing, glides to a stop beside the path and watches the jet go up and over, then turns to follow it as it rolls past and settles back into the chase on the new heading. The whole path is planned before it starts. Near a ceiling, structure or rotor it loops downward instead, and with no room either way it falls back to the flat turn. The cooldown now runs from the end of the maneuver (3 seconds), so it can't be chained. Manual steer has no quick turn: those pilots loop and roll themselves.

Dogfights last longer. A new PvP damage tuning value (50%) scales every gun and missile hit between pilots, so a sustained, on-target gun kill now takes roughly 3.5 to 7.5 seconds instead of 1.7 to 3. Each arena also has eight supply pads, hull, ammo, fuel and gear in mirrored pairs, placed in the open. Bomb one to raid it. Pads are shared by every pilot and recharge 30 seconds after use.

When a pilot drafts in Comeback or Arms race, they get the same upgrade bay as a solo run, with the jet, stat tabs and before/after previews, and only that pilot's controller drives it. Each Dogfight rule shows a one-line summary in the lobby. Click the selected rule again, press L3, or press I for the full description.

## v41 · Four pilots, arenas, Comeback and per-pilot setup

2026-12-18

Local play now takes two to four pilots. The lobby shows a card for each pilot who has joined and one open seat that says Press A to join. Any controller, or Enter on the keyboard, takes the next seat, and the match launches when at least two pilots have joined and all of them are ready. Each pilot gets their own window. Two pilots split top/bottom or side by side. Three use the same choice: top/bottom becomes a T split with P1 across the top, and side by side an E split with P1 down the left. Four get a 2 × 2 grid. A downed pilot watches whoever shot them down until the round ends. Dogfight rules work for any number: the last pilot flying wins the round, every pilot has a score on the round card, and in Comeback every pilot who lost the round drafts. In Wingman all pilots share one world, enemies get tougher for each extra pilot, and the wing is only lost when everyone is down.

Dogfight arenas now have cover. Each round rotates through four mirrored layouts: Canyon lanes, with long walls, slots and girders between lanes; Skyway grid, with city blocks, streets and skyways; Gate circuit, with a square of gates around a bunker cross under an overhead frame and a rotor; and Spire forest, with thin spires and girders around an open duel circle. Cover blocks flight, guns, missiles and locks, and both run-in lanes stay clear. A new Comeback rule is best of 3, 5 or 7, and the pilot who loses a round drafts an upgrade. A knockout now plays out in slow motion. The downed pilot's half turns red and names who shot them down and with what. The round card shows the score with pips, hull left, damage dealt, gun and missile hits, upgrades, the next arena and who drafts next.

The quick turn is now a slower half loop with a half roll. The jet pitches through 180 degrees, is inverted over the top, and rolls upright on the reverse heading. It checks the loop's path first. Near a ceiling, structure or rotor it loops downward instead, and with no room either way it falls back to the flat turn.

In the lobby, Y (F on the keyboard) flips a pilot's card from the 3D model to a spec sheet, and the kit line opens up into full armament details. Each pilot has their own HUD colors, with Primary, Secondary and Highlights chosen on that seat's HUD page, and their own controller layout. Change it from the Controls row on their card or in Settings > Controls under Pad P1 to Pad P4. P2 to P4 follow P1 until changed.

## v40 · Deck polish and developer updates

2026-12-18

The Steam Deck's built-in controls stay player one when another controller connects. Steam can move the Deck to a different virtual pad at that moment. The game now links each Steam virtual pad to the physical controller it copies, and treats the remaining Steam pads as the Deck. Settings gained a Developer section. It checks GitHub for releases and installs any of them, newer or older. Installing an older release pins it until you resume automatic updates. The launcher now updates itself along with the game. It starts the game in kiosk mode with no browser frame, gestures or exit-fullscreen notice, and sound plays without a click. On the Deck the cursor, scroll bars, right-click menu, zoom and browser shortcuts are hidden, along with the fullscreen button that looked like an empty box. A controller hides the cursor everywhere. Moving up through a long menu now returns to its title, and the right stick scrolls any panel.

## v39 · Controllers, 2P lobby and updates

2026-12-18

Read every gamepad through one layer that maps it to the standard layout. Steam Input's virtual pad in raw Linux order has its triggers, D-pad, Start and right stick in the right places. Menus and solo flight follow the controller used last instead of the first one listed, so silent devices such as the Deck's raw controls no longer capture input. Rebuilt the Wingman and Dogfight lobby around two pilot cards. Each pilot joins with A or Enter, picks a jet and paint on their own controller and readies up. A press that arrives on a physical pad and its Steam mirror at once counts as one pilot. A disconnected controller can be replaced from the pause menu.

Added automatic updates for Steam Deck installs. The launcher checks GitHub Releases in the background at each start, verifies the download and replaces the game file in place, so saves carry over. The main menu then offers Update ready. Press Y or U, or click it, to restart into the new version. The version number appears in the menu footer.

## v38 · F-22 cover artwork

2026-12-17 · `3edd55a8`

Updated the web and offline covers and Steam library artwork with the approved gray F-22 scene. The new render uses the game’s stepped Mach diamonds. Gameplay is unchanged.

## v37 · Wingman and Dogfight

2026-12-17 · `904340ad`

Gave Wingman co-op its own main-menu button. Dogfight opens First to Five, Elimination, Arms Race and Combat Race. Retained the existing cover.

## v36 · Local split-screen

2026-12-17 · `4caf9893`

Added Wingmen co-op and four competitive modes, independent aircraft paint, horizontal and vertical rotors, and gray F-22 artwork. Moved bosses to every third stage.

## v35 · Threat colors and base resupply

2026-12-17 · `19caeb99`

Missile warnings used the primary color at range and the secondary inside 0.64 seconds. Bombing the base refilled hull, fuel, equipment and secondary ammo while leaving the bomb cooldown running.

## v34 · CRT option

2026-12-17 · `384938e3`

Added an optional display filter with scanlines, RGB separation and a vignette.

## v33 · F-22 silhouette

2026-12-17 · `5d9dd4a8`

Refined the stabilators, fins and flat nozzles. Matched the cover title to the menu’s cyan and orange lettering.

## v32 · In-engine cover

2026-12-17 · `66d58592`

Rendered the F-22 over the city with MiGs, turrets and a bomb site. Added matching Steam Deck artwork.

## v31 · Cyan restored

2026-12-17 · `a5e613b1`

Brightened primary shades and restored the original cyan-blue primary, #32F5FF.

## v30 · HUD color pass

2026-12-17 · `0262401f`

Applied the selected pair to bars and pips and the secondary color to turn arrows. Distinguished roll and parry cues. Removed manual drift mode and the Overdrive impact option.

## v29 · Independent highlights

2026-12-17 · `f4cff8f3`

Offered red, blue, green, purple, orange and gray for either color, with black or white highlights. Removed Jam pads.

## v28 · Two-tone palettes

2026-12-17 · `8564b7d6`

Separated primary and secondary color selection, added orange and white options and applied the pair to exhaust effects.

## v27 · Liberty repaint

2026-12-17 · `6e9969fd`

Changed Liberty to blue with red accents and white highlights. Updated track trim to match.

## v26 · Leech and music shuffle

2026-12-17 · `23756b6b`

Restored eight hull per Leech hit. Added Clear Horizons and Wandering Stars to the six-track race shuffle and improved music preloading.

## v25 · Hull economy

2026-12-17 · `d3471222`

Restored full hull at stage start and raised repair pads to 35%. Limited MAX to fuel and clock benefits. Leech briefly restored fuel.

## v24 · Equipment reset

2026-12-17 · `bbf006d2`

Started each stage with three charges and reset the equipment cooldown. Extra uses came from bombing supply pads.

## v23 · Guided race

2026-12-17 · `7f1873bd`

Brought back Flight School with live HUD drills. Added the heat ring, shrinking bomb reticle, equipment gauge, Mach diamonds and Liberty colors. Widened the beam’s targeting window.

## v22 · Front missile dodges

2026-12-17 · `784ad7be`

Allowed rolls through incoming frontal missiles without ammo credit or a second shot at them. Rear missiles could still overshoot and be destroyed.

## v21 · Heat and clock control

2026-12-17 · `b3fa39b6`

Added primary weapon heat, roll venting and a charge sequence for the beam, which temporarily replaced the gun. MAX style paused the clock. Reclamation repaired hull on a parry.

## v20 · Upgrade rebalance

2026-12-16 · `2848d21a`

Reworked near-miss rewards and emergency reserves. Added free follow-up missiles through Chain Strike and stacking damage for Hellfire.

## v19 · Training retired

2026-12-16 · `7a6fbf08`

Removed the original Flight School and its obsolete HUD lessons from the menu. A race-based course returned in v23.

## v18 · Flare Screen area damage

2026-12-16 · `34cdeec0`

Added incoming side strikes to detonate flares near the aircraft even between enemy salvos. Kept these strikes separate from ordinary homing missiles.

## v17 · Directed energy

2026-12-16 · `d3fd3673`

Replaced Prism on the F-106 with a sustained beam and upgrades for instant lock and multiple targets. Flare Screen began streaming flares with explosive interceptions.

## v16 · Six aircraft kits

2026-12-16 · `2eb372a2`

Assigned a distinct piece of equipment and a matching upgrade path to each of the six fighters.

## v15 · Faster bombing

2026-12-16 · `dabb3625`

Cut bomb cooldown to 15 seconds. Moved equipment and bomb gauges together to the lower right.

## v14 · Boss phases and results

2026-12-16 · `e3357b75`

Extended boss encounters with shield links, exposed targets, turrets, resupply and fighter launches. Bases required bombs. Added MP3 music, an upgrade inventory, results and stat previews, and Quit.

## v13 · Limited equipment

2026-12-15 · `d495b4c1`

Introduced equipment charges, dedicated resupply pads and a 30-second bomb cooldown. Removed breakable walls, integrated crossings into the terrain and reduced MAX fuel regeneration.

## v12 · Lock-on and career tools

2026-12-15 · `6d1fb033`

Added tracking to primary guns and weapon-specific secondary lock requirements. Added pad icons, career reset, equipment upgrade paths and fuel regeneration at MAX style.

## v11 · Delta Dart and radar ceiling

2026-12-15 · `381b70bc`

Replaced the Mirage with the F-106. Added a one-second ceiling warning before repeated SAM strikes, separate leg clocks and time pads. Slowed career progression.

## v10 · Drift exits and terrain

2026-12-15 · `ae3c85bd`

Scaled exit thrust with time spent drifting at an angle. Anchored forest barriers to arches, improved high-speed wall collisions and added a flash on missile hits.

## v9 · Blackout timing

2026-12-15 · `96e18e14`

Stopped Blackout from clearing missiles already on final approach, including missiles crossing that boundary during the same simulation step.

## v8 · Afterburn and Endless Run

2026-12-15 · `7490ee67`

Adopted the Afterburn title. Added timed attack and escape legs, SAM pursuit, evasive enemies, turrets, breakable barriers and rotating arena bosses every fifth stage.

## v7 · Committed drifts

2026-12-15 · `79b561ac`

Held the entry trajectory while steering the nose. Greater drift angles charged fuel faster. Extended parries through the first half of the spin and added proximity beeps, directional chevrons and ammo rewards for interceptions.

## v6 · Controller navigation and parries

2026-12-14 · `8298f228`

Made pause and menu navigation follow button placement. Added a projected drift path, improved missile contact detection and switched successful parries from healing to secondary ammo.

## v5 · Collision recovery

2026-12-14 · `4979ff9a`

Changed crashes to slow and push the jet away while preserving the camera angle. Pilots could burn the full tank in one short burst. Added incoming fire trails.

## v4 · Three distinct landscapes

2026-12-14 · `87c7a7d5`

Added ruined districts, alpine forests, mountain formations and grid boundaries. Glancing hits damaged the hull and deflected the jet. Added optional stronger impact effects.

## v3 · Procedural circuits

2026-12-14 · `7e98da5f`

Raised cruising and boost speeds. Seeded tracks brought head-on MiG attacks, crossing passes, wakes and optional flyover strikes.

## v2 · Longer races

2026-12-14 · `abb38262`

Added sector splits, variable course widths and shortcuts. Hitting relays during the race reduced the boss’s extra armor.

## v1 · First playable release

2026-12-13 · `4b41c29f`

Introduced Rift Duel, World Tour, Flight School, the hangar, settings and adaptive music. Added a four-part download for offline play.
