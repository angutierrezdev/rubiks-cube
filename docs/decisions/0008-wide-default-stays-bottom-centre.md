---
adr: 0008
idea: steps-panel-drag
gate: architecture
status: accepted
date: 2026-12-07
---

# 0008 — On wide screens the default position stays bottom-centre

## Context

ADR 0004 keeps today's default: on wide screens the panel floats centred at
the bottom. The prototype review noted that this default still covers the
lower half of the cube until the first drag, so ADR 0001's problem persists on
first open. In the real app the corners are taken: Controls top-right, Debug
Info bottom-right, status and the speed/zoom sliders bottom-left, and the
~430px-tall panel fits no corner without covering one of them.

## Decision

Keep bottom-centre as the wide-screen default and the target of Reset. The
feature is "drag it once per device and it stays", so the default is seen on a
device's first open and after Reset only.

## Rejected options

- **Bottom-right corner** — covers Debug Info, and on a 1024px landscape
  tablet a 440px panel at the right edge still touches the cube.
- **Pick a corner by viewport size** — new per-size logic, harder to test, for
  a position seen once per device.

## Consequences

- First open on each device still covers the cube until one drag. Accepted:
  that drag is the feature, and it is remembered (ADR 0004).
- Reset returns to a familiar place that covers no other panel.
