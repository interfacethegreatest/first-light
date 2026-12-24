# Cinematic landing experiment

The isolated `/landing/` entry presents a Sun inside a gently rotating amber glass torus, an Evidence → Idea → Implementation strip, and a link into the normal workspace. It does not mount the main App, read or write research records, add dependencies, or change the workspace's layout.

The solar surface is a procedural WebGL shader; the glass uses Three.js physical transmission and a one-time studio environment. A compressed crop from the approved original concept poster is shown before the lazy scene loads and if WebGL fails. The page has a motion control, honors reduced-motion preferences, and stops the animation loop when the stage is offscreen or the tab is hidden. Pixel ratio is capped at 1.25, and the existing shared native paint gate delays the renderer until the page has painted and the scene is visible. These limits are not a claim of physical iPhone performance.

Run `npm run dev` and open `/landing/`. For GitHub Pages, build with `VITE_BASE_PATH=/first-light/ npm run build` and open `/first-light/landing/` at the deployed domain. Vercel uses the normal root-base `/landing/` route.
