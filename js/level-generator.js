// This module contains logic for procedurally generating solvable levels.

const COLORS = ['#FF6347', '#4682B4', '#32CD32', '#FFD700', '#6A5ACD', '#FF4500', '#20B2AA', '#DA70D6'];

/**
 * Shuffles an array in place.
 * @param {Array} array The array to shuffle.
 * @returns {Array} The shuffled array.
 */
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

/**
 * Generates a new, solvable level of a given grid size.
 * @param {number} gridSize The width and height of the grid.
 * @param {object} options An object with level options, e.g., { fillGrid: boolean }.
 * @returns {object} A level object compatible with the game.
 */
function attemptLevelGeneration(gridSize, options) {
    const occupied = new Set();
    const dots = [];
    let colorIndex = 0;

    // Helper to create a unique key for a grid cell
    const cellKey = (r, c) => `${r},${c}`;
    for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
            if (occupied.has(cellKey(r, c))) {
                continue; // This cell is already part of a path
            }

            // Start a new path (a "random walk")
            const path = [[r, c]];
            occupied.add(cellKey(r, c));
            let currentRow = r;
            let currentCol = c;

            while (true) {
                const neighbors = [];
                // Check potential neighbors (up, down, left, right)
                const potentialNeighbors = [
                    [currentRow - 1, currentCol], [currentRow + 1, currentCol],
                    [currentRow, currentCol - 1], [currentRow, currentCol + 1]
                ];

                for (const [nr, nc] of potentialNeighbors) {
                    // Check if neighbor is within bounds and not occupied
                    if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize && !occupied.has(cellKey(nr, nc))) {
                        neighbors.push([nr, nc]);
                    }
                }

                if (neighbors.length === 0) {
                    break; // Path is stuck, cannot extend further
                }

                // Randomly pick a neighbor and extend the path
                const [nextRow, nextCol] = neighbors[Math.floor(Math.random() * neighbors.length)];
                path.push([nextRow, nextCol]);
                occupied.add(cellKey(nextRow, nextCol));
                currentRow = nextRow;
                currentCol = nextCol;
            }

            // If the path is just a single dot, ignore it.
            if (path.length > 1) {
                dots.push({
                    color: COLORS[colorIndex % COLORS.length],
                    start: path[0],
                    end: path[path.length - 1],
                    solution: path // Store the full path as the solution
                });
                colorIndex++;
            }
        }
    }

    // Verification step: Ensure the generated paths cover the entire grid.
    const totalCellsInSolution = dots.reduce((sum, dot) => sum + dot.solution.length, 0);
    if (totalCellsInSolution !== gridSize * gridSize) {
        // The generation resulted in isolated single cells that were discarded.
        // Return null to indicate failure, so the caller can retry.
        return null;
    }

    shuffle(dots);

    return {
        gridSize,
        dots,
        fillGrid: options.fillGrid || false // Default to false if not provided
    };
}

export function generateLevel(gridSize, options = {}) {
    let level = null;
    let attempts = 0;
    const maxAttempts = 100; // Safeguard against infinite loops

    // Keep trying to generate a level until a valid one is created.
    while (level === null && attempts < maxAttempts) {
        level = attemptLevelGeneration(gridSize, options);
        attempts++;
    }

    if (level === null) {
        // This should be very rare, but it's good practice to handle it.
        console.error(`Failed to generate a valid level of size ${gridSize} after ${maxAttempts} attempts.`);
        // For now, we'll just throw an error to make it obvious if this ever happens.
        throw new Error("Level generation failed. Please try again.");
    }

    return level;
}