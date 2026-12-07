---
idea: steps-panel-drag
kind: feature
parent: ../ledger.md
created: 2026-12-06
archived: false
adopted: false
gates:
  problem:
    status: done
    artifact: [docs/decisions/0001-step-panel-must-stop-hiding-the-cube.md, docs/decisions/0002-step-panel-drag-non-goals.md]
  architecture:
    status: done
    artifact: [docs/decisions/0003-step-panel-closes-only-explicitly.md, docs/decisions/0004-step-panel-position-one-per-device-clamped.md, docs/decisions/0005-phone-sheet-drags-vertically.md, docs/decisions/0006-phone-sheet-stores-slide-down-offset.md, docs/decisions/0007-phone-layout-is-narrow-or-short.md, docs/decisions/0008-wide-default-stays-bottom-centre.md, docs/decisions/0009-panel-stays-below-top-controls.md, docs/decisions/0010-keyboard-moves-and-escape-closes-panel.md]
  platform: { status: skipped, reason: ships with the existing GitHub Pages PWA }
  prototype:
    status: done
    evidence: { path: [docs/lifecycle/steps-panel-drag/prototypes/step-panel-drag.html] }
  theme: { status: skipped, reason: reuses the existing step panel styling }
  build: { status: pending }
  ship: { status: skipped, reason: ships through the repo's GitHub Pages deploy }
artifacts:
  prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

# steps-panel-drag

Make the "Solve step by step" panel draggable so it stops hiding the cube
during practice, remembering its position per device, with a reset to default.
See ADRs 0001 and 0002.
