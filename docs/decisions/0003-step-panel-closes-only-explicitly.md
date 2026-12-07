---
adr: 0003
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0003 — The step panel closes only on ✕ or the Steps button

## Context

`src/app.js` closes `#step-sheet` on any `pointerdown` outside it (commit
`a3e081b`, "so the cube animation underneath is visible"). Practising a step
means touching or dragging the cube, which is an outside pointerdown, so the
panel closes on every move — even after being dragged aside. With that
behaviour ADR 0001's success criterion (practise a full step without closing
the panel) cannot be met. The tap-outside close was itself a workaround for
the panel hiding the cube; dragging replaces that reason.

## Decision

Remove the tap-outside close. The panel closes only through the ✕ button or
by toggling the Steps button. Same rule on every device and in every panel
position.

## Rejected options

- **Keep tap-outside close only while the panel is at its default position**
  — the same gesture would do two different things depending on invisible
  state, and both states would need testing.
- **Keep tap-outside close unchanged** — makes the success criterion
  impossible: every move on the cube closes the panel.

## Consequences

- Reverses deliberate behaviour from `a3e081b`; the code comment explaining
  it goes with it.
- On phones (≤600px) the full-width sheet keeps covering part of the cube
  until it is dragged; users who relied on the quick dismiss must use ✕.
- Cheap to reverse: one event listener.
