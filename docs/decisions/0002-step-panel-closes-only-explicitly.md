---
adr: 0002
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0002 — The step panel closes only explicitly: ✕, the Steps button or Escape

## Context

`src/app.js` closed `#step-sheet` on any `pointerdown` outside it (commit
`a3e081b`, "so the cube animation underneath is visible"). Practising means
touching or dragging the cube, which is an outside pointerdown, so the panel
closed on every move — even after being dragged aside. With that behaviour
ADR 0001's success criterion cannot be met. The tap-outside close was itself a
workaround for the panel hiding the cube; dragging replaces that reason.

The app's only global key handler (cube moves R U D L F B) uses neither
arrows nor Escape.

## Decision

Remove the tap-outside close. The panel closes only through ✕, by toggling
the Steps button, or with **Escape** while it is open, wherever focus is. Same
rule on every device and in every panel position.

## Rejected options

- **Keep tap-outside close only while the panel is at its default position**
  — the same gesture would do two things depending on invisible state.
- **Keep tap-outside close unchanged** — every move on the cube closes the
  panel, so the success criterion is impossible.
- **No keyboard close** — pointer-only operation.

## Consequences

- Reverses deliberate behaviour from `a3e081b`; its code comment goes with it.
- On phones the sheet keeps covering part of the cube until it is slid down
  (ADR 0004); the quick dismiss is gone, ✕ and Escape remain.
- Cheap to reverse: one event listener.
