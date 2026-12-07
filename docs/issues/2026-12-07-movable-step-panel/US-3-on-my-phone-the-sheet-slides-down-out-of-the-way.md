---
title: 'US-3 - On my phone the sheet slides down out of the way | Movable step panel'
labels: [enhancement]
milestone: Movable step panel
prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

## User Story

> As someone using a phone, I want to slide the full-width sheet down by its grip bar, so I can uncover part of the cube without closing the panel.

**Depends on:** US-2.

## Acceptance Criteria

**FR-P-01 — one definition of the phone layout**

- `panelPosition.js` exports
  `PHONE_QUERY = '(max-width: 600px), (max-height: 500px)'`. `src/app.js`
  decides the layout with `matchMedia(PanelPosition.PHONE_QUERY)`.
- The step panel's phone rules in `src/styles.css` use that exact query
  string. A Node test reads `src/styles.css` and asserts the string appears
  there verbatim.
- At 844×390 (landscape phone) the phone layout applies. At 768×1024 and
  1024×768 (tablet) the wide layout applies.

**FR-P-02 — phone handle**

- On the phone layout a grip bar sits above the header. The grip bar and the
  header both start a drag (with the FR-D-02 threshold), and the ⠿ glyph is
  not shown.
- The sheet stays full-width and attached to the bottom edge, with
  `left: 0; right: 0`.

**FR-P-03 — the sheet only slides down**

- `clampDown(down, panel)` with `panel = {height, headerHeight}` returns
  `max(0, min(down, panel.height − panel.headerHeight))`.
- Dragging up from the resting position does not move the sheet above it.
  Dragging down moves it until only the header is visible.
- When the step list changes the sheet's height, the stored `down` is kept
  and re-clamped, so the visible part does not change by itself.

---
_Generated from PRD: [PRD-steps-panel-drag.md](../../lifecycle/steps-panel-drag/PRD-steps-panel-drag.md)_
