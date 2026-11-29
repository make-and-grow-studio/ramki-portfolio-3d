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
- `src/world/layout.ts` — positions of every landmark (north = −z) and `ROUTE`, Ramki's road
- `src/journey/route.ts` — the ride: road curve, BEATS (stops with holds and time of day), scroll → distance
- `src/world/auto.ts` — the auto-rickshaw and Ramki driving it
- `src/world/WorldContent.tsx` — text in the world: floating words, 3D street letters, panels, billboards
- `src/world/Scene.tsx` — chase camera, landmark focus at stops, crane for Thinking, time of day, post-processing
- `src/world/gopuram.ts`, `temple.ts`, `landmarks.ts`, `city.ts` — the city, built in code
- `src/ui/*` — start gate, brush reveal, menu/sound, Thinking panel, phone sheets, case dialog
- In the browser console, `__ride.jump('nepty')` jumps to a stop (ids are in BEATS)

## Commands
- `npm run dev` — local preview at http://localhost:5173
- `npm run build` — production build into `dist/`

## Working style
After each change: screenshot at 375, 768, 1440 with Playwright, review, fix, then show RJ.
