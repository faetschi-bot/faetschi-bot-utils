---
name: dataviz
description: Use this skill whenever you are about to create ANY chart, graph, plot, dashboard, or data visualization, in ANY output medium (HTML or React artifact, inline SVG, plotting code in matplotlib/plotly/d3/Recharts, or an image you will render). Read it BEFORE writing the first line of chart code, choosing chart colors, building a stat tile / meter / KPI row, or laying out a dashboard. Teaches a design-system-agnostic method: a form heuristic, a color formula with a runnable validator, mark specs, and interaction rules. A validated default palette is in references/palette.md.
---

# Data Visualization

A chart is **read by people and executed by you**. This skill turns "make it look
good" into a procedure with checks, so the result is right by construction rather
than by taste.

The method is design-system-agnostic. A design system supplies a small set of
parameters (ramps, a categorical order, a diverging pair, a status palette, a
texture, surfaces); the method consumes them unchanged. The validated default
palette is the reference instance, fully specified in `references/palette.md`. To
target your brand, substitute that file's values.

> The color part is computable, so compute it. Never eyeball whether a palette is
> colorblind-safe: run `scripts/validate_palette.js`.

## The procedure, in order

Color comes LAST. Most bad charts pick colors first.

1. **Pick the form.** What is the data's job: magnitude, identity, polarity, a
   single headline, change over time? The job picks the chart type, and sometimes
   the answer is not a chart (a stat tile or hero number). -> `references/choosing-a-form.md`
2. **Assign color by the job it does.** Categorical (identity), sequential
   (magnitude), diverging (polarity), or status (state). Assign categorical hues in
   fixed order, never cycled. -> `references/color-formula.md`
3. **VALIDATE the palette.** `node scripts/validate_palette.js "<hex,hex,...>" --mode light`
   (relative to this skill's directory). It returns pass/fail on the lightness band,
   chroma floor, adjacent-pair CVD separation, the normal-vision floor, and
   contrast. Fix any FAIL. Re-run with `--mode dark` and that mode's surface.
4. **Apply mark specs and spacers.** Thin marks, 4px rounded data-ends anchored to
   the baseline, 2px lines, >=8px markers, a 2px surface gap between fills, a 2px
   surface ring on overlapping marks, selective direct labels. -> `references/marks-and-anatomy.md`
5. **Add the hover layer by default** (HTML/SVG charts): crosshair+tooltip on
   line/area, per-mark tooltip on bar/dot/cell. Hit targets bigger than the mark;
   filters in one row above the charts. -> `references/interaction.md`
6. **Final accessibility pass.** For >= 2 series a legend is always present and <= 4
   are also direct-labeled; a table view exists; dark mode is selected, not an
   automatic flip; texture is available for the CVD/print/forced-colors case.
7. **Render it and look at it.** The validator checks color, not layout. Open or
   screenshot the output and check for label collisions, geometry, and overflow.

Then check the result against `references/anti-patterns.md`. If your chart matches
an entry, it is wrong.

## Non-negotiables

- Assign categorical hues in fixed order, never cycled. A 9th series folds into
  "Other", small multiples, or composite encoding.
- One axis. Never a dual-axis chart. Two measures of different scale -> two
  charts, small multiples, or indexed to a common base.
- Color follows the entity, never its rank. A filter that changes the series count
  must not repaint the survivors.
- Sequential = one hue, light->dark. Diverging = two hues + a neutral gray
  midpoint. Never a rainbow.
- Run the validator before shipping any categorical palette. CVD Delta E >= 8 is
  the target (OKLab x100); 6-8 is a floor legal only with secondary encoding. A
  normal-vision floor below 15 is a hard FAIL. A contrast WARN obligates visible
  labels or a table view.
- Thin marks; a legend for >= 2 series (none for one), selective direct labels
  (never a number on every point); recessive grid and axes.
- Text wears text tokens, never the series color.
- Status colors are reserved (good/warning/serious/critical), never reused for
  "series 4", and ship with an icon + label, never color alone.

## Plugging in a design system

| Parameter | What the system provides |
|---|---|
| Ramps | the hue scales (named steps) the palette draws from |
| Categorical theme | the fixed hue order |
| Sequential hue | the default single hue for magnitude |
| Diverging pair | two warm/cool poles + a neutral midpoint |
| Status palette | good / warning / serious / critical |
| Texture fill | one directional hand-drawn fill at 45 and 135 degrees |
| Surfaces | light and dark chart-surface colors (the validator needs these) |
| Filter controls | date-range and dimension controls |

To onboard a new system: fill those rows, feed its ramps to the validator, and let
it snap each slot to the nearest passing step.

## Reference files

| File | What it answers |
|---|---|
| `references/choosing-a-form.md` | Which chart type, or is it even a chart? |
| `references/color-formula.md` | The four jobs, the six checks, snap-to-passing |
| `references/marks-and-anatomy.md` | Mark specs, spacers, labels, figures, hero number |
| `references/interaction.md` | Tooltips, hover, filters, time ranges |
| `references/components.md` | The pieces a chart is made of, in plain HTML |
| `references/anti-patterns.md` | What goes wrong. Check every chart against this |
| `references/palette.md` | The reference palette instance |
| `scripts/validate_palette.js` | Runnable six-check validator |
