const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });

// Game State
let players = {};
let coins = [];
let nextId = 1;

const MAP_SIZE = 500;

// Spawn coins every 3 seconds
setInterval(() => {
    const coin = {
        id: Math.random().toString(36).substring(7),
        x: Math.random() * MAP_SIZE,
        y: Math.random() * MAP_SIZE
    };
    coins.push(coin);
}, 3000);

// 200ms artificial latency wrapper
function sendWithLatency(ws, data) {
    setTimeout(() => ws.send(JSON.stringify(data)), 200);
}

wss.on("connection", (ws) => {
    const id = nextId++;
    console.log("Player connected:", id);

    players[id] = {
        x: 250,
        y: 250,
        score: 0,
        lastInput: { dx: 0, dy: 0 }
    };

    // Send initial game state
    sendWithLatency(ws, { type: "init", id, players, coins });

    ws.on("message", (msg) => {
        msg = JSON.parse(msg);

        // Only accept input, not positions
        if (msg.type === "input") {
            players[id].lastInput = msg.input;
        }
    });

    ws.on("close", () => {
        delete players[id];
        console.log("Player disconnected:", id);
    });
});

// Main authoritative game loop
setInterval(() => {
    // Update movement
    for (let id in players) {
        const p = players[id];
        p.x += p.lastInput.dx * 3;
        p.y += p.lastInput.dy * 3;

        // Clamp inside map
        p.x = Math.max(0, Math.min(MAP_SIZE, p.x));
        p.y = Math.max(0, Math.min(MAP_SIZE, p.y));

        // Coin collision
        coins = coins.filter(c => {
            const dist = Math.hypot(c.x - p.x, c.y - p.y);
            if (dist < 20) {
                p.score++;
                return false;
            }
            return true;
        });
    }

    // Broadcast updated state with 200ms latency
    const state = { type: "state", players, coins };
    wss.clients.forEach(ws => sendWithLatency(ws, state));
}, 50);

console.log("Game Server running on ws://localhost:8080");
