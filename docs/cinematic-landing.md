# Cinematic landing experiment

The isolated `/landing/` entry presents a Sun inside a gently rotating amber glass torus, an Evidence → Idea → Implementation strip, and a link into the normal workspace. It does not mount the main App, read or write research records, add dependencies, or change the workspace's layout.

The solar surface is a procedural WebGL shader; the glass uses full Three.js physical transmission and a one-time studio environment. A dark starfield is part of the actual transmission capture, with neutral tint and a warm light at the Sun's centre, instead of a creamy reflective ring. The torus tube radius is 0.393 (about one-third wider than the original 0.295), while the Sun and torus major radius remain unchanged. A compressed crop from the approved original concept poster is shown before the lazy scene loads and if WebGL fails. The page has a motion control, honors reduced-motion preferences, and stops the animation loop when the stage is offscreen or the tab is hidden. Pixel ratio is capped at 1.25, and the existing shared native paint gate delays the renderer until the page has painted and the scene is visible. These limits are not a claim of physical iPhone performance.

Run `npm run dev` and open `/landing/`. For GitHub Pages, build with `VITE_BASE_PATH=/first-light/ npm run build` and open `/first-light/landing/` at the deployed domain. Vercel uses the normal root-base `/landing/` route.

The flying-star effect uses one bounded set of 190 procedural points behind the torus and three compositor-only background layers. Their outward acceleration creates a sense of forward travel; the motion button, reduced-motion preference, and hidden-tab state pause both effects. No new external assets or dependencies are required.

## Combined Vercel deployment

The Vercel build preserves the normal root entry and builds a second static research workspace in `/preview/`. The cinematic call to action enters that route; the preview banner links back to the landing and to the normal site. The nested build checks out the exact source revision used by the December 19 Pages preview, applies the same reviewed UI/Sun/API fixture patches, and packages only the client build. The demo responses are static, fictional fixtures matching the verified Pages samples. No database or session service is contacted. Research stored at GitHub Pages remains on that origin; it is not migrated to Vercel.

GitHub Pages remains independently published using its existing manual workflow. The display and rendering settings of the research preview are unmodified; relocating the page does not promise a higher physical-device frame rate.
