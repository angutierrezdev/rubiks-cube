---
title: 'US-2 - I can drag the panel by its header on tablet and desktop | Movable step panel'
labels: [enhancement]
milestone: Movable step panel
prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

## User Story

> As the person practising on a tablet or desktop, I want to drag the panel by its header, so I can put it where it does not cover the cube.

## Acceptance Criteria

**FR-D-01 — the header is the drag handle, marked as one**

- On the wide layout, `#step-sheet-header` shows a ⠿ glyph before the title
  and uses `cursor: grab` (`grabbing` while dragging).
- A pointer drag starting on the header moves `#step-sheet` by the pointer's
  delta. It uses Pointer Events, so mouse, touch and pen all work.
- The drag keeps tracking when the pointer leaves the header mid-drag
  (pointer capture).
- A pointer down on a button inside the header does not start a drag, and
  the button's click still fires.
- A drag starting on the step list or the instructions does not move the
  panel, and step items stay tappable.

**FR-D-02 — movement threshold**

- A drag starts only once the pointer has moved at least 6px from where it
  went down.
- A pointerdown and pointerup under that distance moves nothing, saves
  nothing and shows no Reset.

**FR-D-03 — the panel stays reachable and below the controls**

- During a drag the position passes through `PanelPosition.clampWide`, which
  keeps the panel's top at or below the bottom edge of `#controls` and keeps
  the header inside the viewport.

**FR-D-04 — `clampWide` is pure**

- `clampWide(position, panel, viewport, minY)` takes
  `position = {x, y}` (the panel's top-left in CSS px),
  `panel = {width, headerHeight}` and `viewport = {width, height}`. It
  returns a new `{x, y}` and does not mutate its input.
- The result satisfies `0 ≤ x ≤ viewport.width − panel.width` and
  `minY ≤ y ≤ viewport.height − panel.headerHeight`.
- When `panel.width > viewport.width`, `x = 0`. When
  `minY > viewport.height − panel.headerHeight`, `y = minY`.
- An in-bounds position is returned unchanged.
- The module loads in Node with no DOM: `require` succeeds and every export
  runs.

**FR-D-05 — width and touch targets**

- On the wide layout the panel stays 440px wide, as `src/styles.css` has it
  today.
- Every button in the header is at least 44×44 CSS px, on both layouts.

**FR-D-06 — the new file is shipped**

- `src/controllers/panelPosition.js` is listed in the three places production
  needs: an `uglifyjs` line in `.github/workflows/deploy.yml`, `urlsToCache`
  in `sw.js`, and a `<script>` tag in `index.html` before `src/app.js`.
- `version.js` is bumped, so installed PWAs pick up the new files.

---
_Generated from PRD: [PRD-steps-panel-drag.md](../../lifecycle/steps-panel-drag/PRD-steps-panel-drag.md)_
