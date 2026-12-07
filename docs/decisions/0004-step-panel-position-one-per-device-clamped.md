---
adr: 0004
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0004 — One stored panel position per device, in pixels, clamped to the viewport

## Context

ADR 0001 requires the panel position to be remembered per device. The stored
value lives in each device's `localStorage`, so its format is the one part of
this feature that is awkward to change later: a new format must read or
discard the old one. A position saved in landscape or in a large window can
fall outside the viewport after rotation or resize, leaving the panel
unreachable (raised in the `problem` gate, parked to this gate's inbox).

## Decision

- Store **one** position per device, in CSS pixels, in `localStorage` — the
  same mechanism as solve speed (`cubeSolveSpeed`) and zoom
  (`cubeZoomDistance`).
- **Clamp** the position to the viewport on load, on `resize` and on
  orientation change, so the panel header (the drag handle) is always
  on-screen and grabbable.
- The clamp is a **pure function** (viewport size, panel size, stored
  position → position), testable in Node without a DOM, like
  `src/controllers/turnArbiter.js`.
- An unreadable or missing stored value falls back to the default position,
  as speed and zoom already do.

## Rejected options

- **One position per orientation** — twice the state and two placements to
  make; only helps on the tablet.
- **Position as a fraction of the viewport** — "same relative place" is not
  "off the cube": the cube is always centred, so a proportion that cleared it
  in landscape can land on it in portrait; it needs clamping anyway.

## Consequences

- Rotating the tablet may push the panel to an edge instead of restoring a
  portrait-specific spot. Accepted.
- The panel can never become unreachable. The reset-to-default from ADR 0002
  stays in scope regardless — it is a convenience now, not a rescue.
- Changing the stored format later means handling the old key; a new key name
  with fallback to default is acceptable since the value is cheap to redo.
