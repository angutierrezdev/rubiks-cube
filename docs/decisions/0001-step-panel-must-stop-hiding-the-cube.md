---
adr: 0001
idea: steps-panel-drag
gate: problem
status: accepted
date: 2026-12-06
---

# 0001 — The step panel must stop hiding the cube, remembered per device

## Context

The "Solve step by step" panel (`#step-sheet`) has a fixed position: a
centred 440px floating panel at the bottom on screens ≥601px, a full-width
bottom sheet below that (`src/styles.css:182`, `:493`). While practising a
step it covers the lower half of the cube — the faces being worked on.

The only user is the repo owner, practising on a tablet and on a desktop.
Today's workaround is to **close the panel**, do the moves, and reopen it,
which loses the step instructions exactly when they are needed. The problem
is real, not merely plausible.

## Decision

The panel becomes movable by drag and drop, and its position is remembered
**per device only** — the tablet and the desktop each keep their own, with no
sync between them. Per-device storage matches what the app already does for
solve speed and zoom (`localStorage`, `src/app.js:370`, `:397`).

**Success, observable and personal:** on each device, a full step can be
practised without closing the panel, and after a reload the panel reopens
where it was left on that device. Verified once on the tablet and once on the
desktop; then the idea is done.

## Rejected options

- **"It's a per-device annoyance" as the problem statement** — a symptom of
  the panel covering the cube, not a separate problem.
- **"Layout preference" as the problem statement** — no done-condition, and
  scope grows (resize, docking, minimise).
- **Success = "it remembers the position"** alone — does not prove the panel
  stopped being closed, which is the actual cost.
- **Success including "never off-screen on rotate/resize"** — not adopted as a
  success criterion; parked to the `architecture` inbox as a risk instead.

## Consequences

- Done is checkable in minutes on two devices; the idea can be declared
  finished.
- A stored position can end up off-screen after rotation or window resize.
  That is not part of success, but it is a known risk handed to
  `architecture`.
