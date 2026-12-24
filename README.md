# First Light

**[Open First Light on Vercel](https://first-light-nu.vercel.app/landing/)**

First Light is an experimental workspace for turning research into real web applications. Begin with a cinematic entrance, then collect sources, connect evidence to ideas and track implementation decisions.

## What you can explore

- **Cinematic landing:** a procedural Sun inside a rotating, refractive glass torus, with animated stars and motion controls.
- **Research workspace:** capture sources and notes, connect findings to implementation plans, track progress and export records as JSON.
- **3D studies:** transparent glass, textured planets, shaders, reusable interface components and performance-conscious animation.
- **Backend preview:** the workspace includes a signed-out sample session and three fictional user records. These are static demonstration responses, not your live database.

The original research workspace remains separate from the experimental preview. Preview records are local to the browser and origin; export anything important before switching hosts.

## Run locally

First Light uses React, TypeScript, Vite and Three.js (with React Three Fiber and Drei). Use Node.js 24 LTS (or Node.js 22.12+).

```sh
npm ci
npm run dev
```

`npm run check` runs the model, type, application and production-build checks.

To build the combined Vercel experience:

```sh
npm run build
node scripts/build-vercel-preview.mjs
npm run preview
```

The combined build includes the cinematic entrance at `/landing/` and the pinned research preview at `/preview/`. Source files and research, architecture, verification and asset-credit notes are in [docs](docs/). The [GitHub Pages site](https://interfacethegreatest.github.io/first-light/) remains available.

## Project philosophy

Evidence → Idea → Implementation. The visuals should make exploration more engaging without compromising native controls, accessibility or responsive performance. A decision marked validated reflects a user-reported implementation check, not scientific validation.

The original model and asset credits remain in the documentation. Repository licensing is not yet defined.
