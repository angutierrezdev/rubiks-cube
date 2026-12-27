// Sticker Graph Module
// The cube drawn flat: every layer is a circle and every sticker is the point
// where two circles cross. Pure geometry (no THREE.js, no DOM) so it can be
// checked with `node tests/test-sticker-graph.js`.
//
// Each axis owns three concentric circles, one per layer. The three centers
// form an equilateral triangle whose side equals the middle radius, so two
// families cross in two 3x3 clusters: one on the third axis' own center (its
// positive face) and one on the far side (its negative face).
//
// The triangle is laid out as the cube looks from its (1,1,1) corner, which is
// the app's starting camera: white on top, blue lower left, red lower right.

// Wrapped because classic scripts share one scope and centerSlice.js already
// declares AXES there.
(function () {

const AXES = ['x', 'y', 'z'];
const RADIUS = 100;
// Layer +1 is the inner circle. That is what keeps stickers that touch on the
// cube next to each other along a circle.
const RADIUS_STEP = 23;

// SVG coordinates: y grows down.
const CENTERS = {
    x: { x: RADIUS / 2, y: RADIUS * Math.sqrt(3) / 6 },
    y: { x: 0, y: -RADIUS * Math.sqrt(3) / 3 },
    z: { x: -RADIUS / 2, y: RADIUS * Math.sqrt(3) / 6 }
};

const QUARTER = Math.PI / 2;
const FULL = Math.PI * 2;

function layerRadius(layer) {
    return RADIUS - RADIUS_STEP * layer;
}

function otherAxes(axis) {
    return AXES.filter(a => a !== axis);
}

// Where a sticker sits. pos is the cubie position; its two coordinates off the
// face axis may be fractional, which is how a turning face is drawn.
function stickerPoint(pos, faceAxis, faceSign) {
    const [a, b] = otherAxes(faceAxis);
    const ca = CENTERS[a];
    const cb = CENTERS[b];
    const ra = layerRadius(pos[a]);
    const rb = layerRadius(pos[b]);
    const along = (ra * ra - rb * rb + RADIUS * RADIUS) / (2 * RADIUS);
    const across = Math.sqrt(Math.max(0, ra * ra - along * along));
    const ux = (cb.x - ca.x) / RADIUS;
    const uy = (cb.y - ca.y) / RADIUS;
    const own = CENTERS[faceAxis];
    // The perpendicular that points at the face axis' own center.
    const side = (own.x - ca.x) * -uy + (own.y - ca.y) * ux > 0 ? 1 : -1;
    const h = across * side * faceSign;
    return { x: ca.x + ux * along - uy * h, y: ca.y + uy * along + ux * h };
}

// Same right-handed convention as CubeState / Three.js, for any angle.
function rotate(v, axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    switch (axis) {
        case 'x': return { x: v.x, y: c * v.y - s * v.z, z: s * v.y + c * v.z };
        case 'y': return { x: c * v.x + s * v.z, y: v.y, z: c * v.z - s * v.x };
        default: return { x: c * v.x - s * v.y, y: s * v.x + c * v.y, z: v.z };
    }
}

function rotateQuarters(v, axis, quarters) {
    const r = rotate(v, axis, quarters * QUARTER);
    return { x: Math.round(r.x), y: Math.round(r.y), z: Math.round(r.z) };
}

function faceOf(normal) {
    const axis = AXES.find(a => normal[a] !== 0);
    return { axis, sign: normal[axis] };
}

// Position of a sticker while `turn` ({ axis, layer, angle }) is in progress,
// or at rest when turn is null.
function stickerPosition(pos, normal, turn) {
    const face = faceOf(normal);
    if (!turn || pos[turn.axis] !== turn.layer) {
        return stickerPoint(pos, face.axis, face.sign);
    }

    // The turning face itself spins inside its own cluster.
    if (face.axis === turn.axis) {
        return stickerPoint(rotate(pos, turn.axis, turn.angle), face.axis, face.sign);
    }

    // Everything else slides along the turning layer's circle. Positive turns
    // run counter-clockwise on screen, i.e. toward decreasing SVG angle.
    const quarters = Math.floor(turn.angle / QUARTER);
    const progress = turn.angle / QUARTER - quarters;
    const center = CENTERS[turn.axis];
    const angleAfter = n => {
        const f = faceOf(rotateQuarters(normal, turn.axis, n));
        const p = stickerPoint(rotateQuarters(pos, turn.axis, n), f.axis, f.sign);
        return Math.atan2(p.y - center.y, p.x - center.x);
    };
    const from = angleAfter(quarters);
    const sweep = (((from - angleAfter(quarters + 1)) % FULL) + FULL) % FULL;
    const angle = from - sweep * progress;
    const r = layerRadius(turn.layer);
    return { x: center.x + r * Math.cos(angle), y: center.y + r * Math.sin(angle) };
}

const StickerGraph = { AXES, RADIUS, RADIUS_STEP, CENTERS, layerRadius, stickerPosition };

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.StickerGraph = StickerGraph;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StickerGraph;
}

})();
