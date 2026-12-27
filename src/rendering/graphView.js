// Graph View Module
// Draws the sticker graph (stickerGraph.js) as an SVG. Where its panel sits is
// graphPlacement.js' job.

const GRAPH_COLORS = {
    white: '#ffffff',
    yellow: '#ffc400',
    red: '#c1201c',
    orange: '#ff8200',
    blue: '#0b4fc4',
    green: '#0b8a43'
};

class GraphView {
    constructor(svg) {
        this.svg = svg;
        this.rings = {};
        this.dots = [];
        this.activeRing = null;
    }

    _circle(className, cx, cy, r) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        el.setAttribute('class', className);
        el.setAttribute('cx', cx);
        el.setAttribute('cy', cy);
        el.setAttribute('r', r);
        this.svg.appendChild(el);
        return el;
    }

    _build(state) {
        StickerGraph.AXES.forEach(axis => [-1, 0, 1].forEach(layer => {
            const c = StickerGraph.CENTERS[axis];
            this.rings[axis + layer] = this._circle('graph-ring', c.x, c.y, StickerGraph.layerRadius(layer));
        }));
        // One dot per physical sticker. CubeState moves its cubies in place,
        // so a dot keeps its color for good and only ever changes position.
        state.cubies.forEach(cubie => cubie.stickers.forEach(sticker => {
            const dot = this._circle('graph-dot', 0, 0, 7.2);
            dot.style.fill = GRAPH_COLORS[sticker.color];
            this.dots.push({ el: dot, x: null, y: null });
        }));
    }

    /**
     * Draw the cube's current state.
     * @param {CubeState} state
     * @param {Object|null} turn - turn in progress: { axis, layer, angle }
     */
    update(state, turn) {
        if (this.dots.length === 0) this._build(state);

        const ring = turn ? this.rings[turn.axis + turn.layer] : null;
        if (ring !== this.activeRing) {
            if (this.activeRing) this.activeRing.classList.remove('active');
            if (ring) ring.classList.add('active');
            this.activeRing = ring;
        }

        let i = 0;
        state.cubies.forEach(cubie => cubie.stickers.forEach(s => {
            const dot = this.dots[i++];
            const p = StickerGraph.stickerPosition(cubie, { x: s.nx, y: s.ny, z: s.nz }, turn);
            if (p.x === dot.x && p.y === dot.y) return;
            dot.x = p.x;
            dot.y = p.y;
            dot.el.setAttribute('cx', p.x.toFixed(2));
            dot.el.setAttribute('cy', p.y.toFixed(2));
        }));
    }
}

// Export for use in other scripts
if (typeof window !== 'undefined') {
    window.GraphView = GraphView;
}
