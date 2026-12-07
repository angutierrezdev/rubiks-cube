// Center slice selection tests — run with: node tests/test-center-slice.js
// Zero dependencies; exercises only the pure decision (centerSlice.js).
// Exits non-zero on any failure so it can gate CI/deploys.
//
// Regression guard for a tester-reported bug (v1.8.1, iPad): swiping a center
// cubie turned the middle slice parallel to the touched face, so the touched
// center never moved, the neighbouring column swung out and the turn never
// reached 45 degrees. Every center swipe was turning the x slice, whatever the
// face or the direction.
//
// Screen vectors use client pixel conventions throughout: x grows right, y
// grows DOWN - the same frame as touch/mouse deltas.

const { selectCenterSlice } = require('../src/controllers/centerSlice.js');

let passed = 0;
let failed = 0;

function check(label, cond, detail = '') {
    if (cond) {
        passed++;
    } else {
        failed++;
        console.error(`  ✗ ${label}${detail ? ' — ' + detail : ''}`);
    }
}

function expectSlice(label, result, expectedAxis) {
    check(label, result && result.axis === expectedAxis && result.layer === 0,
        `got ${JSON.stringify(result)}, expected { axis: '${expectedAxis}', layer: 0 }`);
}

const RIGHT = { x: 1, y: 0 };
const UP = { x: 0, y: -1 };

console.log('\nCenter slice selection\n');

// ---- The slice turns about the in-face axis the swipe does not travel along ----
// Right face (x) seen head-on: cube y points up the screen, cube z to the right.
// A horizontal swipe travels along z, which is a turn about y (the E slice).
expectSlice('right face, horizontal swipe turns the y slice',
    selectCenterSlice('x', { x: 30, y: 0 }, { y: UP, z: RIGHT }), 'y');
expectSlice('right face, vertical swipe turns the z slice',
    selectCenterSlice('x', { x: 0, y: -30 }, { y: UP, z: RIGHT }), 'z');
expectSlice('reversing the swipe keeps the same slice',
    selectCenterSlice('x', { x: -30, y: 0 }, { y: UP, z: RIGHT }), 'y');

// Top face (y) seen from above: cube x to the right, cube z down the screen.
expectSlice('top face, horizontal swipe turns the z slice',
    selectCenterSlice('y', { x: 30, y: 0 }, { x: RIGHT, z: { x: 0, y: 1 } }), 'z');
expectSlice('top face, vertical swipe turns the x slice',
    selectCenterSlice('y', { x: 0, y: 30 }, { x: RIGHT, z: { x: 0, y: 1 } }), 'x');

// Front face (z) seen head-on: cube x to the right, cube y up.
expectSlice('front face, horizontal swipe turns the y slice',
    selectCenterSlice('z', { x: 30, y: 0 }, { x: RIGHT, y: UP }), 'y');
expectSlice('front face, vertical swipe turns the x slice',
    selectCenterSlice('z', { x: 0, y: -30 }, { x: RIGHT, y: UP }), 'x');

// ---- Direction, not on-screen length, decides ----
// On a face seen at a steep angle one axis is foreshortened to a short screen
// vector. A swipe straight along that short axis must still count as travelling
// along it, even though the long diagonal axis has the bigger raw dot product.
expectSlice('foreshortened axis: swipe along the short y turns the z slice',
    selectCenterSlice('x', { x: 0, y: -30 }, { y: { x: 0, y: -0.2 }, z: { x: 1, y: -0.9 } }), 'z');

// ---- The touched face's own axis is never chosen ----
// That slice is parallel to the face and does not contain the touched center:
// the exact defect in the tester's video.
const SWIPES = [{ x: 30, y: 0 }, { x: 0, y: 30 }, { x: -21, y: 21 }, { x: 5, y: -40 }];
const ALL_DIRECTIONS = { x: RIGHT, y: UP, z: { x: 0.7, y: 0.7 } };
['x', 'y', 'z'].forEach(face => SWIPES.forEach(swipe => {
    const result = selectCenterSlice(face, swipe, ALL_DIRECTIONS);
    check(`${face} face, swipe ${JSON.stringify(swipe)} never turns the ${face} slice`,
        result.axis !== face, `got ${JSON.stringify(result)}`);
}));

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
