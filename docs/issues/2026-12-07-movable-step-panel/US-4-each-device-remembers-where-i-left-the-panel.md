---
title: 'US-4 - Each device remembers where I left the panel | Movable step panel'
labels: [enhancement]
milestone: Movable step panel
prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

## User Story

> As the person using both a tablet and a desktop, I want each device to reopen the panel where I last left it there, so I set it up once per device.

**Depends on:** US-2, US-3.

## Acceptance Criteria

**FR-S-01 — saved at drag end, per layout field**

- At drag end (and after each arrow-key step, US-6), the position is written
  to `localStorage` under `cubeStepSheetPosition` as JSON.
  - The wide layout writes `x` and `y`.
  - The phone layout writes `down`.
  - Fields belonging to the other layout are preserved.
- Nothing is written during a drag, or by a tap under the FR-D-02 threshold.
- No network request carries the position.

**FR-S-02 — `parse` validates each field on its own**

- `PanelPosition.parse(raw)` returns `{wide, down}`:
  - `wide` is `{x, y}` when both are finite numbers, else `null`.
  - `down` is a finite number ≥ 0, else `null`.
- `null`, non-JSON input or a non-object returns `{wide: null, down: null}`.
- A `null` field means the default position for that layout: bottom-centre
  on wide (ADR 0003), resting (`down = 0`) on phone.

**FR-S-03 — restored on open, re-clamped on resize**

- After a reload, opening the panel places it at the stored position for the
  current layout, clamped to the current viewport.
- On `resize` (which also fires on rotation), the panel is re-clamped. If the
  layout changed, it switches to that layout's own stored field or default.
- A re-clamp never writes to `localStorage`.

---
_Generated from PRD: [PRD-steps-panel-drag.md](../../lifecycle/steps-panel-drag/PRD-steps-panel-drag.md)_
