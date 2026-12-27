---
adr: 0005
idea: graph-view
gate: problem
status: accepted
date: 2026-12-26
---

# 0005 — The graph view shows the whole cube without rotating it; look-only, on tablet and desktop

## Context

The 3D cube shows three faces at a time, so while practising a step the owner
has to rotate it to find a piece on the other three. Nothing in the app shows
how the layers relate to each other either.

The reference is a diagram seen in short videos: nine circles, one per layer,
crossing at 54 points, one per sticker. A turn slides 12 stickers along their
circle.

The only user is the repo owner, practising on a tablet and a desktop
(ADR 0001).

## Decision

Add a flat view of the cube that moves in sync with the 3D one. It serves two
purposes together: **seeing the hidden faces while practising**, and
**understanding the cube's structure**.

**Success, observable and personal:** practise one full step without rotating
the cube to look for a piece. Verified once on the tablet and once on the
desktop; then the idea is done.

**In scope:** the diagram, in sync with every turn, and a switch that shows it.
It is off until the user turns it on. The look follows the first reference
image: light background, thin rings, clean outlines.

**Non-goals:**

- Phones. The switch does not appear there.
- Turning layers from the diagram. It is look-only.
- A "moves from solved" counter.
- The graph of all cube states.
- Dragging or resizing the diagram.

## Rejected options

- **An unfolded cross** — easier to read and enough for the hidden faces, but
  it does not show how layers move, which is the second purpose.
- **"It looks good" as the purpose** — offered and not chosen; hard to evaluate.
- **Success = following one turn in both drawings** — proves understanding, not
  that the view helps while practising.
- **Success = still using it after a month** — keeps the idea open for a month
  and the app does not record usage.
- **Including phones** — a portrait phone has no free space. The cube would
  shrink to about half, and on a 375x667 screen the diagram would be ~142px.
- **Turning from the diagram** — one more way to turn, in an app where
  simultaneous turns already caused serious bugs, and success does not need it.
- **The moves counter** — an exact distance needs an optimal solver; the
  current solvers only give an upper bound.

## Consequences

- The idea rests on one untested assumption: that 54 points on circles can be
  read fast enough to replace rotating the cube. Passed to `prototype`, the
  cheapest place to find out.
- If that turns out false, the cross is the option to reopen.
- Someone practising on a phone gets nothing from this version.
