---
title: 'US-1 - The panel stays open while I practise | Movable step panel'
labels: [enhancement]
milestone: Movable step panel
prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

## User Story

> As the person practising a step, I want the panel to stay open when I touch or drag the cube, so I keep the instructions in view while doing the moves.

## Acceptance Criteria

**FR-C-01 — tapping outside does not close the panel**

- A `pointerdown` anywhere outside `#step-sheet`, including on the cube
  canvas, leaves `#step-sheet.hidden === false`.
- The document-level `pointerdown` listener that closed the panel is removed
  from `src/app.js`, along with its comment.

**FR-C-02 — explicit close still works**

- Clicking `#step-sheet-close` sets `#step-sheet.hidden === true`.
- Clicking `#stepsBtn` while the panel is open hides it. Clicking it again
  shows it.

**FR-C-03 — Escape closes the panel**

- With the panel open, pressing Escape sets `#step-sheet.hidden === true`,
  wherever focus is.
- With the panel closed, Escape does nothing to it.
- R, U, D, L, F and B still perform cube moves while the panel is open.

---
_Generated from PRD: [PRD-steps-panel-drag.md](../../lifecycle/steps-panel-drag/PRD-steps-panel-drag.md)_
