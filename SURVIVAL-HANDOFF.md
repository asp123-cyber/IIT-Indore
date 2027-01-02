# Survival 2.0 development log

Continue on branch `feature/survival-2.0`. Keep Explore working. Do not publish to main without the owner’s review. Use the newest commit here as the starting point.

## Checkpoint 1 — melee contact
Built on e6e71e8, the full-campus version. The player now collides with enemies on foot. A local iterative solver separates crowds. Swipes have a windup and a single contact frame, and can be dodged or interrupted. Blaster hits cause wall-constrained recoil. Run `npm run test:survival` and `node tools/check-expedition.mjs` to reproduce checks for separation, dodging, vehicle impacts and more.

Next, integrate the newer main assets and campus rendering updates. The 2.0 pack contains Rocketbox FBX rigs and a Rosswet zombie with embedded actions. Use a separate WebGL draw pass to stay within the fixed terrain buffer. Keep the existing actor pool as fallback.
