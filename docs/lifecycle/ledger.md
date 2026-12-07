---
idea: rubiks-cube
kind: product
created: 2026-12-06
archived: false
# pre-existing repo brought into the lifecycle, not driven from it
adopted: true
gates:
  problem: { status: assumed, note: 'personal 3D cube solver and practice tool, never written down' }
  architecture: { status: assumed, note: 'see docs/DESIGN_DECISIONS.md and docs/SOLID_REFACTORING.md' }
  platform: { status: assumed, note: 'static PWA on GitHub Pages via .github/workflows' }
  prototype: { status: skipped, reason: app already exists }
  theme: { status: assumed, note: 'styles live in src/styles.css' }
  ship: { status: done, evidence: { url: https://angutierrezdev.github.io/rubiks-cube/ } }
---

# rubiks-cube

Browser-based 3D Rubik's cube with step-by-step solvers, shipped as a PWA on
GitHub Pages. Adopted into the lifecycle on 2026-12-06 when the first feature
(`steps-panel-drag`) was framed.
