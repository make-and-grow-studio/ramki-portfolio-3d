# CLAUDE.md — Ramki 3D portfolio

Ramki's (Ramakrishnan R) portfolio rebuilt as a 3D motorcycle ride through Portsmouth (where his MSc starts,
Jan 2027), in the spirit of sebastien-lempens.com (start gate, sound, brush-stroke reveal, a rider you follow,
text standing in the world) but with original content, models and code. Never copy his models, code or art.
The rider is on a café racer in the style of the Royal Enfield Continental GT 650.

## Owner
RJ / Ramki is a UI/UX designer, not a developer. Explain choices plainly, keep code commented,
show screenshots after visual changes.

## Source of truth
- Copy: `content/site-content.md` (word for word from the old site). `src/content.ts` mirrors it.
- Old site for reference: `reference/live-site-2026-11/` (index.html + scene.js).
- Don't invent business facts (clients, numbers, dates).

## Stack
Vite + React + TypeScript, React Three Fiber + drei, zustand, @react-three/postprocessing. No model files:
everything is built in code (`src/world/*`). Sound is synthesized (`src/audio/sound.ts`).

## Map
- `src/world/layout.ts` — Portsmouth map (north = −z): land outline, landmarks, and `ROUTE`, the ride's road
- `src/journey/route.ts` — the ride: rounded road curve, BEATS (stops, slow zones, time of day), scroll → distance,
  and `stepRide` (one critically damped spring: keep it that way, it is what makes the motion smooth)
- `src/world/bike.ts` — the GT 650-style motorcycle and rider (parts fused per moving piece)
- `src/world/landmarks.ts` — Spinnaker Tower, Gunwharf, HMS Warrior, HMS Victory, Old Portsmouth, Southsea, Guildhall, University, ferry
- `src/world/city.ts` — ground map, Victorian terraces, trees, street lamps, night windows
- `src/world/kit.ts` — textures, materials, helpers and `mergeStatic` (fuses static meshes for speed)
- `src/world/Scene.tsx` — rigid chase camera, landmark focus, Thinking crane + harbour rings, time of day, post-processing
- `src/world/WorldContent.tsx` — text in the world: floating words, 3D street letters, panels, billboards
- `src/ui/*` — start gate, brush reveal, menu/sound, Thinking panel, phone sheets, case dialog
- Browser console: `__ride.jump('nepty')` jumps to a stop (ids in BEATS); `__scene`, `__gl` for performance checks

## Commands
- `npm run dev` — local preview at http://localhost:5173
- `npm run build` — production build into `dist/`

## Working style
After each change: screenshot at 375, 768, 1440 with Playwright, review, fix, then show RJ.
