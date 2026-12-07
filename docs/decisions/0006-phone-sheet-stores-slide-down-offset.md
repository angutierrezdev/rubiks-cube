---
adr: 0006
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0006 — On phones the sheet stores how far it slid down, and only slides down

## Context

ADR 0004 stores the panel's top-left in px; ADR 0005 applies the same clamp to
the phone sheet on the vertical axis. The prototype review found that on
phones a growing step list makes a top-anchored sheet run past the bottom
edge, and dragging it up leaves a square-cornered sheet floating mid-screen.
Nothing is built yet, so no stored values exist and changing the format is
free (ADR 0004's consequences anticipated a format change).

This refines ADRs 0004 and 0005 for the ≤600px layout only. Everything else in
them stands.

## Decision

- On ≤600px the sheet stays attached to the bottom edge. Its position is
  `down`: how many px it is slid below its resting position.
- `0 ≤ down ≤ sheetHeight − headerHeight`: it can never rise above its resting
  position, and the header always stays visible.
- Stored in the same `localStorage` key (`cubeStepSheetPosition`) as its own
  field. Wide screens keep `{x, y}` from ADR 0004. Each layout reads only its
  own field; a missing or invalid field falls back to that layout's default.

## Rejected options

- **Keep `{x, y}` from the top, add a "stay attached to the bottom" rule** —
  one data shape, but when the list grows the visible part changes by itself,
  so "where I left it" is not kept.
- **Leave ADR 0004 as is on phones** — the sheet can run off the bottom and
  float with square corners.

## Consequences

- The stored value has two shapes by layout; `PanelPosition.parse` validates
  each field independently.
- The phone sheet cannot be raised above its natural height (max 50vh). Accepted.
- `clamp` gains a phone branch over `down` instead of `y`; the PRD's FR-P-01
  and FR-S-01/02 change accordingly.
