# NEON HARBOR: Palm City Stories — Prototype 0.1

A from-scratch browser prototype using Next.js 15, React, TypeScript and Three.js/WebGL. It does not use Unity, Unreal, Godot, external models, or paid assets.

## What is included

- Procedurally assembled tropical island test map
- Simple grid-road network and painted lane markings
- Procedural low-poly buildings, windows, roofs and palm trees
- Third-person player capsule with camera follow
- Touch joystick and drag-to-look controls
- Keyboard controls for desktop testing
- Basic building collision and island boundary
- Lightweight HUD with an objective and FPS counter
- PWA manifest and standalone display metadata

## Important prototype limitations

This is a technical first slice, not the finished open-world game. It does not yet contain story missions, dialogue, cars, traffic, pedestrians, combat, save data, audio, detailed interiors, or a production-ready streaming world. The player is a placeholder capsule. The current joystick input is a prototype and should be tested on the target iPhone before expanding the control system.

The project is tuned conservatively: no real-time shadows, capped device pixel ratio, simple geometry, and no external textures. Actual iPhone 11 Pro performance must be measured on-device; the displayed FPS is a live runtime estimate, not a guaranteed target.

## Run locally

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open the local URL shown by Next.js.

## Build static output

```bash
npm run build
```

The `out/` folder can be deployed to a static host that supports Next.js static export.

## iPhone deployment

The easiest route is to put this project in a GitHub repository and deploy it with a supported hosting service such as Vercel. Open the deployed HTTPS URL in Safari and use Share → Add to Home Screen. This is a web app/PWA, not a signed native iOS IPA.

## Next development milestones

1. Fix and validate touch input on iPhone Safari; add multitouch camera + movement.
2. Replace placeholder avatar with an optimized character model and animation.
3. Add vehicle prototype with mobile driving controls.
4. Build district streaming and lower-cost city chunk generation.
5. Add pedestrians, traffic, interaction system and mission scripting.
6. Add save/load, audio, weather, day/night and story content.
7. Profile on real iPhone 11 Pro and tune geometry, draw calls, memory and frame pacing.

## License

Original prototype source generated for this project. Third-party runtime dependencies retain their own licenses; see their respective packages.
