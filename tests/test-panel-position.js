// Panel position test harness — run with: node tests/test-panel-position.js
// Zero dependencies; exercises only the pure policy layer (panelPosition.js).
// Exits non-zero on any failure so it can gate CI/deploys.
//
// The step panel can be dragged and its position is remembered per device
// (ADRs 0004-0009). Every rule that keeps it reachable lives in this module,
// so these cases are the whole placement policy in one place.

const fs = require('fs');
const path = require('path');
const PanelPosition = require('../src/controllers/panelPosition.js');
const { clampWide, clampDown, parse, PHONE_QUERY } = PanelPosition;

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

function expectXY(label, got, x, y) {
    check(label, got && got.x === x && got.y === y,
        `got ${JSON.stringify(got)}, expected {"x":${x},"y":${y}}`);
}

// A 440px panel whose header is much shorter than the panel itself, so a
// clamp against the wrong height cannot pass by accident.
const PANEL = { width: 440, headerHeight: 52 };
const VIEW = { width: 1280, height: 800 };
const MIN_Y = 120; // bottom edge of #controls (ADR 0009)

console.log('\nclampWide\n');

expectXY('an in-bounds position is returned unchanged',
    clampWide({ x: 300, y: 400 }, PANEL, VIEW, MIN_Y), 300, 400);
expectXY('past the left edge pins x to 0',
    clampWide({ x: -50, y: 400 }, PANEL, VIEW, MIN_Y), 0, 400);
expectXY('past the right edge pins x to viewport.width - panel.width',
    clampWide({ x: 1200, y: 400 }, PANEL, VIEW, MIN_Y), 840, 400);
expectXY('above the controls pins y to minY, not to 0',
    clampWide({ x: 300, y: 40 }, PANEL, VIEW, MIN_Y), 300, 120);
expectXY('below the viewport keeps the header visible',
    clampWide({ x: 300, y: 900 }, PANEL, VIEW, MIN_Y), 300, 748);
expectXY('a header-height bottom bound, not the full panel height',
    clampWide({ x: 300, y: 740 }, { width: 440, headerHeight: 52, height: 430 }, VIEW, MIN_Y), 300, 740);
expectXY('both axes clamp at once',
    clampWide({ x: -10, y: -10 }, PANEL, VIEW, MIN_Y), 0, 120);
expectXY('a panel wider than the viewport sits at x = 0',
    clampWide({ x: 30, y: 400 }, PANEL, { width: 400, height: 800 }, MIN_Y), 0, 400);
expectXY('minY beyond the reachable range wins: y = minY',
    clampWide({ x: 0, y: 500 }, PANEL, { width: 800, height: 150 }, MIN_Y), 0, 120);

const input = { x: -50, y: 900 };
const out = clampWide(input, PANEL, VIEW, MIN_Y);
check('the input position is not mutated', input.x === -50 && input.y === 900,
    `input became ${JSON.stringify(input)}`);
check('a new object is returned', out !== input);

console.log('clampDown (phone sheet, ADR 0006)');

const SHEET = { height: 400, headerHeight: 70 };
check('resting stays resting', clampDown(0, SHEET) === 0);
check('an in-range offset is kept', clampDown(120, SHEET) === 120);
check('dragging above rest is refused: negative becomes 0',
    clampDown(-40, SHEET) === 0, `got ${clampDown(-40, SHEET)}`);
check('sliding down stops with only the header visible',
    clampDown(1000, SHEET) === 330, `got ${clampDown(1000, SHEET)}`);
check('a sheet shorter than its header cannot slide',
    clampDown(50, { height: 40, headerHeight: 70 }) === 0);

console.log('Phone layout query (ADR 0007)');

check('PHONE_QUERY is narrow-or-short',
    PHONE_QUERY === '(max-width: 600px), (max-height: 500px)', `got "${PHONE_QUERY}"`);
const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'styles.css'), 'utf8');
check('src/styles.css uses PHONE_QUERY verbatim for the step panel',
    css.includes(`@media ${PHONE_QUERY}`), 'query missing from styles.css');

console.log('parse (stored position, FR-S-02)');

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function expectParse(label, raw, expected) {
    const got = parse(raw);
    check(label, same(got, expected), `got ${JSON.stringify(got)}, expected ${JSON.stringify(expected)}`);
}
const EMPTY = { wide: null, down: null };

expectParse('nothing stored', null, EMPTY);
expectParse('not JSON', 'not json', EMPTY);
expectParse('JSON that is not an object', '42', EMPTY);
expectParse('JSON null', 'null', EMPTY);
expectParse('both layouts valid', '{"x":10,"y":200,"down":80}', { wide: { x: 10, y: 200 }, down: 80 });
expectParse('a string x is rejected', '{"x":"5","y":1}', EMPTY);
expectParse('a missing y is rejected', '{"x":5}', EMPTY);
expectParse('a negative down is rejected', '{"down":-3}', EMPTY);
expectParse('a non-finite down is rejected', '{"down":"1e999"}', EMPTY);
expectParse('a bad wide field keeps a valid down', '{"x":"5","y":1,"down":40}', { wide: null, down: 40 });
expectParse('a bad down keeps a valid wide', '{"x":5,"y":6,"down":-1}', { wide: { x: 5, y: 6 }, down: null });
expectParse('down of 0 is a stored value', '{"down":0}', { wide: null, down: 0 });

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed === 0 ? 0 : 1);
