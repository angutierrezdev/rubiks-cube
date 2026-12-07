# Inbox — build

Drained into `PRD-steps-panel-drag.md` on 2026-12-07. The items came from the
`app-ui-design-expert` review of the accepted prototype.

**Drag threshold** → FR-D-02 (US-2); also FR-S-01 (a tap saves nothing).

**Touch target size in the header** → FR-D-05 (US-2), 44×44 on both layouts.

**Focus after reset** → FR-R-03 (US-5), focus moves to `#step-sheet-close`.

**Keyboard operation** → decided in ADR 0010 (arrows + Escape), then
FR-C-03 (US-1) and FR-K-01/02 (US-6).

**Panel width** → decided by the owner: 440px, unchanged from
`src/styles.css`; recorded in ADR 0010's consequences and FR-D-05.

**Phone ↺ when nothing is saved** → FR-R-02 (US-5), `aria-disabled`.
