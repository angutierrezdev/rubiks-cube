// Placement policy for the graph view panel (ADR 0006).
//
// Pure functions only, like panelPosition.js: app.js measures the DOM and
// passes numbers in, this module decides where the diagram goes. The step
// panel is the user's to place, so the diagram is the one that gives way.

const GraphPlacement = (function () {
    const MARGIN = 16;
    const MAX_SIZE = 300;
    // #step-sheet's width on the wide layout (styles.css).
    const STEP_PANEL_WIDTH = 440;
    // Below this the stickers get hard to tell apart, so fitting beside the
    // step panel is no longer worth shrinking for.
    const MIN_BESIDE_SIZE = 240;
    const STORAGE_KEY = 'cubeGraphView';

    function overlapArea(a, b) {
        const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
        const h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
        return w > 0 && h > 0 ? w * h : 0;
    }

    function panelSize(viewport) {
        const size = Math.floor(Math.min(MAX_SIZE, viewport.width * 0.37, viewport.height * 0.42));
        // Room next to the step panel at its default, bottom-centre: taking it
        // spares the diagram a move every time the steps open.
        const beside = Math.floor((viewport.width - STEP_PANEL_WIDTH) / 2 - 1.5 * MARGIN);
        return beside >= MIN_BESIDE_SIZE ? Math.min(size, beside) : size;
    }

    // The places the diagram may take, in order of preference.
    // `controls` is { left, top, width, height, bottom }, the top-left buttons.
    function spots(viewport, controls) {
        const size = panelSize(viewport);
        const right = viewport.width - size - MARGIN;
        return [
            { name: 'bottom-right', left: right, top: viewport.height - size - MARGIN, size },
            { name: 'top-right', left: right, top: MARGIN, size },
            { name: 'left', left: controls.left, top: controls.bottom + MARGIN, size }
        ];
    }

    // First spot clear of the step panel and the controls. When every spot is partly
    // covered, the least covered one; ties keep the order of preference.
    // `stepPanel` is { left, top, width, height }, or null when it is closed.
    function choose(viewport, controls, stepPanel) {
        const inTheWay = stepPanel ? [stepPanel, controls] : [controls];
        const covered = spot => {
            const box = { left: spot.left, top: spot.top, width: spot.size, height: spot.size };
            return inTheWay.reduce((area, panel) => area + overlapArea(box, panel), 0);
        };
        return spots(viewport, controls).reduce((best, spot) =>
            covered(spot) < covered(best) ? spot : best);
    }

    return { STORAGE_KEY, MARGIN, overlapArea, panelSize, spots, choose };
})();

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.GraphPlacement = GraphPlacement;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GraphPlacement;
}
