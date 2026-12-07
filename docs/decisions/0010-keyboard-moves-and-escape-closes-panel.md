---
adr: 0010
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-07
---

# 0010 — Arrow keys move the panel from its header; Escape closes it

## Context

The prototype review found the panel can be moved only with a pointer, and
proposed keyboard operation. ADR 0003 limits closing to ✕ and the Steps
button, so an Escape close needs recording rather than slipping in through the
PRD. The app's only global key handler (`src/app.js`, cube moves R U D L F B)
uses neither arrows nor Escape.

## Decision

- `#step-sheet-header` is focusable. With it focused, arrow keys move the
  panel in 16px steps: all four on the wide layout, Up/Down changing the
  slide-down offset on the phone layout (ADR 0006). Each step is clamped and
  saved like a drag end.
- Escape closes the panel when it is open. This is an explicit close and
  extends ADR 0003's list: ✕, the Steps button, Escape. Tapping outside still
  does not close it.

## Rejected options

- **Escape only** — the panel still cannot be moved without a pointer.
- **No keyboard support** — pointer-only operation.

## Consequences

- More criteria and more manual checks; arrows are scoped to the focused
  header so they never compete with cube moves.
- Width stays 440px on the wide layout, as in `src/styles.css` today; the
  prototype's 360px was a mock value, not a decision.
