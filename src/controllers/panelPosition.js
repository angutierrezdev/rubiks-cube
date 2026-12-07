// Placement policy for the draggable step panel (ADRs 0004-0009).
//
// Pure functions only: app.js measures the DOM and passes numbers in, this
// module decides where the panel may sit. Keeping it free of the DOM is what
// lets tests/test-panel-position.js check every rule in Node.

function clamp(value, min, max) {
    return Math.max(min, Math.min(value, max));
}

// Wide layout (tablet/desktop): position is the panel's top-left in CSS px.
// The panel's top stays at or below minY, the bottom edge of #controls
// (ADR 0009), and its header stays inside the viewport so it can always be
// grabbed again (ADR 0004). When both bounds cannot hold, minY wins.
function clampWide(position, panel, viewport, minY) {
    const maxX = Math.max(0, viewport.width - panel.width);
    const maxY = Math.max(minY, viewport.height - panel.headerHeight);
    return {
        x: clamp(position.x, 0, maxX),
        y: clamp(position.y, minY, maxY)
    };
}

// Phone layout: the sheet stays attached to the bottom edge and only slides
// down from its resting position (ADR 0006). `down` is that offset in CSS px;
// it stops when only the header is left showing.
function clampDown(down, panel) {
    return Math.max(0, Math.min(down, panel.height - panel.headerHeight));
}

// The one definition of the phone layout (ADR 0007). styles.css repeats this
// string verbatim; tests/test-panel-position.js checks they still match.
const PHONE_QUERY = '(max-width: 600px), (max-height: 500px)';

// Reads what localStorage holds under cubeStepSheetPosition. Each layout's
// field is validated on its own, so a bad wide position never costs the
// phone offset (FR-S-02). null means "use that layout's default".
function parse(raw) {
    let data = null;
    try {
        data = JSON.parse(raw);
    } catch (e) {
        data = null;
    }
    if (data === null || typeof data !== 'object') return { wide: null, down: null };
    const wide = Number.isFinite(data.x) && Number.isFinite(data.y) ? { x: data.x, y: data.y } : null;
    const down = Number.isFinite(data.down) && data.down >= 0 ? data.down : null;
    return { wide, down };
}

const STORAGE_KEY = 'cubeStepSheetPosition';

const PanelPosition = {
    PHONE_QUERY,
    STORAGE_KEY,
    clampWide,
    clampDown,
    parse
};

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.PanelPosition = PanelPosition;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PanelPosition;
}
