# Axolotl UI layout and interaction model

The shared C++ UI model now supports responsive grids, edge anchoring, hover state, and pressed state. Existing absolute-positioned scripts remain valid.

## Responsive grid

Use a named block as the layout parent. Children declared with parent are arranged in a grid whose column count is selected from the available parent width.

```axolotl
add (ui)

block name panel x 5 y 5 w 90 h 90 color "#171421"
layout panel mode responsive min_column_width 28 max_columns 4 gap 2 padding 3 align stretch

button name one parent panel label "One" (
    say "One"
)

button name two parent panel label "Two" (
    say "Two"
)
```

- min_column_width is the minimum width of a grid cell, in the existing UI percentage coordinate system.
- max_columns caps the number of columns.
- gap, padding, and align retain their existing meanings.
- mode responsive and mode responsive_grid are equivalent.

## Edge anchors

Anchors are distances from the matching parent edge. Use them on a child block or button and give its parent an absolute layout:

```axolotl
block name panel x 5 y 5 w 90 h 90 color "#171421"
layout panel mode absolute

button name save parent panel label "Save" anchor_left 3 anchor_right 3 anchor_bottom 2 (
    say "Saved"
)
```

- anchor_left and anchor_right together stretch the child width.
- anchor_top and anchor_bottom together stretch the child height.
- A single anchor pins that edge while preserving the child's declared size.
- Offsets are non-negative UI measurements.


## CSS and viewport measurement units

Every UI coordinate, dimension, anchor offset, and text size accepts the same CSS-style measurement parser. Values are converted to Axolotl's existing 0..100 screen-relative coordinate system:

\`\`\`axolotl
add (ui)

unit pageWidth = 100vw
unit pageHeight = 100dvh
unit panelWidth = 80vmin
unit titleSize = 2rem

block name panel x 10vw y 10vh w pageWidth h 60svh color "#171421"
text x 5vw y 8vh size titleSize "Axolotl"
\`\`\`

Supported suffixes:

- Absolute: px, in, cm, mm, Q, pt, pc.
- Percentage: %.
- Viewport: vw, vh, vmin, vmax.
- Small, large, and dynamic viewport: svw, svh, svmin, svmax, lvw, lvh, lvmin, lvmax, dvw, dvh, dvmin, dvmax.
- Logical viewport: vi, vb, svi, svb, lvi, lvb, dvi, dvb.
- Font-relative: em, rem, ex, rex, ch, rch, cap, rcap, ic, ric, lh, rlh.
- Container query: cqw, cqh, cqi, cqb, cqmin, cqmax.
- Legacy Axolotl screen-relative: s.

The native renderer uses its live client viewport for small/large/dynamic viewport families. Container-query units use the CSS small-viewport fallback because the current native layout model does not expose CSS query-container context. Font-relative units use a 16 CSS-pixel default root font until per-widget inherited font metrics are available.

fr, auto, min-content, max-content, and fit-content are not scalar measurement units. They require grid/intrinsic layout sizing semantics and are not accepted as x, y, w, or h values.

## Shared widget states

The C++ axolotl::ui::Widget model exposes hovered, pressed, and selected state, a tooltip text field, and event types for hover enter/leave and press/release. The event dispatcher validates and tracks those states.

The shared widget model also includes value validation and change/select events for sliders, checkboxes, switches, dropdowns, radio groups, and segmented controls. These are model/runtime primitives; this document does not claim that every control has a complete native Axolotl source-level declaration and visual renderer yet.

## Screen groups

A named `group` can act as a screen. Set its initial visibility in the header, then switch between screens from button callbacks with `show NAME` and `hide NAME`.

```axolotl
add (ui)

group menu visible true (
    button name play label "Play" x 35 y 5 w 30 h 10 (
        hide menu
        show game
    )
)

group game visible false (
    button name back label "Menu" x 5 y 5 w 20 h 10 (
        hide game
        show menu
    )
)
```

The `game` library enables this UI model together with physics, drag-launch players, invisible edge walls, and automatic fixed-rate physics updates. See [Axolotl-GAME-GUIDE.md](Axolotl-GAME-GUIDE.md).
