# First Light

**[Open First Light on Vercel](https://first-light-nu.vercel.app/landing/)**

First Light is an experimental workspace for turning research into real web applications. Begin with a cinematic entrance, then collect sources, connect evidence to ideas and track implementation decisions.

[Open the account and backend preview](https://first-light-nu.vercel.app/preview/#workspace) · [Salvator Mundi Orb in the same workspace](https://first-light-nu.vercel.app/preview/#floating-crystal)

**Refresh account** checks a signed-out sample session. **Test backend** loads three fictional names. Sign-in is unavailable until a provider is connected. Your research stays in this browser.

## Research update · Water and glass

Tap the floating crystal to bend starlight. Pause the motion to try a ripple on still glass.

**[Floating orb source, shader, assets and embedding guide](studies/floating-orb/)**

- Glass · [Floating orb](https://first-light-nu.vercel.app/studies/floating-orb/) · [Crystal orb](https://first-light-nu.vercel.app/studies/crystal-orb/) · [Solar Echo](https://first-light-nu.vercel.app/studies/glass-orb/)
- Water · [Amber Tide](https://first-light-nu.vercel.app/studies/amber-tide/) · [Stillwater](https://first-light-nu.vercel.app/studies/stillwater/)
- Pool studies · [WebGL Water](https://first-light-nu.vercel.app/studies/reference/) · [Pool](https://first-light-nu.vercel.app/studies/pool/) · [Wide](https://first-light-nu.vercel.app/studies/wide/)
- Surface studies · [Deep](https://first-light-nu.vercel.app/studies/deep/) · [Current](https://first-light-nu.vercel.app/studies/current/) · [Feather](https://first-light-nu.vercel.app/studies/feather/)

The pool and surface studies adapt [Evan Wallace’s WebGL Water](https://github.com/evanw/webgl-water) and lightgl.js with replacement artwork. See the [MIT notice](public/studies/reference/LICENSE.txt) and [original demo](https://madebyevan.com/webgl-water/).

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
