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

const PanelPosition = {
    clampWide
};

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.PanelPosition = PanelPosition;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PanelPosition;
}
