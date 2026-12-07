---
adr: 0005
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0005 — On phones (≤600px) the sheet drags vertically only

## Context

At ≤600px `#step-sheet` is a full-width bottom sheet (max 50vh), so it has
no horizontal room to move. ADR 0003 removed the tap-outside close, which
leaves phones with the sheet covering the cube and only ✕ as an exit.

## Decision

On ≤600px the sheet is draggable on the vertical axis only, using the same
gesture (grab the header), the same per-device storage and the same viewport
clamp as ADR 0004. Above 600px the floating panel drags on both axes.

## Rejected options

- **No drag on phones** — phones lose the quick dismiss (ADR 0003) and get
  nothing back.
- **Turn the phone sheet into a narrow floating panel** — a 440px panel does
  not fit a 375px phone; it needs a content redesign, outside ADR 0002's
  scope.

## Consequences

- Relief on phones is partial: a full-width sheet at up to 50vh still covers
  some of the cube wherever it sits.
- The clamp function takes the axis constraint as input, so one pure function
  serves both layouts.
- One more layout to verify, on a device outside ADR 0001's success check.
- Findings recorded for `build`, not decisions: `#step-sheet` is a sibling of
  the cube `#container` (index.html:51, :67), so pointer events on the panel
  never reach the cube's mouse/touch handlers. The header is the drag handle;
  the ✕ button inside it must keep working as a click.
