---
adr: 0002
idea: steps-panel-drag
gate: problem
status: accepted
date: 2026-12-06
---

# 0002 — Step panel drag: one panel, moved and remembered, nothing else

## Context

ADR 0001 fixed the problem (the step panel hides the cube, so it gets closed
mid-practice) and the success criterion. A first version with no stated
non-goals has no edges; the screenshot that started this also shows the
Controls and Debug panels taking space, which makes "drag everything" the
obvious temptation.

## Decision

**In scope:** drag the `#step-sheet` panel, remember its position per device,
and offer a way to **reset it to the default position**.

**Non-goals for this version:**

- Syncing the position across devices.
- Resizing the panel.
- Minimising or collapsing the panel.
- Making any other panel draggable (Controls, Debug, status/sliders).

## Rejected options

- **Same non-goals without a reset** — if the panel ends up somewhere it
  cannot be grabbed, the only recovery would be clearing site data.
- **Only excluding sync, other panels draggable too** — no other panel hides
  the cube, so it does not serve the recorded problem; it is scope growing
  because it is interesting.

## Consequences

- The reset is the only addition beyond the literal request. If
  `architecture` guarantees the panel can never become unreachable, the reset
  may be revisited there, but it stays in scope until an ADR says otherwise.
- Requests to drag other panels are a new idea with its own problem framing,
  not an extension of this one.
