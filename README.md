# Path Painter 🎨

A fun and challenging puzzle game where you connect matching dots with a continuous path without overlapping. The game features procedurally generated levels for endless replayability and a clean, responsive interface.

Entire code for this game was generated using Gemini Code Assist.


## Features

*   **Endless Puzzles:** Levels are procedurally generated, so you'll never run out of challenges.
*   **Progressive Difficulty:** The game starts simple and introduces new rules and larger grids as you advance.
*   **Responsive Design:** Play on any device, from a large desktop monitor to your mobile phone.
*   **Saves Your Progress:** The game automatically saves your current level in your browser's local storage.
*   **Helpful Hints:** A "Show Solution" button is available if you get stuck on a particularly tricky level.
*   **Interactive Tutorials:** Animated demos introduce you to new mechanics as they appear.

## How to Play

*   **Start a path:** Click on any dot to begin drawing a line of that color.
*   **Complete a path:** Connect to the matching dot to finish the line.
*   **Resume a path:** Click on the end of an incomplete line to continue drawing.
*   **Clear a path:** Click on any segment of a line to erase it.
*   **The Goal:** Connect all the dots! In later levels, you must also fill the entire grid with paths.

## Local Development

This project uses JavaScript ES modules. Due to browser security policies (CORS), you cannot run the game by simply opening `index.html` from your file system. You need to serve the files from a simple local web server.

### Using Python

If you have Python installed, this is the easiest method.

1.  Navigate to the project's root directory in your terminal.
2.  Run one of the following commands:
    *   **For Python 3:** `python3 -m http.server`
    *   **For Python 2:** `python -m SimpleHTTPServer`
3.  Open your web browser and go to `http://localhost:8000`.

### Using `live-server` (Node.js)

1.  Install Node.js and npm if you haven't already.
2.  Install `live-server` globally: `npm install -g live-server`
3.  Navigate to the project's root directory and run: `live-server`

This will automatically open the game in your browser and reload it whenever you save a file.