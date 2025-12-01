// i dont actually use these, they are here because i was testing and dont care to remove them


// Coin class
class Coin {
    constructor(x, y, radius = 15) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.collected = false;
    }

    draw(ctx) {
        if (this.collected) return;

        // Draw coin (yellow circle with border)
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#FFD700'; // Gold color
        ctx.fill();
        ctx.strokeStyle = '#FFA500'; // Orange border
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw dollar sign or coin symbol
        ctx.fillStyle = '#000000';
        ctx.font = `${this.radius}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', this.x, this.y);
    }

    isClicked(mouseX, mouseY) {
        if (this.collected) return false;
        
        const distance = Math.sqrt(
            Math.pow(mouseX - this.x, 2) + Math.pow(mouseY - this.y, 2)
        );
        return distance <= this.radius;
    }

    collect() {
        this.collected = true;
    }
}

// Coin management
let coins = [];
const coinRadius = 15;
const numCoins = 5; // Number of coins to spawn

function spawnCoins(canvasWidth, canvasHeight) {
    coins = [];
    for (let i = 0; i < numCoins; i++) {
        const x = Math.random() * (canvasWidth - coinRadius * 2) + coinRadius;
        const y = Math.random() * (canvasHeight - coinRadius * 2) + coinRadius;
        coins.push(new Coin(x, y, coinRadius));
    }
}

function drawCoins(ctx) {
    coins.forEach(coin => coin.draw(ctx));
}

function checkCoinClick(mouseX, mouseY, canvasWidth, canvasHeight) {
    for (let coin of coins) {
        if (coin.isClicked(mouseX, mouseY)) {
            coin.collect();
            incrementScore();
            // Spawn a new coin to replace the collected one
            const newX = Math.random() * (canvasWidth - coinRadius * 2) + coinRadius;
            const newY = Math.random() * (canvasHeight - coinRadius * 2) + coinRadius;
            coins.push(new Coin(newX, newY, coinRadius));
            // Clean up collected coins periodically
            coins = coins.filter(coin => !coin.collected);
            return true;
        }
    }
    return false;
}

function getCoins() {
    return coins.filter(coin => !coin.collected);
}

