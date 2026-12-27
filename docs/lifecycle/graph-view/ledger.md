---
idea: graph-view
kind: feature
parent: ../ledger.md
created: 2026-12-26
archived: false
adopted: false
gates:
  problem:
    status: done
    artifact: [docs/decisions/0005-graph-view-shows-the-whole-cube-without-rotating-it.md]
  architecture:
    status: done
    artifact: [docs/decisions/0006-graph-view-gives-way-to-the-step-panel.md]
  platform: { status: skipped, reason: ships with the existing GitHub Pages PWA }
  prototype:
    status: done
    evidence: { path: [docs/lifecycle/graph-view/prototypes/graph-view.html] }
    note: "the reading test has no recorded result yet; see inbox/prototype.md"
  theme: { status: skipped, reason: the look was set by the reference image in ADR 0005 }
  build: { status: done, evidence: { cmd: "/Users/angel/.nvm/versions/node/v22.23.1/bin/node tests/test-graph-view.js" }, note: "PRs #51 and #52 merged, v1.10.0 live 2026-12-27; success criterion of ADR 0005 not yet tried on the real tablet and desktop" }
  ship: { status: skipped, reason: ships through the repo's GitHub Pages deploy }
artifacts:
  prd: docs/lifecycle/graph-view/PRD-graph-view.md
---

# graph-view

An optional flat view of the cube, off until the user switches it on: nine
circles (the layers) crossing at 54 points (the stickers), moving in sync with
the 3D cube. See ADRs 0005
and 0006.
