---
adr: 0003
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0003 — Panel position: one per device and layout, clamped, stored in localStorage

## Context

ADR 0001 requires the position to be remembered per device. The stored value
lives in each device's `localStorage`, so its format is the part of this
feature that is awkward to change later. A position saved in landscape or in
a large window can fall outside the viewport after rotation or resize. On
phones a top-anchored sheet runs past the bottom edge when its step list
grows, and dragged up it floats mid-screen with square corners. On wide
screens `#step-sheet` sits above `#controls` in z-order (150 vs 100), so
unclamped it can cover Scramble, Solve, Reset and Steps. Every corner of the
wide layout is already taken by another panel.

## Decision

**Storage.** One `localStorage` key, `cubeStepSheetPosition`, holding a field
per layout (ADR 0004 defines the layouts):

- **Wide:** `{x, y}`, the panel's top-left in CSS px.
- **Phone:** `down`, how many px the sheet is slid below its resting position.
  The sheet stays attached to the bottom edge.

Each layout reads and writes only its own field; a missing or invalid field
means that layout's default. Written at drag end only, never while dragging
and never by a re-clamp.

**Clamping**, by pure functions in `src/controllers/panelPosition.js`,
testable in Node like `turnArbiter.js`, applied on open, on `resize` and on
rotation:

- **Wide:** `0 ≤ x ≤ viewport.width − panel.width` and
  `minY ≤ y ≤ viewport.height − headerHeight`, where `minY` is the bottom edge
  of `#controls`, measured at clamp time. The header (the drag handle) always
  stays on screen, and the top controls are never covered. When both cannot
  hold, `minY` wins.
- **Phone:** `0 ≤ down ≤ sheetHeight − headerHeight`. The sheet never rises
  above rest and its header stays visible.

**Defaults** (no stored field, and the target of Reset): bottom-centre on
wide, resting (`down = 0`) on phone.

**Keyboard.** With the header focused, arrow keys move the panel 16px per
press through the same clamps and save like a drag end: all four on wide,
Up/Down on phone.

## Rejected options

- **One position per orientation** — twice the state and two placements;
  only helps on the tablet.
- **Position as a fraction of the viewport** — "same relative place" is not
  "off the cube", since the cube is always centred; it needs clamping anyway.
- **Phone sheet keeps `{x, y}` with a "stay attached to the bottom" rule** —
  when the list grows the visible part changes by itself.
- **Forbid only overlap with the `#controls` rectangle (2D)** — collision
  resolution in the clamp, harder to test; the top-right holds the Controls
  help panel anyway.
- **Bottom-right or a per-size corner as the wide default** — covers Debug
  Info, still touches the cube on a 1024px tablet, and adds per-size logic for
  a position seen once per device.

## Consequences

- The panel can never become unreachable; Reset is a convenience, not a
  rescue.
- Rotating the tablet may push the panel to an edge instead of restoring a
  portrait-specific spot. Accepted.
- About 130px of vertical room is lost across the full width on wide screens.
  Accepted.
- The phone sheet cannot be raised above its natural height (max 50vh).
  Accepted.
- First open on each device still covers the cube until one drag: that drag
  is the feature, and it is remembered.
- Changing the stored format later means handling the old key; falling back to
  the default is acceptable since the value is cheap to redo.
