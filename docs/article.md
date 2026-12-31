# The backdrop fits one photo. Does it fit the entire shot list?

A tight portrait may look fine on a narrow backdrop while a wider composition from the same subject mark reveals its edges. A course or catalog can recommend a larger roll, but the useful question on a real shoot is often whether an existing room and lens kit admit a *shared* subject location.

**Backdrop Range** is a free, offline, zero-dependency planner for a narrow part of that problem: straight-on centered compositions, a finite rectangular vertical backdrop and a fixed subject plane, with the camera allowed to move between shots. It solves the maximum subject-to-background gap compatible with every planned shot. It does not choose lighting or model a physical stand.

[Try the planner](https://geist-dev.github.io/backdrop-range/) · [Source](https://github.com/Geist-dev/backdrop-range)

## Geometry, not a lens recommendation

Use a pinhole model, actual sensor sides \(s_w,s_h\) and focal length \(f\) in millimeters. The required composition rectangle \(w,h\) is measured in meters at the subject plane, including margins. Rotate the sensor for portrait orientation, not the room.

The closest ideal camera position containing the rectangle is

```text
d = f * max(w / sw, h / sh)
```

The larger constraint controls the position. That means if the rectangle is not in the sensor's aspect ratio, the other axis will have more room than initially requested. The planner uses actual full sensor coverage rather than pretending both frame edges can be independently chosen.

The subject-to-backdrop gap is \(g\). At the backdrop plane, the full frame dimensions grow linearly because the optical rays diverge:

```text
W = (d + g) * sw / f
H = (d + g) * sh / f
```

Let \(D\) be available clear depth from backdrop to camera viewpoint, and \(B_w,B_h\) usable backdrop width and height, after reserving margins. The three upper bounds on gap are

```text
g <= D - d
g <= Bw * f / sw - d
g <= Bh * f / sh - d
```

The smallest bound wins. If that is negative, even zero gap cannot fit. If the closest camera position violates the user's minimum acceptable working distance, that focal length is also rejected. Moving the camera farther for a wider composition is outside the definition of this shot, and would increase backdrop coverage and depth needs.

For each shot, pick its largest feasible gap across the discrete set of available lens lengths. As long as that maximum is nonnegative, every gap from zero through that value is geometrically feasible. All shots must share one gap, so intersect their intervals: the common maximum is the *minimum* of their per-shot maxima. The camera may move between shots, but the subject and backdrop positions do not. This makes the solver linear in the number of shots times available focal lengths. No brute-force optimizer is required in production.

## Worked synthetic example

A hypothetical studio has 4.2 m clear optical depth, a 2.7 × 2.4 m usable backdrop, full-frame 36 × 24 mm sensor, minimum viewpoint-to-subject distance 0.6 m, and 24, 35, 50 and 85 mm lenses. The widths and heights are required frame rectangles on a parallel subject plane; the full-length example is an ideal centered geometry exercise, *not* a floor-sweep simulation.

| Shot | Rectangle (m) | Orientation | Maximum gap (m) | Lens with that maximum |
|---|---:|---|---:|---:|
| Wide two-person frame | 1.5 × 1.0 | Landscape | 1.6667 | 50 mm |
| Full-length portrait | 1.2 × 1.8 | Portrait | 0.8333 | 50 mm |
| Tight portrait | 0.75 × 0.6 | Landscape | 2.5000 | 50 mm |

The full-length shot is limiting. With the 50 mm lens it needs 2.5 m camera distance and at a 0.75 m gap, sees a 1.56 m by 2.34 m backdrop area. At a 1 m gap the height required is 2.52 m, so a 2.4 m centered usable backdrop can no longer cover the frame. 85 mm needs 4.25 m camera distance even at zero gap, exceeding the room. The other shots do not have the same limits.

That makes the common range **0 to 0.8333… m**, regardless of whether the user requests 0.75 m or 1.0 m. The former passes, the latter fails. The application rounds gap caps down to two decimal places, while the report keeps the full number. Keep real margins; a theoretical boundary is not a recommended camera mark.

## Verification

The Node test suite has 12 tests. One test generates 600 deterministic random setups with up to four shots and up to six focal lengths. An independent reference enumerates all candidate physical inequality boundary points and searches lens combinations for a feasible point, then compares the result to the interval algorithm. Each shot/lens target verdict is also checked against direct projected inequalities. Other tests cover exact and zero-only gaps, infeasible shots, orientation, aspect mismatch, min working distance, duplicate lenses, invalid data, a 20×20 table, and round-trip JSON.

The interactive app runs from a local HTML file, uses no third party dependencies or network requests, and exports a reproducible report. Automated browser tests exercise the example, mobile layout, target changes, invalid input, no-fit case, add/remove, safe text rendering, stale-result clearing, and JSON export.

```sh
npm ci --ignore-scripts
npm test
```

## Context and limitations

Photography practitioners have long discussed [how wide a backdrop needs to be](https://photo.stackexchange.com/questions/19074/how-wide-a-backdrop-do-i-need), and backdrop guides describe the effects of focal length, distance and sensor orientation (e.g. [Denny's guide](https://dennymfg.com/pages/photography-backdrop-size-guide)). [Canon's lens-selection explanation](https://www.usa.canon.com/learning/training-articles/training-articles-list/what-lens-do-i-need) describes the approximate projection relation. [PhotoCalcs](https://photocalcs.uk/lighting/backdrop-size-calculator/) computes coverage for one setup; [VT Photo Workplace](https://vtphotoworkplace.com/tools/studio-space-lens-planner) works on room and lens planning; [BackdropFit](https://www.backdropfit.com/) includes stand/floor-sweep room considerations. Public descriptions were reviewed, not run as benchmarks. They show this is a real class of planning problems; they do not prove demand for this particular implementation or uniqueness.

The multi-shot result is an idealized planning bound. It ignores nonlinear optics, focus breathing, camera tilt, an off-center composition, subject volume, a floor or cyc curve, lighting and support clearances. In the example we did **not** operate a camera or measure a real studio. Backdrop width and height mean a centered usable rectangle rather than fabric size. The camera distance is from the ideal optical viewpoint, not any guaranteed mark on a camera body. Use the planner to rule out poor configurations, then verify the exact shot in the viewfinder with clearance reserved.

The source is MIT licensed. This technical article and the original software were AI-assisted; sample results are from implementation tests and synthetic dimensions, not a personal photography shoot or fabricated testimonial.
