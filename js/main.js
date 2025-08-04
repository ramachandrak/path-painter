// This is the main entry point for the application.
import { Game } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) {
        console.error('Canvas element not found!');
        return;
    }

    // Group UI elements to pass to the game
    const ui = {
        gameContainer: document.getElementById('game-container'),
        winMessageElement: document.getElementById('win-message'),
        nextLevelButton: document.getElementById('next-level-button'),
        resetButton: document.getElementById('reset-button'),
        levelDisplay: document.getElementById('level-display'),
        rulesDisplay: document.getElementById('rules-display'),
        showSolutionButton: document.getElementById('show-solution-button'),
        resetProgressButton: document.getElementById('reset-progress-button'),
        newRuleModal: document.getElementById('new-rule-modal'),
        startNewRuleLevelButton: document.getElementById('start-new-rule-level-button')
    };

    const game = new Game(canvas, ui);

    // UI elements
    ui.resetButton.addEventListener('click', () => {
        game.resetLevel();
    });

    ui.nextLevelButton.addEventListener('click', () => {
        game.nextLevel();
    });

    ui.showSolutionButton.addEventListener('click', () => {
        game.toggleSolution();
    });

    ui.resetProgressButton.addEventListener('click', () => {
        // Add a confirmation dialog for better user experience
        if (confirm('Are you sure you want to reset all progress and start from Level 1?')) {
            game.resetProgress();
        }
    });

    ui.startNewRuleLevelButton.addEventListener('click', () => {
        game.startLevelAfterRuleChange();
    });
});