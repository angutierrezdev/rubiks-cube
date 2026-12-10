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
    artifact: [docs/decisions/0001-step-panel-must-stop-hiding-the-cube.md]
  architecture:
    status: done
    artifact: [docs/decisions/0002-step-panel-closes-only-explicitly.md, docs/decisions/0003-step-panel-position-model.md, docs/decisions/0004-phone-layout-is-narrow-or-short.md]
  platform: { status: skipped, reason: ships with the existing GitHub Pages PWA }
  prototype:
    status: done
    evidence: { path: [docs/lifecycle/steps-panel-drag/prototypes/step-panel-drag.html] }
  theme: { status: skipped, reason: reuses the existing step panel styling }
  build: { status: done, evidence: { cmd: "/Users/angel/.nvm/versions/node/v22.23.1/bin/node tests/test-panel-position.js" }, note: "PR #48 merged; verified by hand on iPad 2026-12-08 and on desktop Chrome (live site, v1.9.0) 2026-12-09" }
  ship: { status: skipped, reason: ships through the repo's GitHub Pages deploy }
artifacts:
  prd: docs/lifecycle/steps-panel-drag/PRD-steps-panel-drag.md
---

# steps-panel-drag

Make the "Solve step by step" panel draggable so it stops hiding the cube
during practice, remembering its position per device, with a reset to default.
See ADR 0001.
