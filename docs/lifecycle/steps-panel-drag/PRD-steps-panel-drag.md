---
prd: steps-panel-drag-movable-panel
idea: steps-panel-drag
date: 2026-12-07
---

# PRD — Movable step panel, remembered per device

## Context

The "Solve step by step" panel (`#step-sheet`) has a fixed position and covers
the lower half of the cube while a step is being practised. Today the panel
gets closed to see the cube, losing the instructions exactly when they are
needed (ADR 0001). Worse, any touch on the cube already closes it, because a
`pointerdown` outside the panel dismisses it (`src/app.js:624`), so even a
moved panel would not survive practice (ADR 0003).

This epic makes the panel draggable and remembers its position per device in
`localStorage` (the browser's local storage). There are two layouts:

- **Wide layout** (tablet and desktop): a 440px floating panel, dragged on
  both axes by its whole header (⠿). It stays below the top controls
  (ADR 0009), and its default is bottom-centre (ADR 0008).
- **Phone layout** (`(max-width: 600px), (max-height: 500px)`, ADR 0007): a
  full-width bottom sheet with a grip bar. It only slides down from its
  resting position, and that offset is what is stored (ADRs 0005, 0006).

Both layouts get a reset to default (ADR 0002) and keyboard operation
(ADR 0010). The accepted layout is the A+B prototype,
`docs/lifecycle/steps-panel-drag/prototypes/step-panel-drag.html`.

**Success (ADR 0001):** on the tablet and on the desktop, a full step can be
practised without closing the panel, and after a reload the panel reopens
where it was left on that device.

## Out of scope

- **Syncing the position across devices.** Each device keeps its own (ADR 0002).
- **Resizing, minimising or collapsing the panel.** Not the recorded problem (ADR 0002).
- **Making Controls, Debug or the status panel draggable.** None of them hides
  the cube (ADR 0002).
- **One position per orientation.** Rejected in ADR 0004.
- **Raising the phone sheet above its natural height.** Rejected in ADR 0006.
- **A different default position on wide screens.** Rejected in ADR 0008.
- **Changing the other `max-width: 600px` rules in `src/styles.css`.** Only the
  step panel moves to the ADR 0007 query.

## Components

There is one component, the static web app (`index.html`, `src/`). The
position policy is a new pure module, `src/controllers/panelPosition.js`. It
is exported for the browser (`window.PanelPosition`) and for Node
(`module.exports`), following `src/controllers/turnArbiter.js`. `src/app.js`
owns the DOM wiring and the measurements it passes in. Nothing crosses a
component boundary, so this PRD carries no requirement graph.

## US-1 — The panel stays open while I practise

> As the person practising a step, I want the panel to stay open when I touch or drag the cube, so I keep the instructions in view while doing the moves.

**Acceptance criteria**

**FR-C-01 — tapping outside does not close the panel**

- A `pointerdown` anywhere outside `#step-sheet`, including on the cube
  canvas, leaves `#step-sheet.hidden === false`.
- The document-level `pointerdown` listener that closed the panel is removed
  from `src/app.js`, along with its comment.

**FR-C-02 — explicit close still works**

- Clicking `#step-sheet-close` sets `#step-sheet.hidden === true`.
- Clicking `#stepsBtn` while the panel is open hides it. Clicking it again
  shows it.

**FR-C-03 — Escape closes the panel**

- With the panel open, pressing Escape sets `#step-sheet.hidden === true`,
  wherever focus is.
- With the panel closed, Escape does nothing to it.
- R, U, D, L, F and B still perform cube moves while the panel is open.

## US-2 — I can drag the panel by its header on tablet and desktop

> As the person practising on a tablet or desktop, I want to drag the panel by its header, so I can put it where it does not cover the cube.

**Acceptance criteria**

**FR-D-01 — the header is the drag handle, marked as one**

- On the wide layout, `#step-sheet-header` shows a ⠿ glyph before the title
  and uses `cursor: grab` (`grabbing` while dragging).
- A pointer drag starting on the header moves `#step-sheet` by the pointer's
  delta. It uses Pointer Events, so mouse, touch and pen all work.
- The drag keeps tracking when the pointer leaves the header mid-drag
  (pointer capture).
- A pointer down on a button inside the header does not start a drag, and
  the button's click still fires.
- A drag starting on the step list or the instructions does not move the
  panel, and step items stay tappable.

**FR-D-02 — movement threshold**

- A drag starts only once the pointer has moved at least 6px from where it
  went down.
- A pointerdown and pointerup under that distance moves nothing, saves
  nothing and shows no Reset.

**FR-D-03 — the panel stays reachable and below the controls**

- During a drag the position passes through `PanelPosition.clampWide`, which
  keeps the panel's top at or below the bottom edge of `#controls` and keeps
  the header inside the viewport.

**FR-D-04 — `clampWide` is pure**

- `clampWide(position, panel, viewport, minY)` takes
  `position = {x, y}` (the panel's top-left in CSS px),
  `panel = {width, headerHeight}` and `viewport = {width, height}`. It
  returns a new `{x, y}` and does not mutate its input.
- The result satisfies `0 ≤ x ≤ viewport.width − panel.width` and
  `minY ≤ y ≤ viewport.height − panel.headerHeight`.
- When `panel.width > viewport.width`, `x = 0`. When
  `minY > viewport.height − panel.headerHeight`, `y = minY`.
- An in-bounds position is returned unchanged.
- The module loads in Node with no DOM: `require` succeeds and every export
  runs.

**FR-D-05 — width and touch targets**

- On the wide layout the panel stays 440px wide, as `src/styles.css` has it
  today.
- Every button in the header is at least 44×44 CSS px, on both layouts.

**FR-D-06 — the new file is shipped**

- `src/controllers/panelPosition.js` is listed in the three places production
  needs: an `uglifyjs` line in `.github/workflows/deploy.yml`, `urlsToCache`
  in `sw.js`, and a `<script>` tag in `index.html` before `src/app.js`.
- `version.js` is bumped, so installed PWAs pick up the new files.

## US-3 — On my phone the sheet slides down out of the way

> As someone using a phone, I want to slide the full-width sheet down by its grip bar, so I can uncover part of the cube without closing the panel.

**Depends on:** US-2.

**Acceptance criteria**

**FR-P-01 — one definition of the phone layout**

- `panelPosition.js` exports
  `PHONE_QUERY = '(max-width: 600px), (max-height: 500px)'`. `src/app.js`
  decides the layout with `matchMedia(PanelPosition.PHONE_QUERY)`.
- The step panel's phone rules in `src/styles.css` use that exact query
  string. A Node test reads `src/styles.css` and asserts the string appears
  there verbatim.
- At 844×390 (landscape phone) the phone layout applies. At 768×1024 and
  1024×768 (tablet) the wide layout applies.

**FR-P-02 — phone handle**

- On the phone layout a grip bar sits above the header. The grip bar and the
  header both start a drag (with the FR-D-02 threshold), and the ⠿ glyph is
  not shown.
- The sheet stays full-width and attached to the bottom edge, with
  `left: 0; right: 0`.

**FR-P-03 — the sheet only slides down**

- `clampDown(down, panel)` with `panel = {height, headerHeight}` returns
  `max(0, min(down, panel.height − panel.headerHeight))`.
- Dragging up from the resting position does not move the sheet above it.
  Dragging down moves it until only the header is visible.
- When the step list changes the sheet's height, the stored `down` is kept
  and re-clamped, so the visible part does not change by itself.

## US-4 — Each device remembers where I left the panel

> As the person using both a tablet and a desktop, I want each device to reopen the panel where I last left it there, so I set it up once per device.

**Depends on:** US-2, US-3.

**Acceptance criteria**

**FR-S-01 — saved at drag end, per layout field**

- At drag end (and after each arrow-key step, US-6), the position is written
  to `localStorage` under `cubeStepSheetPosition` as JSON.
  - The wide layout writes `x` and `y`.
  - The phone layout writes `down`.
  - Fields belonging to the other layout are preserved.
- Nothing is written during a drag, or by a tap under the FR-D-02 threshold.
- No network request carries the position.

**FR-S-02 — `parse` validates each field on its own**

- `PanelPosition.parse(raw)` returns `{wide, down}`:
  - `wide` is `{x, y}` when both are finite numbers, else `null`.
  - `down` is a finite number ≥ 0, else `null`.
- `null`, non-JSON input or a non-object returns `{wide: null, down: null}`.
- A `null` field means the default position for that layout: bottom-centre
  on wide (ADR 0008), resting (`down = 0`) on phone.

**FR-S-03 — restored on open, re-clamped on resize**

- After a reload, opening the panel places it at the stored position for the
  current layout, clamped to the current viewport.
- On `resize` (which also fires on rotation), the panel is re-clamped. If the
  layout changed, it switches to that layout's own stored field or default.
- A re-clamp never writes to `localStorage`.

## US-5 — I can put the panel back where it started

> As the person who moved the panel, I want a reset in its header, so I can return to the default position without dragging it back by hand.

**Depends on:** US-4.

**Acceptance criteria**

**FR-R-01 — wide layout: Reset appears once moved**

- On the wide layout, a text button labelled "Reset" with
  `aria-label="Reset panel position"` sits in the header. It is visible only
  while a `wide` position is stored.

**FR-R-02 — phone layout: ↺ is always there**

- On the phone layout, an icon button ↺ with
  `aria-label="Reset panel position"` sits next to ✕. It is always visible.
- It has `aria-disabled="true"` while no `down` is stored.

**FR-R-03 — what a reset does**

- Reset removes the current layout's field from `cubeStepSheetPosition`. If
  no field is left, it removes the key.
- The panel returns to that layout's default, with no inline position styles
  left on `#step-sheet`.
- Reset does not close the panel.
- After reset, focus moves to `#step-sheet-close`.

## US-6 — I can move and close the panel from the keyboard

> As someone using a keyboard, I want to move the panel with the arrow keys and close it with Escape, so I don't need a pointer to operate it.

**Depends on:** US-4.

**Acceptance criteria**

**FR-K-01 — focusable header**

- `#step-sheet-header` has `tabindex="0"` and a visible focus outline.

**FR-K-02 — arrow keys move it in 16px steps**

- With the header focused on the wide layout, each arrow key moves the panel
  16px in its direction through `clampWide`, then saves as in FR-S-01.
- On the phone layout, Down increases `down` by 16 and Up decreases it,
  through `clampDown`. Left and Right do nothing.
- Arrow keys do nothing to the panel when the header is not focused, and
  they never trigger cube moves.

## Verification

**Repo gates.** A new suite, `tests/test-panel-position.js`, is added to
`.github/workflows/tests.yml`, which gates both PRs and deploys. Like
`tests/test-turn-arbiter.js`, it has zero dependencies and exits non-zero on
failure. All existing suites stay green.

**What the Node suite covers:** FR-D-04 (`clampWide`), FR-P-01 (the query
string in JS and in CSS), FR-P-03 (`clampDown`) and FR-S-02 (`parse`).

**Criteria whose green could survive the code being wrong.** For each one, the
test that must catch it and the mutation it must catch:

- **FR-D-04 bounds.** A suite that only feeds in-bounds positions passes for a
  `clampWide` that returns its input. Feed positions past every edge.
  Mutation: `return {...position}`.
- **FR-D-04 / ADR 0009 `minY`.** Tests with `minY = 0` pass for a function
  that ignores `minY`. Use a non-zero `minY` (e.g. 120) with `y` below it.
  Mutation: replace `minY` with `0`.
- **FR-D-04 header height.** Clamping `y` against the panel's full height
  instead of `headerHeight` passes when the two are equal. Fixtures use
  `headerHeight < height`. Mutation: swap them.
- **FR-D-04 no mutation.** A test reading only the return value passes for a
  `clampWide` that mutates and returns its argument. Assert the input is
  unchanged. Mutation: assign into `position` and return it.
- **FR-P-03 direction.** A test that only drags down passes for a
  `clampDown` with no lower bound. Feed a negative `down` and expect `0`.
  Mutation: drop `max(0, …)`.
- **FR-P-01 query drift.** A test asserting only `PHONE_QUERY`'s value passes
  while the CSS still says `max-width: 600px`. The test reads
  `src/styles.css`. Mutation: edit the CSS query.
- **FR-S-02 parse.** A `parse` that accepts any object passes a valid-JSON
  test. Feed `'{"x":"5","y":1}'`, `'{"down":-3}'` and `'not json'`, and
  expect the bad fields to come back `null`. Mutation: drop the
  `Number.isFinite` and `≥ 0` checks.
- **FR-S-02 field independence.** A test with both fields valid passes for a
  `parse` that nulls everything when one field is bad. Feed a valid `down`
  with an invalid `x`, and expect `down` kept. Mutation: return all-null on
  any invalid field.

**Limitations: not automated.** CI has no browser (the Playwright MCP is a
local tool, not a CI step). These are checked by hand: FR-C-01–03,
FR-D-01–03, FR-D-05, FR-P-02, FR-S-01, FR-S-03, FR-R-01–03 and FR-K-01–02.
The manual check is ADR 0001's success criterion itself:

- On the tablet and on the desktop:
  1. Open the panel and drag it off the cube.
  2. Practise a full step with the panel open.
  3. Reload, and confirm it reopens in the same place.
  4. Rotate the tablet and resize the desktop window, and confirm the header
     is still grabbable and below the controls.
- On a phone, in portrait and in landscape: slide the sheet down, reload,
  and confirm it stays down by the same amount.
- On each layout:
  - Press Reset and confirm the default position returns.
  - Move the panel with the arrow keys, then close it with Escape.
