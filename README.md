# Afterburn v38

This project builds the v38 web game, offline edition and Steam Deck installer. The initial Git commit contains the editable v38 snapshot. Afterburn-CHANGELOG.md and versions.json record the original hosted releases and their source IDs.

## Working with Git

Edit the files under src/, assets/, art/ and deck/. Commit changes to those files along with any updated build scripts or tests. Generated releases and test screenshots are ignored. Run the build after edits before refreshing the browser. You can serve build/web from a second terminal while working.

## Build and play

From the extracted project directory, run `python3 build.py` with Python 3.9 or newer. This step uses the standard library and works offline. Start with an empty build directory for a clean export.

- Open `build/Afterburn.html` in a Chromium-based browser for offline play.
- To test the web edition, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory build/web` and open http://127.0.0.1:8080/. Keep the five cartridge files together for the offline download.
- The build also produces `build/Afterburn-Art.zip` and the self-contained `build/Install-Afterburn.sh`.

## Steam Deck

1. Switch to Desktop Mode. Install Chrome, Chromium or Edge through Discover if needed.
2. Copy Install-Afterburn.sh to Downloads and fully exit Steam using its Steam menu.
3. Open Konsole and run `bash ~/Downloads/Install-Afterburn.sh` as the regular user.
4. Return to Gaming Mode and open Library → Non-Steam → Afterburn. Leave forced Proton compatibility off.

The default folder is ~/Games/Afterburn. See deck/Afterburn-Guide.txt for controls and local multiplayer. Wingman and Dogfight support two gamepads or a keyboard and one gamepad. Each pilot joins in the lobby with A or Enter.

## Releases and automatic updates

The version in package.json is stamped into the game along with the repository name. To publish, raise the version, add a changelog entry and push to GitHub. Then open Actions → Release → Run workflow, or push a matching tag such as `v40.0.0`. The workflow tests and builds the game. Then it publishes a GitHub Release with Afterburn.html, its checksum, the installer and the art.

Installed copies update themselves. Each start, the Deck launcher runs a background check against the repository's latest release. It downloads Afterburn.html, verifies the checksum and version, and replaces the game file in place, keeping saves. The main menu then offers a restart. The repository must be public, because the launcher reads releases without signing in. From v40 the launcher updates itself too, but it only ever moves forward. While the game runs, the launcher serves a small helper on 127.0.0.1 with a random port and token. Settings → Developer uses it to list releases and install any of them. An older release is pinned in `.pinned-version` until automatic updates resume. A v39 launcher needs one run of the v40 Install-Afterburn.sh to gain these features.

## Project map

- src/index.html sets page structure and script order. src/styles/ contains the main and CRT styles. The build fills the style and license placeholders.
- src/game/ contains 21 parts of the flight simulation. Start in simulation.js for the frame loop, movement.js for flight and drift, targeting.js for locks, parry.js for defenses, ai.js for pilots and upgrades.js for the draft.
- src/game/order.json sets concatenation order. Scripts share a global scope. Add each new gameplay file once and keep its final newline.
- src/race.js and src/boss.js handle stages and encounters. src/map.js and src/terrain.js build the course.
- src/airframes.js, src/render.js and src/software.js handle geometry and rendering. src/pads.js maps every gamepad to the standard layout. src/controller.js, src/hud.js, src/overlay.js and src/ui.js cover input and presentation. The local 2-4P lobby, split-screen windows, round card and per-pilot HUD and controller pages are near the end of ui.js. src/game/arenas.js builds the Dogfight arena layouts.
- src/music.js selects tracks from assets/audio/. Fonts and their notices live in assets/fonts/. Keep the asset notices with the project and check third-party licensing before redistribution.
- deck/ contains the shell installer template, launcher, guide and ZIP entry metadata. Edit the template before rebuilding. The build computes the payload checksum.
- art/ contains the shipped PNGs and rendering scripts. To regenerate art in a working copy after building, run `node tests/run.cjs art/scene.js` then `node art/brand.cjs`. This can overwrite PNG files. Rebuild afterward.

## Optional headless checks

With Node.js and npm installed, run `npm install` then `npm test`. Only the tests and artwork tools require the canvas dependency. Tests exercise gameplay, navigation, physics and split-screen under a simulated browser. They write split*.png captures in the project root. Check hardware input, sound and performance on the target device separately.
