# cyanbasu

Single-file SVG editor with a p5.js mode. Open `index.html` over http(s); the p5.js mode does not run from `file://`.

- **SVG mode**: draw rectangles, ellipses, lines, paths, pixel layers; edit and export SVG.
- **p5.js mode** (top bar button `p5.js`): write a sketch on the left, run it on the right in a sandboxed frame.
  `Ctrl+Enter` runs, `Auto-run` reruns 0.8 s after you stop typing, `Open` / `Save` read and write a `.js` file.
  The code is kept in this browser's `localStorage` (`cyanbasu.p5.code`).
- **Banner templates** (p5.js mode, `Examples…` → `Banner …`): one file is one 1920 × 1080 slide
  (`window.CAROUSEL_SLIDES.push({...})` with the text, numbers, link and style). When the code contains
  `CAROUSEL_SLIDES`, the runner also loads the layout engine `vendor/cb-kit-banner.js` and previews the slide.
  Click the canvas, then `L` zh/en, `E` entrance style, `M` graphic style, `O` order, `D` dark, `S` PNG, `G` GIF.
  Text that would have to shrink gets a dashed box and a note; the limits are written at the top of `cb-kit-banner.js`.
  Templates: `templates/banner-ring.js`, `banner-bars.js`, `banner-tower.js`, `banner-stamp.js` (sample text only).
  The saved `.js` file is the same format a carousel player reads, so one slide can be updated without touching the others.

## Third-party code

| Component | Version | Licence | Where | Source and maintainer |
|---|---|---|---|---|
| p5.js | 2.3.4 | LGPL-2.1 (`vendor/p5.LICENSE.txt`) | `vendor/p5.min.js`, unmodified | [processing/p5.js](https://github.com/processing/p5.js), Processing Foundation (US non-profit) |
| CodeMirror | 5.65.16 | MIT | `vendor/` and cdnjs | [codemirror/codemirror5](https://github.com/codemirror/codemirror5) |

p5.js check (2026-12-02):

- `p5.min.js` SHA-256 `bb8b82b97fcbcd5bb2d5475d1b6a3904f3ab4ed01b821134fd8f1e7710fce559`, identical in the GitHub release `v2.3.4` (asset digest and download) and in the npm package `p5@2.3.4` (`lib/p5.min.js`).
- GitHub Advisory Database: no advisory for npm `p5`.
- 2.3.4 (2026-09-25) chosen over 2.4.0 (2026-11-11) to avoid a fresh release.
- The browser build bundles its dependencies (zod, pako, acorn, acorn-walk, escodegen, gifenc, omggif, libtess, colorjs.io, zimmerframe, @japont/unicode-range, @davepagurek/bezier-path, tl-util); their maintainers' locations: 未查證.
- Isolation: sketches run in an `<iframe sandbox="allow-scripts allow-downloads">` without same-origin access.
- Exit: delete `vendor/p5.min.js`, `vendor/p5.LICENSE.txt` and the `p5.js mode` script/style block at the end of `index.html`.

The JavaScript syntax mode for CodeMirror is loaded from cdnjs on first use; without it the editor works as plain text.
