# Karachi Drive 3D

A React + Three.js third-person driving-game starter built around the five Karachi route references supplied with the project.

## Requirements

- Node.js 20 LTS or newer
- npm
- A modern desktop/mobile browser with WebGL enabled

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Production build

```bash
npm run build
npm run preview
```

The production website is generated in `dist/`.

## Deploy to Vercel

1. Extract this ZIP.
2. Push the project folder to a GitHub repository.
3. In Vercel, choose **Add New → Project** and import the repository.
4. Framework preset: **Vite**.
5. Build command: `npm run build`.
6. Output directory: `dist`.
7. Deploy. `vercel.json` includes an SPA rewrite.

No API keys or environment variables are required.

## Controls

| Action | Desktop |
|---|---|
| Accelerate | W / Up Arrow |
| Brake / reverse | S / Down Arrow |
| Steer | A/D or Left/Right |
| Handbrake | Space |
| Drift | F (car, DHA route only) |
| Reset position | R |
| Pause | On-screen pause button |

Mobile has on-screen steering, GO, BRAKE and handbrake controls. Drift appears for a car on DHA.

## Routes

- DHA-Karachi: 80 km/h limit, open boulevard styling, car drift mode
- Gulistan-e-Johar: 30 km/h limit, tighter streets and rickshaw/chinchi traffic
- NIPA: construction barriers and road-hazard styling
- 4K-Nagan: dense junction and lane-change challenge
- Shahrah-e-Faisal: busy multi-lane city corridor and pedestrian crossings

The five PDF pages were exported as map reference images in `public/assets/maps/` and are shown in route selection. The supplied Mira and CD70 photos are used in the garage and title screen.

## Important implementation notes

This is a playable prototype foundation, not a finished commercial-grade simulator. The supplied vehicle photos are used as reference/garage imagery; the in-game vehicles are procedural low-poly 3D models, not photo-realistic 3D scans. The environment is procedurally assembled and Karachi-inspired rather than an exact surveyed recreation of the real streets. Traffic and pedestrian actors are simplified game agents. The current collision, crosswalk scoring and map challenges are prototype gameplay systems and need balancing and QA.

For a production release, the next major upgrades should be:
- Commission or license detailed Mira/CD70 3D models (GLB/GLTF), then replace procedural meshes.
- Use licensed, optimized Karachi building/landmark assets and road textures.
- Add audio assets, proper vehicle suspension/traction physics, traffic AI with lane graphs, pedestrian crossing state machines, minimap/navigation and persistent player progression.
- Test performance and touch ergonomics on real Android and iOS devices.

## Asset and licensing note

The provided reference images and PDF page images are included because they were uploaded for this project. Confirm you have rights to redistribute them before publishing the game publicly. The project does not scrape Google Images or bundle unlicensed third-party images.
