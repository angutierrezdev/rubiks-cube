---
title: 'US-6 - I can move and close the panel from the keyboard | Movable step panel'
labels: [enhancement]
milestone: Movable step panel
prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

## User Story

> As someone using a keyboard, I want to move the panel with the arrow keys and close it with Escape, so I don't need a pointer to operate it.

**Depends on:** US-4.

## Acceptance Criteria

**FR-K-01 — focusable header**

- `#step-sheet-header` has `tabindex="0"` and a visible focus outline.

**FR-K-02 — arrow keys move it in 16px steps**

- With the header focused on the wide layout, each arrow key moves the panel
  16px in its direction through `clampWide`, then saves as in FR-S-01.
- On the phone layout, Down increases `down` by 16 and Up decreases it,
  through `clampDown`. Left and Right do nothing.
- Arrow keys do nothing to the panel when the header is not focused, and
  they never trigger cube moves.

---
_Generated from PRD: [PRD-steps-panel-drag.md](../../lifecycle/steps-panel-drag/PRD-steps-panel-drag.md)_
