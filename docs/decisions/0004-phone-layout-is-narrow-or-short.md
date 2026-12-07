---
adr: 0004
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-06
---

# 0004 — Phone layout: narrow or short viewports get a bottom sheet that slides down

## Context

On phones `#step-sheet` is a full-width bottom sheet (max 50vh), so it has no
horizontal room to move. ADR 0002 removed the tap-outside close, which would
leave phones with the sheet covering the cube and only ✕ or Escape as a way
out. Picking the phone layout by width alone (≤600px) gives a landscape phone
(e.g. 844×390) the floating wide panel — up to ~273px tall in 390px — with no
grip bar, against the accepted design (grip bar on phones, ⠿ header on tablet
and desktop).

## Decision

- The phone layout applies when `(max-width: 600px), (max-height: 500px)`
  matches. That exact string is the single definition: CSS uses it for the
  step panel's phone rules, and JS reads it through `matchMedia` as
  `PanelPosition.PHONE_QUERY`. A Node test checks they match.
- On the phone layout the sheet is dragged by a grip bar above the header or
  by the header, vertically only, as a slide-down offset (ADR 0003).
- Everywhere else the floating panel drags on both axes by its header.

## Rejected options

- **No drag on phones** — phones lose the quick dismiss and get nothing back.
- **A narrow floating panel on phones** — a 440px panel does not fit a 375px
  phone; it needs a content redesign, outside ADR 0001's scope.
- **`pointer: coarse`** — tablets are touch devices too and would get the
  phone sheet, contradicting the accepted tablet design.
- **Width only** — a landscape phone gets a panel that nearly fills the screen
  and lacks the phone handle.

## Consequences

- Relief on phones is partial: a full-width sheet still covers some of the
  cube wherever it sits.
- Tablets stay on the wide layout in both orientations (taller than 500px).
- A desktop window shorter than 500px also gets the bottom sheet. Accepted.
- Only the step panel's rules move to the new query; other `max-width: 600px`
  rules in `src/styles.css` are untouched.
- `#step-sheet` is a sibling of the cube `#container`, so pointer events on
  the panel never reach the cube's mouse and touch handlers.
