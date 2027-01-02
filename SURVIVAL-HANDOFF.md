# Survival 2.0 development log

Continue on branch `feature/survival-2.0`. Keep Explore working. Do not publish to main without the owner’s review. Use the newest commit here as the starting point.

## Checkpoint 1 — melee contact
Built on e6e71e8, the full-campus version. The player now collides with enemies on foot. A local iterative solver separates crowds. Swipes have a windup and a single contact frame, and can be dodged or interrupted. Blaster hits cause wall-constrained recoil. Run `npm run test:survival` and `node tools/check-expedition.mjs` to reproduce checks for separation, dodging, vehicle impacts and more.

Next, integrate the newer main assets and campus rendering updates. The 2.0 pack contains Rocketbox FBX rigs and a Rosswet zombie with embedded actions. Use a separate WebGL draw pass to stay within the fixed terrain buffer. Keep the existing actor pool as fallback.

## Checkpoint 2 — textured WebGL actors
Merged main through 259ff19, including the supplied asset2.0 pack and campus rendering changes. The new dist/cast.js uses skinned models, compressed maps and per-actor motion blending. dist/actors.js hands the closest enemies and survivor to this pass. Distant characters and WASM keep the pooled fallback. A local Chromium WebGL2 capture verified the player and four enemies together. To regenerate models, use the commands at the top of tools/bake-cast.py and tools/cast-materials.py. The license text and credit links are in dist/media/cast and dist/references.html.

Next, align the equipped pose, add contact shadows, refine recoil, contact marks and audio, and test both renderers after integration.

## Checkpoint 3 — grip, reactions and sound
Both player skins have baked two-arm aiming poses. WebGL uses depth-tested contact shadows, short-lived impact decals, hurt and fall clips. Car marks use the shared renderer. tools/cast-sfx.py prepares fourteen CC0 cues from asset2.0 with FFmpeg. Web Audio loads them only in a match, with the oscillator fallback on unsupported browsers. Normal Explore, Survival, vehicle and mobile/desktop WASM smoke tests passed. Test with hardware acceleration before release. On the cloud software renderer the ten-frame browser samples were about 4–6 FPS, which is not a hardware performance measurement.

Next, validate the high-detail WebGL path after final changes. Avoid duplicating the archive bundles.
