// Graph view tests — run with: node tests/test-graph-view.js
// Zero dependencies; exercises the flat diagram's geometry (stickerGraph.js)
// and the placement rules (graphPlacement.js) against the real CubeState.
// Exits non-zero on any failure so it can gate CI/deploys.

const Graph = require('../src/core/stickerGraph.js');
const { CubeState } = require('../src/core/cubeState.js');
const GraphPlacement = require('../src/controllers/graphPlacement.js');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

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

const QUARTER = Math.PI / 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const normalOf = s => ({ x: s.nx, y: s.ny, z: s.nz });

function points(state, turn = null) {
    const out = [];
    state.cubies.forEach(c => c.stickers.forEach(s => out.push({
        cubie: c, normal: normalOf(s), p: Graph.stickerPosition(c, normalOf(s), turn)
    })));
    return out;
}

console.log('\nSticker graph\n');

const solved = points(new CubeState());
check('54 stickers', solved.length === 54);

let closest = Infinity;
solved.forEach((a, i) => solved.slice(i + 1).forEach(b => { closest = Math.min(closest, dist(a.p, b.p)); }));
check('stickers never overlap', closest > 18, `closest pair ${closest.toFixed(1)}`);

for (const axis of Graph.AXES) {
    for (const layer of [-1, 0, 1]) {
        const center = Graph.CENTERS[axis];
        const ring = solved.filter(s => s.cubie[axis] === layer && s.normal[axis] === 0);
        check(`${axis}${layer}: 12 stickers`, ring.length === 12);
        check(`${axis}${layer}: all on its circle`,
            ring.every(s => Math.abs(dist(s.p, center) - Graph.layerRadius(layer)) < 1e-9));

        // Consecutive stickers on the circle must be neighbours on the cube:
        // same cubie around a corner, or adjacent cubies on one face.
        const angle = s => Math.atan2(s.p.y - center.y, s.p.x - center.x);
        ring.sort((a, b) => angle(a) - angle(b));
        check(`${axis}${layer}: circle order matches the cube`, ring.every((s, i) => {
            const n = ring[(i + 1) % 12];
            const steps = Graph.AXES.reduce((t, k) => t + Math.abs(s.cubie[k] - n.cubie[k]), 0);
            const sameFace = Graph.AXES.every(k => s.normal[k] === n.normal[k]);
            return sameFace ? steps === 1 : steps === 0;
        }));

        for (const quarters of [-2, -1, 1, 2]) {
            const before = new CubeState();
            const turned = points(before, { axis, layer, angle: quarters * QUARTER });
            const after = before.clone();
            for (let i = 0; i < Math.abs(quarters); i++) after.applyRotation(axis, layer, Math.sign(quarters));
            const settled = points(after);
            const worst = Math.max(...turned.map((t, i) => dist(t.p, settled[i].p)));
            check(`${axis}${layer} x${quarters}: the turn ends where the state settles`, worst < 1e-6, `off by ${worst}`);
        }

        // No jumps, including through 0 and past a quarter turn.
        let jump = 0;
        let previous = null;
        for (let a = -2 * QUARTER; a <= 2 * QUARTER; a += 0.01) {
            const now = points(new CubeState(), { axis, layer, angle: a });
            if (previous) now.forEach((s, i) => { jump = Math.max(jump, dist(s.p, previous[i].p)); });
            previous = now;
        }
        check(`${axis}${layer}: motion is continuous`, jump < 5, `largest step ${jump.toFixed(2)}`);

        // Four quarters are one lap. Going round the long way also ends in the
        // right place and never jumps, but takes three laps.
        const lap = ring.map(() => 0);
        for (let a = 0; a < 4 * QUARTER - 1e-9; a += QUARTER / 50) {
            ring.forEach((s, i) => {
                const at = angle => Graph.stickerPosition(s.cubie, s.normal, { axis, layer, angle });
                lap[i] += dist(at(a), at(a + QUARTER / 50));
            });
        }
        const circumference = 2 * Math.PI * Graph.layerRadius(layer);
        check(`${axis}${layer}: a full turn is one lap`,
            lap.every(l => Math.abs(l - circumference) < circumference * 0.01), `${(lap[0] / circumference).toFixed(2)} laps`);
    }
}

// ---- Placement ----
// Controls and step panel sizes as measured in the app on each screen.
const controls = { left: 20, top: 20, width: 379, height: 148, bottom: 168 };
const screens = {
    tabletPortrait: { viewport: { width: 768, height: 1024 }, sheet: { width: 440, height: 494 }, start: 'top-right' },
    tabletLandscape: { viewport: { width: 1024, height: 768 }, sheet: { width: 440, height: 422 }, start: 'bottom-right' },
    desktop: { viewport: { width: 1280, height: 720 }, sheet: { width: 440, height: 396 }, start: 'bottom-right' }
};
const asBox = s => ({ left: s.left, top: s.top, width: s.size, height: s.size });

for (const [name, { viewport, sheet, start }] of Object.entries(screens)) {
    check(`${name}: bottom-right with the step panel closed`,
        GraphPlacement.choose(viewport, controls, null).name === 'bottom-right');

    const centred = { ...sheet, left: (viewport.width - sheet.width) / 2, top: viewport.height - 16 - sheet.height };
    const first = GraphPlacement.choose(viewport, controls, centred);
    check(`${name}: ${start} with the step panel at its default`, first.name === start, first.name);
    check(`${name}: clear of the default step panel`, GraphPlacement.overlapArea(asBox(first), centred) === 0);

    GraphPlacement.spots(viewport, controls).forEach(s => check(`${name}: ${s.name} is on screen`,
        s.left >= 0 && s.top >= 0 && s.left + s.size <= viewport.width && s.top + s.size <= viewport.height));

    // Everywhere the step panel can be dragged to.
    let worst = 0;
    let missedFreeSpot = 0;
    for (let left = 0; left <= viewport.width - sheet.width; left += 20) {
        for (let top = controls.bottom; top <= viewport.height - 58; top += 20) {
            const panel = { ...sheet, left, top };
            const cover = s => GraphPlacement.overlapArea(asBox(s), panel);
            const chosen = GraphPlacement.choose(viewport, controls, panel);
            worst = Math.max(worst, cover(chosen) / chosen.size ** 2);
            if (cover(chosen) > 0 && GraphPlacement.spots(viewport, controls).some(s => cover(s) === 0)) missedFreeSpot++;
        }
    }
    check(`${name}: takes a free spot whenever there is one`, missedFreeSpot === 0, `${missedFreeSpot} misses`);
    check(`${name}: never more than 15% covered`, worst <= 0.15, `${(worst * 100).toFixed(1)}%`);
}

// A narrow window that still gets the wide layout: top right would run under
// the controls.
{
    const viewport = { width: 610, height: 900 };
    const sheet = { left: 85, top: 390, width: 440, height: 494 };
    const spot = GraphPlacement.choose(viewport, controls, sheet);
    check('narrow window: does not run under the controls',
        GraphPlacement.overlapArea(asBox(spot), controls) === 0, spot.name);
}

// ---- Wiring: the real cube.js and graphView.js, with just enough browser ----
{
    let now = 0;
    const frames = [];
    const makeCircle = () => {
        const classes = new Set();
        const attrs = {};
        return {
            attrs, style: {}, classes,
            setAttribute: (k, v) => { attrs[k] = v; },
            classList: { add: c => classes.add(c), remove: c => classes.delete(c) }
        };
    };
    const sandbox = {
        window: {}, console, Math,
        Date: { now: () => now },
        requestAnimationFrame: f => frames.push(f),
        THREE: { Group: function () { this.rotation = {}; } },
        document: { createElementNS: makeCircle }
    };
    vm.createContext(sandbox);
    ['src/core/cubeState.js', 'src/core/cube.js', 'src/core/stickerGraph.js', 'src/rendering/graphView.js']
        .forEach(f => vm.runInContext(read(f), sandbox, { filename: f }));
    // Classic scripts see window's properties as globals.
    Object.assign(sandbox, sandbox.window);

    // No meshes: only the turn bookkeeping is under test.
    const cube = new sandbox.window.RubiksCube({ add() {}, remove() {} });
    const circles = [];
    const view = new sandbox.window.GraphView({ appendChild: c => circles.push(c) });
    const highlighted = () => circles.filter(c => c.classes.has('active')).length;

    check('no turn at rest', cube.activeTurn === null);
    view.update(cube.state, cube.activeTurn);
    const dots = circles.filter(c => c.attrs.class === 'graph-dot');
    check('9 rings and 54 dots are drawn', circles.length === 63 && dots.length === 54);

    const palette = vm.runInContext('GRAPH_COLORS', sandbox);
    const stickers = [];
    cube.state.cubies.forEach(c => c.stickers.forEach(s => stickers.push(s)));
    check('every dot has its sticker\'s color', dots.every((d, i) => d.style.fill === palette[stickers[i].color]));
    check('six different colors', new Set(Object.values(palette)).size === 6);

    for (const direction of [1, -1]) {
        cube.rotateFace('x', 1, direction, false, null, 200);
        now += 100;
        frames.shift()();
        const turn = cube.activeTurn;
        check(`turn ${direction}: exposed while it animates`, turn && turn.axis === 'x' && turn.layer === 1);
        check(`turn ${direction}: angle has the turn's sign and size`,
            turn && turn.angle * direction > 0 && Math.abs(turn.angle) < QUARTER, turn && `${turn.angle}`);
        view.update(cube.state, turn);
        check(`turn ${direction}: one ring highlighted`, highlighted() === 1);
        now += 200;
        frames.shift()();
        check(`turn ${direction}: cleared once the state has it`, cube.activeTurn === null);
        view.update(cube.state, cube.activeTurn);
        check(`turn ${direction}: highlight gone`, highlighted() === 0);
    }
}

// ---- Shipping: a file missing from any of these lists breaks production ----
for (const f of ['src/core/stickerGraph.js', 'src/rendering/graphView.js', 'src/controllers/graphPlacement.js']) {
    check(`${f} is loaded by index.html before app.js`,
        read('index.html').includes(`src="${f}"`) && read('index.html').indexOf(f) < read('index.html').indexOf('src/app.js'));
    check(`${f} is cached by sw.js`, read('sw.js').includes(`'/${f}'`));
    check(`${f} is built by deploy.yml`, read('.github/workflows/deploy.yml').includes(`uglifyjs ${f} -o dist/${f} `));
}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed > 0 ? 1 : 0);
