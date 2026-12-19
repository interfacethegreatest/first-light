# Sun badges in the GitHub Pages preview

[Open the full preview](https://interfacethegreatest.github.io/first-light/preview/). Go to **Research library**, tap **Add source**, then scroll down and back up through the three cards. The small Suns should stay textured and rotate. With Reduce Motion enabled, they should stay still.

The Pages workflow applies `scripts/pages-sun.patch` to its disposable preview checkout. The original Vercel branch, live app source, Moon, and glass scenes stay separate.

- The first requested batch starts the renderer import and model download while the cards expand, after the initial page paint. Initial navigation requests no Sun asset.
- The existing badge visibility observer assigns a renderer to each visible badge. The renderer keeps its React root and WebGL context when it moves between cards. The list keeps at most two detached renderers for up to ten seconds in demand mode and releases them when the page hides. Native form fields stay mounted.
- The new 50 CSS pixel display asset keeps the model geometry, UVs, material, scale and lighting. The maximum render buffer is 100 pixels across. The smaller texture is intended for this size.

## Asset

[Sun by Akshat](https://sketchfab.com/3d-models/sun-cd65c13799fd47a1aeb4c8ac018b2914) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The visible credits and original files are preserved. To reproduce the preview derivative with ImageMagick and the packer from the pinned checkout, run these commands from that checkout.

```sh
stage=$(mktemp -d)
mkdir -p "$stage/textures"
cp public/media/sun/sun.gltf public/media/sun/sun.bin "$stage/"
convert public/media/sun/textures/Material.002_baseColor.jpeg -filter Lanczos -resize 512x256 -sampling-factor 4:4:4 -quality 92 "$stage/textures/Material.002_baseColor.jpeg"
node scripts/pack-moon-glb.mjs "$stage/sun.gltf" "$stage/sun-badge.glb"
```

The Pages workflow copies the resulting `scripts/sun-badge.glb` into the secondary checkout only.

## Local comparison

Two production build runs per version using Linux Chromium 156 with SwiftShader, touch emulation at 390 × 844, DPR 2, no CPU or network throttle, a local HTTP server and normal motion. Each trial used a fresh document in the same browser, a tap at the Research library, then seven centered scrolls through cards 1, 2, 3, 1, 2, 3 and 1. The test waited at least 360 ms after each first draw. The same model was requested once per trial.

| Measurement | Earlier preview | Updated preview |
| --- | ---: | ---: |
| Model size | 949,852 bytes | 256,780 bytes |
| Tap to first Sun draw submission | 919 and 729 ms | 187 and 151 ms |
| Distinct Sun WebGL contexts used per trial | 8 | 2 |
| Scroll to next draw for cards newly back in view, steps 3, 4, 6, 7 | 151–233 ms | 21–70 ms |
| Sun draws over 650 ms offscreen after settling | 0 | 0 |

Separate nine-card checks at 390 × 844 and 1366 × 900 confirmed visible Suns, no further Sun draws in a 600 ms reduced-motion window, and resumed drawing when motion was re-enabled. The measurements count WebGL draw submissions. They cannot establish GPU completion, first visible frame, physical iPhone performance or field percentiles. The card entrance animation still controls when the badge becomes visible.
