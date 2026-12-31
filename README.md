<div align="center">
<img src="icon.svg" width="72" alt="Backdrop Range logo">

# Backdrop Range

**One subject mark. Every shot. No backdrop edges.**

Plan a set of photographic compositions in the same constrained studio, using the lenses you already have.

[**Open the live planner**](https://geist-dev.github.io/backdrop-range/) · [Release](https://github.com/Geist-dev/backdrop-range/releases/tag/v1.0.0) · [Technical article](docs/article.md)

</div>

![Actual planner result, showing a shared gap of 0.83 m and the limiting shot](assets/demo.jpg)

## Why it exists

You can have enough backdrop for a tight portrait yet expose its edges when switching to a wider composition. Moving the subject between every shot costs time and changes lighting. Instead of calculating one shot at a time, Backdrop Range asks: **how far can the subject stand from the backdrop while all planned shots still fit the room?**

- Compare up to 20 shot rectangles against up to 20 real focal lengths.
- Use actual sensor dimensions and portrait/landscape orientation.
- Solve the maximum shared gap, show the shot that limits it, and identify the available lenses that meet your target.
- See actual camera positions, full frame coverage at the backdrop, room depth, and the reason a lens fails.
- Download a local JSON report with your inputs and results. No account, trackers, requests or runtime dependencies.

## Use it

Open [the app](https://geist-dev.github.io/backdrop-range/) in any modern browser. Or extract the [v1.0.0 source archive](https://github.com/Geist-dev/backdrop-range/releases/tag/v1.0.0) and open `index.html` without internet.

1. Measure usable backdrop width and height **after reserving margins**, and clear shooting depth from the backdrop to the last allowable optical viewpoint (not the rear wall).
2. Enter actual sensor dimensions and lens focal lengths in mm. Set your minimum acceptable working distance.
3. Add framing rectangles including margins, choosing orientation independently for each shot. Enter a target subject-to-backdrop gap.
4. Calculate. Read the common range, limiting shot and lens table. The camera may move for each shot; the subject mark and backdrop stay fixed.

The sample is a 4.2 m clear room, 2.7 × 2.4 m usable backdrop, full-frame sensor, and 24/35/50/85 mm kit. At 0.75 m gap all three rectangles fit. The full-length vertical composition limits the common range to 0.8333… m (50 mm); 85 mm would need more space than the room even before the gap. A 1 m target fails even though the wide and tight shots individually allow it.

## Model and boundaries

This is **first-order geometric feasibility**, not a guarantee of how a real photo will look. Ideal rectilinear camera, parallel centered subject and backdrop planes, straight-on axis, no floors, tilts, lens breathing, distortion, depth of field, lens mounting, lighting or stand/rigging safety. The required frame rectangle must be on the subject plane. The closest camera position containing it is chosen, not any larger arbitrary shot. A real setup needs an engineering margin and a viewfinder check. Enter usable dimensions with the margin already deducted.

A lens `f`, oriented sensor sides `sw, sh`, frame width/height `w,h` give minimum distance `d = f × max(w/sw, h/sh)`. For gap `g`, backdrop coverage is `(d+g) × sw/f` by `(d+g) × sh/f`. Maximum gap for that lens is the minimum of the depth, width and height constraints, provided the base shot and minimum working distance fit. Each shot independently picks its best available lens; the common maximum is the minimum of those maxima. See the [derivation](docs/article.md).

Related calculators include [PhotoCalcs' backdrop coverage](https://photocalcs.uk/lighting/backdrop-size-calculator/), [VT Photo Workplace's studio planner](https://vtphotoworkplace.com/tools/studio-space-lens-planner) and [BackdropFit](https://www.backdropfit.com/) (physical room/stand planning). This project targets a shared subject mark across a **list** of shots and discrete lenses; these related tools were reviewed through their public descriptions, not benchmarked. It is not a claim of uniqueness or a replacement for a real set check.

## Node API (optional)

```sh
npm install github:Geist-dev/backdrop-range#v1.0.0 --ignore-scripts
```

```js
const { solve, sample } = require('@geist-dev/backdrop-range');
const report = solve(sample);
console.log(report.maxSharedGap, report.bottlenecks); // 0.8333... [1]
```

Or require `engine.js` directly. JSON report includes original normalized setup and all per-lens choices, with `null` marking infeasibility (distinct from a valid zero gap).

## Tests and development

```sh
npm ci --ignore-scripts
npm test
```

12 engine tests include 600 seeded setups cross-checked against exhaustive candidate boundary/lens choice search, a 400-cell worst-size table, invalid inputs, orientation, exact edge and zero-gap cases, and serialization. CI: Node 20/22/24. Browser smoke tests separately:

```sh
npm install --prefix /tmp/backdrop-range-qa playwright@1.62.1
NODE_PATH=/tmp/backdrop-range-qa/node_modules npx --prefix /tmp/backdrop-range-qa playwright install chromium
NODE_PATH=/tmp/backdrop-range-qa/node_modules node tests/browser.cjs
```

The browser harness accepts `CHROMIUM_PATH` when using a compatible pre-installed Chromium.

## FAQ

**Is this a lens or exposure calculator?** No. It solves geometric room/backdrop fit for specified compositions.

**Why is my vertical shot failing?** Sensor dimensions rotate. The taller sensor side may see above/below the usable backdrop even if its width fits.

**Does zero gap mean a good setup?** No, it only means the ideal plane can be contained. Allow real-world clearance and check the actual scene.

**Can I use a continuous zoom?** Enter the focal lengths you intend to use (e.g. 24, 28, 35, 40, 50). The solver models only those choices.

**What if the subject moves?** This version is a fixed subject mark with shot-specific camera positions; a pose, subject depth or lighting change requires a new plan.

## Roadmap

Possible next extensions: US customary display units, JSON import, off-axis geometry and floor-sweep modeling, after validation with actual studio measurements. Not included in v1.0.0.

MIT · Original AI-assisted open-source implementation; example measurements are synthetic. Contributions and verified real-world feedback welcome.
