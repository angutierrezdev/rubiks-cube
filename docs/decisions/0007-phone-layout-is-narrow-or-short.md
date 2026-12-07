---
adr: 0007
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0007 — The phone layout applies when the viewport is narrow or short

## Context

ADR 0005 picks the phone layout (full-width bottom sheet, vertical drag, grip
bar + ↺) by width only, ≤600px, matching `src/styles.css`. The prototype review
found that a landscape phone (e.g. 844×390) gets the floating wide-screen panel
— up to ~273px tall in 390px — with no grip bar, against the accepted design
(grip bar on phones, ⠿ header on tablet/desktop).

This refines the breakpoint in ADR 0005; the rest of it stands.

## Decision

The phone layout applies when `(max-width: 600px), (max-height: 500px)`
matches. That exact media query string is the single definition: the CSS uses
it for the step panel's phone rules, and JS reads it through `matchMedia` to
pick the drag axis and stored field (ADR 0006). They cannot disagree.

## Rejected options

- **`pointer: coarse`** — tablets are touch devices too, so they would get the
  phone sheet and grip bar, contradicting the accepted tablet/desktop design.
- **Width only** — a landscape phone gets a panel that nearly fills the
  screen and lacks the phone handle.

## Consequences

- Tablets stay on the wide layout in both orientations (their height exceeds
  500px).
- A desktop window shorter than 500px also gets the bottom sheet. Accepted.
- On a landscape phone the full-width sheet spans the whole width; with
  max 50vh it covers the lower half until slid down (ADR 0006).
- Only the step panel's rules move to the new query; other `max-width: 600px`
  rules in `src/styles.css` (controls, status panel) are untouched.
