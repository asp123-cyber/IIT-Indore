# Survival 2.0 development log

Continue on branch `feature/survival-2.0`. Keep Explore working. Do not publish to main without the owner’s review. Use the newest commit here as the starting point.

## Checkpoint 1 — melee contact
Built on e6e71e8, the full-campus version. The player now collides with enemies on foot. A local iterative solver separates crowds. Swipes have a windup and a single contact frame, and can be dodged or interrupted. Blaster hits cause wall-constrained recoil. Run `npm run test:survival` and `node tools/check-expedition.mjs` to reproduce checks for separation, dodging, vehicle impacts and more.


## Checkpoint 2 — textured WebGL actors
Merged main through 259ff19, including the supplied asset2.0 pack and campus rendering changes. The new dist/cast.js uses skinned models, compressed maps and per-actor motion blending. dist/actors.js hands the closest enemies and survivor to this pass. Distant characters and WASM keep the pooled fallback. A local Chromium WebGL2 capture verified the player and four enemies together. To regenerate models, use the commands at the top of tools/bake-cast.py and tools/cast-materials.py. The license text and credit links are in dist/media/cast and dist/references.html.


## Checkpoint 3 — grip, reactions and sound
Both player skins have baked two-arm aiming poses. WebGL uses depth-tested contact shadows, short-lived impact decals, hurt and fall clips. Car marks use the shared renderer. tools/cast-sfx.py prepares fourteen CC0 cues from asset2.0 with FFmpeg. Web Audio loads them only in a match, with the oscillator fallback on unsupported browsers. Normal Explore, Survival, vehicle and mobile/desktop WASM smoke tests passed. Test with hardware acceleration before release. On the cloud software renderer the ten-frame browser samples were about 4–6 FPS, which is not a hardware performance measurement.

## Checkpoint 4 — supplies, materials and rendering

This is the current handoff. The base on main is 259ff19. Continue from the tip of `feature/survival-2.0`. The root release and live Pages site remain unchanged.

- The WebGL2 pass now draws three Poly Haven supply models with shared textures. The ground shader adds ambientCG surface detail. Runtime assets live in `dist/media/cast`. The original archives stay out of the playable download.
- The WASM renderer caches terrain color and depth for an unchanged camera and redraws actors over it. A moving camera still needs a full render. The scene has little spare capacity in the fixed 1.7 million triangle stream. Keep detailed models in the separate GPU pass.
- Body separation and timed hits cover normal encounters. Hands and limbs can still overlap at close range. Distant enemies and software rendering keep the simpler character models.

### Reproduce

Run these commands from the repository root after fetching the feature branch.

```sh
git switch feature/survival-2.0
npm ci
npm test
npm run test:survival
node tools/check-expedition.mjs
npm start
```

Open http://127.0.0.1:8033/?mode=survival or open the root to test Explore. With the server running, use a second terminal for Chromium checks and portable export.

```sh
CHROME_BIN=/usr/bin/chromium node tools/test-game.mjs
CHROME_BIN=/usr/bin/chromium node tools/test-game.mjs --mobile
python tools/package.py --standalone ../Survival-2.0.html
```

The compiled files are committed. Only regenerate them when changing assets or renderer code. For asset conversion use the supplied archives in `asset2.0/Assets`, Blender 4.3, FFmpeg and Python with NumPy, SciPy and Pillow. Use Zig 0.13.0 via the Python ziglang package for WASM.

```sh
blender -b -t 4 --disable-autoexec -P tools/bake-cast.py
python tools/cast-materials.py
python tools/cast-sfx.py
python tools/pack-supplies.py
bash tools/build.sh
```

### Checks and next steps

Campus, Survival and expedition checks passed, including crowd separation, interrupted attacks, dodging, WASM replay, car impacts and repairs. A staged Chromium WebGL2 test with 100 logical enemies covered both survivor choices, nearby enemies and the three supplies without GL errors. The single HTML export loaded over local HTTP, switched from Explore to Survival and ran a 100-enemy round with network access disabled after load. Movement and pause worked. Direct file opening needs verification on a physical device.

In the last 24-frame software samples, the portable build reached about 36 FPS stationary and 7 FPS moving. Earlier short fixed-view samples reached 46 FPS desktop and 58 FPS with mobile emulation. These are cloud software measurements. Profile sustained movement on real desktop and phone GPUs before release. Prioritize visibility culling during WASM camera movement, check crowded stair and doorway interactions, and rerun the three suites after changes. Keep saving small commits to this feature branch.

## Checkpoints 5–6 — larger matches and field assets

b776eba sets 200/300/500/1000 enemies. The survival suite passed, including the crowded 1,000-enemy case. A fixed budget limits visible rigs. New field models, backpack and gloves are packed by `python tools/pack-field-kit.py` from the original Asset 2.0 files. The game now uses sampled pistol, rifle and shotgun sounds via tools/cast-sfx.py. Read dist/references.html for the separate licenses. At checkpoint 6 the field atlas is prepared for integration, not yet drawn. Next connect it to cast.js and tune the orange poster-style sunset in gameplay.

## Checkpoint 7 — in-game sunset and field kit

WebGL2 uses field.bin for held weapons, first person gloves, pickups and an animated backpack. The default Golden hour Survival shader now has a large sunset disk and illuminated dust. The hero starts facing out from the VSB entrance. The three ranged slots are M9 pistol, M4 carbine and M500 shotgun. V toggles camera. This work is in dist, served with port 3000 and /?mode=survival. Keep the public main site unchanged. Remaining at this checkpoint are fallback improvements, further visual tuning and a playable bat.

## Checkpoint 8 — simrol14, based on 9208711

New matches equip the existing field bat. Use 4 or tap the weapon name to switch back. The bat uses stamina and resolves contact after 240 ms. Weapons use slots 1–3 in pickup order. Right mouse tightens aim. Gold hit marks indicate precision hits, red marks indicate other kills. A short amber arc warns of an incoming swipe and red indicates damage direction.

The WebGL field pass projects the barrel tip for the flash and keeps the sight line above each weapon. The sound mixer adds transient layers, a filtered early reflection, pump timing and shared peak compression. Existing samples and music stay in place. Test with npm run test:survival and node tools/check-expedition.mjs. Check first-person alignment on desktop and phone, audio balance and sustained FPS in a live browser before release. Keep main unchanged.

## Checkpoint 9 — simrol15

Start with the automatic M4 on 2. Hold fire, R reloads, 4 equips the bat. First sidearm pickup goes to slot 1. Gun audio now has priority over crowd effects, a shorter rifle tail and a synthesized fallback while decoding. The WebGL rig bakes 40-frame walk and run cycles with planted stance, articulated knees, alternating arm swing and airborne running frames. The pooled renderer also allows clearance on running steps. The survival suite tests the actual infected skin, trigger, audio cue count and reload.

## Checkpoint 10 — simrol16

Start from this version on both main and feature/survival-2.0. The owner requested a Pages release. The simrol15 recording shows intermittent torn silhouettes, foreground camera obstruction and abrupt contact loss. Per-draw joint uniforms replace the repeatedly overwritten pose texture. The current rig limit is 80 joints. Attacks reach on the damage frame, flinches retain foot position and defeated bodies release after 430 ms (500 ms for heavies). The shoulder camera fades intervening pursuers without removing them from physics. Shots prefer the nearest directly intersected body over aim assistance.

Run node tools/check-survival.mjs and node tools/check-expedition.mjs. The new cases include continuous contact, a sprint into a kill, overlapping targets, camera changes, 20–120 Hz automatic fire and triangle integrity through 180 frames. A separate Mesa software GLES check compared all infected pose vertices with CPU skinning. Real-device checks still matter, especially on Edge with hardware acceleration, during a turn in a dense crowd.

## Checkpoint 11 — simrol17

Explore reads the release from the page metadata. Keep the root redirect, metadata, import map and app URL in sync. Survival remembers campus style, weather, survivor and quality. Automatic renderer recovery no longer pins future refreshes to WASM. All WebGL presets use the same infected model with distance-based animation updates. WASM remains the compatibility renderer. Tap left for one shot, drag immediately to look, or hold 155 ms before dragging for automatic fire. Right drag aims. The survival suite covers the gestures and shared model selection.

## Checkpoint 12 — simrol18

Reproduced a ReferenceError on the first WebGL first-person muzzle flash. The weapon and flash now share the same lens parameters. A Survival draw exception no longer navigates to WASM. Repeated failures pause the match and real context loss pauses simulation while the renderer and rig resources are restored. npm run test:survival now includes tools/check-cast.mjs using the shipped rigs and weapon geometry with stubbed GL calls. This exercises 9,600 JS render frames including shots, attacks on targets, kills and reloads. Verify first-person firing on hardware too.

## Checkpoint 13 — simrol19

Hosted pages restrict scripts using CSP. Refresh the SHA-256 hash for each inline script or import map whenever its text changes. The guard test checks both pages and version consistency. Core assets time out and retry once. The local audio picker caps files at 10 MiB and 10 minutes and validates format and browser metadata before replacing the track. No upload endpoint is involved. Walk and Survival now use the planted vegetation positions. Space or Jump clears shrubs, never trunks. Run npm run test:survival.

## Checkpoint 14 — simrol20

Close pursuers use the walkable route before steering directly. If the last separation pass is blocked by a hedge, restore a nearby legal position. Run node tools/check-crowd.mjs for repeatable 300 and 1,000 opponent stress runs.
