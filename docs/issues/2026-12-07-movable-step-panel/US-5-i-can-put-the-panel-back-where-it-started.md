---
title: 'US-5 - I can put the panel back where it started | Movable step panel'
labels: [enhancement]
milestone: Movable step panel
prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

## User Story

> As the person who moved the panel, I want a reset in its header, so I can return to the default position without dragging it back by hand.

**Depends on:** US-4.

## Acceptance Criteria

**FR-R-01 — wide layout: Reset appears once moved**

- On the wide layout, a text button labelled "Reset" with
  `aria-label="Reset panel position"` sits in the header. It is visible only
  while a `wide` position is stored.

**FR-R-02 — phone layout: ↺ is always there**

- On the phone layout, an icon button ↺ with
  `aria-label="Reset panel position"` sits next to ✕. It is always visible.
- It has `aria-disabled="true"` while no `down` is stored.

**FR-R-03 — what a reset does**

- Reset removes the current layout's field from `cubeStepSheetPosition`. If
  no field is left, it removes the key.
- The panel returns to that layout's default, with no inline position styles
  left on `#step-sheet`.
- Reset does not close the panel.
- After reset, focus moves to `#step-sheet-close`.

---
_Generated from PRD: [PRD-steps-panel-drag.md](../../lifecycle/steps-panel-drag/PRD-steps-panel-drag.md)_
