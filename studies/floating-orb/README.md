# Floating crystal orb

[Try the interactive study](https://first-light-nu.vercel.app/studies/floating-orb/) · [Compare the larger stationary crystal](https://first-light-nu.vercel.app/studies/crystal-orb/)

## Embed the orb

Copy [FloatingOrb.js](./FloatingOrb.js) into a site that serves ES modules. The custom element loads the hosted scene in a lazy iframe. The host page needs no npm packages. Give the element a width and it reserves a square.

```html
<script type="module" src="./FloatingOrb.js"></script>
<floating-orb style="max-width: 600px"
  src="https://first-light-nu.vercel.app/studies/floating-orb/"></floating-orb>
```

Omit `src` when serving the built scene at `/studies/floating-orb/` on your own domain. To remove an instance, remove the element. Each frame owns its controls and renderer.

## Build or customize

From the repository root run `npm ci`, then `npm run dev` and open `/studies/floating-orb/`. Run `npm run build` to produce the static page and its hashed assets. Serve the complete `dist` tree over HTTP. For a subdirectory, set `VITE_BASE_PATH` before building and supply the matching element URL.

The [lockfile](../../package-lock.json) pins React and React DOM 19, Three 0.167.1, React Three Fiber 9.8.2, Drei 10.7.9 and Vite. The one shared application helper is the [content paint gate](../../src/components/performance/useContentPaintReady.ts). Keep its relative import if extracting the scene into another Vite app with JSX and TypeScript support.

- [index.html](./index.html) provides the still image, accessible tap target, motion control and layout. [main.js](./main.js) connects the study to its assets.
- [input.js](./input.js) maps a pointer release through the moving hit box, undoes the spin and lifts the hit onto the front hemisphere. Up to three waves travel with the sphere. Enter or Space on the focused orb starts a centered wave. Pausing the 7.6-second float and 44-second spin leaves manual waves available. Reduced motion starts paused.
- [scene.jsx](./scene.jsx) mounts the sphere, caps the drawing buffer at 1280 pixels per side and passes [sky.webp](./sky.webp) to Drei as a shared transmission texture. The background stays fixed. No live scene capture is needed.
- [crystal.js](./crystal.js) computes angular distance from each touch and perturbs the surface normal before refraction. Small inclusions rotate with the crystal. The highlights follow the surface normal in view space.
- [lite.js](./lite.js) uses Canvas 2D to approximate displacement with the same background and [reflection.webp](./reflection.webp) when WebGL2 is unavailable. [still.webp](./still.webp) is the initial shader render.

To change the size, keep the radius in the shader and geometry, the CSS hit box and the fallback lens in sync. Test an off-center tap while moving, pause and resume, keyboard activation and the no-WebGL path after editing.
