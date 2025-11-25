// Full upgraded .pde — converted directly to p5.js
// Tidak ada logic yang diubah.

// -------------------- VARIABEL GLOBAL --------------------

let gameScreen = 0; // 0: init, 1: game, 2: game over

// Ball
let ballX, ballY;
let ballSize = 20;
let ballColor;
let gravity = 0.9;
let ballSpeedVert = 0;
let airfriction = 0.01;
let friction = 0.12;
let ballSpeedHorizon = 4;

// Racket
let racketColor;
let racketWidth = 120;
let racketHeight = 14;

// Health
let maxHealth = 100;
let health = 100;
let healthBarWidth = 72;
let healthAnim = maxHealth;  
let healthDecrease = 15;

// Walls
let wallSpeed = 4.0;
let wallInterval = 1000;
let lastAddTime = 0;
let minGapHeight = 140;
let maxGapHeight = 240;
let wallWidth = 80;
let walls = []; // list of [x, y, width, height, scored, variant]

// Score
let score = 0;
let scorePop = 0;

// Particles
let sparks = [];

// Flash on hit
let damageFlash = 0;

// Start/gameover animations
let titleAlpha = 0;
let transitionAlpha = 255;
let starting = true;
let startTimeMillis = 0;

// Fonts
let fontSmall;
let fontBig;

let difficultyScale = 0.0;

// -------------------- SETUP --------------------

function setup() {
    createCanvas(700, 500);
    smooth();

    ballX = width / 4;
    ballY = height / 5;

    ballColor = color(255, 220, 80);
    racketColor = color(255);

    fontSmall = "Arial";
    fontBig = "Arial Bold";

    startTimeMillis = millis();
}

// -------------------- DRAW --------------------

function draw() {
    if (gameScreen === 0) {
        gradientBackground(color(25, 25, 112), color(32, 178, 170));
        drawTitleScreen();
    } 
    else if (gameScreen === 1) {
        drawGameScreen();
    } 
    else if (gameScreen === 2) {
        drawGameOverScreen();
    }
}

// -------------------- INPUT --------------------

function mousePressed() {
    if (gameScreen === 0) startGame();
    else if (gameScreen === 2) restart();
}

// -------------------- GAME FLOW --------------------

function startGame() {
    score = 0;
    health = maxHealth;
    healthAnim = maxHealth;
    ballX = width / 4;
    ballY = height / 5;
    ballSpeedVert = 0;
    ballSpeedHorizon = 4;
    lastAddTime = millis();
    walls = [];
    sparks = [];
    damageFlash = 0;
    difficultyScale = 0;
    transitionAlpha = 255;
    starting = true;
    startTimeMillis = millis();
    gameScreen = 1;
}

function restart() {
    gameScreen = 0;
    titleAlpha = 0;
    startTimeMillis = millis();
}

// -------------------- GAME SCREEN --------------------

function drawGameScreen() {

    gradientBackground(color(20, 24, 82), color(20, 130, 140));

    if (damageFlash > 0) {
        fill(255, 40, 40, map(damageFlash, 0, 10, 0, 170));
        rect(0, 0, width, height);
        damageFlash--;
    }

    if (starting) {
        let elapsed = millis() - startTimeMillis;
        transitionAlpha = max(0, 255 - elapsed * 0.6);
        if (transitionAlpha <= 0) starting = false;
    } else transitionAlpha = 0;

    drawRacket();
    drawBall();
    applyGravity();
    applyHorizontalSpeed();
    keepInScreen();
    watchRacketBounce();

    for (let i = sparks.length - 1; i >= 0; i--) {
        sparks[i].update();
        sparks[i].show();
        if (sparks[i].life <= 0) sparks.splice(i, 1);
    }

    wallAdder();
    wallHandler();

    drawHealthBar();
    printScore();

    if (scorePop > 0) {
        push();
        translate(width - 110, 40);
        let s = 1 + scorePop * 0.02;
        scale(s);
        textAlign(CENTER, CENTER);
        textSize(18);
        fill(255, 255, 200, 200);
        text("+" + 1, 0, 0);
        pop();
        scorePop -= 0.8;
    }

    if (transitionAlpha > 0) {
        fill(0, transitionAlpha);
        rect(0, 0, width, height);
    }

    difficultyScale = sqrt(score) * 0.08;
    wallSpeed = 4.0 + difficultyScale;

    if (health <= 0) gameScreen = 2;
}

// -------------------- DRAW HELPERS --------------------

function gradientBackground(c1, c2) {
    noFill();
    for (let y = 0; y < height; y++) {
        let n = map(y, 0, height, 0, 1);
        stroke(lerpColor(c1, c2, n));
        line(0, y, width, y);
    }
}

function drawTitleScreen() {

    gradientBackground(color(10, 20, 60), color(20, 130, 140));

    textAlign(CENTER, CENTER);
    fill(255, min(255, (millis() - startTimeMillis) * 0.15));
    textFont(fontBig);
    textSize(36);
    text("Game PingPong", width / 2, height / 2 - 40);

    textFont(fontSmall);
    textSize(16);
    fill(255, 230);
    text("Klik untuk memulai • Gerakkan mouse untuk kendali raket", width / 2, height / 2 + 10);

    let t = millis() * 0.002;
    let bx = width / 2 + cos(t) * 120;
    let by = height / 2 - 80 + sin(t * 1.5) * 30;

    noStroke();
    fill(255, 220, 80);
    ellipse(bx, by, 24, 24);

    fill(255, 200);
    textSize(12);
    text("Lewati celah dinding untuk tambah score.", width / 2, height - 40);
}

// -------------------- GAME OVER --------------------

function drawGameOverScreen() {

    gradientBackground(color(40, 30, 30), color(100, 20, 30));

    fill(0, 120);
    rect(0, 0, width, height);

    textAlign(CENTER, CENTER);

    textFont(fontBig);
    textSize(36);
    fill(255);
    text("Game Over", width / 2, height / 2 - 40);

    textFont(fontSmall);
    textSize(18);
    fill(240);
    text("Score: " + score, width / 2, height / 2);

    textSize(14);
    fill(220);
    text("Klik untuk kembali ke menu", width / 2, height / 2 + 40);
}

// -------------------- BALL & PHYSICS --------------------

function drawBall() {
    noStroke();
    fill(0, 40);
    ellipse(ballX + 6, ballY + 8, ballSize + 6, ballSize + 6);

    for (let i = 0; i <= 6; i++) {
        let r = ballSize - i * 2;
        let alpha = map(i, 0, 6, 255, 20);
        fill(red(ballColor), green(ballColor), blue(ballColor), alpha);
        ellipse(ballX - i * 0.6, ballY - i * 0.6, r, r);
    }
}

function applyGravity() {
    ballSpeedVert += gravity;
    ballY += ballSpeedVert;
    ballSpeedVert *= (1 - airfriction);
}

function applyHorizontalSpeed() {
    ballX += ballSpeedHorizon;
    ballSpeedHorizon *= (1 - airfriction);
}

function makeBounceBottom(surface) {
    ballY = surface - ballSize / 2;
    ballSpeedVert *= -0.7;
    ballSpeedVert -= (ballSpeedVert * friction * 0.1);
    createSparks(ballX, ballY, 6);
}

function makeBounceTop(surface) {
    ballY = surface + ballSize / 2;
    ballSpeedVert *= -0.7;
    createSparks(ballX, ballY, 4);
}

function makeBounceLeft(surface) {
    ballX = surface + ballSize / 2;
    ballSpeedHorizon *= -0.8;
    createSparks(ballX, ballY, 4);
}

function makeBounceRight(surface) {
    ballX = surface - ballSize / 2;
    ballSpeedHorizon *= -0.8;
    createSparks(ballX, ballY, 4);
}

function keepInScreen() {
    if (ballY + ballSize / 2 > height) makeBounceBottom(height);
    if (ballY - ballSize / 2 < 0) makeBounceTop(0);
    if (ballX - ballSize / 2 < 0) makeBounceLeft(0);
    if (ballX + ballSize / 2 > width) makeBounceRight(width);
}

// -------------------- RACKET --------------------

function drawRacket() {
    rectMode(CENTER);
    noStroke();
    fill(0, 30);
    rect(mouseX + 6, mouseY + 6, racketWidth + 4, racketHeight + 6, 8);
    fill(racketColor);
    rect(mouseX, mouseY, racketWidth, racketHeight, 6);
}

function watchRacketBounce() {

    let overhead = mouseY - pmouseY;

    if (
        (ballX + ballSize / 2 > mouseX - racketWidth / 2) &&
        (ballX - ballSize / 2 < mouseX + racketWidth / 2)
    ) {

        let d = abs(ballY - mouseY);
        let allowed = ballSize / 2 + max(6, abs(overhead));

        if (d <= allowed && (ballY > mouseY - 60 && ballY < mouseY + 60)) {

            makeBounceBottom(mouseY);
            ballSpeedHorizon = (ballX - mouseX) / 6.0;

            if (overhead < 0) {
                ballY += overhead * 0.6;
                ballSpeedVert += overhead * 0.6;
            }

            for (let i = 0; i < 8; i++) createSparks(ballX, ballY, 1);
        }
    }
}

// -------------------- PARTICLES --------------------

function createSparks(x, y, amount) {
    for (let i = 0; i < amount * 6; i++) {
        sparks.push(new Particle(x + random(-6, 6), y + random(-6, 6)));
    }
}

class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.dx = random(-3, 3);
        this.dy = random(-5, -0.5);
        this.life = int(random(18, 36));
        this.size = random(2, 6);
    }

    update() {
        this.x += this.dx;
        this.y += this.dy;
        this.dy += 0.25;
        this.dx *= 0.99;
        this.life--;
    }

    show() {
        noStroke();
        fill(255, 230, 140, map(this.life, 0, 36, 0, 255));
        ellipse(this.x, this.y, this.size, this.size);
    }
}

// -------------------- WALLS --------------------

function wallAdder() {
    if (millis() - lastAddTime > wallInterval - constrain(score * 8, 0, 600)) {

        let randHeight = int(random(minGapHeight, maxGapHeight));
        let randY = int(random(0, height - randHeight));
        let variant = int(random(0, 2));

        walls.push([width, randY, wallWidth, randHeight, 0, variant]);
        lastAddTime = millis();
    }
}

function wallHandler() {
    for (let i = walls.length - 1; i >= 0; i--) {

        let w = walls[i];

        if (w[5] === 1) {
            let t = millis() * 0.001 + i;
            let amp = 40;
            w[1] = constrain(int(w[1] + sin(t) * 2), 0, height - w[3]);
        }

        w[0] -= int(wallSpeed);

        wallDrawer(i);
        watchWallCollision(i);
        wallScoreCollision(i);

        if (w[0] + w[2] <= -50) walls.splice(i, 1);
    }
}

function wallDrawer(index) {

    let w = walls[index];
    let x = w[0], y = w[1], wW = w[2], h = w[3];

    rectMode(CORNER);
    noStroke();

    fill(getWallColor(x));
    rect(x, 0, wW, y);
    rect(x, y + h, wW, height - (y + h));

    stroke(0, 40);
    noFill();
    rect(x, 0, wW, y);
    rect(x, y + h, wW, height - (y + h));
}

function getWallColor(xPos) {
    let t = millis() * 0.0002 + xPos * 0.001;

    let r = 120 + 80 * sin(t);
    let g = 80 + 80 * sin(t + 1.3);
    let b = 150 + 60 * sin(t + 2.1);

    return color(
        constrain(r, 40, 255),
        constrain(g, 40, 255),
        constrain(b, 40, 255),
        220
    );
}

// -------------------- COLLISIONS & SCORE --------------------

function wallScoreCollision(index) {
    let w = walls[index];

    let center = w[0] + w[2] / 2;

    if (ballX > center && w[4] === 0) {
        w[4] = 1;
        scoreUp();
    }
}

function watchWallCollision(index) {

    let w = walls[index];

    let x = w[0], y = w[1], wW = w[2], h = w[3];

    let wallTopX = x;
    let wallTopY = 0;
    let wallTopW = wW;
    let wallTopH = y;

    let wallBotX = x;
    let wallBotY = y + h;
    let wallBotW = wW;
    let wallBotH = height - (y + h);

    let hitsTop =
        ballX + ballSize / 2 >= wallTopX &&
        ballX - ballSize / 2 <= wallTopX + wallTopW &&
        ballY - ballSize / 2 <= wallTopY + wallTopH;

    if (hitsTop) {
        health -= healthDecrease;
        ballX -= 8;
        ballSpeedHorizon = -abs(ballSpeedHorizon) * 0.6;
        damageFlash = 8;
        createSparks(ballX, ballY, 3);
        console.log("Hit TOP wall. Health:" + health);
    }

    let hitsBot =
        ballX + ballSize / 2 >= wallBotX &&
        ballX - ballSize / 2 <= wallBotX + wallBotW &&
        ballY + ballSize / 2 >= wallBotY;

    if (hitsBot) {
        health -= healthDecrease;
        ballX -= 8;
        ballSpeedHorizon = -abs(ballSpeedHorizon) * 0.6;
        damageFlash = 8;
        createSparks(ballX, ballY, 3);
        console.log("Hit BOTTOM wall. Health:" + health);
    }
}

// -------------------- SCORE --------------------

function scoreUp() {
    score++;
    scorePop = 12;
}

function printScore() {
    textAlign(LEFT, TOP);
    fill(255);
    textSize(16);
    text("Score: " + score, 8, 8);

    textAlign(RIGHT, TOP);
    text("HP", width - 90, 8);
}

// -------------------- HEALTH BAR --------------------

function drawHealthBar() {

    healthAnim = lerp(healthAnim, health, 0.12);

    let x = ballX - healthBarWidth / 2;
    let y = ballY - 36;

    noStroke();
    fill(40, 40, 40, 120);
    rect(x - 2, y - 2, healthBarWidth + 4, 10, 6);

    if (healthAnim > 60) fill(46, 204, 113, 220);
    else if (healthAnim > 30) fill(230, 126, 34, 220);
    else fill(231, 76, 60, 220);

    let w = healthBarWidth * constrain(healthAnim / maxHealth, 0, 1);
    rect(x, y, w, 6, 6);

    noFill();
    stroke(0, 60);
    rect(x - 0.5, y - 0.5, healthBarWidth + 1, 7, 6);
    noStroke();
}

// -------------------- DEBUG KEYS --------------------

function keyPressed() {
    if (key === 'r' || key === 'R') health -= 20;
    if (key === ' ') ballSpeedVert = -10;
}
