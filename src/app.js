// Rubik's Cube Simulation
// Main application entry point
//
// This file integrates all SOLID-principle modules:
// - UIController (SRP) - UI management
// - ArcballRotation (SRP) - whole-cube orbit rotation math
// - HighlightManager (SRP) - Visual feedback
// - RotationStrategy (OCP) - Extensible rotation logic
// - CubeRenderer (DIP) - Rendering abstraction
//
// Architecture follows SOLID principles for maintainability and extensibility

const container = document.getElementById('container');

// Initialize UI Controller (SRP - Single Responsibility for UI management)
const uiController = new UIController({
    statusEl: document.getElementById('status'),
    scrambleBtn: document.getElementById('scrambleBtn'),
    solveBtn: document.getElementById('solveBtn'),
    resetBtn: document.getElementById('resetBtn'),
    frontFaceColorEl: document.getElementById('front-face-color'),
    frontFaceNameEl: document.getElementById('front-face-name')
});

// Debug panel elements
const debugPanel = {
    face: document.getElementById('debug-face'),
    colorIndicator: document.getElementById('debug-color-indicator'),
    colorName: document.getElementById('debug-color-name'),
    coords: document.getElementById('debug-coords'),
    direction: document.getElementById('debug-direction')
};

// Helper function to get color name from hex value
function getColorNameFromHex(hexColor) {
    // Round color components to handle slight variations
    // This is necessary because THREE.js colors may have slight differences from the original hex values
    // due to floating point precision or rendering adjustments
    const r = Math.round(((hexColor >> 16) & 0xff) / 16) * 16;
    const g = Math.round(((hexColor >> 8) & 0xff) / 16) * 16;
    const b = Math.round((hexColor & 0xff) / 16) * 16;
    const roundedHex = (r << 16) | (g << 8) | b;
    
    const colorMap = {
        0xffffff: 'White',
        0xffff00: 'Yellow',
        0xff0000: 'Red',
        0xff8c00: 'Orange',
        0x0000ff: 'Blue',
        0x00ff00: 'Green',
        0x111111: 'Black',
        0x000000: 'Black'  // Also match pure black
    };
    
    // Try exact match first
    if (colorMap[hexColor]) {
        console.log('Exact match found for', hexColor.toString(16), ':', colorMap[hexColor]);
        return colorMap[hexColor];
    }
    
    // Try rounded match
    if (colorMap[roundedHex]) {
        console.log('Rounded match found. Original:', hexColor.toString(16), 'Rounded:', roundedHex.toString(16), ':', colorMap[roundedHex]);
        return colorMap[roundedHex];
    }
    
    // If still no match, try to identify by dominant color component
    const red = (hexColor >> 16) & 0xff;
    const green = (hexColor >> 8) & 0xff;
    const blue = hexColor & 0xff;
    
    console.log('No direct match. RGB components:', {red, green, blue});
    
    // Identify by dominant color
    if (red > 200 && green > 200 && blue > 200) return 'White';
    if (red > 200 && green > 200 && blue < 50) return 'Yellow';
    if (red > 200 && green < 100 && blue < 100) return 'Red';
    if (red > 200 && green > 100 && blue < 100) return 'Orange';
    if (red < 100 && green < 100 && blue > 200) return 'Blue';
    if (red < 100 && green > 200 && blue < 100) return 'Green';
    if (red < 50 && green < 50 && blue < 50) return 'Black';
    
    console.log('Color not identified, returning Unknown');
    return 'Unknown';
}

// Helper function to get color hex string from number
function getColorHexString(colorNum) {
    return '#' + colorNum.toString(16).padStart(6, '0');
}

// Helper function to get face color from cubie and face normal
// Uses materialIndex from raycasting for accurate color detection after cube rotations
// @param cubie - The cubie mesh object
// @param axis - The axis of the face (x, y, z) - used as fallback
// @param layer - The layer of the face (1 or -1) - used as fallback
// @param materialIndex - (Optional) The material index from raycasting, takes precedence when available
function getFaceColor(cubie, axis, layer, materialIndex) {
    if (!cubie || !cubie.material) return null;
    
    const materials = Array.isArray(cubie.material) ? cubie.material : [cubie.material];
    
    console.log('getFaceColor called with materialIndex:', materialIndex, 'axis:', axis, 'layer:', layer);
    console.log('Materials array length:', materials.length);
    
    // Use the materialIndex from raycasting if available and valid
    if (materialIndex !== undefined && materialIndex >= 0 && materialIndex < materials.length) {
        const color = materials[materialIndex].color;
        const hexValue = color.getHex();
        console.log('Using materialIndex', materialIndex, 'color hex:', hexValue, 'color object:', color);
        return {
            hex: hexValue,
            name: getColorNameFromHex(hexValue)
        };
    }
    
    // Fallback: Map axis/layer to material index
    // Materials order: [right(x+), left(x-), top(y+), bottom(y-), front(z+), back(z-)]
    let fallbackIndex = 0;
    if (axis === 'x') {
        fallbackIndex = layer > 0 ? 0 : 1;
    } else if (axis === 'y') {
        fallbackIndex = layer > 0 ? 2 : 3;
    } else if (axis === 'z') {
        fallbackIndex = layer > 0 ? 4 : 5;
    }
    
    console.log('Using fallback index:', fallbackIndex);
    
    if (fallbackIndex < materials.length) {
        const color = materials[fallbackIndex].color;
        const hexValue = color.getHex();
        console.log('Fallback color hex:', hexValue, 'color object:', color);
        return {
            hex: hexValue,
            name: getColorNameFromHex(hexValue)
        };
    }
    
    return null;
}

// Helper function to get face name from axis/layer
function getFaceName(axis, layer) {
    if (axis === 'x') return layer > 0 ? 'Right (X+)' : 'Left (X-)';
    if (axis === 'y') return layer > 0 ? 'Top (Y+)' : 'Bottom (Y-)';
    if (axis === 'z') return layer > 0 ? 'Front (Z+)' : 'Back (Z-)';
    return 'Unknown';
}

// Helper function to get direction text and arrow
function getDirectionText(deltaX, deltaY) {
    if (deltaX === 0 && deltaY === 0) return '-';
    
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    const threshold = 5; // Minimum movement to register
    
    if (absX < threshold && absY < threshold) return '-';
    
    let direction = '';
    
    // Determine vertical component
    if (absY > threshold) {
        direction += deltaY < 0 ? '↑ Up' : '↓ Down';
    }
    
    // Determine horizontal component
    if (absX > threshold) {
        if (direction) direction += ' + ';
        direction += deltaX > 0 ? '→ Right' : '← Left';
    }
    
    return direction;
}

// Update debug panel with current interaction info
function updateDebugPanel(faceInfo, deltaX = 0, deltaY = 0) {
    if (!faceInfo) {
        // Reset debug panel
        debugPanel.face.textContent = '-';
        debugPanel.colorIndicator.style.backgroundColor = 'transparent';
        debugPanel.colorName.textContent = '-';
        debugPanel.coords.textContent = '-';
        debugPanel.direction.textContent = '-';
        return;
    }
    
    // Update face
    debugPanel.face.textContent = getFaceName(faceInfo.axis, faceInfo.layer);
    
    // Update color
    const faceColor = getFaceColor(faceInfo.cubie, faceInfo.axis, faceInfo.layer, faceInfo.materialIndex);
    if (faceColor) {
        debugPanel.colorIndicator.style.backgroundColor = getColorHexString(faceColor.hex);
        debugPanel.colorName.textContent = faceColor.name;
    } else {
        debugPanel.colorIndicator.style.backgroundColor = 'transparent';
        debugPanel.colorName.textContent = 'Unknown';
    }
    
    // Update coordinates
    const pos = faceInfo.cubiePos;
    debugPanel.coords.textContent = `(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)})`;
    
    // Update direction
    debugPanel.direction.textContent = getDirectionText(deltaX, deltaY);
}

// Scene setup
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(5, 5, 7);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(5, 10, 7);
scene.add(directionalLight);

const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
directionalLight2.position.set(-5, -5, -5);
scene.add(directionalLight2);

// Cube group
const cubeGroup = new THREE.Group();
scene.add(cubeGroup);

// Initialize the cube logic
const rubiksCube = new RubiksCube(cubeGroup);

// Initialize modules following SOLID principles
// HighlightManager - SRP: manages visual feedback
const highlightManager = new HighlightManager();

// Touch rotation constants
const CENTER_CUBIE_THRESHOLD = 0.01;
const TANGENT_ALIGNMENT_THRESHOLD = 0.1;
const TOUCH_ROTATION_SCALE = 2.0;
const MIN_SWIPE_THRESHOLD = 1;

// 3x3x3, including the core cubie that is never visible
const EXPECTED_CUBIE_COUNT = 27;

// Reusable object for cube orbit rotation to avoid creating new objects on every move
const arcballDeltaQuaternion = new THREE.Quaternion();

// Get the current arcball drag center/radius from the container's on-screen size
function getArcballGeometry() {
    const rect = container.getBoundingClientRect();
    return {
        center: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
        radius: ArcballRotation.getArcballRadius(rect.width, rect.height)
    };
}

// Apply an arcball drag step to the cube's orientation
function applyArcballDrag(prevPos, currPos) {
    const { center, radius } = getArcballGeometry();
    const delta = ArcballRotation.computeArcballDelta(prevPos, currPos, center, radius);
    arcballDeltaQuaternion.set(delta.x, delta.y, delta.z, delta.w);
    cubeGroup.quaternion.multiplyQuaternions(arcballDeltaQuaternion, cubeGroup.quaternion);
}

/**
 * Gets cubie type and neighbor faces for special corner rotation behavior.
 */
function getCubieTypeAndNeighbors(clickedAxis, clickedLayer, cubiePos) {
    return rubiksCube.getCubieTypeAndNeighbors(clickedAxis, clickedLayer, cubiePos);
}

/**
 * Selects which neighbor face to rotate for a corner cubie based on swipe direction.
 */
function selectCornerNeighborBySwipeDirection(neighborFaces, deltaX, deltaY) {
    return rubiksCube.selectCornerNeighborBySwipeDirection(neighborFaces, deltaX, deltaY);
}

/**
 * Selects which middle slice a swipe on a center cubie turns. The decision is
 * CenterSlice's; this only measures where the touched face's two in-face axes
 * point on screen right now, through the real camera, so the answer follows the
 * cube's orientation and the camera's angle.
 */
function selectCenterSliceBySwipeDirection(clickedAxis, clickedLayer, deltaX, deltaY) {
    const screenDirections = {};
    ['x', 'y', 'z'].filter(axis => axis !== clickedAxis).forEach(axis => {
        screenDirections[axis] = projectCubeAxisToScreen(axis, clickedAxis, clickedLayer);
    });
    return CenterSlice.selectCenterSlice(clickedAxis, { x: deltaX, y: deltaY }, screenDirections);
}

// Screen-space direction (client pixels, y down) of a cube-local axis, measured
// at the center of the given face.
function projectCubeAxisToScreen(axis, faceAxis, faceLayer) {
    const unit = name => new THREE.Vector3(name === 'x' ? 1 : 0, name === 'y' ? 1 : 0, name === 'z' ? 1 : 0);
    const faceCenter = unit(faceAxis).multiplyScalar(faceLayer * CUBE_TOTAL_SIZE);
    const alongAxis = faceCenter.clone().add(unit(axis));

    cubeGroup.localToWorld(faceCenter).project(camera);
    cubeGroup.localToWorld(alongAxis).project(camera);

    return {
        x: (alongAxis.x - faceCenter.x) * window.innerWidth / 2,
        y: -(alongAxis.y - faceCenter.y) * window.innerHeight / 2
    };
}

// Get cubies from the cube instance
function getCubies() {
    return rubiksCube.getCubies();
}

// Initialize the cube
function initCube() {
    rubiksCube.initCube();
    updateStatus('Ready');
}

// Get cubies on a specific face
function getCubiesOnFace(axis, value) {
    return rubiksCube.getCubiesOnFace(axis, value);
}

// Rotate a face - delegate to cube instance
function rotateFace(axis, layer, direction, record = true, callback = null) {
    rubiksCube.rotateFace(axis, layer, direction, record, callback);
}

// Execute a move by name - delegate to cube instance
function executeMove(moveName, record = true, callback = null) {
    rubiksCube.executeMove(moveName, record, callback);
}

// Scramble the cube
function scramble() {
    if (!canStartSequence()) return;

    invalidateStepSession(); // a new scramble is a new puzzle
    uiController.updateStatus('Scrambling...');
    uiController.disableButtons();

    rubiksCube.scramble(() => {
        uiController.updateStatus('Scrambled! Click Solve to auto-solve');
        uiController.enableButtons();
    });
}

// Solving methods (Strategy pattern, like rotationStrategy)
const SOLVE_MOVE_DURATION = 90; // faster than manual moves so long solutions stay watchable
const solverStrategies = {
    layered: new LayeredMethodSolver(),
    cfop: new CFOPMethodSolver()
};
const solverSelect = document.getElementById('solverSelect');
const solveProgressEl = document.getElementById('solve-progress');
let isAutoSolving = false;

// ---- Solve speed slider ----
// Slider is linear (-2..2) representing log2(multiplier), so dragging feels
// evenly-paced across the 0.25x-4x range instead of bunching up near 1x.
const SPEED_STORAGE_KEY = 'cubeSolveSpeed';
const speedSlider = document.getElementById('speedSlider');
const speedReadout = document.getElementById('speed-readout');

function applySpeedMultiplier(multiplier) {
    rubiksCube.setSpeedMultiplier(multiplier);
    if (speedReadout) speedReadout.textContent = `${multiplier.toFixed(1)}x`;
    if (speedSlider) speedSlider.setAttribute('aria-valuetext', `${multiplier.toFixed(1)} times speed`);
}

if (speedSlider) {
    const savedMultiplier = Math.min(4, Math.max(0.25, parseFloat(localStorage.getItem(SPEED_STORAGE_KEY)) || 1));
    speedSlider.value = Math.log2(savedMultiplier);
    applySpeedMultiplier(savedMultiplier);

    speedSlider.addEventListener('input', () => {
        const multiplier = Math.pow(2, parseFloat(speedSlider.value));
        applySpeedMultiplier(multiplier);
        localStorage.setItem(SPEED_STORAGE_KEY, multiplier);
    });
}

// ---- Zoom slider ----
// Slider value and camera distance share the same [ZOOM_MIN, ZOOM_MAX] range but
// are mirrored (value = ZOOM_MIN + ZOOM_MAX - distance) so left=zoomed-out/right=zoomed-in,
// while native range rendering keeps min on the left. The mapping is self-inverse,
// so the same formula converts both directions.
const ZOOM_STORAGE_KEY = 'cubeZoomDistance';
const ZOOM_MIN = 5;
const ZOOM_MAX = 20;
const DEFAULT_ZOOM_DISTANCE = camera.position.length();
const zoomSlider = document.getElementById('zoomSlider');
const zoomReadout = document.getElementById('zoom-readout');

function setZoomDistance(distance, fromSlider) {
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, distance));
    camera.position.normalize().multiplyScalar(clamped);
    const zoomPercent = Math.round(DEFAULT_ZOOM_DISTANCE / clamped * 100);
    if (zoomReadout) zoomReadout.textContent = `Zoom: ${zoomPercent}%`;
    if (zoomSlider) zoomSlider.setAttribute('aria-valuetext', `${zoomPercent} percent zoom`);
    if (!fromSlider && zoomSlider) zoomSlider.value = ZOOM_MIN + ZOOM_MAX - clamped;
    localStorage.setItem(ZOOM_STORAGE_KEY, clamped);
}

if (zoomSlider) {
    const savedDistance = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, parseFloat(localStorage.getItem(ZOOM_STORAGE_KEY)) || DEFAULT_ZOOM_DISTANCE));
    setZoomDistance(savedDistance, false);

    zoomSlider.addEventListener('input', () => {
        setZoomDistance(ZOOM_MIN + ZOOM_MAX - parseFloat(zoomSlider.value), true);
    });
}

function getSelectedSolver() {
    const key = solverSelect ? solverSelect.value : 'layered';
    return solverStrategies[key] || solverStrategies.layered;
}


function showSolveProgress(text) {
    if (solveProgressEl) {
        solveProgressEl.textContent = text;
        solveProgressEl.style.display = 'block';
    }
}

function hideSolveProgress() {
    if (solveProgressEl) {
        solveProgressEl.style.display = 'none';
    }
}

// ---- Step-by-step solve mode (bottom sheet driven by StepSession) ----
const STEP_REWIND_DURATION = 45; // rewinds can be long, play them extra fast

const stepsBtn = document.getElementById('stepsBtn');
const stepSheet = document.getElementById('step-sheet');
const stepSheetClose = document.getElementById('step-sheet-close');
const stepSheetStatus = document.getElementById('step-sheet-status');
const stepList = document.getElementById('step-list');
const stepInstructions = document.getElementById('step-instructions');
const stepInstructionsTitle = document.getElementById('step-instructions-title');
const stepInstructionsGoal = document.getElementById('step-instructions-goal');
const stepInstructionsFront = document.getElementById('step-instructions-front');
const stepFrontSwatch = document.getElementById('step-front-swatch');
const stepFrontText = document.getElementById('step-front-text');
const stepInstructionsAlg = document.getElementById('step-instructions-alg');
const stepInstructionsMoves = document.getElementById('step-instructions-moves');
const stepPlayBtn = document.getElementById('step-play-btn');
let stepSession = null;

function stepModeActive() {
    return stepSession !== null && stepSession.alive;
}

function ensureStepSession() {
    if (!stepModeActive()) {
        stepSession = new StepSession(getSelectedSolver(), rubiksCube.state);
    }
}

function invalidateStepSession() {
    if (stepSession) stepSession.invalidate();
    stepSession = null;
    stepSheet.hidden = true;
}

function updateStepsBtnState() {
    stepsBtn.hidden = !getSelectedSolver().supportsSteps();
    stepsBtn.disabled = isAutoSolving;
}

function formatStepMoves(moves, limit = 16) {
    const names = moves.map(m => m.name);
    if (names.length <= limit) return names.join(' ');
    return `${names.slice(0, limit).join(' ')} … (${names.length} moves)`;
}

function stepListItem(icon, label, meta, onTap, extraClass) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'step-item' + (extraClass ? ' ' + extraClass : '');
    btn.innerHTML = `<span class="step-icon">${icon}</span><span class="step-label">${label}</span><span class="step-meta">${meta}</span>`;
    btn.addEventListener('click', onTap);
    li.appendChild(btn);
    stepList.appendChild(li);
}

function renderStepSheet() {
    if (!stepModeActive() || stepSheet.hidden) return;
    const stages = stepSession.getStages();
    const preview = stepSession.preview();
    const previewByIndex = {};
    preview.forEach(st => { previewByIndex[st.index] = st.moves; });
    const current = stepSession.currentStep;

    stepList.innerHTML = '';
    stepListItem(current === 0 ? '▶' : '⏮', 'Start (scrambled)', '',
        () => playStepJump(0), current === 0 ? 'step-current' : '');
    stages.forEach(st => {
        const icon = st.status === 'done' ? '✓' : st.status === 'current' ? '▶' : '○';
        const moves = previewByIndex[st.index];
        const meta = st.status === 'pending' && moves ? `${moves.length} moves` : st.status === 'pending' ? '' : '✓';
        stepListItem(icon, `${st.index}. ${st.name}`, meta,
            () => playStepJump(st.index), st.status === 'current' ? 'step-current' : '');
    });

    const next = current < stages.length ? current + 1 : null;
    stepInstructions.hidden = false;
    if (next) {
        const nextMoves = previewByIndex[next] || [];
        const def = stepSession.getStageDefinition(next);
        stepInstructionsTitle.textContent = `Step ${next}: ${def.name}`;
        stepInstructionsGoal.textContent = def.goal;
        updateStepFrontIndicator();
        stepInstructionsAlg.textContent = `Algorithm: ${def.algorithm}`;
        stepInstructionsMoves.textContent = nextMoves.length
            ? `Your cube: ${formatStepMoves(nextMoves)}`
            : 'Your cube: already done ✓';
        stepPlayBtn.textContent = `▶ Solve step ${next} for me`;
        stepPlayBtn.onclick = () => playStepJump(next);
    } else {
        stepInstructionsTitle.textContent = 'Cube solved! 🎉';
        stepInstructionsGoal.textContent = 'Tap any step to rewind and practice it again.';
        stepInstructionsFront.hidden = true;
        stepInstructionsAlg.textContent = '';
        stepInstructionsMoves.textContent = '';
        stepPlayBtn.textContent = '⏮ Back to start';
        stepPlayBtn.onclick = () => playStepJump(0);
    }
}

// The move letters (R, U, F…) are relative to the solver's frame: white face
// down and one side color as Front. Show that color so the user can turn the
// cube to match before following along.
function updateStepFrontIndicator() {
    const color = SolverEngineBase.frontCenterColor(stepSession.currentState());
    if (!color || !FACE_COLORS[color]) {
        stepInstructionsFront.hidden = true;
        return;
    }
    stepInstructionsFront.hidden = false;
    stepFrontSwatch.style.backgroundColor = FACE_COLORS[color].hex;
    stepFrontText.textContent = `${FACE_COLORS[color].name} — turn the cube so ${color} faces you`;
}

function playStepJump(target) {
    if (isAutoSolving || !canStartSequence()) return;
    if (!stepModeActive()) return;

    let plan;
    try {
        plan = stepSession.goTo(target);
    } catch (err) {
        console.error('Step solver failed:', err);
        uiController.updateStatus('Step solver failed — try Reset');
        return;
    }
    if (plan.moves.length === 0) {
        renderStepSheet();
        return;
    }

    isAutoSolving = true;
    uiController.disableButtons();
    updateStepsBtnState();

    const labeled = [];
    if (plan.kind === 'rewind') {
        plan.moves.forEach(m => labeled.push({ m, label: 'Rewinding' }));
    } else {
        plan.stages.forEach(st => st.moves.forEach(m => labeled.push({ m, label: st.stage })));
    }
    const duration = plan.kind === 'rewind' ? STEP_REWIND_DURATION : SOLVE_MOVE_DURATION;
    let i = 0;
    const playNext = () => {
        if (i >= labeled.length) {
            isAutoSolving = false;
            uiController.enableButtons();
            updateStepsBtnState();
            stepSheetStatus.hidden = true;
            renderStepSheet();
            if (target === 0) uiController.updateStatus('Back at the scramble — try step 1!');
            else if (target === stepSession.stageCount && plan.kind === 'forward') uiController.updateStatus('Solved! ✨');
            else uiController.updateStatus(`Step ${target} done — try the next one yourself!`);
            return;
        }
        const { m, label } = labeled[i++];
        stepSheetStatus.hidden = false;
        stepSheetStatus.textContent = `${label} — ${m.name}  (${i}/${labeled.length})`;
        rubiksCube.rotateFace(m.axis, m.layer, m.direction, false, playNext, duration, true);
    };
    playNext();
}

stepsBtn.addEventListener('click', () => {
    if (isAutoSolving) return;
    if (stepSheet.hidden) {
        ensureStepSession();
        stepSheet.hidden = false;
        renderStepSheet();
        placePanel();
    } else {
        stepSheet.hidden = true;
    }
});

stepSheetClose.addEventListener('click', () => {
    stepSheet.hidden = true;
});

// ---- Draggable step panel (ADR 0003) ----
// PanelPosition decides where the panel may sit; this code only measures the
// DOM and applies the result.
const stepSheetHeader = document.getElementById('step-sheet-header');
const stepSheetReset = document.getElementById('step-sheet-reset');
const controlsPanel = document.getElementById('controls');
const PANEL_DRAG_THRESHOLD = 6; // px before a press becomes a drag (FR-D-02)
const phoneLayoutQuery = window.matchMedia(PanelPosition.PHONE_QUERY);
let panelDrag = null;
let panelDown = 0; // phone layout: px slid down from rest (ADR 0003)

function isPhoneLayout() {
    return phoneLayoutQuery.matches;
}

function panelMetrics() {
    const sheetRect = stepSheet.getBoundingClientRect();
    const headerRect = stepSheetHeader.getBoundingClientRect();
    return {
        rect: sheetRect,
        panel: {
            width: sheetRect.width,
            height: sheetRect.height,
            headerHeight: headerRect.bottom - sheetRect.top
        },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        minY: controlsPanel.getBoundingClientRect().bottom
    };
}

function applyWidePosition(pos) {
    stepSheet.style.left = `${pos.x}px`;
    stepSheet.style.top = `${pos.y}px`;
    stepSheet.style.bottom = 'auto';
    stepSheet.style.right = 'auto';
    stepSheet.style.transform = 'none';
}

// panelDown is the offset the user chose; what is shown is that offset
// clamped to the sheet's current height, so a shorter list never loses it.
function showDown() {
    const down = PanelPosition.clampDown(panelDown, panelMetrics().panel);
    stepSheet.style.transform = down > 0 ? `translateY(${down}px)` : '';
    return down;
}

stepSheet.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    if (!e.target.closest('#step-sheet-header, #step-sheet-grip')) return;
    const { rect, panel } = panelMetrics();
    panelDrag = {
        id: e.pointerId, phone: isPhoneLayout(), moved: false,
        startX: e.clientX, startY: e.clientY,
        originX: rect.left, originY: rect.top,
        originDown: PanelPosition.clampDown(panelDown, panel)
    };
    // Capture now, not at the threshold: a fast first move can already be
    // outside the header and would otherwise never reach these listeners.
    stepSheet.setPointerCapture(e.pointerId);
});

stepSheet.addEventListener('pointermove', (e) => {
    if (!panelDrag || e.pointerId !== panelDrag.id) return;
    const dx = e.clientX - panelDrag.startX;
    const dy = e.clientY - panelDrag.startY;
    if (!panelDrag.moved) {
        if (Math.hypot(dx, dy) < PANEL_DRAG_THRESHOLD) return;
        panelDrag.moved = true;
        stepSheet.classList.add('dragging');
    }
    const m = panelMetrics();
    if (panelDrag.phone) {
        panelDown = PanelPosition.clampDown(panelDrag.originDown + dy, m.panel);
        showDown();
    } else {
        applyWidePosition(PanelPosition.clampWide(
            { x: panelDrag.originX + dx, y: panelDrag.originY + dy }, m.panel, m.viewport, m.minY));
    }
});

function endPanelDrag(e) {
    if (!panelDrag || e.pointerId !== panelDrag.id) return;
    const { moved, phone } = panelDrag;
    panelDrag = null;
    stepSheet.classList.remove('dragging');
    if (!moved) return; // a tap under the threshold saves nothing (FR-D-02)
    if (phone) {
        saveStoredPosition({ down: panelDown });
    } else {
        const rect = stepSheet.getBoundingClientRect();
        saveStoredPosition({ x: rect.left, y: rect.top });
    }
}
stepSheet.addEventListener('pointerup', endPanelDrag);
stepSheet.addEventListener('pointercancel', endPanelDrag);

// ---- Per-device memory (ADR 0003, FR-S-01..03) ----
// Only this device's localStorage; written at drag end, never while
// dragging and never by a re-clamp.
function readStoredPosition() {
    try {
        return PanelPosition.parse(localStorage.getItem(PanelPosition.STORAGE_KEY));
    } catch (e) {
        return { wide: null, down: null };
    }
}

// Writes one layout's fields and keeps the other layout's.
function saveStoredPosition(fields) {
    const stored = readStoredPosition();
    const data = Object.assign({}, stored.wide || {},
        stored.down !== null ? { down: stored.down } : {}, fields);
    try {
        localStorage.setItem(PanelPosition.STORAGE_KEY, JSON.stringify(data));
    } catch (e) { /* storage unavailable: the position just isn't remembered */ }
    updateResetButton();
}

// Wide: "Reset" shows only once a position is stored (FR-R-01).
// Phone: ↺ is always there, disabled until an offset is stored (FR-R-02).
function updateResetButton() {
    const stored = readStoredPosition();
    if (isPhoneLayout()) {
        stepSheetReset.hidden = false;
        stepSheetReset.setAttribute('aria-disabled', String(stored.down === null));
    } else {
        stepSheetReset.hidden = stored.wide === null;
        stepSheetReset.removeAttribute('aria-disabled');
    }
}

// Forgets only the current layout's field, returns the panel to that
// layout's default and keeps it open (FR-R-03).
stepSheetReset.addEventListener('click', () => {
    if (stepSheetReset.getAttribute('aria-disabled') === 'true') return;
    const stored = readStoredPosition();
    const keep = isPhoneLayout()
        ? (stored.wide ? Object.assign({}, stored.wide) : null)
        : (stored.down !== null ? { down: stored.down } : null);
    try {
        if (keep) localStorage.setItem(PanelPosition.STORAGE_KEY, JSON.stringify(keep));
        else localStorage.removeItem(PanelPosition.STORAGE_KEY);
    } catch (e) { /* nothing stored to forget */ }
    panelDown = 0;
    placePanel();
    stepSheetClose.focus();
});

// Puts the panel where this device left it, for the current layout,
// clamped to the current viewport. Reads storage, never writes it.
function placePanel() {
    if (stepSheet.hidden || panelDrag) return;
    stepSheet.removeAttribute('style');
    const stored = readStoredPosition();
    updateResetButton();
    if (isPhoneLayout()) {
        panelDown = stored.down !== null ? stored.down : 0;
        showDown();
    } else if (stored.wide) {
        const m = panelMetrics();
        applyWidePosition(PanelPosition.clampWide(stored.wide, m.panel, m.viewport, m.minY));
    }
}

// ---- Keyboard (ADR 0003, FR-K-02) ----
// With the header focused, arrows move the panel 16px through the same
// clamps as a drag and save like a drag end. Phone: Up/Down only.
const PANEL_KEY_STEP = 16;
const PANEL_KEY_DELTAS = {
    ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]
};

stepSheetHeader.addEventListener('keydown', (e) => {
    if (e.target !== stepSheetHeader) return;
    const delta = PANEL_KEY_DELTAS[e.key];
    if (!delta) return;
    e.preventDefault();
    e.stopPropagation();
    const m = panelMetrics();
    if (isPhoneLayout()) {
        if (delta[1] === 0) return;
        panelDown = PanelPosition.clampDown(
            PanelPosition.clampDown(panelDown, m.panel) + delta[1] * PANEL_KEY_STEP, m.panel);
        showDown();
        saveStoredPosition({ down: panelDown });
    } else {
        const pos = PanelPosition.clampWide(
            { x: m.rect.left + delta[0] * PANEL_KEY_STEP, y: m.rect.top + delta[1] * PANEL_KEY_STEP },
            m.panel, m.viewport, m.minY);
        applyWidePosition(pos);
        saveStoredPosition(pos);
    }
});

// Fires on rotation too; a layout switch picks up that layout's own field.
window.addEventListener('resize', placePanel);

// The step list changes the sheet's height; keep the stored offset and
// re-clamp it so the visible part does not change by itself (FR-P-03).
new ResizeObserver(() => {
    if (stepSheet.hidden || !isPhoneLayout() || panelDown === 0) return;
    showDown();
}).observe(stepSheet);

if (solverSelect) {
    solverSelect.addEventListener('change', () => {
        // The session plans with the previously selected solver's stages, so
        // any method change invalidates it.
        invalidateStepSession();
        updateStepsBtnState();
    });
}

// The user's own turns (drags, keyboard) flow into the session so rewinds
// undo their attempts and forward jumps re-plan around them.
rubiksCube.onUserMove = move => {
    if (stepModeActive() && !isAutoSolving) {
        stepSession.recordManual(move);
        renderStepSheet();
    }
};

// Solve the cube with the selected method
function solve() {
    if (isAutoSolving || !canStartSequence()) return;

    // In step mode, Solve means "jump to the final step" so the session
    // stays valid and the user can still rewind afterwards.
    if (stepModeActive() && getSelectedSolver() === stepSession.solver) {
        playStepJump(stepSession.stageCount);
        return;
    }

    const solver = getSelectedSolver();
    let stages;
    try {
        stages = solver.solve({ state: rubiksCube.state, history: rubiksCube.moveHistory });
    } catch (err) {
        console.error('Solver failed:', err);
        uiController.updateStatus('Solver failed — try Reset');
        return;
    }

    if (stages.length === 0) {
        uiController.updateStatus('Cube is already solved!');
        return;
    }

    isAutoSolving = true;
    uiController.updateStatus(`Solving with ${solver.getName()}...`);
    uiController.disableButtons();

    const totalMoves = stages.reduce((n, st) => n + st.moves.length, 0);
    let played = 0;

    const playStage = (stageIndex) => {
        if (stageIndex >= stages.length) {
            rubiksCube.moveHistory = [];
            isAutoSolving = false;
            hideSolveProgress();
            uiController.updateStatus('Solved! ✨');
            uiController.enableButtons();
            updateStepsBtnState();
            return;
        }
        const stage = stages[stageIndex];
        const playMove = (moveIndex) => {
            if (moveIndex >= stage.moves.length) {
                playStage(stageIndex + 1);
                return;
            }
            const move = stage.moves[moveIndex];
            played++;
            showSolveProgress(`${stage.stage} — ${move.name}  (${played}/${totalMoves})`);
            rubiksCube.rotateFace(move.axis, move.layer, move.direction, false,
                () => playMove(moveIndex + 1), SOLVE_MOVE_DURATION, true);
        };
        playMove(0);
    };
    playStage(0);
}

// Reset the cube
function reset() {
    if (!canStartSequence()) return;
    invalidateStepSession();
    rubiksCube.reset();
    uiController.updateStatus('Ready');
}

// Initialize the cube
function initCube() {
    rubiksCube.initCube();
    uiController.updateStatus('Ready');
}

// Setup UI event listeners (using UIController - SRP)
uiController.setupButtonListeners({
    scramble: scramble,
    solve: solve,
    reset: reset
});

// Mouse controls for rotating the view
let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };

// State for modifier key-based face rotation (Ctrl/Cmd to lock cube and swipe faces)
let modifierKeyState = {
    isLocked: false,            // Whether cube rotation is locked (modifier key held)
    activeFaceRotation: null,   // Current active face rotation state
    swipeStartPos: null,        // Starting position of swipe
    swipeInitialPos: null,      // Initial position for direction detection (corners)
    swipeStartFace: null,       // Face being swiped
    rotationContext: null,      // Live rotation: { group, axis, layer, angle, ... }
    deferredTurn: null,         // Face captured while a previous turn was still easing
    highlightedCubie: null,     // Currently highlighted cubie
    originalMaterials: null,    // Original materials for restoration
    cornerRotationStarted: false // Whether corner rotation has started (after direction detected)
};

// Get face information from a mouse position (reuses logic from getFaceFromTouch)
function getFaceFromMouse(mouseEvent) {
    mouse.x = (mouseEvent.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(mouseEvent.clientY / window.innerHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    
    // Check intersection with all cubies
    const intersects = raycaster.intersectObjects(getCubies(), true);
    
    if (intersects.length > 0) {
        const intersect = intersects[0];
        const cubie = intersect.object;
        
        // Get local normal (before transformation) for face index determination
        const localNormal = intersect.face.normal.clone();
        
        // Get the cubie's position in cubeGroup's local space
        const cubiePos = cubie.position.clone();
        
        // Transform the face normal to cubeGroup's local space
        const normalInCubeSpace = localNormal.clone();
        normalInCubeSpace.applyQuaternion(cubie.quaternion);
        
        // Determine which face of the cube was hit based on normal in cube's local space
        const absX = Math.abs(normalInCubeSpace.x);
        const absY = Math.abs(normalInCubeSpace.y);
        const absZ = Math.abs(normalInCubeSpace.z);
        
        let axis, layer;
        if (absX >= absY && absX >= absZ) {
            axis = 'x';
            layer = normalInCubeSpace.x > 0 ? 1 : -1;
        } else if (absY >= absZ) {
            axis = 'y';
            layer = normalInCubeSpace.y > 0 ? 1 : -1;
        } else {
            axis = 'z';
            layer = normalInCubeSpace.z > 0 ? 1 : -1;
        }
        
        // Check if this cubie is on the determined layer
        const faceCubies = getCubiesOnFace(axis, layer);
        if (faceCubies.includes(cubie)) {
            // Get cubie type and neighbors
            const { cubieType, neighborFaces } = getCubieTypeAndNeighbors(axis, layer, cubiePos);
            
            // Transform normal to world space for rotation calculations
            const worldNormal = intersect.face.normal.clone();
            worldNormal.transformDirection(cubie.matrixWorld);
            
            // Return face info with cubie type and neighbors for corner handling
            return { 
                axis, 
                layer, 
                cubie, 
                normal: localNormal, 
                worldNormal: worldNormal, 
                cubiePos: cubiePos,
                cubieType,
                neighborFaces,
                materialIndex: intersect.face.materialIndex // Add material index from raycasting
            };
        }
    }
    
    return null;
}

// ---- Shared face-rotation plumbing (touch and mouse paths) ----
//
// A rotation group owns its 6-9 cubies for as long as a face is turning. Two
// things used to go wrong when a second gesture began before the first had
// settled: removing the old group from cubeGroup took its cubies out of the
// scene graph with it, and the snap animation re-read the *live* gesture state
// on every frame, so it applied the old angle to the new group and recorded a
// move for the wrong face.
//
// Both are fixed the same way: every rotation gets its own context object, and
// the closure that animates it never looks at anything else.

// Contexts handed off to a snap animation. They are no longer the live gesture
// but they still own their cubies, so they must be settled before any new
// group can be built out of those same cubies.
let pendingSettlements = [];

// Every path that turns a face asks the arbiter first. Keeping the question in
// one place is the point: the bug this fixes existed because each path guarded
// itself, and the touch path did not guard at all.
function currentTurnWorld() {
    let liveTurnSource = null;
    if (touchState.rotationContext || touchState.deferredTurn) {
        liveTurnSource = TurnArbiter.TURN_SOURCES.TOUCH;
    } else if (modifierKeyState.rotationContext || modifierKeyState.deferredTurn) {
        liveTurnSource = TurnArbiter.TURN_SOURCES.MOUSE;
    }

    return {
        liveTurnSource,
        settlingTurns: pendingSettlements.length,
        programmaticTurn: isAutoSolving
            || rubiksCube.getIsAnimating()
            || rubiksCube.getAnimationQueueLength() > 0
    };
}

// Ask whether a turn may start, telling the user when the answer is no.
// Callers start the turn unless the verdict was a refusal - a deferred turn is
// still going to happen.
function requestTurn(source) {
    const verdict = TurnArbiter.evaluateTurnRequest({ source }, currentTurnWorld());
    if (!verdict.allowed && verdict.message) {
        uiController.updateStatus(verdict.message);
    }
    return verdict;
}

// A sequence may start only if nothing is already animating and no user turn
// is still in flight. The arbiter owns the second half of that question; a
// solve planned around a face the user has not finished turning would be
// planned around a cube position that is about to change.
function canStartSequence() {
    if (rubiksCube.getIsAnimating() || rubiksCube.getAnimationQueueLength() > 0) return false;
    return requestTurn(TurnArbiter.TURN_SOURCES.PROGRAMMATIC).allowed;
}

// A rotation's angle only ever moves through here, so the axis-to-property
// mapping lives in one place instead of the six switch statements it replaces.
function applyRotationAngle(ctx, angle) {
    if (!ctx || !ctx.group) return;
    ctx.angle = angle;
    ctx.group.rotation[ctx.axis] = angle;
}

// Build a rotation group for a face and parent that face's cubies to it.
// Settles anything still easing first, so those cubies are back under
// cubeGroup and can be claimed here.
function createRotationContext(axis, layer, startAngle = 0) {
    settlePendingRotations();

    const group = new THREE.Group();
    cubeGroup.add(group);

    getCubiesOnFace(axis, layer).forEach(cubie => {
        const localPos = cubie.position.clone();
        cubeGroup.remove(cubie);
        group.add(cubie);
        cubie.position.copy(localPos);
    });

    const ctx = { group, axis, layer, angle: 0, snapAngle: 0, settled: false };
    applyRotationAngle(ctx, startAngle);
    return ctx;
}

// Reparent a context's cubies into cubeGroup at snapped grid positions, drop
// the group, and record the move. Idempotent - a context that already settled
// is ignored, so a preempted snap animation cannot settle a second time.
function settleRotationGroup(ctx, finalAngle) {
    const queued = pendingSettlements.indexOf(ctx);
    if (queued !== -1) pendingSettlements.splice(queued, 1);

    if (!ctx || ctx.settled || !ctx.group) return;
    ctx.settled = true;

    applyRotationAngle(ctx, finalAngle);

    ctx.group.children.slice().forEach(cubie => {
        const pos = new THREE.Vector3();
        cubie.getWorldPosition(pos);
        cubeGroup.worldToLocal(pos);

        pos.x = Math.round(pos.x / CUBE_TOTAL_SIZE) * CUBE_TOTAL_SIZE;
        pos.y = Math.round(pos.y / CUBE_TOTAL_SIZE) * CUBE_TOTAL_SIZE;
        pos.z = Math.round(pos.z / CUBE_TOTAL_SIZE) * CUBE_TOTAL_SIZE;

        const worldQuaternion = new THREE.Quaternion();
        cubie.getWorldQuaternion(worldQuaternion);

        ctx.group.remove(cubie);
        cubeGroup.add(cubie);

        cubie.position.copy(pos);

        const cubeGroupWorldQuaternion = new THREE.Quaternion();
        cubeGroup.getWorldQuaternion(cubeGroupWorldQuaternion);
        const invertedQuaternion = cubeGroupWorldQuaternion.clone().invert();
        cubie.quaternion.copy(worldQuaternion).premultiply(invertedQuaternion);
    });

    cubeGroup.remove(ctx.group);
    ctx.group = null;

    // Record the move if it landed on a quarter turn. Normalize to 0-3, where
    // 2 is a half turn and 3 is a quarter turn the other way.
    const quarterTurns = Math.round(finalAngle / (Math.PI / 2));
    const normalizedTurns = ((quarterTurns % 4) + 4) % 4;
    if (normalizedTurns === 1) {
        rubiksCube.recordMove(ctx.axis, ctx.layer, 1);
    } else if (normalizedTurns === 3) {
        rubiksCube.recordMove(ctx.axis, ctx.layer, -1);
    } else if (normalizedTurns === 2) {
        rubiksCube.recordMove(ctx.axis, ctx.layer, 1);
        rubiksCube.recordMove(ctx.axis, ctx.layer, 1);
    }
    // normalizedTurns === 0 means the face came back where it started

    updateFrontFaceIndicator();

    if (!drainingSettlements && pendingSettlements.length === 0) {
        startDeferredTurns();
    }
}

// True while settlePendingRotations is draining, so hand-off waits for the
// whole drain instead of firing after the first context comes off the list.
let drainingSettlements = false;

// Settle every context still easing toward its snap angle, at that snap angle
// rather than wherever the ease happens to be, so the cube stays on the grid.
function settlePendingRotations() {
    const easing = pendingSettlements.slice();
    pendingSettlements.length = 0;

    drainingSettlements = true;
    easing.forEach(ctx => settleRotationGroup(ctx, ctx.snapAngle));
    drainingSettlements = false;

    if (easing.length > 0) startDeferredTurns();
}

// A gesture that arrived while a previous turn was still easing was captured
// but given no rotation group. The cube is free now, so build it.
//
// The turn starts from zero and tracks from wherever the finger is now, which
// means the drag that happened during the wait is discarded. Replaying it does
// not help: it relocates the pop onto the new face and can make it larger.
function startDeferredTurns() {
    const deferredTouch = touchState.deferredTurn;
    if (deferredTouch) {
        touchState.deferredTurn = null;
        touchState.rotationContext =
            createRotationContext(deferredTouch.axis, deferredTouch.layer, deferredTouch.angle);
    }

    const deferredMouse = modifierKeyState.deferredTurn;
    if (deferredMouse) {
        modifierKeyState.deferredTurn = null;
        modifierKeyState.rotationContext =
            createRotationContext(deferredMouse.axis, deferredMouse.layer, deferredMouse.angle);
    }
}

const SNAP_DURATION = 200;

// How long an in-flight snap gets once a new gesture is waiting behind it.
// The whole 200ms costs the waiting gesture most of its swipe, and the drag
// spent waiting cannot all be recovered, so the ease is hurried instead.
const HANDOFF_SNAP_DURATION = 50;

// Ease a rotation to its nearest quarter turn, then settle it. The context is
// captured here rather than read from the live gesture state, so a gesture
// that starts mid-ease can never be finalized with this rotation's angle.
function animateSnapToQuarterTurn(ctx) {
    if (!ctx || !ctx.group) return;

    const snapAngle = Math.round(ctx.angle / (Math.PI / 2)) * (Math.PI / 2);
    ctx.snapAngle = snapAngle;

    if (Math.abs(snapAngle - ctx.angle) < 0.01) {
        settleRotationGroup(ctx, snapAngle);
        return;
    }

    // The ease is described on the context rather than captured in the
    // closure, so it can be re-based mid-flight when a gesture starts waiting.
    ctx.easeFrom = ctx.angle;
    ctx.easeStart = Date.now();
    ctx.easeDuration = SNAP_DURATION;

    pendingSettlements.push(ctx);

    function animate() {
        // A new gesture may have settled this context out from under us.
        if (ctx.settled) return;

        const elapsed = Date.now() - ctx.easeStart;
        const progress = Math.min(elapsed / ctx.easeDuration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);

        applyRotationAngle(ctx, ctx.easeFrom + (snapAngle - ctx.easeFrom) * eased);

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            settleRotationGroup(ctx, snapAngle);
        }
    }

    animate();
}

// A gesture is waiting on these to finish. Re-base each ease to land in
// HANDOFF_SNAP_DURATION starting from where the face is right now: the face
// keeps moving from its current angle, so there is no jump - it just gets
// there sooner, and the waiting gesture gets most of its swipe back.
function hastenPendingSettlements() {
    const now = Date.now();
    pendingSettlements.forEach(ctx => {
        if (ctx.easeStart + ctx.easeDuration - now <= HANDOFF_SNAP_DURATION) return;
        ctx.easeFrom = ctx.angle;
        ctx.easeStart = now;
        ctx.easeDuration = HANDOFF_SNAP_DURATION;
    });
}

// Start face rotation for modifier key mode. Guarded here rather than at each
// call site so a new one cannot skip the arbiter by forgetting to ask.
// Returns whether the gesture was accepted - on a deferral that is still true,
// the rotation group just arrives at hand-off instead of now.
function startModifierFaceRotation(axis, layer) {
    const verdict = requestTurn(TurnArbiter.TURN_SOURCES.MOUSE);
    if (!verdict.allowed) return false;

    if (verdict.verdict === TurnArbiter.TURN_VERDICTS.DEFER) {
        modifierKeyState.deferredTurn = { axis, layer, angle: 0 };
        hastenPendingSettlements();
        return true;
    }

    modifierKeyState.rotationContext = createRotationContext(axis, layer, 0);
    return true;
}

// Complete face rotation for modifier key mode - snap to nearest 90 degrees.
// The context is handed to the animation and cleared here, so the next gesture
// starts from a clean slate even while this one is still easing.
function completeModifierFaceRotation() {
    // The drag ended before hand-off, so there is nothing left to start.
    modifierKeyState.deferredTurn = null;

    const ctx = modifierKeyState.rotationContext;
    modifierKeyState.rotationContext = null;
    animateSnapToQuarterTurn(ctx);
}

// Highlight a cubie for modifier key mode
function highlightCubieForModifier(cubie, faceNormal) {
    removeModifierHighlight();
    
    if (!cubie) return;
    
    modifierKeyState.highlightedCubie = cubie;
    modifierKeyState.originalMaterials = [];
    
    const materials = Array.isArray(cubie.material) ? cubie.material : [cubie.material];
    
    let touchedFaceIndex = -1;
    if (faceNormal) {
        const absX = Math.abs(faceNormal.x);
        const absY = Math.abs(faceNormal.y);
        const absZ = Math.abs(faceNormal.z);
        
        if (absX >= absY && absX >= absZ) {
            touchedFaceIndex = faceNormal.x > 0 ? 0 : 1;
        } else if (absY >= absZ) {
            touchedFaceIndex = faceNormal.y > 0 ? 2 : 3;
        } else {
            touchedFaceIndex = faceNormal.z > 0 ? 4 : 5;
        }
    }
    
    materials.forEach((material, index) => {
        modifierKeyState.originalMaterials.push({
            color: material.color.clone(),
            emissive: material.emissive ? material.emissive.clone() : new THREE.Color(0x000000),
            emissiveIntensity: material.emissiveIntensity !== undefined ? material.emissiveIntensity : 0
        });
        
        if (index === touchedFaceIndex) {
            const lightenedColor = new THREE.Color().lerpColors(
                material.color,
                new THREE.Color(0xffffff),
                0.15
            );
            material.color.copy(lightenedColor);
            
            if (!material.emissive) {
                material.emissive = new THREE.Color(0x000000);
            }
            material.emissive.setHex(0xffffff);
            material.emissiveIntensity = 0.4;
        } else {
            const dimmedColor = new THREE.Color().lerpColors(
                material.color,
                new THREE.Color(0x000000),
                0.3
            );
            material.color.copy(dimmedColor);
        }
        
        material.needsUpdate = true;
    });
    
    cubie.material.needsUpdate = true;
}

// Remove highlighting for modifier key mode
function removeModifierHighlight() {
    if (modifierKeyState.highlightedCubie && modifierKeyState.originalMaterials) {
        const cubie = modifierKeyState.highlightedCubie;
        const materials = Array.isArray(cubie.material) ? cubie.material : [cubie.material];
        
        materials.forEach((material, index) => {
            if (modifierKeyState.originalMaterials[index]) {
                const original = modifierKeyState.originalMaterials[index];
                material.color.copy(original.color);
                
                if (material.emissive) {
                    material.emissive.copy(original.emissive);
                    material.emissiveIntensity = original.emissiveIntensity;
                }
                
                material.needsUpdate = true;
            }
        });
        
        cubie.material.needsUpdate = true;
        modifierKeyState.highlightedCubie = null;
        modifierKeyState.originalMaterials = null;
    }
}

// Calculate rotation angle for modifier key mode using proper 3D geometry
function calculateModifierRotationAngle(deltaX, deltaY, axis, layer, cubiePos) {
    let rotationAxisLocal = new THREE.Vector3();
    if (axis === 'x') rotationAxisLocal.set(1, 0, 0);
    else if (axis === 'y') rotationAxisLocal.set(0, 1, 0);
    else rotationAxisLocal.set(0, 0, 1);
    
    const rotationAxisWorld = rotationAxisLocal.clone().transformDirection(cubeGroup.matrixWorld);
    
    const cubieWorldPos = cubiePos.clone();
    cubeGroup.localToWorld(cubieWorldPos);
    
    const screenPoint = cubieWorldPos.clone().project(camera);
    
    const screenPointMoved = new THREE.Vector3(
        screenPoint.x + (deltaX / window.innerWidth) * 2,
        screenPoint.y - (deltaY / window.innerHeight) * 2,
        screenPoint.z
    );
    
    const worldPoint = screenPoint.clone().unproject(camera);
    const worldPointMoved = screenPointMoved.clone().unproject(camera);
    
    const swipeVec = new THREE.Vector3().subVectors(worldPointMoved, worldPoint);
    
    const axisCenter = new THREE.Vector3();
    if (axis === 'x') axisCenter.set(layer * CUBE_TOTAL_SIZE, 0, 0);
    else if (axis === 'y') axisCenter.set(0, layer * CUBE_TOTAL_SIZE, 0);
    else axisCenter.set(0, 0, layer * CUBE_TOTAL_SIZE);
    cubeGroup.localToWorld(axisCenter);
    
    const radiusVec = new THREE.Vector3().subVectors(cubieWorldPos, axisCenter);
    
    // Calculate perpendicular distance from rotation axis
    // Project radiusVec onto rotation axis to get parallel component
    const parallelComponent = radiusVec.dot(rotationAxisWorld);
    const parallelVec = rotationAxisWorld.clone().multiplyScalar(parallelComponent);
    // Perpendicular component is what's left
    const perpVec = new THREE.Vector3().subVectors(radiusVec, parallelVec);
    const perpDistance = perpVec.length();
    let tangent;
    
    if (perpDistance < CENTER_CUBIE_THRESHOLD) {
        // Cubie is on or very close to the rotation axis
        // Create a tangent based on camera right direction
        const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        tangent = new THREE.Vector3().crossVectors(rotationAxisWorld, cameraRight).normalize();
        if (tangent.length() < TANGENT_ALIGNMENT_THRESHOLD) {
            const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
            tangent = new THREE.Vector3().crossVectors(rotationAxisWorld, cameraUp).normalize();
        }
    } else {
        // Use perpendicular vector for tangent calculation
        tangent = new THREE.Vector3().crossVectors(rotationAxisWorld, perpVec).normalize();
    }
    
    const tangentComponent = swipeVec.dot(tangent);
    const angle = tangentComponent * TOUCH_ROTATION_SCALE;
    
    return angle;
}

container.addEventListener('mousedown', (e) => {
    // Check if modifier key (Ctrl or Cmd/Meta) is held
    if (e.ctrlKey || e.metaKey) {
        // Modifier key held - enable face rotation mode
        modifierKeyState.isLocked = true;
        isDragging = false;
        
        // Detect which face is being clicked
        const faceInfo = getFaceFromMouse(e);
        if (faceInfo) {
            modifierKeyState.swipeStartFace = faceInfo;
            modifierKeyState.swipeStartPos = { x: e.clientX, y: e.clientY };
            modifierKeyState.swipeInitialPos = { x: e.clientX, y: e.clientY };
            highlightCubieForModifier(faceInfo.cubie, faceInfo.normal);
            
            // Update debug panel with initial face info
            updateDebugPanel(faceInfo, 0, 0);
            
            // For corner and center cubies, delay rotation start until swipe direction is known
            if (faceInfo.cubieType === 'corner' || faceInfo.cubieType === 'center') {
                modifierKeyState.cornerRotationStarted = false;
                // Don't start rotation yet - wait for first move
            } else {
                // For edge cubies, start rotation immediately with clicked face
                modifierKeyState.cornerRotationStarted =
                    startModifierFaceRotation(faceInfo.axis, faceInfo.layer);
            }
        }
    } else {
        // Normal cube rotation mode
        isDragging = true;
        previousMousePosition = { x: e.clientX, y: e.clientY };
    }
});

container.addEventListener('mousemove', (e) => {
    // Check if we're in modifier key face rotation mode
    if (modifierKeyState.isLocked && modifierKeyState.swipeStartFace) {
        const faceInfo = modifierKeyState.swipeStartFace;
        
        const deltaX = e.clientX - modifierKeyState.swipeStartPos.x;
        const deltaY = e.clientY - modifierKeyState.swipeStartPos.y;
        const screenLength = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        // Update debug panel with drag direction
        const totalDeltaX = e.clientX - modifierKeyState.swipeInitialPos.x;
        const totalDeltaY = e.clientY - modifierKeyState.swipeInitialPos.y;
        updateDebugPanel(faceInfo, totalDeltaX, totalDeltaY);
        
        if (screenLength > MIN_SWIPE_THRESHOLD) {
            // For corner cubies, determine rotation axis from swipe direction on first move
            if (faceInfo.cubieType === 'corner' && !modifierKeyState.cornerRotationStarted) {
                // Use total delta from initial position to determine direction
                const totalDeltaX = e.clientX - modifierKeyState.swipeInitialPos.x;
                const totalDeltaY = e.clientY - modifierKeyState.swipeInitialPos.y;
                
                // Select neighbor face based on swipe direction
                const selectedFace = selectCornerNeighborBySwipeDirection(
                    faceInfo.neighborFaces,
                    totalDeltaX,
                    totalDeltaY
                );
                
                // Only proceed if a valid neighbor was found
                if (selectedFace) {
                    // Store selected face in a separate property to avoid mutating original faceInfo
                    
                    // Now start the rotation with the selected face
                    modifierKeyState.cornerRotationStarted =
                        startModifierFaceRotation(selectedFace.axis, selectedFace.layer);
                }
            }
            
            // For center cubies, determine rotation axis from swipe direction on first move
            if (faceInfo.cubieType === 'center' && !modifierKeyState.cornerRotationStarted) {
                // Use total delta from initial position to determine direction
                const totalDeltaX = e.clientX - modifierKeyState.swipeInitialPos.x;
                const totalDeltaY = e.clientY - modifierKeyState.swipeInitialPos.y;
                
                // Select middle slice based on swipe direction
                const selectedSlice = selectCenterSliceBySwipeDirection(
                    faceInfo.axis,
                    faceInfo.layer,
                    totalDeltaX,
                    totalDeltaY
                );
                
                // Store selected slice in a separate property
                
                // Now start the rotation with the selected slice
                modifierKeyState.cornerRotationStarted =
                    startModifierFaceRotation(selectedSlice.axis, selectedSlice.layer);
            }
            
            // A turn still waiting for hand-off has no group yet, so its
            // drag accumulates on the parked turn instead.
            const ctx = modifierKeyState.rotationContext;
            const turning = ctx || modifierKeyState.deferredTurn;
            if (turning) {
                const deltaAngle = calculateModifierRotationAngle(
                    deltaX,
                    deltaY,
                    turning.axis,
                    turning.layer,
                    faceInfo.cubiePos
                );

                if (ctx) applyRotationAngle(ctx, ctx.angle + deltaAngle);
                else turning.angle += deltaAngle;
            }
        }
        
        // Update position for next frame's incremental calculation
        modifierKeyState.swipeStartPos = { x: e.clientX, y: e.clientY };
        return;
    }
    
    // Normal cube rotation
    if (!isDragging) return;

    applyArcballDrag(previousMousePosition, { x: e.clientX, y: e.clientY });

    previousMousePosition = { x: e.clientX, y: e.clientY };
});

container.addEventListener('mouseup', () => {
    if (modifierKeyState.isLocked) {
        // Complete face rotation if we were in modifier key mode
        completeModifierFaceRotation();
        modifierKeyState.isLocked = false;
        modifierKeyState.swipeStartPos = null;
        modifierKeyState.swipeInitialPos = null;
        modifierKeyState.swipeStartFace = null;
        modifierKeyState.cornerRotationStarted = false;
        removeModifierHighlight();
        
        // Reset debug panel
        updateDebugPanel(null);
    }
    isDragging = false;
});

container.addEventListener('mouseleave', () => {
    if (modifierKeyState.isLocked) {
        completeModifierFaceRotation();
        modifierKeyState.isLocked = false;
        modifierKeyState.swipeStartPos = null;
        modifierKeyState.swipeInitialPos = null;
        modifierKeyState.swipeStartFace = null;
        modifierKeyState.cornerRotationStarted = false;
        removeModifierHighlight();
        
        // Reset debug panel
        updateDebugPanel(null);
    }
    isDragging = false;
});

// Touch controls for mobile
let touchState = {
    lockTouch: null,      // First touch that locks the cube
    swipeTouch: null,     // Second touch that swipes faces
    isLocked: false,      // Whether cube rotation is locked
    activeFaceRotation: null, // Current active face rotation state
    swipeStartPos: null,  // Starting position of swipe (initial)
    swipeInitialPos: null, // Initial touch position (for total distance calculation)
    swipeStartFace: null, // Face being swiped
    swipeDirection: null, // Direction of swipe
    rotationContext: null, // Live rotation: { group, axis, layer, angle, ... }
    deferredTurn: null,   // Face captured while a previous turn was still easing
    highlightedCubie: null, // Currently highlighted cubie
    originalMaterials: null, // Original materials for restoration
    cornerRotationStarted: false, // Whether corner rotation has started (after direction detected)
    isPinchZoom: false,   // Whether currently pinch zooming
    initialPinchDistance: null // Initial distance between two touches for zoom
};

// Raycaster for detecting which face is touched
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Highlight a cubie - only the touched face, dim others
function highlightCubie(cubie, faceNormal) {
    // Remove previous highlight
    removeHighlight();
    
    if (!cubie) return;
    
    // Store reference and original material properties
    touchState.highlightedCubie = cubie;
    touchState.originalMaterials = [];
    
    // Get materials array (handle both single material and array)
    const materials = Array.isArray(cubie.material) ? cubie.material : [cubie.material];
    
    // Determine which face index was touched based on normal
    // Material order: [Right(+X), Left(-X), Up(+Y), Down(-Y), Front(+Z), Back(-Z)]
    let touchedFaceIndex = -1;
    if (faceNormal) {
        const absX = Math.abs(faceNormal.x);
        const absY = Math.abs(faceNormal.y);
        const absZ = Math.abs(faceNormal.z);
        
        if (absX >= absY && absX >= absZ) {
            touchedFaceIndex = faceNormal.x > 0 ? 0 : 1; // Right or Left
        } else if (absY >= absZ) {
            touchedFaceIndex = faceNormal.y > 0 ? 2 : 3; // Up or Down
        } else {
            touchedFaceIndex = faceNormal.z > 0 ? 4 : 5; // Front or Back
        }
    }
    
    // Store original properties and apply highlight
    materials.forEach((material, index) => {
        // Store original values
        touchState.originalMaterials.push({
            color: material.color.clone(),
            emissive: material.emissive ? material.emissive.clone() : new THREE.Color(0x000000),
            emissiveIntensity: material.emissiveIntensity !== undefined ? material.emissiveIntensity : 0
        });
        
        if (index === touchedFaceIndex) {
            // Highlight the touched face - lighten and add glow
            const lightenedColor = new THREE.Color().lerpColors(
                material.color,
                new THREE.Color(0xffffff),
                0.15
            );
            material.color.copy(lightenedColor);
            
            // Add subtle white emissive glow
            if (!material.emissive) {
                material.emissive = new THREE.Color(0x000000);
            }
            material.emissive.setHex(0xffffff);
            material.emissiveIntensity = 0.4;
        } else {
            // Dim the other faces slightly
            const dimmedColor = new THREE.Color().lerpColors(
                material.color,
                new THREE.Color(0x000000),
                0.3
            );
            material.color.copy(dimmedColor);
        }
        
        // Force material update
        material.needsUpdate = true;
    });
    
    // Ensure the mesh updates
    cubie.material.needsUpdate = true;
}

// Remove highlighting from cubie
function removeHighlight() {
    if (touchState.highlightedCubie && touchState.originalMaterials) {
        const cubie = touchState.highlightedCubie;
        const materials = Array.isArray(cubie.material) ? cubie.material : [cubie.material];
        
        // Restore original material properties
        materials.forEach((material, index) => {
            if (touchState.originalMaterials[index]) {
                const original = touchState.originalMaterials[index];
                material.color.copy(original.color);
                
                // Restore emissive
                if (material.emissive) {
                    material.emissive.copy(original.emissive);
                    material.emissiveIntensity = original.emissiveIntensity;
                }
                
                material.needsUpdate = true;
            }
        });
        
        cubie.material.needsUpdate = true;
        touchState.highlightedCubie = null;
        touchState.originalMaterials = null;
    }
}

// Get face information from a touch position
function getFaceFromTouch(touch) {
    mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    
    // Check intersection with all cubies
    const intersects = raycaster.intersectObjects(getCubies(), true);
    
    if (intersects.length > 0) {
        const intersect = intersects[0];
        const cubie = intersect.object;
        
        // Get local normal (before transformation) for face index determination
        const localNormal = intersect.face.normal.clone();
        
        // Get the cubie's position in cubeGroup's local space
        const cubiePos = cubie.position.clone();
        
        // Transform the face normal to cubeGroup's local space (not world space)
        // This ensures axis/layer determination works correctly regardless of cube rotation
        const normalInCubeSpace = localNormal.clone();
        
        // Transform from cubie's local space to cubeGroup's local space
        // We need to apply the cubie's rotation (which changes as layers rotate)
        normalInCubeSpace.applyQuaternion(cubie.quaternion);
        
        // Determine which face of the cube was hit based on normal in cube's local space
        const absX = Math.abs(normalInCubeSpace.x);
        const absY = Math.abs(normalInCubeSpace.y);
        const absZ = Math.abs(normalInCubeSpace.z);
        
        let axis, layer;
        if (absX >= absY && absX >= absZ) {
            axis = 'x';
            layer = normalInCubeSpace.x > 0 ? 1 : -1;
        } else if (absY >= absZ) {
            axis = 'y';
            layer = normalInCubeSpace.y > 0 ? 1 : -1;
        } else {
            axis = 'z';
            layer = normalInCubeSpace.z > 0 ? 1 : -1;
        }
        
        // Check if this cubie is on the determined layer
        const faceCubies = getCubiesOnFace(axis, layer);
        if (faceCubies.includes(cubie)) {
            // Get cubie type and neighbors
            const { cubieType, neighborFaces } = getCubieTypeAndNeighbors(axis, layer, cubiePos);
            
            // Transform normal to world space for rotation calculations
            const worldNormal = intersect.face.normal.clone();
            worldNormal.transformDirection(cubie.matrixWorld);
            
            // Return face info with cubie type and neighbors for corner handling
            return { 
                axis, 
                layer, 
                cubie, 
                normal: localNormal, 
                worldNormal: worldNormal, 
                cubiePos: cubiePos,
                cubieType,
                neighborFaces,
                materialIndex: intersect.face.materialIndex // Add material index from raycasting
            };
        }
    }
    
    return null;
}

// Start face rotation with continuous control. Guarded here rather than at
// each call site so a new one cannot skip the arbiter by forgetting to ask.
// Returns whether the gesture was accepted - on a deferral that is still true,
// the rotation group just arrives at hand-off instead of now.
function startFaceRotation(axis, layer, startAngle = 0) {
    const verdict = requestTurn(TurnArbiter.TURN_SOURCES.TOUCH);
    if (!verdict.allowed) return false;

    // The previous turn is still easing to its snap angle. Hold the face this
    // gesture picked and let that ease finish - cutting it short pops the face
    // to 90 degrees, which is the jarring thing this avoids.
    if (verdict.verdict === TurnArbiter.TURN_VERDICTS.DEFER) {
        touchState.deferredTurn = { axis, layer, angle: 0 };
        hastenPendingSettlements();
        return true;
    }

    touchState.rotationContext = createRotationContext(axis, layer, startAngle);
    return true;
}

// Complete face rotation - snap to nearest 90 degrees. The context is handed
// to the animation and cleared here, so the next gesture starts from a clean
// slate even while this one is still easing.
function completeFaceRotation() {
    // The finger lifted before hand-off, so there is nothing left to start.
    touchState.deferredTurn = null;

    const ctx = touchState.rotationContext;
    touchState.rotationContext = null;
    animateSnapToQuarterTurn(ctx);
}

// Calculate swipe direction relative to face
function calculateSwipeDirection(touch, faceInfo) {
    if (!touchState.swipeInitialPos) return 0;
    
    // Use initial position for total distance calculation
    const totalDeltaX = touch.clientX - touchState.swipeInitialPos.x;
    const totalDeltaY = touch.clientY - touchState.swipeInitialPos.y;
    
    // Also calculate incremental delta for smooth updates
    const deltaX = touch.clientX - touchState.swipeStartPos.x;
    const deltaY = touch.clientY - touchState.swipeStartPos.y;
    
    const screenLength = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    if (screenLength < 2) return 0; // Minimum movement threshold
    
    const { axis, layer, normal } = faceInfo;
    
    // Get the face normal in world space
    const faceNormal = normal.clone();
    faceNormal.transformDirection(cubeGroup.matrixWorld);
    
    // Get the center of the face in world space
    const faceCenter = new THREE.Vector3();
    if (axis === 'x') faceCenter.set(layer * CUBE_TOTAL_SIZE, 0, 0);
    else if (axis === 'y') faceCenter.set(0, layer * CUBE_TOTAL_SIZE, 0);
    else faceCenter.set(0, 0, layer * CUBE_TOTAL_SIZE);
    faceCenter.applyMatrix4(cubeGroup.matrixWorld);
    
    // Convert screen coordinates to 3D ray
    mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
    
    const startMouse = new THREE.Vector2();
    startMouse.x = (touchState.swipeStartPos.x / window.innerWidth) * 2 - 1;
    startMouse.y = -(touchState.swipeStartPos.y / window.innerHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    const currentRay = raycaster.ray.clone();
    
    raycaster.setFromCamera(startMouse, camera);
    const startRay = raycaster.ray.clone();
    
    // Find intersection points on the face plane
    const plane = new THREE.Plane(faceNormal, -faceNormal.dot(faceCenter));
    
    const currentIntersect = new THREE.Vector3();
    const startIntersect = new THREE.Vector3();
    
    currentRay.intersectPlane(plane, currentIntersect);
    startRay.intersectPlane(plane, startIntersect);
    
    if (!currentIntersect || !startIntersect) {
        // Fallback to simple calculation
        return calculateSimpleSwipeDirection(deltaX, deltaY, axis, layer);
    }
    
    // Calculate swipe vector on the face plane
    const swipeVector = new THREE.Vector3().subVectors(currentIntersect, startIntersect);
    const swipeLength = swipeVector.length();
    
    if (swipeLength < 0.01) return 0;
    
    // Determine rotation axis vector
    let rotationAxis = new THREE.Vector3();
    if (axis === 'x') rotationAxis.set(1, 0, 0);
    else if (axis === 'y') rotationAxis.set(0, 1, 0);
    else rotationAxis.set(0, 0, 1);
    rotationAxis.transformDirection(cubeGroup.matrixWorld);
    
    // Calculate rotation direction using cross product
    // The rotation should follow the swipe direction
    const cross = new THREE.Vector3().crossVectors(swipeVector, rotationAxis);
    const dot = faceNormal.dot(cross);
    
    // Rotation speed - adjust for sensitivity (increased significantly)
    // Use screen space delta for more direct control
    const screenDelta = Math.sqrt(totalDeltaX * totalDeltaX + totalDeltaY * totalDeltaY);
    const rotationSpeed = 0.002; // Per pixel rotation speed
    const angle = screenDelta * rotationSpeed * (dot > 0 ? 1 : -1) * layer;
    
    return angle;
}

// Fallback simple swipe direction calculation
function calculateSimpleSwipeDirection(deltaX, deltaY, axis, layer) {
    const rotationSpeed = 0.015; // Increased from 0.003 for more responsive rotation
    let angle = 0;
    
    // Determine rotation direction based on axis and swipe direction
    if (axis === 'x') {
        // Rotating around X axis - swipe up/down rotates
        angle = -deltaY * rotationSpeed * layer;
    } else if (axis === 'y') {
        // Rotating around Y axis - swipe left/right rotates
        angle = deltaX * rotationSpeed * layer;
    } else if (axis === 'z') {
        // Rotating around Z axis
        angle = deltaX * rotationSpeed * layer;
    }
    
    return angle;
}

// Calculate incremental rotation angle from touch swipe using proper 3D geometry
// This correctly handles all faces and all positions on each face
// Uses incremental deltas to avoid 180-degree jumps when swiping in circular motions
function calculateTouchRotationAngle(deltaX, deltaY, axis, layer, cubiePos) {
    // Get the rotation axis in world space
    let rotationAxisLocal = new THREE.Vector3();
    if (axis === 'x') rotationAxisLocal.set(1, 0, 0);
    else if (axis === 'y') rotationAxisLocal.set(0, 1, 0);
    else rotationAxisLocal.set(0, 0, 1);
    
    // Transform rotation axis to world space
    const rotationAxisWorld = rotationAxisLocal.clone().transformDirection(cubeGroup.matrixWorld);
    
    // Get the cubie's world position
    const cubieWorldPos = cubiePos.clone();
    cubeGroup.localToWorld(cubieWorldPos);
    
    // Project the cubie position onto screen space to get the touch point
    const screenPoint = cubieWorldPos.clone().project(camera);
    
    // Create a point offset by the swipe delta in screen space
    const screenPointMoved = new THREE.Vector3(
        screenPoint.x + (deltaX / window.innerWidth) * 2,
        screenPoint.y - (deltaY / window.innerHeight) * 2,
        screenPoint.z
    );
    
    // Unproject both points to world space at the cubie's depth
    const worldPoint = screenPoint.clone().unproject(camera);
    const worldPointMoved = screenPointMoved.clone().unproject(camera);
    
    // Calculate the swipe vector in world space (not normalized, to preserve magnitude)
    const swipeVec = new THREE.Vector3().subVectors(worldPointMoved, worldPoint);
    
    // Get the vector from rotation axis center to cubie position in world space
    // The axis center is the center of the face being rotated, on the rotation axis
    const axisCenter = new THREE.Vector3();
    if (axis === 'x') axisCenter.set(layer * CUBE_TOTAL_SIZE, 0, 0);
    else if (axis === 'y') axisCenter.set(0, layer * CUBE_TOTAL_SIZE, 0);
    else axisCenter.set(0, 0, layer * CUBE_TOTAL_SIZE);
    cubeGroup.localToWorld(axisCenter);
    
    // Vector from axis center to cubie
    const radiusVec = new THREE.Vector3().subVectors(cubieWorldPos, axisCenter);
    
    // Calculate perpendicular distance from rotation axis
    // Project radiusVec onto rotation axis to get parallel component
    const parallelComponent = radiusVec.dot(rotationAxisWorld);
    const parallelVec = rotationAxisWorld.clone().multiplyScalar(parallelComponent);
    // Perpendicular component is what's left
    const perpVec = new THREE.Vector3().subVectors(radiusVec, parallelVec);
    const perpDistance = perpVec.length();
    let tangent;
    
    if (perpDistance < CENTER_CUBIE_THRESHOLD) {
        // Cubie is on or very close to the rotation axis
        // Create a tangent based on camera right direction
        const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        // Make tangent perpendicular to the rotation axis
        tangent = new THREE.Vector3().crossVectors(rotationAxisWorld, cameraRight).normalize();
        // If the cross product is too small (rotation axis aligned with camera right), use camera up
        if (tangent.length() < TANGENT_ALIGNMENT_THRESHOLD) {
            const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
            tangent = new THREE.Vector3().crossVectors(rotationAxisWorld, cameraUp).normalize();
        }
    } else {
        // Use perpendicular vector for tangent calculation
        tangent = new THREE.Vector3().crossVectors(rotationAxisWorld, perpVec).normalize();
    }
    
    // Project the swipe vector onto the tangent direction
    // This gives us the component of swipe that contributes to rotation
    // Using dot product preserves the sign based on direction alignment
    const tangentComponent = swipeVec.dot(tangent);
    
    // Convert the tangent component to an angle increment
    // The tangent component is in world units, we scale it appropriately
    const angle = tangentComponent * TOUCH_ROTATION_SCALE;
    
    return angle;
}

// Calculate distance between two touches for pinch zoom
function getTouchDistance(touch1, touch2) {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
}

container.addEventListener('touchstart', (e) => {
    e.preventDefault();
    
    if (e.touches.length === 1) {
        // Single touch - normal cube rotation
        if (!touchState.isLocked) {
            isDragging = true;
            previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
    } else if (e.touches.length === 2) {
        // Two touches - check if either is on the cube
        const faceInfo1 = getFaceFromTouch(e.touches[0]);
        const faceInfo2 = getFaceFromTouch(e.touches[1]);
        
        // If neither touch is on the cube, enable pinch zoom
        if (!faceInfo1 && !faceInfo2) {
            touchState.isPinchZoom = true;
            touchState.isLocked = false;
            isDragging = false;
            touchState.initialPinchDistance = getTouchDistance(e.touches[0], e.touches[1]);
        } else if (!requestTurn(TurnArbiter.TURN_SOURCES.TOUCH).allowed) {
            // A solve, scramble or step playback owns the cube. Don't lock,
            // don't highlight, don't start a turn - the sequence keeps running
            // and the status line says why.
            touchState.isPinchZoom = false;
            touchState.isLocked = false;
            isDragging = false;
        } else {
            // At least one touch is on the cube - enable face swiping
            touchState.isPinchZoom = false;
            touchState.isLocked = true;
            isDragging = false;

            // First touch locks the cube
            touchState.lockTouch = {
                id: e.touches[0].identifier,
                x: e.touches[0].clientX,
                y: e.touches[0].clientY
            };
            
            // Second touch is for swiping
            touchState.swipeTouch = {
                id: e.touches[1].identifier,
                x: e.touches[1].clientX,
                y: e.touches[1].clientY
            };
            
            // Detect which face is being touched (prefer the second touch, fall back to first)
            const faceInfo = faceInfo2 || faceInfo1;
            if (faceInfo) {
                touchState.swipeStartFace = faceInfo;
                const initialPos = {
                    x: faceInfo === faceInfo2 ? e.touches[1].clientX : e.touches[0].clientX,
                    y: faceInfo === faceInfo2 ? e.touches[1].clientY : e.touches[0].clientY
                };
                touchState.swipeStartPos = initialPos;
                touchState.swipeInitialPos = initialPos; // Store initial position
                // Highlight the touched cubie - pass the face normal to highlight only that face
                highlightCubie(faceInfo.cubie, faceInfo.normal);
                
                // Update debug panel with initial face info
                updateDebugPanel(faceInfo, 0, 0);
                
                // For corner and center cubies, delay rotation start until swipe direction is known
                if (faceInfo.cubieType === 'corner' || faceInfo.cubieType === 'center') {
                    touchState.cornerRotationStarted = false;
                    // Don't start rotation yet - wait for first move
                } else {
                    // For edge cubies, start rotation immediately with clicked face
                    touchState.cornerRotationStarted =
                        startFaceRotation(faceInfo.axis, faceInfo.layer, 0);
                }
            }
        }
    }
});

container.addEventListener('touchmove', (e) => {
    e.preventDefault();
    
    if (e.touches.length === 1 && !touchState.isLocked) {
        // Single touch rotation (normal mode)
        if (isDragging) {
            applyArcballDrag(previousMousePosition, { x: e.touches[0].clientX, y: e.touches[0].clientY });

            previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            updateFrontFaceIndicator();
        }
    } else if (e.touches.length === 2 && touchState.isPinchZoom) {
        // Two touches - pinch zoom (only when not touching the cube)
        const currentDistance = getTouchDistance(e.touches[0], e.touches[1]);
        if (touchState.initialPinchDistance) {
            const scale = currentDistance / touchState.initialPinchDistance;
            
            // Only zoom if the scale change is significant enough (prevents jittery zooming)
            if (Math.abs(scale - 1) > 0.01) {
                // Standard pinch behavior: pinch out (scale > 1) = zoom in, pinch in (scale < 1) = zoom out
                // In Three.js, smaller camera.position = closer = zoom in, larger = farther = zoom out
                const zoomFactor = scale > 1 ? 0.95 : 1.05;
                const candidateDistance = camera.position.length() * zoomFactor;
                setZoomDistance(candidateDistance, false);

                // Update initial distance for next frame
                touchState.initialPinchDistance = currentDistance;
            }
        }
    } else if (e.touches.length === 2 && touchState.isLocked) {
        // Two touches - update swipe
        let swipeTouch = null;
        for (let i = 0; i < e.touches.length; i++) {
            if (e.touches[i].identifier === touchState.swipeTouch?.id) {
                swipeTouch = e.touches[i];
                break;
            }
        }
        
        if (swipeTouch && touchState.swipeStartFace) {
            const faceInfo = touchState.swipeStartFace;
            
            // Calculate incremental delta from last position (not total from initial)
            // This prevents 180-degree jumps when swiping in circular motions
            const deltaX = swipeTouch.clientX - touchState.swipeStartPos.x;
            const deltaY = swipeTouch.clientY - touchState.swipeStartPos.y;
            const screenLength = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            
            // Update debug panel with drag direction
            const totalDeltaX = swipeTouch.clientX - touchState.swipeInitialPos.x;
            const totalDeltaY = swipeTouch.clientY - touchState.swipeInitialPos.y;
            updateDebugPanel(faceInfo, totalDeltaX, totalDeltaY);
            
            if (screenLength > MIN_SWIPE_THRESHOLD) {
                // For corner cubies, determine rotation axis from swipe direction on first move
                if (faceInfo.cubieType === 'corner' && !touchState.cornerRotationStarted) {
                    // Use total delta from initial position to determine direction
                    const totalDeltaX = swipeTouch.clientX - touchState.swipeInitialPos.x;
                    const totalDeltaY = swipeTouch.clientY - touchState.swipeInitialPos.y;
                    
                    // Select neighbor face based on swipe direction
                    const selectedFace = selectCornerNeighborBySwipeDirection(
                        faceInfo.neighborFaces,
                        totalDeltaX,
                        totalDeltaY
                    );
                    
                    // Only proceed if a valid neighbor was found
                    if (selectedFace) {
                        // Store selected face in a separate property to avoid mutating original faceInfo
                        
                        // Now start the rotation with the selected face
                        touchState.cornerRotationStarted =
                            startFaceRotation(selectedFace.axis, selectedFace.layer, 0);
                    }
                }
                
                // For center cubies, determine rotation axis from swipe direction on first move
                if (faceInfo.cubieType === 'center' && !touchState.cornerRotationStarted) {
                    // Use total delta from initial position to determine direction
                    const totalDeltaX = swipeTouch.clientX - touchState.swipeInitialPos.x;
                    const totalDeltaY = swipeTouch.clientY - touchState.swipeInitialPos.y;
                    
                    // Select middle slice based on swipe direction
                    const selectedSlice = selectCenterSliceBySwipeDirection(
                        faceInfo.axis,
                        faceInfo.layer,
                        totalDeltaX,
                        totalDeltaY
                    );
                    
                    // Store selected slice in a separate property
                    
                    // Now start the rotation with the selected slice
                    touchState.cornerRotationStarted =
                        startFaceRotation(selectedSlice.axis, selectedSlice.layer, 0);
                }
                
                // The context carries the axis and layer the group was
                // actually built from, which is what must drive the angle. A
                // turn still waiting for hand-off has no group yet, so its
                // drag accumulates on the parked turn and is applied the
                // moment the group appears - otherwise the swipe spent
                // waiting is lost and the turn never reaches 45 degrees.
                const ctx = touchState.rotationContext;
                const turning = ctx || touchState.deferredTurn;
                if (turning) {
                    // Calculate incremental angle using proper 3D geometry
                    // This works for all faces and all positions on each face
                    const deltaAngle = calculateTouchRotationAngle(
                        deltaX,
                        deltaY,
                        turning.axis,
                        turning.layer,
                        faceInfo.cubiePos
                    );

                    // Accumulate rotation incrementally
                    if (ctx) applyRotationAngle(ctx, ctx.angle + deltaAngle);
                    else turning.angle += deltaAngle;
                }
            }
            
            // Update swipe start position for next frame's incremental calculation
            touchState.swipeStartPos = {
                x: swipeTouch.clientX,
                y: swipeTouch.clientY
            };
        }
    }
});

container.addEventListener('touchend', (e) => {
    if (e.touches.length === 0) {
        // All touches ended
        isDragging = false;
        touchState.isLocked = false;
        touchState.lockTouch = null;
        touchState.isPinchZoom = false;
        touchState.initialPinchDistance = null;
        
        if (touchState.swipeTouch) {
            // Complete the face rotation, or drop one still waiting to start
            completeFaceRotation();
        }
        
        touchState.swipeTouch = null;
        touchState.swipeStartPos = null;
        touchState.swipeInitialPos = null;
        touchState.swipeStartFace = null;
        touchState.cornerRotationStarted = false;
        removeHighlight();
        
        // Reset debug panel
        updateDebugPanel(null);
    } else if (e.touches.length === 1) {
        // One touch remains - check if it's the lock or swipe
        const remainingId = e.touches[0].identifier;
        
        // Reset pinch zoom state when going from 2 touches to 1
        touchState.isPinchZoom = false;
        touchState.initialPinchDistance = null;
        
        if (touchState.lockTouch && remainingId === touchState.lockTouch.id) {
            // Lock touch remains, swipe ended
            completeFaceRotation();
            touchState.swipeTouch = null;
            touchState.swipeStartPos = null;
            touchState.swipeInitialPos = null;
            touchState.swipeStartFace = null;
            touchState.cornerRotationStarted = false;
            touchState.isLocked = false;
            removeHighlight();
            
            // Reset debug panel
            updateDebugPanel(null);
        } else if (touchState.swipeTouch && remainingId === touchState.swipeTouch.id) {
            // Swipe touch remains, lock ended - switch roles
            touchState.lockTouch = touchState.swipeTouch;
            touchState.swipeTouch = null;
            touchState.swipeStartPos = null;
            touchState.swipeInitialPos = null;
            touchState.swipeStartFace = null;
            touchState.cornerRotationStarted = false;
            completeFaceRotation();
            touchState.isLocked = false;
            removeHighlight();
            
            // Reset debug panel
            updateDebugPanel(null);
        }
    } else if (e.touches.length === 2) {
        // Still two touches - update which is which
        const touchIds = [e.touches[0].identifier, e.touches[1].identifier];
        
        if (touchState.lockTouch && !touchIds.includes(touchState.lockTouch.id)) {
            // Lock touch ended, promote swipe to lock
            touchState.lockTouch = touchState.swipeTouch;
            touchState.swipeTouch = {
                id: touchIds.find(id => id !== touchState.lockTouch.id),
                x: e.touches[touchIds.indexOf(touchIds.find(id => id !== touchState.lockTouch.id))].clientX,
                y: e.touches[touchIds.indexOf(touchIds.find(id => id !== touchState.lockTouch.id))].clientY
            };
            
            // Detect new face
            const newSwipeTouch = e.touches[touchIds.indexOf(touchState.swipeTouch.id)];
            const faceInfo = getFaceFromTouch(newSwipeTouch);
            if (faceInfo) {
                completeFaceRotation();
                const initialPos = {
                    x: newSwipeTouch.clientX,
                    y: newSwipeTouch.clientY
                };
                touchState.swipeStartFace = faceInfo;
                touchState.swipeStartPos = initialPos;
                touchState.swipeInitialPos = initialPos;
                highlightCubie(faceInfo.cubie, faceInfo.normal);
                
                // For corner cubies, delay rotation start
                if (faceInfo.cubieType === 'corner') {
                    touchState.cornerRotationStarted = false;
                } else {
                    touchState.cornerRotationStarted =
                        startFaceRotation(faceInfo.axis, faceInfo.layer, 0);
                }
            } else {
                touchState.cornerRotationStarted = false;
                removeHighlight();
            }
        } else if (touchState.swipeTouch && !touchIds.includes(touchState.swipeTouch.id)) {
            // Swipe touch ended
            completeFaceRotation();
            touchState.swipeTouch = {
                id: touchIds.find(id => id !== touchState.lockTouch?.id),
                x: e.touches[touchIds.indexOf(touchIds.find(id => id !== touchState.lockTouch?.id))].clientX,
                y: e.touches[touchIds.indexOf(touchIds.find(id => id !== touchState.lockTouch?.id))].clientY
            };
            
            // Detect new face
            const newSwipeTouch = e.touches[touchIds.indexOf(touchState.swipeTouch.id)];
            const faceInfo = getFaceFromTouch(newSwipeTouch);
            if (faceInfo) {
                const initialPos = {
                    x: newSwipeTouch.clientX,
                    y: newSwipeTouch.clientY
                };
                touchState.swipeStartFace = faceInfo;
                touchState.swipeStartPos = initialPos;
                touchState.swipeInitialPos = initialPos;
                highlightCubie(faceInfo.cubie, faceInfo.normal);
                
                // For corner cubies, delay rotation start
                if (faceInfo.cubieType === 'corner') {
                    touchState.cornerRotationStarted = false;
                } else {
                    touchState.cornerRotationStarted =
                        startFaceRotation(faceInfo.axis, faceInfo.layer, 0);
                }
            } else {
                touchState.swipeTouch = null;
                touchState.swipeStartPos = null;
                touchState.swipeInitialPos = null;
                touchState.swipeStartFace = null;
                touchState.cornerRotationStarted = false;
                removeHighlight();
            }
        }
    }
});

// Zoom with scroll
container.addEventListener('wheel', (e) => {
    e.preventDefault();
    const candidateDistance = camera.position.length() * (e.deltaY > 0 ? 1.05 : 0.95);
    setZoomDistance(candidateDistance, false);
}, { passive: false });

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Every cubie must be reachable from cubeGroup, whether parented to it
// directly or to a rotation group beneath it. A cubie that falls out of the
// scene graph renders as nothing, which is what the two-finger turn bug looked
// like from the outside.
//
// This deliberately only reports. An orphaned cubie sits at whatever partial
// angle it was abandoned at, so healing it would mean inventing a final angle
// and baking that guess into the mesh - which can leave the logical cube state
// disagreeing with what is drawn. A cube that looks right while the solver
// believes something else produces a solution that does not match the screen:
// a quiet correctness bug, strictly worse than a loud rendering one.
let invariantAlreadyReported = false;
function checkCubieInvariant() {
    if (invariantAlreadyReported) return;

    let reachable = 0;
    cubeGroup.traverse(object => { if (object.isMesh) reachable++; });
    if (reachable === EXPECTED_CUBIE_COUNT) return;

    invariantAlreadyReported = true;
    console.error(
        `[cube] scene graph invariant violated: ${reachable} of ${EXPECTED_CUBIE_COUNT} cubies ` +
        `reachable from cubeGroup. Active rotation paths: ` +
        `touch=${!!touchState.rotationContext}, mouse=${!!modifierKeyState.rotationContext}, ` +
        `settling=${pendingSettlements.length}, programmatic=${rubiksCube.getIsAnimating()}. ` +
        `Reported once per session; the cube is not self-healed.`
    );
}

// ---- Graph view (ADR 0005, ADR 0006) ----
// An optional flat drawing of the cube. Look-only: it never takes pointer
// events, so a drag that starts on it still reaches the cube.
const graphSwitch = document.getElementById('graphSwitch');
const graphPanel = document.getElementById('graph-panel');
// Reference panels that step aside when the diagram lands on them.
const graphYieldingPanels = ['debug-panel', 'instructions'].map(id => document.getElementById(id));
const graphView = new GraphView(document.getElementById('graph-svg'));
let graphEnabled = false;
try {
    graphEnabled = localStorage.getItem(GraphPlacement.STORAGE_KEY) === 'on';
} catch (e) { /* storage unavailable: starts off, like a first visit */ }

function graphVisible() {
    return graphEnabled && !isPhoneLayout();
}

// The turn on screen right now, whichever path is driving it. A finished turn
// leaves these the moment the logical state takes it in, so the drawing never
// counts one twice.
function getLiveTurn() {
    return touchState.rotationContext
        || modifierKeyState.rotationContext
        || pendingSettlements[0]
        || rubiksCube.activeTurn;
}

function placeGraph() {
    const visible = graphVisible();
    graphSwitch.setAttribute('aria-checked', String(graphEnabled));
    graphPanel.hidden = !visible;
    // Bring them back first: a hidden panel has no box to measure.
    graphYieldingPanels.forEach(panel => panel.classList.remove('under-graph'));
    if (visible) {
        const spot = GraphPlacement.choose(
            { width: window.innerWidth, height: window.innerHeight },
            controlsPanel.getBoundingClientRect(),
            stepSheet.hidden ? null : stepSheet.getBoundingClientRect());
        graphPanel.style.left = `${spot.left}px`;
        graphPanel.style.top = `${spot.top}px`;
        graphPanel.style.width = `${spot.size}px`;
        graphPanel.style.height = `${spot.size}px`;
        // The spot, not graphPanel's own box, which may still be sliding there.
        const box = { left: spot.left, top: spot.top, width: spot.size, height: spot.size };
        graphYieldingPanels
            .filter(panel => GraphPlacement.overlapArea(box, panel.getBoundingClientRect()) > 0)
            .forEach(panel => panel.classList.add('under-graph'));
    }
}

graphSwitch.addEventListener('click', () => {
    graphEnabled = !graphEnabled;
    try {
        localStorage.setItem(GraphPlacement.STORAGE_KEY, graphEnabled ? 'on' : 'off');
    } catch (e) { /* storage unavailable: the choice just isn't remembered */ }
    placeGraph();
});

// Opening, closing, moving or resetting the step panel all show up as a change
// to one of these attributes. While it is being dragged the diagram waits, so
// it moves once, on drop.
new MutationObserver(() => {
    if (!panelDrag) placeGraph();
}).observe(stepSheet, { attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
new ResizeObserver(() => {
    if (!panelDrag) placeGraph();
}).observe(stepSheet);
window.addEventListener('resize', placeGraph);
placeGraph();

// Animation loop
function render() {
    requestAnimationFrame(render);
    checkCubieInvariant();
    if (graphVisible()) graphView.update(rubiksCube.state, getLiveTurn());
    renderer.render(scene, camera);
}

// Initialize and start
initCube();
render();

// Face color names and hex values for the indicator
const FACE_COLORS = {
    'white': { hex: '#ffffff', name: 'White' },
    'yellow': { hex: '#ffff00', name: 'Yellow' },
    'red': { hex: '#ff0000', name: 'Red' },
    'orange': { hex: '#ff8c00', name: 'Orange' },
    'blue': { hex: '#0000ff', name: 'Blue' },
    'green': { hex: '#00ff00', name: 'Green' }
};

// Helper to get inverse quaternion from cube rotation
function getCubeInverseQuaternion() {
    const cubeQuaternion = new THREE.Quaternion();
    cubeGroup.getWorldQuaternion(cubeQuaternion);
    return cubeQuaternion.invert();
}

// Helper to determine which face a transformed vector points to
function getFaceFromVector(vec) {
    const absX = Math.abs(vec.x);
    const absY = Math.abs(vec.y);
    const absZ = Math.abs(vec.z);
    
    if (absZ >= absX && absZ >= absY) {
        return { color: vec.z > 0 ? 'blue' : 'green', move: vec.z > 0 ? 'F' : 'B' };
    } else if (absX >= absY) {
        return { color: vec.x > 0 ? 'red' : 'orange', move: vec.x > 0 ? 'R' : 'L' };
    } else {
        return { color: vec.y > 0 ? 'white' : 'yellow', move: vec.y > 0 ? 'U' : 'D' };
    }
}

// Determine which face is currently facing front based on cube rotation
function getCurrentFrontFace() {
    const frontVector = new THREE.Vector3(0, 0, 1);
    frontVector.applyQuaternion(getCubeInverseQuaternion());
    return getFaceFromVector(frontVector).color;
}

// Update the front face indicator
function updateFrontFaceIndicator() {
    const face = getCurrentFrontFace();
    const faceInfo = FACE_COLORS[face];
    uiController.updateFrontFaceIndicator(faceInfo);
}

// Call update on mouse movements (touch already updates inline in its own handler)
container.addEventListener('mousemove', () => {
    if (isDragging) {
        updateFrontFaceIndicator();
    }
});

// Get the current face orientation based on cube rotation
// Returns an object mapping relative directions to actual cube faces
function getCurrentFaceMapping() {
    const inverseQuaternion = getCubeInverseQuaternion();
    
    // Define the 6 direction vectors
    const directions = {
        front: new THREE.Vector3(0, 0, 1),
        back: new THREE.Vector3(0, 0, -1),
        right: new THREE.Vector3(1, 0, 0),
        left: new THREE.Vector3(-1, 0, 0),
        up: new THREE.Vector3(0, 1, 0),
        down: new THREE.Vector3(0, -1, 0)
    };
    
    // Transform each direction to find which original face is in that position
    const mapping = {};
    
    for (const [dir, vec] of Object.entries(directions)) {
        const transformed = vec.clone().applyQuaternion(inverseQuaternion);
        mapping[dir] = getFaceFromVector(transformed).move;
    }
    
    return mapping;
}

// Static mapping of keyboard keys to relative directions
const KEY_TO_RELATIVE = {
    'F': 'front',
    'B': 'back',
    'R': 'right',
    'L': 'left',
    'U': 'up',
    'D': 'down'
};

// Map keyboard input to actual move based on current orientation
function getOrientedMove(key, isPrime) {
    const mapping = getCurrentFaceMapping();
    const relativeDir = KEY_TO_RELATIVE[key];
    if (!relativeDir) return null;
    
    const actualFace = mapping[relativeDir];
    return isPrime ? actualFace + "'" : actualFace;
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
    // Escape closes the step panel wherever focus is (ADR 0002).
    if (e.key === 'Escape' && !stepSheet.hidden) {
        stepSheet.hidden = true;
        return;
    }
    // Ignore if typing in an input field or while auto-solving
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (isAutoSolving) return;
    
    const key = e.key.toUpperCase();
    const validMoves = ['R', 'U', 'D', 'L', 'F', 'B'];
    
    if (validMoves.includes(key)) {
        e.preventDefault();
        const moveName = getOrientedMove(key, e.shiftKey);
        // Refused while the user is dragging a face or it is still snapping:
        // two turns sharing cubies would leave the meshes and the logical
        // state disagreeing for good. Keys still queue behind animated moves.
        if (moveName && requestTurn(TurnArbiter.TURN_SOURCES.PROGRAMMATIC).allowed) {
            executeMove(moveName, true);
        }
    }
});

// Initialize the front face indicator
updateFrontFaceIndicator();
