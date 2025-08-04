// This module is responsible for all drawing on the canvas.

export class Board {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.level = null;
        this.gridSize = 0;
        this.cellSize = 0;
        this.paths = {}; // e.g., { 'red': { path: [[r,c], ...], completed: false } }
    }

    // Stores level data and calculates dimensions
    setup(level, cellSize) {
        this.level = level;
        this.gridSize = level.gridSize;
        this.cellSize = cellSize;
        this.paths = {};
        // Initialize path data structure for the level
        this.level.dots.forEach(dotPair => {
            this.paths[dotPair.color] = {
                path: [],
                completed: false,
                target: null // The target will be set when a path starts
            };
        });
    }

    getDotAt(row, col) {
        for (const dotPair of this.level.dots) {
            const { color, start, end } = dotPair;
            if (start[0] === row && start[1] === col) {
                return { color, type: 'start' };
            }
            if (end[0] === row && end[1] === col) {
                return { color, type: 'end' };
            }
        }
        return null;
    }

    startPath(row, col) {
        const dotInfo = this.getDotAt(row, col);

        // Priority 1: Handle clicking on a dot.
        if (dotInfo) {
            const color = dotInfo.color;
            const pathInfo = this.paths[color];
            const dotPair = this.level.dots.find(d => d.color === color);

            // If the path is already completed, do nothing.
            if (pathInfo.completed) {
                return null;
            }

            // Clicking any dot of a color pair resets the path and starts drawing from that dot.
            pathInfo.path = [[row, col]];
            pathInfo.completed = false;
            
            // Determine and store the target dot.
            const isStartDot = dotPair.start[0] === row && dotPair.start[1] === col;
            pathInfo.target = isStartDot ? dotPair.end : dotPair.start;
            
            return color; // Return color to start drawing.
        }

        // Priority 2: Handle resuming an incomplete path.
        for (const color in this.paths) {
            const pathInfo = this.paths[color];
            if (pathInfo.completed || pathInfo.path.length === 0) continue;

            const [lastRow, lastCol] = pathInfo.path[pathInfo.path.length - 1];
            if (row === lastRow && col === lastCol) {
                return color; // Return color to resume drawing.
            }
        }

        // Priority 3: Handle clearing a path by clicking on a segment.
        for (const color in this.paths) {
            const pathInfo = this.paths[color];
            if (pathInfo.path.some(p => p[0] === row && p[1] === col)) {
                // Clear the path and do not start drawing.
                this.paths[color] = { path: [], completed: false, target: null };
                return null; // Explicitly return null to signal no drawing.
            }
        }
        return null; // No action.
    }

    updatePath(row, col, color) {
        if (!this.paths[color] || this.paths[color].completed) {
            return;
        }

        const currentPath = this.paths[color].path;
        const [lastRow, lastCol] = currentPath[currentPath.length - 1];

        // Check if the new cell is the same as the last one
        if (row === lastRow && col === lastCol) {
            return;
        }

        // Check for backtracking (moving to the previous cell)
        if (currentPath.length > 1) {
            const [prevRow, prevCol] = currentPath[currentPath.length - 2];
            if (row === prevRow && col === prevCol) {
                currentPath.pop(); // Remove the last cell
                return;
            }
        }

        // Check if the cell is already part of another path
        for (const c in this.paths) {
            // Don't check against the currently active path
            if (c === color) continue;

            const otherPath = this.paths[c].path;
            // Check if the cell [row, col] exists in otherPath
            if (otherPath.some(p => p[0] === row && p[1] === col)) {
                return; // Path collision
            }
        }

        // Check for valid adjacent move (not diagonal)
        const isAdjacent = Math.abs(row - lastRow) + Math.abs(col - lastCol) === 1;
        if (!isAdjacent) {
            return;
        }

        // Check if the cell is already part of another path or a dot of another color
        const dotAtCell = this.getDotAt(row, col);
        if (dotAtCell && dotAtCell.color !== color) {
            return; // Can't draw over another color's dot
        }

        // Add the new cell to the path
        currentPath.push([row, col]);
    }

    endPath(color) {
        if (!this.paths[color]) return false;

        const pathInfo = this.paths[color];
        const path = pathInfo.path;

        // A path must have a target and at least 2 points to be valid.
        if (!pathInfo.target || path.length < 2) {
            // Don't clear the path, just mark as incomplete.
            pathInfo.completed = false;
            return false;
        }

        const [lastRow, lastCol] = path[path.length - 1];
        const [targetRow, targetCol] = pathInfo.target;

        // Check if the path ends on the correct destination dot
        if (lastRow === targetRow && lastCol === targetCol) {
            pathInfo.completed = true;
            return true; // Path successfully completed
        } else {
            pathInfo.completed = false;
            return false;
        }
    }

    isLevelComplete() {
        // First, check if all dot pairs are connected. This is always required.
        const allPathsCompleted = Object.values(this.paths).every(p => p.completed);
        if (!allPathsCompleted) {
            return false;
        }

        // If the level data requires the entire grid to be filled, perform that check.
        if (this.level.fillGrid) {
            let totalPathLength = 0;
            Object.values(this.paths).forEach(p => {
                totalPathLength += p.path.length;
            });
            const totalCellsInGrid = this.gridSize * this.gridSize;
            return totalPathLength === totalCellsInGrid;
        }

        // If fillGrid is not required, completing the paths is enough to win.
        return true;
    }

    // Draws the current state of the game (grid and dots)
    draw(hoveredCell = null, activeColor = null, showSolution = false) {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Fill the canvas with a white background to define its visible area
        this.ctx.fillStyle = '#fff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawGrid();
        if (showSolution) {
            this.drawSolution();
        }
        this.drawHoverIndicator(hoveredCell, activeColor);
        this.drawPaths();
        this.drawDots();
    }

    drawSolution() {
        // Defensively check if solution data exists on the level.
        if (!this.level.dots || !this.level.dots[0].solution) {
            return;
        }

        this.ctx.save(); // Save context state to not affect other drawing.
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.lineWidth = this.cellSize * 0.1; // Thinner than player paths.
        this.ctx.globalAlpha = 0.6; // Make it semi-transparent.
        this.ctx.setLineDash([5, 10]); // Make the lines dashed.

        for (const dotPair of this.level.dots) {
            const solutionPath = dotPair.solution;
            if (solutionPath.length < 2) continue;

            this.ctx.strokeStyle = dotPair.color;
            this.ctx.beginPath();
            const firstCell = solutionPath[0];
            this.ctx.moveTo(firstCell[1] * this.cellSize + this.cellSize / 2, firstCell[0] * this.cellSize + this.cellSize / 2);

            for (let i = 1; i < solutionPath.length; i++) {
                const [row, col] = solutionPath[i];
                this.ctx.lineTo(col * this.cellSize + this.cellSize / 2, row * this.cellSize + this.cellSize / 2);
            }
            this.ctx.stroke();
        }
        this.ctx.restore(); // Restore context to its original state.
    }

    drawHoverIndicator(hoveredCell, activeColor) {
        if (!hoveredCell || !activeColor) {
            return;
        }

        const [row, col] = hoveredCell;
        const x = col * this.cellSize;
        const y = row * this.cellSize;

        // Set a semi-transparent fill style using the active color
        this.ctx.fillStyle = activeColor;
        this.ctx.globalAlpha = 0.3;
        this.ctx.fillRect(x, y, this.cellSize, this.cellSize);
        // Reset alpha so other drawing operations are not affected
        this.ctx.globalAlpha = 1.0;
    }

    drawGrid() {
        this.ctx.strokeStyle = '#ccc';
        this.ctx.lineWidth = 1;

        for (let i = 0; i <= this.gridSize; i++) {
            // Vertical lines
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.cellSize, 0);
            this.ctx.lineTo(i * this.cellSize, this.canvas.height);
            this.ctx.stroke();

            // Horizontal lines
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.cellSize);
            this.ctx.lineTo(this.canvas.width, i * this.cellSize);
            this.ctx.stroke();
        }
    }

    drawDots() {
        const dotRadius = this.cellSize * 0.3; // Radius of the dots

        this.level.dots.forEach(dotPair => {
            this.ctx.fillStyle = dotPair.color;

            // Draw start and end dots
            [dotPair.start, dotPair.end].forEach(dot => {
                const [row, col] = dot;
                const x = col * this.cellSize + this.cellSize / 2;
                const y = row * this.cellSize + this.cellSize / 2;
                this.ctx.beginPath();
                this.ctx.arc(x, y, dotRadius, 0, 2 * Math.PI);
                this.ctx.fill();
            });
        });
    }

    drawPaths() {
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        this.ctx.lineWidth = this.cellSize * 0.2; // Thickness of the path

        for (const color in this.paths) {
            const pathInfo = this.paths[color];
            if (pathInfo.path.length < 2) continue;

            this.ctx.strokeStyle = color;
            this.ctx.beginPath();

            const firstCell = pathInfo.path[0];
            const startX = firstCell[1] * this.cellSize + this.cellSize / 2;
            const startY = firstCell[0] * this.cellSize + this.cellSize / 2;
            this.ctx.moveTo(startX, startY);

            for (let i = 1; i < pathInfo.path.length; i++) {
                const [row, col] = pathInfo.path[i];
                const x = col * this.cellSize + this.cellSize / 2;
                const y = row * this.cellSize + this.cellSize / 2;
                this.ctx.lineTo(x, y);
            }
            this.ctx.stroke();
        }
    }
}
