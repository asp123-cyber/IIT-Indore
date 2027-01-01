# Changelog

## Campus rendering and vehicles

- Separated overlapping roof, ceiling and floor surfaces. Rebuilt stair treads and joined the coloured canopy at bends.
- Stabilised lighting and camera height during walks. Added optional reversed depth and Ultra multisampling.
- Reshaped the three vehicle bodies with curved windscreens, rounded corners, wheel arches, alloy wheels and model-specific lamps.
- Added a browser test that follows the approach to the Lecture Hall Complex and measures the ceiling across six frames.

## 28 December 2026 · Pages integration

- Integrated seven suite-based hostel layouts alongside VSB, the five library floors and architectural views.
- Routed the public standalone URL to the current campus, preserving place, floor and room links. The source button points to the main branch archive.

## 3.0.1 · 28 December 2026

- Included the supplied background music as a full-length stereo AAC track in the modular project and the standalone HTML. The original MP3 stays outside the repository.
- Added looping playback on exploration, a music button, B shortcut, volume control, saved preferences and automatic pause while hidden.
- Added a root entry page, updated browser checks and removed the redundant generated HTML from the nested source ZIP. The full ZIP still includes the standalone page.

## 3.0.0 · 28 December 2026

### Rendering

- Added a WebGL2 renderer that consumes the original generated triangle records, image atlas and seeded plant sequence. The V2 C and WebAssembly software renderer remains available automatically and via `?renderer=wasm`.
- Connected the previously unused grove module. Added GPU instancing, spatial culling, three vegetation detail levels, dynamic ground cover and vertex wind. Grass, flowers, fallen leaves, pollen and airborne petals follow the terrain or camera.
- Added directional shadow cascades with filtered depth comparisons, diffuse sky and ground bounce, microfacet highlights, normal and roughness maps, glass reflections, ambient occlusion, light shafts, bloom, edge smoothing and a filmic highlight curve.
- Added layered cloud motion, new daylight, golden hour and twilight grades, pane lighting and lamp spill. High and Ultra sample the shadow volume along camera rays.
- Amrit Sarovar now uses a mirrored WebGL2 camera with Fresnel mixing, layered wave normals, refraction, highlights and shallow-water caustics. Smaller water surfaces use the sky.
- Added Low, Medium, High and Ultra settings, persistent preferences and adaptive resolution. The near plane follows camera height to keep thin roads and sports markings visible from the aerial overview.

### Campus

- Retained the original map, roads, terrain, landmark coordinates, camera pairs, hostel assignments and building collision boxes.
- Modelled LRC mullions, entrance doors, steps and rails, Abhinandan Bhawan fins and landings, covered POD bridges, hostel balconies and window frames. PM-AJAY has terracotta accents, and the DAH blocks have projecting bays.
- Added a colour-panel walkway, an estimated approach fountain, library garden planting, CITC glazing and SIC roof details. Reference photographs and clips remain private.
- Added 63 seeded plant placements after the 35,657 original placements.

### Build and checks

- Fixed module loading, the interrupted test configuration and Windows UTF-8 packaging. Added a versioned archive, file inventory, offline support for all shaders, browser regression tests, benchmark and screenshot commands.
- Checked all 29 aerial and 29 walking views. Corrected obscured camera views, excessive sunset glare, blurred signage, inaccurate window lighting and aerial depth artifacts.

## 2.0.0 · Preserved baseline

The original 365,023-face build, 32,634 prototype triangles, 35,657 plants, 29 destinations, application, assets, C renderer and tools are in `baseline-v2.zip`. The archive was made from the supplied extracted V2 directory.
