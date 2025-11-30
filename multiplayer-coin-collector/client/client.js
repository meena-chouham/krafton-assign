const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let socket = new WebSocket("ws://localhost:8080");

let myId = null;
let players = {};
let coins = [];

// Store past render states for interpolation
let renderState = {};

socket.onmessage = (msg) => {
    msg = JSON.parse(msg.data);

    if (msg.type === "init") {
        myId = msg.id;
        players = msg.players;
        coins = msg.coins;
    }

    if (msg.type === "state") {
        coins = msg.coins;

        // Keep interpolation targets
        for (let id in msg.players) {
            if (!renderState[id]) {
                renderState[id] = { x: msg.players[id].x, y: msg.players[id].y };
            }
        }

        players = msg.players;
    }
};

// Input
let input = { dx: 0, dy: 0 };

document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") input.dy = -1;
    if (e.key === "ArrowDown") input.dy = 1;
    if (e.key === "ArrowLeft") input.dx = -1;
    if (e.key === "ArrowRight") input.dx = 1;

    socket.send(JSON.stringify({ type: "input", input }));
});

document.addEventListener("keyup", () => {
    input = { dx: 0, dy: 0 };
    socket.send(JSON.stringify({ type: "input", input }));
});

// LERP function
function lerp(a, b, t) { return a + (b - a) * t; }

// Render loop
function draw() {
    ctx.clearRect(0, 0, 500, 500);

    // Draw coins
    ctx.fillStyle = "yellow";
    coins.forEach(c => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 10, 0, Math.PI * 2);
        ctx.fill();
    });

    // Smooth player movement
    for (let id in players) {
        let target = players[id];
        let current = renderState[id];

        // Update using interpolation
        current.x = lerp(current.x, target.x, 0.1);
        current.y = lerp(current.y, target.y, 0.1);

        // Draw
        ctx.fillStyle = id == myId ? "cyan" : "red";
        ctx.fillRect(current.x - 10, current.y - 10, 20, 20);
    }

    requestAnimationFrame(draw);
}
draw();
