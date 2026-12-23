# Southline Rendering 6.0
The rendering upgrade keeps the city, gameplay, mission data, controls, physics
and IndexedDB save schema intact. Graphics options are additional profile fields;
existing saves merge defaults on initialization.

## Pipeline
1. Three.js r170 GLTF metallic/roughness physically based shading. Local CC0 HDRI
   photographs are prefiltered through PMREM for diffuse irradiance and roughness-
   dependent specular IBL. Day, dusk and night retain distinct lighting and exposure.
2. Linear half-float HDR scene target and hardware depth, with explicit sRGB output.
3. Stabilized, distance-limited PCF solar shadow maps and depth-aware screen-space
   ambient occlusion; Balanced/Cinematic add short directional contact rays.
4. Depth-reconstructed aerial perspective and existing atmospheric fog.
5. Halton-jittered TAA, motion-vector reprojection, depth-disocclusion rejection,
   neighborhood-clamped history, and reset on camera cuts, resizing and weather.
6. HDR soft-knee highlight bloom using reduced-resolution separable Gaussian taps.
7. Depth-aware shutter motion blur from current/previous view-projection matrices.
   Balanced/Cinematic use an additional reduced-resolution rigid-object velocity
   pass for vehicles and pedestrians. Current skinned poses are used (not previous
   bone matrices); limb-only deformation velocity is not exact.
8. ACES filmic tone mapping, subtle upscaling sharpening, colorspace conversion.
   HUD/menu elements are independent HTML and are not blurred or tone mapped.

## Reflection and surface quality
All physically lit compatible surfaces retain original authored GLTF maps and
material values. Matching local Poly Haven roughness and occlusion maps augment
the existing normal and diffuse maps for asphalt, grass, wood, brick, roof tiles,
plaster and tile. Missing, opaque UV-mapped surface detail gets a subtle generated
micro-normal/roughness fallback, not a falsely labeled scan. Glass, eyes, lenses
and other smooth or transparent surfaces deliberately avoid that grain. Glass
has a less extreme specular finish; paint keeps authored material detail.

Cinematic updates a real HDR local cubemap around the player's vehicle, one face
per frame, with self-reflection excluded. The cubemap is prefiltered by Three.js
and assigned to suitable paint, glass and metal. Balanced/Cinematic use a mirrored
view and oblique clipping plane for local lake reflections; water mixes the view
with its physically based environment response using Fresnel. Real-time
reflection capture is distance/time bounded. Other objects use PBR image-based
reflections rather than ray-traced per-pixel global illumination. Transparency,
offscreen visibility, skinned limb velocities and local occlusion are approximate
as expected with these WebGL real-time methods.

## Settings
| Preset | Initial internal scale | Sun shadow | Contact shading | Motion | Local reflection |
| --- | --- | --- | --- | --- | --- |
| Performance | 72% (48–90% adaptive) | 768² | reduced sample AO | camera velocity | HDRI |
| Balanced | 90% (62–100%) | 1536² | AO + short rays | camera + rigid actors | HDRI + planar lake |
| Cinematic | 100% (70–100%) | 2048² | enhanced AO + short rays | camera + rigid actors | HDRI + planar lake + local vehicle/interior cubemaps |

Each effect has an independent control in Settings → Advanced rendering. Adaptive
resolution adjusts the internal rendering target, not the UI or physics. Timed
shadow refreshes, reduced-resolution post passes, asynchronous asset streaming
and existing distance culling limit work. The high-quality local capture can pause
when the adaptive budget is exhausted. Devices without float render targets use
8-bit rendering and spatial AA rather than pretending to provide HDR/TAA.
A genuine Chromebook GPU performance benchmark is still required; software WebGL
testing checks correctness, not hardware frame rate.

Source/license attribution, hashes and original asset paths are in
`asset-manifest.json` and `licenses/`. All game and rendering resources are local.

## Version 8 — Architectural interiors
Generated floor surfaces reuse the locally licensed PBR textures and HDR lighting.
Room-local light positions follow the fixture, with a shared corridor fill; the
stable shadow anchor now snaps to the player's elevation as well as street
coordinates. Cinematic reflections can capture a 128-pixel HDR cubemap over
six frames in the visited interior. Reflective materials in that layout receive
private environment maps; exterior shared materials are unchanged, and probes
are released when the player leaves or changes floors. Lower settings use the
existing prefiltered HDRI. This is local image-based lighting, not ray-traced
per-object or per-pixel reflection accuracy. A six-face capture is a static
approximation of the visited room, not a continuous full-building mirror.

Generated exteriors are batched by sector and reduced in detail at distance.
The nearby ground layout is streamed only when on foot; an upper-floor layout
is built on demand, with current-floor colliders and furniture. This limits
both geometry and dynamic light work. Actual integrated-GPU Chromebook performance
still requires testing on that hardware.
