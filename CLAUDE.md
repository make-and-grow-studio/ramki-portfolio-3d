# CLAUDE.md — Ramki 3D portfolio

Ramki's (Ramakrishnan R) portfolio rebuilt as a 3D scroll journey through Madurai, in the spirit of
sebastien-lempens.com (start gate, sound, brush-stroke reveal, camera journey, text at stops) but with
original content, models and code. Never copy his models, code or art.

## Owner
RJ / Ramki is a UI/UX designer, not a developer. Explain choices plainly, keep code commented,
show screenshots after visual changes.

## Source of truth
- Copy: `content/site-content.md` (word for word from the old site). `src/content.ts` mirrors it.
- Old site for reference: `reference/live-site-2026-11/` (index.html + scene.js).
- Don't invent business facts (clients, numbers, dates).

## Stack
Vite + React + TypeScript, React Three Fiber + drei, zustand. No model files: everything is built in code
(`src/world/*`). Sound is synthesized (`src/audio/sound.ts`).

## Map
- `src/world/layout.ts` — positions of every landmark (north = −z)
- `src/world/gopuram.ts` — gopuram + golden vimana builders
- `src/world/temple.ts` — Meenakshi Amman Kovil (4 outer gopurams, shrines, Golden Lotus tank)
- `src/world/landmarks.ts` — Teppakulam, Nayakkar Mahal, Vaigai + bridges, Gandhi Museum, Junction + train, hills
- `src/world/city.ts` — ground map, houses, trees, night lights
- `src/world/Scene.tsx` — camera journey, time of day, place tags, thinking rings
- `src/journey/stops.ts` — one camera stop per chapter
- `src/ui/*` — start gate, brush reveal, chrome, chapters

## Commands
- `npm run dev` — local preview at http://localhost:5173
- `npm run build` — production build into `dist/`

## Working style
After each change: screenshot at 375, 768, 1440 with Playwright, review, fix, then show RJ.
