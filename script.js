
const canvas = document.getElementById("creatureCanvas");
const ctx = canvas.getContext("2d");

let W = 0;
let H = 0;
let dpr = 1;

const pointer = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    active: false
};

const SETTINGS = {
    segments: 43,
    segmentSpacing: 8,
    speed: 17,
    turnSpeed: 0.28,
    biteDistance: 24,
    glow: 20,
    particleCount: 3
};

let head;
let body = [];
let particles = [];
let flash = 0;
let lastBite = 0;
let hue = 0;
let animationFrame;

function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function resetCreature() {
    const startX = W * 0.5;
    const startY = H * 0.5;

    head = {
        x: startX,
        y: startY,
        angle: -Math.PI / 2
    };

    body = [];

    for (let i = 0; i < SETTINGS.segments; i++) {
        body.push({
            x: startX,
            y: startY + i * SETTINGS.segmentSpacing,
            angle: -Math.PI / 2
        });
    }

    particles = [];
}

resetCreature();

window.addEventListener("pointermove", (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
});

window.addEventListener("pointerdown", (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
});

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function angleDifference(a, b) {
    return Math.atan2(
        Math.sin(b - a),
        Math.cos(b - a)
    );
}

function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
}

function spawnParticles(x, y) {
    for (let i = 0; i < 35; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 2;

        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            size: Math.random() * 4 + 1,
            hue: Math.random() * 360
        });
    }
}

function biteEffect() {
    const now = performance.now();

    if (now - lastBite < 1200) return;

    lastBite = now;

    spawnParticles(head.x, head.y);
    flash = 1;

    const status = document.querySelector(
        ".status, #status, .live-status"
    );

    if (status) {
        status.textContent = "RESTARTING...";
    }

    setTimeout(() => {
        resetCreature();

        if (status) {
            status.textContent = "SYSTEM ONLINE";
        }
    }, 350);
}

function updateCreature() {
    const dx = pointer.x - head.x;
    const dy = pointer.y - head.y;

    const dist = Math.hypot(dx, dy);

    const targetAngle = Math.atan2(dy, dx);

    const turn = angleDifference(
        head.angle,
        targetAngle
    );

    head.angle += turn * SETTINGS.turnSpeed;

    const movementSpeed = clamp(
        dist * 0.045,
        2.5,
        SETTINGS.speed
    );

    head.x += Math.cos(head.angle) * movementSpeed;
    head.y += Math.sin(head.angle) * movementSpeed;

    head.x = clamp(head.x, 10, W - 10);
    head.y = clamp(head.y, 10, H - 10);

    body[0].x += (head.x - body[0].x) * 0.96;
    body[0].y += (head.y - body[0].y) * 0.96;

    for (let i = 1; i < body.length; i++) {
        const previous = body[i - 1];
        const current = body[i];

        const dx = previous.x - current.x;
        const dy = previous.y - current.y;

        const angle = Math.atan2(dy, dx);

        current.angle = angle;

        const targetX =
            previous.x -
            Math.cos(angle) * SETTINGS.segmentSpacing;

        const targetY =
            previous.y -
            Math.sin(angle) * SETTINGS.segmentSpacing;

        current.x += (targetX - current.x) * 0.94;
        current.y += (targetY - current.y) * 0.94;
    }

    if (dist < SETTINGS.biteDistance) {
        biteEffect();
    }
}

function drawGlowLine(x1, y1, x2, y2, color, width) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.shadowBlur = SETTINGS.glow;
    ctx.shadowColor = color;
    ctx.stroke();

    ctx.shadowBlur = 0;
}

function drawLeg(x, y, angle, side, index, time) {
    const movement = Math.sin(time * 0.012 + index) * 5;

    const legAngle =
        angle + side * (0.8 + movement * 0.015);

    const length = 20 + Math.sin(index) * 4;

    const midX =
        x + Math.cos(legAngle + side * 0.4) * length;

    const midY =
        y + Math.sin(legAngle + side * 0.4) * length;

    const endX =
        midX + Math.cos(legAngle + side * 0.5) * 17;

    const endY =
        midY + Math.sin(legAngle + side * 0.5) * 17;

    const color = `hsl(${(hue + index * 9) % 360},100%,65%)`;

    drawGlowLine(x, y, midX, midY, color, 3);
    drawGlowLine(midX, midY, endX, endY, color, 2);

    ctx.beginPath();
    ctx.arc(midX, midY, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
}

function drawCreature(time) {
    ctx.save();

    // Legs
    for (let i = 5; i < body.length - 5; i += 5) {
        const segment = body[i];

        drawLeg(
            segment.x,
            segment.y,
            segment.angle,
            -1,
            i,
            time
        );

        drawLeg(
            segment.x,
            segment.y,
            segment.angle,
            1,
            i + 1,
            time
        );
    }

    // Main body
    for (let i = body.length - 1; i >= 0; i--) {
        const segment = body[i];

        const ratio = i / body.length;
        const size = 9 - ratio * 5;

        const color = `hsl(${(hue + i * 7) % 360},100%,60%)`;

        ctx.beginPath();
        ctx.arc(
            segment.x,
            segment.y,
            size,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(
            segment.x - 2,
            segment.y - 2,
            size * 0.35,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#ffffff";
        ctx.fill();
    }

    ctx.shadowBlur = 0;

    // Tail curve
    const tail = body[body.length - 1];
    const tailAngle = tail.angle + Math.PI;

    const tailX =
        tail.x + Math.cos(tailAngle) * 30;

    const tailY =
        tail.y + Math.sin(tailAngle) * 30;

    const tailColor = `hsl(${(hue + 290) % 360},100%,65%)`;

    drawGlowLine(
        tail.x,
        tail.y,
        tailX,
        tailY,
        tailColor,
        5
    );

    // Stinger
    ctx.save();
    ctx.translate(tailX, tailY);
    ctx.rotate(tailAngle);

    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();

    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = tailColor;
    ctx.shadowBlur = 25;
    ctx.fill();

    ctx.restore();

    // Head
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(head.angle);

    const headColor = `hsl(${hue % 360},100%,65%)`;

    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = headColor;
    ctx.shadowColor = headColor;
    ctx.shadowBlur = 25;
    ctx.fill();

    // Eyes
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(5, side * 6, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 12;
        ctx.fill();
    }

    // Pincers
    for (const side of [-1, 1]) {
        const y = side * 8;

        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(22, y + side * 10);
        ctx.lineTo(29, y + side * 5);

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.shadowColor = headColor;
        ctx.shadowBlur = 15;
        ctx.stroke();
    }

    // Feelers
    for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(8, side * 5);
        ctx.quadraticCurveTo(
            20,
            side * 20,
            31,
            side * 17
        );

        ctx.strokeStyle = headColor;
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;

        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= 0.025;

        if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
        }

        ctx.beginPath();
        ctx.arc(
            p.x,
            p.y,
            p.size * p.life,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            `hsla(${p.hue},100%,65%,${p.life})`;

        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 15;
        ctx.fill();
        ctx.shadowBlur = 0;
    }
}

function drawPointer() {
    if (!pointer.active) return;

    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.shadowBlur = 0;
}

function animate(time) {
    ctx.clearRect(0, 0, W, H);

    hue += 0.7;

    updateCreature();

    drawCreature(time);
    updateParticles();
    drawPointer();

    if (flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${flash * 0.25})`;
        ctx.fillRect(0, 0, W, H);
        flash *= 0.88;
    }

    animationFrame = requestAnimationFrame(animate);
}

animate(0);

// Reset button
const resetButton = document.querySelector(
    "#resetBtn, #resetButton, .reset-button, [data-reset]"
);

if (resetButton) {
    resetButton.addEventListener("click", () => {
        resetCreature();
        flash = 0.5;
    });
}
