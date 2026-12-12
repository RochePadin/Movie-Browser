# Movie landing page implementation plan

**Goal** — Turn the approved design in [DESIGN.md](../../../DESIGN.md) into the existing browser's home page.

**Architecture** — React owns navigation, search, the movie list and a shared preview dialog. Three.js places posters in perspective. GSAP animates the scene and navigation.

## Checks and tasks

- [x] In `test/orbit.test.js`, check the projected poster positions on phones and laptops. Run `node --test test/orbit.test.js` before and after implementing the geometry in `src/lib/orbit.js`.
- [x] Build `src/components/PosterOrbit.jsx` around that geometry. In Chrome verify movement, pause, resize, hover, reduced motion and keyboard preview.
- [x] Connect the glass navigation, search and preview in `src/App.jsx` and `src/components`. Verify scrolling, empty results, clearing, Escape and returning focus.
- [x] Set the responsive layout in `src/index.css`. Inspect desktop, tablet and mobile views. Run `npm test`, `npm run lint` and `npm run build`. Confirm searches in browser tests never change the user's rankings.
