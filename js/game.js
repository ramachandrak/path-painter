import { Board } from './board.js';
import { generateLevel } from './level-generator.js';

// The level index at which the "fill the grid" rule is introduced (level 4)
const FILL_GRID_START_LEVEL = 3; 
const MAX_GRID_SIZE = 8; // The largest grid size the game will generate.
const MAX_CELL_SIZE = 90; // The largest a cell can be, to keep small levels from looking too big.
const SOLUTION_BUTTON_DELAY_MS = 60000; // 1 minute delay for the solution button.

export class Game {
    constructor(canvas, ui) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { willReadFrequently: true });
        this.board = new Board(this.canvas, this.ctx);

        // Load saved level from localStorage, or start from the beginning.
        const savedLevel = localStorage.getItem('connectTheDots-level');
        // We subtract 1 because nextLevel() will immediately increment it.
        this.currentLevelIndex = savedLevel ? parseInt(savedLevel, 10) - 1 : -1;

        this.isDrawing = false;
        this.activeColor = null;
        this.hoveredCell = null;
        this.solutionTimeout = null;
        this.isSolutionVisible = false;
        
        // Store all UI elements for easy access
        this.ui = ui;
        
        this.addEventListeners();
        this.nextLevel(); // Load the first level
    }

    addEventListeners() {
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));
        this.canvas.addEventListener('mouseleave', this.handleMouseUp.bind(this)); // Stop drawing if mouse leaves

        // Touch events for mobile support
        this.canvas.addEventListener('touchstart', this.handleMouseDown.bind(this), { passive: false });
        this.canvas.addEventListener('touchmove', this.handleMouseMove.bind(this), { passive: false });
        this.canvas.addEventListener('touchend', this.handleMouseUp.bind(this));
    }

    getGridCoordinates(event) {
        const rect = this.canvas.getBoundingClientRect();
        // Use the first touch point if it's a touch event, otherwise use mouse coordinates
        const clientX = event.clientX ?? event.touches[0].clientX;
        const clientY = event.clientY ?? event.touches[0].clientY;
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const col = Math.floor(x / this.board.cellSize);
        const row = Math.floor(y / this.board.cellSize);
        return [row, col];
    }

    handleMouseDown(event) {
        event.preventDefault(); // Prevents scrolling on touch devices
        const [row, col] = this.getGridCoordinates(event);
        const colorToDraw = this.board.startPath(row, col);

        if (colorToDraw) {
            this.isDrawing = true;
            this.activeColor = colorToDraw;
        }
        // Always redraw after a click, as the board state might have changed
        // (e.g., a path was cleared, or a new path was started).
        this.board.draw(null, null, this.isSolutionVisible);
    }

    handleMouseMove(event) {
        if (!this.isDrawing) return;
        event.preventDefault();
        const [row, col] = this.getGridCoordinates(event);
        this.hoveredCell = [row, col]; // Store the currently hovered cell
        this.board.updatePath(row, col, this.activeColor);
        this.board.draw(this.hoveredCell, this.activeColor, this.isSolutionVisible); // Pass all info to draw
    }

    handleMouseUp(event) {
        if (!this.isDrawing) return;
        event.preventDefault();
        const pathCompleted = this.board.endPath(this.activeColor);
        this.isDrawing = false;
        this.activeColor = null;
        this.hoveredCell = null; // Clear the hover state
        this.board.draw(null, null, this.isSolutionVisible); // Redraw with solution if visible

        if (pathCompleted && this.board.isLevelComplete()) {
            this.handleWin();
        }
    }

    handleWin() {
        // Use a short delay to make the win feel more impactful
        if (this.solutionTimeout) clearTimeout(this.solutionTimeout);
        setTimeout(() => {
            this.ui.winMessageElement.classList.remove('hidden');
            // Trigger confetti!
            confetti({
                particleCount: 150,
                spread: 180,
                origin: { y: 0.6 }
            });
        }, 200);
    }

    loadLevelData(levelData) {
        this.currentLevel = levelData;
        this.isDrawing = false;
        if (this.solutionTimeout) clearTimeout(this.solutionTimeout);
        this.activeColor = null;
        this.isSolutionVisible = false; // Always hide solution on new level
        this.ui.showSolutionButton.textContent = 'Show Solution';
        this.ui.winMessageElement.classList.add('hidden');

        // Update the rules display based on the new level's properties
        if (levelData.fillGrid) {
            if (levelData.gridSize >= MAX_GRID_SIZE) {
                this.ui.rulesDisplay.textContent = 'Max Difficulty! Rule: Fill the entire grid.';
            } else {
                const isFirstTime = this.currentLevelIndex === FILL_GRID_START_LEVEL;
                this.ui.rulesDisplay.textContent = isFirstTime ? 'New Rule: Fill the entire grid!' : 'Rule: Fill the entire grid.';
            }
        } else {
            this.ui.rulesDisplay.textContent = 'Rule: Connect all matching dots.';
        }

        // Disable the solution button and set a timer to enable it.
        this.ui.showSolutionButton.disabled = true;
        this.solutionTimeout = setTimeout(() => {
            this.ui.showSolutionButton.disabled = false;
            // Add a little "pop" effect to draw attention to the enabled button.
            this.ui.showSolutionButton.style.transform = 'scale(1.1)';
            setTimeout(() => this.ui.showSolutionButton.style.transform = 'scale(1)', 150);
        }, SOLUTION_BUTTON_DELAY_MS);

        // Ensure the 'Next Level' button is visible for when the next level is won
        if (this.ui.nextLevelButton) {
            this.ui.nextLevelButton.style.display = 'inline-block';
        }

        // Dynamically calculate canvas size based on its container
        const container = this.ui.gameContainer;
        const maxDim = Math.min(container.clientWidth, container.clientHeight);
        const gridSize = this.currentLevel.gridSize;
        
        // Calculate cell size, ensuring it's an integer for crisp rendering.
        const idealCellSize = Math.floor(maxDim / gridSize);
        const cellSize = Math.min(idealCellSize, MAX_CELL_SIZE);
        
        // The final canvas size is a multiple of the grid size and cell size.
        const canvasSize = gridSize * cellSize;
        this.canvas.width = canvasSize;
        this.canvas.height = canvasSize;

        this.board.setup(this.currentLevel, cellSize);
        this.board.draw();
    }

    resetLevel() {
        // Reload the data of the current level.
        this.loadLevelData(this.currentLevel);
    }

    resetProgress() {
        localStorage.removeItem('connectTheDots-level');
        window.location.reload();
    }

    toggleSolution() {
        // If the user interacts with the button, clear the timer and ensure it's enabled.
        if (this.solutionTimeout) clearTimeout(this.solutionTimeout);
        this.ui.showSolutionButton.disabled = false;
        this.ui.showSolutionButton.style.transform = 'scale(1)'; // Reset any pop effect

        this.isSolutionVisible = !this.isSolutionVisible;
        this.ui.showSolutionButton.textContent = this.isSolutionVisible ? 'Hide Solution' : 'Show Solution';
        this.board.draw(this.hoveredCell, this.activeColor, this.isSolutionVisible);
    }

    // This new method is called when the user dismisses the rule change modal.
    startLevelAfterRuleChange() {
        this.ui.newRuleModal.classList.add('hidden');
        this._loadNextLevel();
    }

    nextLevel() {
        this.ui.winMessageElement.classList.add('hidden');
        
        // Check if the *upcoming* level is the one where the rule changes.
        const nextLevelIndex = this.currentLevelIndex + 1;
        if (nextLevelIndex === FILL_GRID_START_LEVEL) {
            // Show the interstitial modal instead of loading the level directly.
            this.ui.newRuleModal.classList.remove('hidden');
        } else {
            // Proceed to load the next level normally.
            this._loadNextLevel();
        }
    }

    _loadNextLevel() {
        this.currentLevelIndex++;
        // Save the new level index to localStorage every time a new level starts.
        localStorage.setItem('connectTheDots-level', this.currentLevelIndex);

        let currentGridSize;
        if (this.currentLevelIndex < FILL_GRID_START_LEVEL) {
            // Levels 1-3 (index 0-2): Grid size increases from 3x3 to 5x5.
            currentGridSize = 3 + this.currentLevelIndex;
        } else {
            // Levels 4+ (index 3+), where the "fill grid" rule applies.
            if (this.currentLevelIndex === FILL_GRID_START_LEVEL) { // Level 4
                // Reset to a 3x3 grid to introduce the new rule gently.
                currentGridSize = 3;
            } else { // Level 5+
                // Levels 5+ (index 4+): Start at 4x4 and increase every 2 levels.
                const baseSize = 4;
                // How many levels have passed since the first "fill" level (level 4).
                const levelsAfterFirstFill = this.currentLevelIndex - (FILL_GRID_START_LEVEL + 1);
                const sizeIncrements = Math.floor(levelsAfterFirstFill / 5);
                currentGridSize = baseSize + sizeIncrements;
            }
        }

        // Optional: Cap the size to prevent it from getting too large/slow
        currentGridSize = Math.min(currentGridSize, MAX_GRID_SIZE);

        // Determine if the "fill grid" rule should apply to this new level
        const requiresFill = this.currentLevelIndex >= FILL_GRID_START_LEVEL;

        const newLevel = generateLevel(currentGridSize, { fillGrid: requiresFill });
        this.ui.levelDisplay.textContent = this.currentLevelIndex + 1;
        this.loadLevelData(newLevel);
    }
}