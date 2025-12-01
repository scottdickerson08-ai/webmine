// i dont actually use these, they are here because i was testing and dont care to remove them

// Timer management
let timer = 0; // Time in seconds
let timerInterval = null;
let isRunning = false;

function startTimer() {
    if (isRunning) return;
    
    isRunning = true;
    timerInterval = setInterval(() => {
        timer++;
        updateTimerDisplay();
    }, 1000); // Update every second
}

function stopTimer() {
    if (!isRunning) return;
    
    isRunning = false;
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function resetTimer() {
    stopTimer();
    timer = 0;
    updateTimerDisplay();
}

function getTimer() {
    return timer;
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function updateTimerDisplay() {
    const timerElement = document.getElementById('timer');
    if (timerElement) {
        timerElement.textContent = `Time: ${formatTime(timer)}`;
    }
}

// Initialize timer display
updateTimerDisplay();

