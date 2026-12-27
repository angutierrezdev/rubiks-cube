---
prd: graph-view-flat-diagram
idea: graph-view
date: 2026-12-27
---

# PRD — Graph view, the whole cube at a glance

## Context

The 3D cube shows three faces at a time, so finding a piece while practising
means rotating it. This epic adds an optional flat diagram: nine circles, one
per layer, crossing at 54 points, one per sticker (ADR 0005). It reads the cube
and gives way to the step panel (ADR 0006). The accepted layout is the corner
one in `docs/lifecycle/graph-view/prototypes/graph-view.html`.

**Success (ADR 0005):** on the tablet and on the desktop, a full step can be
practised without rotating the cube to look for a piece.

## Out of scope

- **Phones.** No free space beside the cube (ADR 0005).
- **Turning layers from the diagram**, a **moves-from-solved counter**, the
  **graph of all states**, and **dragging or resizing the diagram** (ADR 0005).

## Components

One component, the static web app. Two new pure modules, both testable in Node:
`src/core/stickerGraph.js` (where each sticker sits, at rest and mid-turn) and
`src/controllers/graphPlacement.js` (where the panel goes).
`src/rendering/graphView.js` draws the SVG and `src/app.js` wires them.

## US-1 — I can turn the diagram on and off

> As the person practising, I want a switch for the diagram, so it is there only when I ask for it.

**Acceptance criteria**

**FR-T-01 — the switch**

- `#graphSwitch` has `role="switch"` and its `aria-checked` matches what is shown.
- With nothing stored the diagram is hidden. The choice survives a reload.
- With the switch focused, R, U, D, L, F and B still turn the cube.

**FR-T-02 — phones**

- When `PanelPosition.PHONE_QUERY` matches, neither the switch nor the diagram
  shows, even if this device stored "on".

## US-2 — The diagram shows the cube, turn by turn

> As the person practising, I want the diagram to match the cube at every moment, so I can trust it instead of rotating.

**Acceptance criteria**

**FR-G-01 — geometry**

- 54 points, 12 on each of nine circles, none overlapping.
- Two neighbours along a circle are neighbours on the cube.

**FR-G-02 — turns**

- Every turn of every layer, a quarter or a half, either way, ends exactly
  where `CubeState.applyRotation` puts the stickers, and moves without jumps.
- The turning layer's circle is highlighted while it turns, and only then.
- This holds for scrambles, solves, keys, and touch and mouse face turns.

**FR-G-03 — look-only**

- A drag that starts on the diagram rotates the cube.

## US-3 — The diagram and the step panel live together

> As the person practising with the steps open, I want the diagram to stay clear of the panel wherever I put it, so I can see both.

**Depends on:** US-1.

**Acceptance criteria**

**FR-P-01 — placement**

- With the step panel closed or at its default place, nothing overlaps the
  diagram at 768x1024, 1024x768 and 1280x720.
- Wherever the panel is dropped, the diagram takes a free spot if there is one.
  Otherwise at most 15% of it is covered.
- It does not move while the panel is being dragged.

**FR-P-02 — it hides only what it replaces**

- Debug Info and the Controls help are hidden while the diagram would cover
  them, and shown otherwise.

## US-4 — The new files reach production

> As the person with the app installed, I want the update to arrive whole, so the app does not break.

**Acceptance criteria**

**FR-S-01 — shipping**

- The three new files are in `index.html`, `sw.js` and `deploy.yml`, and
  `version.js` is bumped.

## Verification

`tests/test-graph-view.js` runs in `.github/workflows/tests.yml` and covers
FR-G-01, the motion and highlight in FR-G-02, `cube.js` exposing its turn, FR-P-01's placement and FR-S-01's file lists.

Criteria whose green could survive wrong code, and the mutation that must fail:

- **FR-G-01 order.** Points can be distinct yet in the wrong order, as in the
  reference image. Mutation: flip the sign in `layerRadius`.
- **FR-G-02 direction.** A turn the wrong way round the circle still ends in the
  right place, without jumps. Only the check that a full turn is one lap sees it.
  Mutation: reverse the sweep.
- **FR-P-01.** A rule that always picks the first spot passes with the panel
  closed. Mutation: make `choose` return the first spot.

**Checked in Chrome, not in CI:** FR-T-01, FR-T-02, FR-G-03, FR-P-02, and that
`getLiveTurn()` in `src/app.js` follows drags, touch, scrambles, solves and keys. **By hand on the real devices:** ADR 0005's success criterion.
