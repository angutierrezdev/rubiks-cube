---
adr: 0001
idea: steps-panel-drag
gate: problem
status: accepted
date: 2026-12-06
---

# 0001 — The step panel must stop hiding the cube; one panel, moved and remembered per device

## Context

The "Solve step by step" panel (`#step-sheet`) has a fixed position: a centred
440px floating panel at the bottom on wide screens, a full-width bottom sheet
on phones. While practising a step it covers the lower half of the cube — the
faces being worked on.

The only user is the repo owner, practising on a tablet and on a desktop.
Today's workaround is to **close the panel**, do the moves and reopen it,
which loses the instructions exactly when they are needed. The problem is
real, not merely plausible.

## Decision

The panel becomes movable by drag and drop, and its position is remembered
**per device only** — the tablet and the desktop each keep their own, with no
sync. That matches what the app already does for solve speed and zoom
(`localStorage`).

**Success, observable and personal:** on each device, a full step can be
practised without closing the panel, and after a reload the panel reopens
where it was left on that device. Verified once on the tablet and once on the
desktop; then the idea is done.

**In scope:** drag `#step-sheet`, remember its position per device, and a way
to **reset it to the default position**.

**Non-goals:**

- Syncing the position across devices.
- Resizing, minimising or collapsing the panel.
- Making any other panel draggable (Controls, Debug, status/sliders). None of
  them hides the cube; dragging them is a new idea with its own framing.

## Rejected options

- **"Per-device annoyance" or "layout preference" as the problem** — the first
  is a symptom of the panel covering the cube; the second has no
  done-condition and grows scope.
- **Success = "it remembers the position"** alone — does not prove the panel
  stopped being closed, which is the actual cost.
- **Success including "never off-screen on rotate/resize"** — a risk, not a
  success criterion; handed to `architecture` (settled in ADR 0003).
- **No reset** — a panel left somewhere awkward could only be recovered by
  clearing site data.

## Consequences

- Done is checkable in minutes on two devices; the idea can be declared
  finished.
- The reset is the only addition beyond the literal request.
