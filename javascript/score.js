// i dont actually use these, they are here because i was testing and dont care to remove them

// Score management
let score = 0;
let highscore = 0;

// Load highscore from localStorage
function loadHighscore() {
    const saved = localStorage.getItem('coinGameHighscore');
    if (saved !== null) {
        highscore = parseInt(saved, 10);
    }
    updateHighscoreDisplay();
}

// Save highscore to localStorage
function saveHighscore() {
    localStorage.setItem('coinGameHighscore', highscore.toString());
}

function getScore() {
    return score;
}

function getHighscore() {
    return highscore;
}

function incrementScore() {
    score++;
    updateScoreDisplay();
    
    // Update highscore if current score is higher
    if (score > highscore) {
        highscore = score;
        saveHighscore();
        updateHighscoreDisplay();
    }
}

function resetScore() {
    score = 0;
    updateScoreDisplay();
}

function updateScoreDisplay() {
    const scoreElement = document.getElementById('score');
    if (scoreElement) {
        scoreElement.textContent = `Score: ${score}`;
    }
}

function updateHighscoreDisplay() {
    const highscoreElement = document.getElementById('highscore');
    if (highscoreElement) {
        highscoreElement.textContent = `Highscore: ${highscore}`;
    }
}

// Initialize highscore on load
loadHighscore();

