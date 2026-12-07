---
adr: 0009
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-07
---

# 0009 — On wide screens the panel cannot rise above the top controls

## Context

ADR 0004's clamp allows the panel's top at `y = 0`. `#step-sheet` sits above
`#controls` in z-order (150 vs 100 in `src/styles.css`), so on wide screens it
can cover Scramble, Solve, Reset and Steps. The panel stays closable through ✕,
so ADR 0004's "never unreachable" holds; the main controls do not. On phones
there is no overlap: under ADR 0006 the sheet never rises above its resting
position, whose top is at mid-screen, below the controls.

## Decision

On the wide layout the clamp's minimum `y` is the bottom edge of `#controls`
(plus a small gap), measured at clamp time and passed into `clamp` as a
number. The rule ignores `x`: it applies across the full width.

## Rejected options

- **Forbid only overlap with the `#controls` rectangle (2D)** — `clamp` would
  have to resolve rectangle collisions and choose a push direction; harder to
  test, and the top-right is taken by the Controls help panel anyway.
- **Allow covering the controls** — Scramble and Solve unusable until the
  panel is moved.

## Consequences

- About 130px of vertical room is lost across the full width, including the
  right side. Accepted.
- `clamp` takes a `minY` input; Node tests cover it with a non-zero value so a
  hard-coded `0` cannot pass.
- Phones are unaffected (ADR 0006).
