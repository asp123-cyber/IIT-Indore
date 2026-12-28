# Simrol 3D V3 project tracker

**28 December 2026 · GitHub Pages integration**

[Open the campus](https://asp123-cyber.github.io/IIT-Indore/). The main branch serves the modular app in `dist`. The library and hostel views use the same navigation and renderer.

- `3309480` introduced the APJ prototype. Its room design was adapted in `9cf681e` to the individual hostel plans.
- `4f3a053` includes the hostel work and adds the five-storey library. The VSB / BH07 plan remains separate.
- The Node checks passed for 38 camera pairs, five library floors, eight residences and 204 furnished sets. Run `npm test` to repeat them.
- The previous deployment is retained in Git at `e991ff7`. Generate offline files locally with `npm run build`.

## Dining Hall correction · 28 December 2026

The Amul arcade now has a raised, folded roof with forked supports. Juicilicious moved to the road junction. The extra GCEC kiosk, its collision box and its map entry have been removed. The nine remaining food stops retain their IDs. Coordinates and canopy heights are estimates from the annotated view and two ground photos.

## Earlier local release 3.0.1

## Completion and evidence

| Work | Status | Verification |
| --- | --- | --- |
| Recover previous work | Complete | The supplied V3 HTML initially matched V2. The unconnected grove implementation now uses the actual plant transforms and prototype ranges. |
| Preserve geography | Passed | V2 hashes match for campus.json, terrain.bin and places.js. The world retains 47 lots, 86 road and path records, 145 original building collision boxes and seven colour-keyed hostel pins. |
| Preserve planting | Passed | All original transforms and species are checked to six decimals. The final 63 placements extend the V2 sequence. |
| Geometry and rendering | Complete | 450,225 static faces and 32,634 prototype faces fit the original 520,000-face allocation. All 30 detailed plant variants pass finite vertex checks. |
| Screenshots | Reviewed | 58 preview renders covering both modes at all stops. Nine 1920 × 1080 Chrome screenshots from the bundled explorer are in screenshots/. |
| WebGL2 | Passed | CPU-generated campus data, instancing, LOD, adaptive resolution, light and water passes, all four presets, three lighting states and animated tour exercised. |
| WASM | Passed | Node tests cover both poses at 29 stops, three lighting modes and repeatable idle animation. Chrome with WebGL2 disabled automatically selected WASM. |
| Music | Integrated | Full supplied track, embedded and streamed editions, pause, resume and volume controls. |
| Controls | Passed | Search, hostel aliases, map zoom and recenter, walk, flight, next, previous, keyboard input, tour interruption, guide, offline references and portrait layout. |
| Distribution | Prepared | Local offline HTML, modular explorer, checksum inventory, source download, V2 archive, complete ZIP, build scripts and pinned dev dependencies. |

## Performance sample

Headless Chrome on the local NVIDIA GeForce GTX 1650 via ANGLE D3D11, 1366 × 768 viewport. Each test pans for three seconds after a settled jump. The values describe requestAnimationFrame cadence during those samples. High rendered at 1570 × 882 by the end of the pans.

| High preset | Mean FPS, rounded | 95th percentile frame interval |
| --- | ---: | ---: |
| Amrit Sarovar | 60 | 20 ms |
| Academic PODs | 60 | 18 ms |
| Visvesvaraya Hall | 60 | 19 ms |
| Simrol campus overview | 60 | 20 ms |

Results depend on browser, driver, power mode and load. Cold startup, jumps and Ultra can be slower. A portrait desktop viewport was tested. Physical mobile hardware and cross-browser performance remain unverified.

## Accuracy and future checks

- Survey the fountain outline, walkway alignment, floor heights, rooftop services and the southern Bose label. The original way IDs remain available for reconciliation.
- Small railings, steps, vegetation and decorative objects are permeable. Walking uses exterior collision volumes and the original ground-height model. Some views include foreground foliage.
- Reflections on the smaller water bodies use the sky. Wind does not continuously rebake the shadow maps. The software renderer uses the original shading model.
- Original photo and video references, the original MP3 and development caches stay outside the release. Review third-party notices in dist/references.html and the font licences in dist/media before any future publication.
