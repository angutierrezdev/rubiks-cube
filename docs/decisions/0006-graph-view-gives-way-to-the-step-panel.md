---
adr: 0006
idea: graph-view
gate: architecture
status: accepted
date: 2026-12-27
---

# 0006 — The graph view reads the cube, never drives it, and gives way to the step panel

## Context

ADR 0005 asks for a look-only diagram in sync with every turn, on tablet and
desktop. Turns run through three separate paths (touch, mouse, and the
animation queue in `cube.js`), and overlapping them has caused serious bugs
before. The step panel can be dragged anywhere below the controls (ADR 0003)
and its place is remembered, so any fixed place for the diagram will sometimes
be covered. Every corner of the wide layout already holds a panel.

Three placements were compared in a working prototype: beside the cube under
the controls, in the bottom-right corner, and splitting the screen in half. The
user leaned to the corner, because the steps often sit on the left.

## Decision

**Reading, not driving.** Each frame the diagram is drawn from two things: the
logical `CubeState` and the turn in progress, if any, as `{axis, layer, angle}`.
It holds no cube state of its own and takes no pointer events, so a drag that
starts on it reaches the cube.

**Placement.** The cube never moves. The diagram takes the first spot the step
panel leaves free: bottom right, top right, then left under the controls. If all are
partly covered, it takes the least covered. Debug Info and the Controls help
hide only while the diagram would cover them. It re-places itself when the step panel opens, closes,
is dropped, changes size, or the window changes; during a drag it waits.

**Size.** Up to 300px, and small enough to fit beside the step panel's default
place when at least 240px remains.

**Where it exists.** Wide layout only, by `PanelPosition.PHONE_QUERY`
(ADR 0004). On/off is remembered per device in `localStorage` as
`cubeGraphView`; a device with nothing stored starts off.

**Order on the circles.** Layer +1 is the inner circle. Stickers that touch on
the cube are then neighbours along a circle. The reference image orders each
face the other way round; the 54 points are the same.

## Rejected options

- **Beside the cube, under the controls** — collides with a step panel kept on
  the left, and shrinks the cube to 61% on a portrait tablet.
- **Half and half** — the largest diagram, but the cube shrinks or moves.
- **A fixed corner** — on a portrait tablet the step panel's default place
  already covers it.
- **Dragging the diagram** — a non-goal in ADR 0005, and a second remembered
  position to keep reachable.
- **Staying put while the current spot is free** — fewer moves, but closing the
  steps would leave the Controls help hidden for no visible reason.
- **Updating the diagram from move events** — a drag has no event until it
  lands, so the diagram would jump instead of following the finger.

## Consequences

- A new way to turn a layer must show up in `getLiveTurn()` in `src/app.js`, or
  the diagram jumps when that turn lands. It still ends up correct.
- The switch adds a row to `#controls`, which is the step panel's upper limit
  (ADR 0003): on the wide layout the panel loses 54px of vertical room.
- On a portrait tablet the diagram covers a small part of the cube's edge.
- Strong browser zoom makes a desktop window match the phone query, so the
  switch and the diagram go away there (WCAG 1.4.4). Accepted: the diagram adds
  nothing that rotating the cube does not show, and ADR 0004 already treats such
  windows as phones.
- The stickers differ only by colour, like the 3D cube's. Not addressed here.
- In windows under about 660px high the left spot can touch the Front Face box.
- The user leaned to the corner without explicitly confirming that the diagram
  moves by itself. Fixing it in place means `choose` returning the first spot.
