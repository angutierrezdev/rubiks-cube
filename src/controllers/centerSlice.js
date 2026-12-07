// Center Slice Module
// Decides which middle slice a swipe on a center cubie turns. Zero dependencies
// (no THREE.js, no DOM) so it can be unit tested directly with
// `node tests/test-center-slice.js` - the same pattern as turnArbiter.js.

const AXES = ['x', 'y', 'z'];

function selectCenterSlice(faceAxis, swipe, screenDirections) {
    const [first, second] = AXES.filter(axis => axis !== faceAxis);
    const along = axis => {
        const dir = screenDirections[axis];
        const length = Math.hypot(dir.x, dir.y);
        return length === 0 ? 0 : Math.abs(swipe.x * dir.x + swipe.y * dir.y) / length;
    };
    const travelsAlong = along(first) >= along(second) ? first : second;
    return { axis: travelsAlong === first ? second : first, layer: 0 };
}

const CenterSlice = { selectCenterSlice };

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.CenterSlice = CenterSlice;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CenterSlice;
}
