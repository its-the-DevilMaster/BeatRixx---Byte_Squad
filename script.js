(function () {
  'use strict';

  var canvas = document.getElementById('gameCanvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  if (!canvas || !ctx) return;

  var hud = document.getElementById('hud');
  var hudScore = document.getElementById('hud-score');
  var hudCombo = document.getElementById('hud-combo');
  var comboBox = document.getElementById('combo-box');
  var worldBadge = document.getElementById('world-badge');
  var worldProgressBar = document.getElementById('world-progress-bar');

  var worldBanner = document.getElementById('world-banner');
  var bannerSub = document.getElementById('banner-sub');
  var bannerTitle = document.getElementById('banner-title');

  var screenHome = document.getElementById('screen-home');
  var screenInstructions = document.getElementById('screen-instructions');
  var screenPause = document.getElementById('screen-pause');
  var screenGameOver = document.getElementById('screen-gameover');

  var homeBest = document.getElementById('home-best');
  var goScore = document.getElementById('go-score');
  var goBest = document.getElementById('go-best');
  var goCombo = document.getElementById('go-combo');
  var goWorld = document.getElementById('go-world');
  var goWorldTag = document.getElementById('go-world-tag');
  var newRecordBadge = document.getElementById('new-record-badge');

  var btnPlay = document.getElementById('btn-play');
  var btnInstructions = document.getElementById('btn-instructions');
  var btnBackHome = document.getElementById('btn-back-home');
  var btnPause = document.getElementById('btn-pause');
  var btnMute = document.getElementById('btn-mute');
  var btnResume = document.getElementById('btn-resume');
  var btnRestartPause = document.getElementById('btn-restart-pause');
  var btnHomePause = document.getElementById('btn-home-pause');
  var btnReplay = document.getElementById('btn-replay');
  var btnHomeGo = document.getElementById('btn-home-go');

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rgb(c, a) {
    var alpha = a === undefined ? 1 : a;
    if (!Array.isArray(c)) return 'rgba(255,255,255,' + alpha + ')';
    return alpha === 1 ? 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')' : 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')';
  }

  var WORLDS = [
    { id: 'village', name: 'CHRISTMAS VILLAGE', unlock: 0, skyTop: [5, 13, 34], skyMid: [17, 44, 84], skyLow: [44, 78, 118], fog: [185, 226, 255], aurora1: [255, 209, 102], aurora2: [46, 196, 182], tileTop: [246, 250, 255], tileTopAlt: [204, 228, 246], tileFront: [145, 30, 48], tileSide: [92, 18, 32], tileEdge: [255, 209, 102], particle: [255, 255, 255], melodyShift: 1.0 },
    { id: 'forest', name: 'FROZEN FOREST', unlock: 100, skyTop: [3, 18, 38], skyMid: [10, 56, 98], skyLow: [42, 120, 162], fog: [152, 236, 255], aurora1: [100, 245, 255], aurora2: [120, 175, 255], tileTop: [212, 248, 255], tileTopAlt: [125, 205, 238], tileFront: [24, 108, 152], tileSide: [14, 70, 104], tileEdge: [144, 245, 255], particle: [195, 248, 255], melodyShift: 1.06 },
    { id: 'candy', name: 'CANDY WONDERLAND', unlock: 250, skyTop: [68, 12, 74], skyMid: [176, 44, 122], skyLow: [255, 146, 194], fog: [255, 218, 238], aurora1: [255, 235, 145], aurora2: [255, 105, 195], tileTop: [255, 245, 250], tileTopAlt: [255, 168, 206], tileFront: [232, 42, 98], tileSide: [168, 20, 68], tileEdge: [255, 238, 130], particle: [255, 224, 244], melodyShift: 1.12 },
    { id: 'factory', name: 'NORTH POLE FACTORY', unlock: 450, skyTop: [30, 14, 16], skyMid: [88, 32, 28], skyLow: [150, 74, 38], fog: [255, 204, 138], aurora1: [255, 182, 66], aurora2: [64, 218, 152], tileTop: [118, 128, 144], tileTopAlt: [76, 86, 102], tileFront: [168, 38, 42], tileSide: [32, 96, 66], tileEdge: [255, 212, 78], particle: [255, 216, 132], melodyShift: 0.94 },
    { id: 'sky', name: 'FROZEN SKY KINGDOM', unlock: 700, skyTop: [12, 6, 48], skyMid: [62, 26, 134], skyLow: [124, 72, 210], fog: [214, 192, 255], aurora1: [110, 255, 235], aurora2: [228, 124, 255], tileTop: [232, 244, 255], tileTopAlt: [178, 202, 255], tileFront: [86, 56, 182], tileSide: [48, 28, 118], tileEdge: [155, 255, 248], particle: [234, 226, 255], melodyShift: 1.2 }
  ];

  function clonePalette(w) {
    var out = {};
    var keys = Object.keys(w);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      out[k] = Array.isArray(w[k]) ? w[k].slice() : w[k];
    }
    return out;
  }

  function AudioEngine() {
    this.ctx = null; this.muted = false; this.master = null; this.step = 0;
  }
  AudioEngine.prototype.init = function () {
    try {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.35;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
    } catch (e) {}
  };
  AudioEngine.prototype.toggleMute = function () {
    this.muted = !this.muted;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.02);
    return this.muted;
  };
  AudioEngine.prototype.playBeat = function (shift) {
    if (!this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    var notes = [659.25, 783.99, 523.25, 587.33, 698.46, 659.25, 587.33, 783.99];
    var f = notes[this.step++ % notes.length] * (shift || 1);
    var o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, now);
    g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    o.connect(g); g.connect(this.master); o.start(now); o.stop(now + 0.24);
  };
  AudioEngine.prototype.playGameOver = function () {
    if (!this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    var o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(65, now + 0.45);
    g.gain.setValueAtTime(0.2, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    o.connect(g); g.connect(this.master); o.start(now); o.stop(now + 0.52);
  };

  var audio = new AudioEngine();
  var BEST_KEY = 'beatrixx_best_v6';
  var TILE_SPACING = 285, TILE_HEIGHT = 22, TRACK_HALF_W = 310, BALL_RADIUS = 22, JUMP_HEIGHT = 128;

  var width = 0, height = 0, dpr = 1;
  var gameState = 'home';
  var bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  if (homeBest) homeBest.textContent = bestScore;

  var score = 0, combo = 1, maxCombo = 1, forwardSpeed = 325, lastRowIndex = 0;
  var currentWorldIdx = 0, targetWorldIdx = 0;
  var activePalette = clonePalette(WORLDS[0]);
  var bannerTimer = null;

  var cameraX = 0, cameraY = 178, cameraZ = -230, shakeTime = 0, shakeAmt = 0;
  var ball = { x: 0, y: 0, z: 0, targetX: 0, vy: 0, fallOut: false, squash: 0, ringAngle: 0 };

  var rows = [], props = [], portals = [], snow = [], stars = [], particles = [], trail = [];
  var keys = { left: false, right: false };
  var isDragging = false, lastPointerX = 0, elapsed = 0, lastTime = 0;

  function getDifficulty() {
    return clamp(score / 520, 0, 1);
  }

  function getTargetSpeed() {
    var d = getDifficulty();
    return lerp(325, 730, Math.pow(d, 0.85));
  }

  function getTileSizeForIndex(index) {
    var d = clamp(index / 130, 0, 1);
    return lerp(144, 102, d);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth || 800;
    height = window.innerHeight || 600;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function initAmbient() {
    stars = [];
    for (var i = 0; i < 110; i++) {
      stars.push({ x: Math.random(), y: Math.random() * 0.52, r: 0.7 + Math.random() * 2, p: Math.random() * Math.PI * 2, s: 1 + Math.random() * 2.4 });
    }
    snow = [];
    for (var j = 0; j < 135; j++) {
      snow.push({ x: Math.random() * width, y: Math.random() * height, r: 1.2 + Math.random() * 3, vy: 36 + Math.random() * 72, vx: -18 + Math.random() * 36, a: 0.35 + Math.random() * 0.65 });
    }
  }

  function resetWorld() {
    score = 0; combo = 1; maxCombo = 1; forwardSpeed = 325; lastRowIndex = 0;
    currentWorldIdx = 0; targetWorldIdx = 0;
    activePalette = clonePalette(WORLDS[0]);
    ball.x = 0; ball.y = 0; ball.z = 0; ball.targetX = 0; ball.vy = 0; ball.fallOut = false; ball.squash = 0;
    cameraX = 0; cameraZ = -230; shakeTime = 0;
    rows = []; props = []; portals = []; particles = []; trail = [];
    for (var i = 0; i < 22; i++) spawnRow(i);
    for (var z = 120; z < 4800; z += 220) spawnPropPair(z, 0);
    updateHUD();
  }

  function spawnRow(index) {
    var prevRow = rows[rows.length - 1];
    var prevMainX = prevRow ? prevRow.mainX : 0;
    var mainX = 0;
    var rowTiles = [];
    var tileSize = getTileSizeForIndex(index);

    if (index <= 2) {
      mainX = 0;
    } else {
      var d = clamp(index / 110, 0, 1);
      var shiftRange = lerp(88, 210, d);
      var dir = (prevMainX > 140) ? -1 : (prevMainX < -140 ? 1 : (Math.random() < 0.5 ? -1 : 1));
      var shift = dir * (48 + Math.random() * (shiftRange - 48));
      mainX = clamp(prevMainX + shift, -TRACK_HALF_W + 65, TRACK_HALF_W - 65);
    }

    rowTiles.push({ x: mainX, z: index * TILE_SPACING, size: tileSize, hit: index === 0, glow: index === 0 ? 1 : 0, hitFlash: 0, isBranch: false });

    // Distinct off-path branching tiles after the first 10 rows
    var branchInterval = index < 45 ? 5 : (index < 90 ? 4 : 3);
    if (index > 10 && index % branchInterval === 0) {
      var side = mainX > 0 ? -1 : 1;
      var bx = mainX + side * (tileSize + 92 + Math.random() * 45);
      if (Math.abs(bx) <= TRACK_HALF_W - 45) {
        rowTiles.push({ x: bx, z: index * TILE_SPACING, size: tileSize, hit: false, glow: 0, hitFlash: 0, isBranch: true });
      }
    }

    rows.push({ index: index, z: index * TILE_SPACING, mainX: mainX, tiles: rowTiles });
  }

  function spawnPropPair(z, wIdx) {
    var sides = [-1, 1];
    var candyColors = ['#ff4d8d', '#ff2e5b', '#ff9f1c', '#9b5de5', '#00bbf9'];
    for (var i = 0; i < sides.length; i++) {
      var side = sides[i];
      var dist = 340 + Math.random() * 380;
      props.push({
        x: side * dist,
        z: z + (Math.random() * 80 - 40),
        side: side,
        kind: Math.floor(Math.random() * 4),
        candyColor: candyColors[Math.floor(Math.random() * candyColors.length)],
        scale: 0.85 + Math.random() * 0.65,
        seed: Math.random() * 100,
        worldIdx: wIdx
      });
    }
  }

  function triggerWorldTransition(nextIdx) {
    if (nextIdx <= targetWorldIdx || nextIdx >= WORLDS.length) return;
    targetWorldIdx = nextIdx;
    currentWorldIdx = nextIdx;
    activePalette = clonePalette(WORLDS[nextIdx]);

    for (var i = 0; i < props.length; i++) {
      if (props[i].z > ball.z + 180) props[i].worldIdx = nextIdx;
    }
    for (var z = ball.z + 300; z < ball.z + 4200; z += 260) spawnPropPair(z, nextIdx);

    portals.push({ z: ball.z + TILE_SPACING * 2.5, worldIdx: nextIdx });
    if (worldBanner && bannerSub && bannerTitle) {
      bannerSub.textContent = 'WORLD ' + (nextIdx + 1);
      bannerTitle.textContent = WORLDS[nextIdx].name;
      worldBanner.classList.remove('hidden');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(function () { worldBanner.classList.add('hidden'); }, 2200);
    }
  }

  function project(x, y, z) {
    var relZ = z - cameraZ;
    if (relZ <= 12) return null;
    var scale = (Math.min(width, height) * 0.92) / relZ;
    return { x: width * 0.5 + (x - cameraX) * scale, y: height * 0.34 - (y - cameraY) * scale, scale: scale, relZ: relZ };
  }

  function showScreen(name) {
    gameState = name;
    if (screenHome) screenHome.classList.toggle('hidden', name !== 'home');
    if (screenInstructions) screenInstructions.classList.toggle('hidden', name !== 'instructions');
    if (screenPause) screenPause.classList.toggle('hidden', name !== 'paused');
    if (screenGameOver) screenGameOver.classList.toggle('hidden', name !== 'gameover');
    if (hud) hud.classList.toggle('hidden', !(name === 'playing' || name === 'paused'));
  }

  function updateHUD() {
    if (hudScore) hudScore.textContent = score;
    if (hudCombo) hudCombo.textContent = 'x' + combo;
    var w = WORLDS[targetWorldIdx];
    if (worldBadge) worldBadge.textContent = 'WORLD ' + (targetWorldIdx + 1) + ' · ' + w.name;
    var next = WORLDS[targetWorldIdx + 1];
    if (worldProgressBar) {
      worldProgressBar.style.width = next
        ? clamp(((score - w.unlock) / (next.unlock - w.unlock)) * 100, 0, 100) + '%'
        : '100%';
    }
  }

  function spawnBurst(x, y, z, colorArr, count) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 90 + Math.random() * 230;
      particles.push({
        x: x, y: y + 12, z: z,
        vx: Math.cos(ang) * spd, vy: 120 + Math.random() * 240, vz: Math.sin(ang) * spd * 0.5,
        life: 0.65 + Math.random() * 0.35, maxLife: 1.0,
        size: 3.5 + Math.random() * 5, color: i % 3 === 0 ? [255, 224, 120] : colorArr
      });
    }
  }

  function startGame() {
    audio.init();
    resetWorld();
    showScreen('playing');
    audio.playBeat(WORLDS[0].melodyShift);
  }

  function triggerGameOver() {
    audio.playGameOver();
    shakeTime = 0.35; shakeAmt = 14;
    var isNew = score > bestScore;
    if (isNew) { bestScore = score; localStorage.setItem(BEST_KEY, String(bestScore)); }
    if (homeBest) homeBest.textContent = bestScore;
    if (goScore) goScore.textContent = score;
    if (goBest) goBest.textContent = bestScore;
    if (goCombo) goCombo.textContent = 'x' + maxCombo;
    if (goWorld) goWorld.textContent = (targetWorldIdx + 1) + ' / 5';
    if (goWorldTag) goWorldTag.textContent = WORLDS[targetWorldIdx].name;
    if (newRecordBadge) newRecordBadge.classList.toggle('hidden', !isNew);
    showScreen('gameover');
  }

  function bindClick(el, fn) { if (el) el.addEventListener('click', fn); }
  bindClick(btnPlay, startGame);
  bindClick(btnReplay, startGame);
  bindClick(btnRestartPause, startGame);
  bindClick(btnInstructions, function () { showScreen('instructions'); });
  bindClick(btnBackHome, function () { showScreen('home'); });
  bindClick(btnHomePause, function () { resetWorld(); showScreen('home'); });
  bindClick(btnHomeGo, function () { resetWorld(); showScreen('home'); });
  bindClick(btnPause, function () { showScreen(gameState === 'playing' ? 'paused' : 'playing'); });
  bindClick(btnResume, function () { audio.init(); showScreen('playing'); });
  bindClick(btnMute, function () { audio.init(); if (btnMute) btnMute.textContent = audio.toggleMute() ? '🔇' : '🔊'; });

  window.addEventListener('keydown', function (e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if ((e.code === 'Escape' || e.code === 'KeyP') && (gameState === 'playing' || gameState === 'paused')) {
      showScreen(gameState === 'playing' ? 'paused' : 'playing');
    }
    if ((e.code === 'Space' || e.code === 'Enter') && gameState === 'gameover') startGame();
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  });

  canvas.addEventListener('mousedown', function (e) { if (gameState === 'playing') { audio.init(); isDragging = true; lastPointerX = e.clientX; } });
  window.addEventListener('mousemove', function (e) {
    if (!isDragging || gameState !== 'playing') return;
    ball.targetX = clamp(ball.targetX + (e.clientX - lastPointerX) * 1.15, -TRACK_HALF_W, TRACK_HALF_W);
    lastPointerX = e.clientX;
  });
  window.addEventListener('mouseup', function () { isDragging = false; });

  canvas.addEventListener('touchstart', function (e) { if (gameState === 'playing' && e.touches.length) { audio.init(); isDragging = true; lastPointerX = e.touches[0].clientX; } }, { passive: true });
  canvas.addEventListener('touchmove', function (e) {
    if (!isDragging || gameState !== 'playing' || !e.touches.length) return;
    ball.targetX = clamp(ball.targetX + (e.touches[0].clientX - lastPointerX) * 1.3, -TRACK_HALF_W, TRACK_HALF_W);
    lastPointerX = e.touches[0].clientX;
  }, { passive: true });
  canvas.addEventListener('touchend', function () { isDragging = false; });

  function update(dt) {
    elapsed += dt;
    ball.ringAngle += dt * 3.8;

    for (var i = 0; i < snow.length; i++) {
      var s = snow[i];
      s.y += s.vy * dt;
      s.x += (s.vx + Math.sin(elapsed * 1.2 + s.r) * 16) * dt;
      if (s.y > height + 10) { s.y = -10; s.x = Math.random() * width; }
    }
    for (var pIdx = particles.length - 1; pIdx >= 0; pIdx--) {
      var pt = particles[pIdx];
      pt.life -= dt;
      if (pt.life <= 0) { particles.splice(pIdx, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt; pt.vy -= 420 * dt;
    }
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    ball.squash *= Math.pow(0.01, dt);

    if (gameState === 'home' || gameState === 'instructions') {
      ball.z += 180 * dt;
      var idx = ball.z / TILE_SPACING;
      ball.y = Math.sin((idx - Math.floor(idx)) * Math.PI) * (JUMP_HEIGHT * 0.72);
      ball.x = Math.sin(elapsed * 0.9) * 85;
      cameraX += (ball.x * 0.4 - cameraX) * Math.min(1, dt * 4);
      cameraZ = ball.z - 230;
      recycleWorld();
      return;
    }
    if (gameState !== 'playing') return;

    var desiredSpeed = getTargetSpeed();
    forwardSpeed += (desiredSpeed - forwardSpeed) * Math.min(1, dt * 1.8);

    if (keys.left) ball.targetX -= 580 * dt;
    if (keys.right) ball.targetX += 580 * dt;
    ball.targetX = clamp(ball.targetX, -TRACK_HALF_W, TRACK_HALF_W);
    ball.x += (ball.targetX - ball.x) * Math.min(1, dt * 16);

    if (ball.fallOut) {
      ball.vy -= 960 * dt; ball.y += ball.vy * dt; ball.z += forwardSpeed * 0.35 * dt;
      if (ball.y < -280) triggerGameOver();
      return;
    }

    ball.z += forwardSpeed * dt;
    var rowIdx = Math.floor(ball.z / TILE_SPACING);
    var frac = (ball.z - rowIdx * TILE_SPACING) / TILE_SPACING;
    ball.y = Math.sin(frac * Math.PI) * JUMP_HEIGHT;

    trail.push({ x: ball.x, y: ball.y + BALL_RADIUS, z: ball.z, life: 0.24 });
    for (var tIdx = trail.length - 1; tIdx >= 0; tIdx--) {
      trail[tIdx].life -= dt;
      if (trail[tIdx].life <= 0) trail.splice(tIdx, 1);
    }
    for (var rIdx = 0; rIdx < rows.length; rIdx++) {
      for (var kIdx = 0; kIdx < rows[rIdx].tiles.length; kIdx++) {
        var tile = rows[rIdx].tiles[kIdx];
        if (tile.glow > 0) tile.glow = Math.max(0, tile.glow - dt * 1.4);
        if (tile.hitFlash > 0) tile.hitFlash = Math.max(0, tile.hitFlash - dt * 2.2);
      }
    }

    if (rowIdx > lastRowIndex) {
      lastRowIndex = rowIdx;
      var row = null;
      for (var findI = 0; findI < rows.length; findI++) {
        if (rows[findI].index === rowIdx) { row = rows[findI]; break; }
      }
      var leniency = lerp(18, 6, getDifficulty());
      var landed = null;
      if (row) {
        for (var cI = 0; cI < row.tiles.length; cI++) {
          var cand = row.tiles[cI];
          if (Math.abs(ball.x - cand.x) <= cand.size * 0.5 + BALL_RADIUS * 0.6 + leniency) { landed = cand; break; }
        }
      }
      if (landed) {
        landed.hit = true;
        landed.glow = 1.35;
        landed.hitFlash = 1.0;
        ball.squash = 0.42;
        score += Math.max(5, Math.min(20, 6 + combo));
        combo = Math.min(20, combo + 1);
        if (combo > maxCombo) maxCombo = combo;

        for (var w = WORLDS.length - 1; w > targetWorldIdx; w--) {
          if (score >= WORLDS[w].unlock) { triggerWorldTransition(w); break; }
        }
        audio.playBeat(WORLDS[targetWorldIdx].melodyShift);
        spawnBurst(ball.x, 0, landed.z, activePalette.tileEdge, 22);
        updateHUD();
      } else {
        ball.fallOut = true; ball.vy = -80; combo = 1; updateHUD();
      }
    }

    cameraX += (ball.x * 0.42 - cameraX) * Math.min(1, dt * 6);
    cameraZ = ball.z - 230;
    recycleWorld();
  }

  function recycleWorld() {
    while (rows.length && rows[0].z < ball.z - 460) rows.shift();
    var maxIdx = rows.length ? rows[rows.length - 1].index : 0;
    for (var i = maxIdx + 1; i <= Math.floor((ball.z + 4400) / TILE_SPACING); i++) spawnRow(i);
    while (props.length && props[0].z < ball.z - 380) props.shift();
    var lastZ = props.length ? props[props.length - 1].z : ball.z;
    if (lastZ < ball.z + 4600) spawnPropPair(lastZ + 220, targetWorldIdx);
    for (var p = portals.length - 1; p >= 0; p--) if (portals[p].z < ball.z - 260) portals.splice(p, 1);
  }

  function drawPineTree(x, y, s, color, withLights) {
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(x - 10 * s, y - 22 * s, 20 * s, 24 * s);
    for (var i = 0; i < 4; i++) {
      var ly = y - (18 + i * 38) * s;
      var lw = (92 - i * 18) * s;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.moveTo(x, ly - 80 * s); ctx.lineTo(x - lw, ly); ctx.lineTo(x + lw, ly); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(248,252,255,0.85)';
      ctx.lineWidth = Math.max(1.2, 3.2 * s);
      ctx.beginPath(); ctx.moveTo(x - lw * 0.86, ly - 2 * s); ctx.lineTo(x, ly - 80 * s); ctx.lineTo(x + lw * 0.86, ly - 2 * s); ctx.stroke();
    }
    if (withLights) {
      var bulbs = ['#ff4d6d', '#ffd166', '#90e0ef', '#52b788'];
      for (var b = 0; b < 7; b++) {
        var pulse = 0.65 + 0.35 * Math.sin(elapsed * 4 + b);
        ctx.fillStyle = bulbs[b % bulbs.length];
        ctx.globalAlpha = pulse;
        ctx.beginPath(); ctx.arc(x + Math.sin(b * 2.1) * 38 * s, y - (36 + b * 24) * s, Math.max(2, 5 * s), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#ffe680';
    ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12 * s;
    ctx.beginPath(); ctx.arc(x, y - 210 * s, Math.max(2.5, 8.5 * s), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawVillageCottage(x, y, s, isCandy) {
    var cw = 112 * s, ch = 82 * s;
    ctx.fillStyle = isCandy ? '#ffd6e7' : '#5e3c2e';
    ctx.fillRect(x - cw * 0.5, y - ch, cw, ch);
    ctx.fillStyle = isCandy ? '#ff2e63' : '#f4f9ff';
    ctx.beginPath(); ctx.moveTo(x - cw * 0.68, y - ch); ctx.lineTo(x, y - ch - 54 * s); ctx.lineTo(x + cw * 0.68, y - ch); ctx.closePath(); ctx.fill();
    if (isCandy) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, 5 * s);
      ctx.beginPath(); ctx.moveTo(x - cw * 0.65, y - ch); ctx.lineTo(x, y - ch - 54 * s); ctx.lineTo(x + cw * 0.65, y - ch); ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12 * s;
    ctx.fillRect(x - cw * 0.34, y - ch * 0.65, 22 * s, 22 * s);
    ctx.fillRect(x + cw * 0.12, y - ch * 0.65, 22 * s, 22 * s);
    ctx.shadowBlur = 0;
    ctx.fillStyle = isCandy ? '#9b5de5' : '#3a2216';
    ctx.fillRect(x - 11 * s, y - 36 * s, 22 * s, 36 * s);
    ctx.strokeStyle = '#dfe8f0'; ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath(); ctx.moveTo(x + cw * 0.78, y); ctx.lineTo(x + cw * 0.78, y - 88 * s); ctx.stroke();
    ctx.fillStyle = '#fff3b0'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 14 * s;
    ctx.beginPath(); ctx.arc(x + cw * 0.78, y - 92 * s, Math.max(2.5, 7 * s), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }

  function drawCandyCane(x, y, s, color) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(3, 13 * s);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 128 * s); ctx.arc(x + 25 * s, y - 128 * s, 25 * s, Math.PI, 0, false); ctx.stroke();
    ctx.strokeStyle = color;
    ctx.setLineDash([12 * s, 12 * s]);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 128 * s); ctx.arc(x + 25 * s, y - 128 * s, 25 * s, Math.PI, 0, false); ctx.stroke();
    ctx.restore();
  }

  function drawLollipop(x, y, s, color) {
    ctx.fillStyle = '#fff7fb';
    ctx.fillRect(x - 5 * s, y - 125 * s, 10 * s, 125 * s);
    ctx.fillStyle = color;
    ctx.shadowColor = color; ctx.shadowBlur = 14 * s;
    ctx.beginPath(); ctx.arc(x, y - 142 * s, Math.max(4, 42 * s), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, 6 * s);
    ctx.beginPath(); ctx.arc(x, y - 142 * s, Math.max(2, 24 * s), 0, Math.PI * 1.45); ctx.stroke();
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakeAmt, (Math.random() - 0.5) * shakeAmt);

    var p = activePalette;
    var g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, rgb(p.skyTop)); g.addColorStop(0.34, rgb(p.skyMid)); g.addColorStop(0.62, rgb(p.skyLow)); g.addColorStop(1, rgb(p.skyTop));
    ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.globalAlpha = 0.34;
    var ag = ctx.createLinearGradient(0, height * 0.06, width, height * 0.34);
    ag.addColorStop(0, rgb(p.aurora1, 0)); ag.addColorStop(0.4, rgb(p.aurora1, 0.85)); ag.addColorStop(0.78, rgb(p.aurora2, 0.72)); ag.addColorStop(1, rgb(p.aurora2, 0));
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.moveTo(0, height * 0.24);
    for (var ax = 0; ax <= width; ax += 50) ctx.lineTo(ax, height * 0.15 + Math.sin(ax * 0.0045 + elapsed * 0.7) * 32);
    ctx.lineTo(width, height * 0.36); ctx.lineTo(0, height * 0.36); ctx.closePath(); ctx.fill();
    ctx.restore();

    var mx = width * 0.8, my = height * 0.15;
    var mg = ctx.createRadialGradient(mx, my, 6, mx, my, 85);
    mg.addColorStop(0, rgb(p.tileEdge, 0.95)); mg.addColorStop(0.4, rgb(p.aurora1, 0.35)); mg.addColorStop(1, rgb(p.aurora1, 0));
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 85, 0, Math.PI * 2); ctx.fill();

    for (var stI = 0; stI < stars.length; stI++) {
      var st = stars[stI];
      ctx.fillStyle = 'rgba(255,250,235,' + (0.4 + 0.6 * Math.sin(elapsed * st.s + st.p)) + ')';
      ctx.beginPath(); ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = rgb(p.skyTop, 0.58);
    ctx.beginPath(); ctx.moveTo(0, height * 0.37);
    for (var hx = 0; hx <= width; hx += 60) ctx.lineTo(hx, height * 0.33 - Math.abs(Math.sin(hx * 0.0055 + targetWorldIdx * 1.4)) * 74);
    ctx.lineTo(width, height * 0.45); ctx.lineTo(0, height * 0.45); ctx.closePath(); ctx.fill();

    var sortedProps = props.slice().sort(function (a, b) { return b.z - a.z; });
    for (var prI = 0; prI < sortedProps.length; prI++) {
      var prop = sortedProps[prI];
      var base = project(prop.x, -45, prop.z);
      if (!base || base.relZ > 4600) continue;
      var s = base.scale * prop.scale;
      ctx.save();
      ctx.globalAlpha = clamp(1 - base.relZ / 4600, 0.16, 1);
      if (prop.worldIdx === 0) {
        if (prop.kind === 0 || prop.kind === 2) drawVillageCottage(base.x, base.y, s, false);
        else drawPineTree(base.x, base.y, s, '#176b4c', true);
      } else if (prop.worldIdx === 1) {
        if (prop.kind === 0 || prop.kind === 3) drawPineTree(base.x, base.y, s * 1.15, '#24759c', false);
        else {
          ctx.fillStyle = 'rgba(150,238,255,0.88)';
          ctx.beginPath(); ctx.moveTo(base.x - 32 * s, base.y); ctx.lineTo(base.x, base.y - 185 * s); ctx.lineTo(base.x + 32 * s, base.y); ctx.closePath(); ctx.fill();
        }
      } else if (prop.worldIdx === 2) {
        if (prop.kind === 0) drawVillageCottage(base.x, base.y, s * 0.95, true);
        else if (prop.kind === 1) drawCandyCane(base.x, base.y, s, prop.candyColor);
        else drawLollipop(base.x, base.y, s, prop.candyColor);
      } else if (prop.worldIdx === 3) {
        ctx.fillStyle = '#6c2428'; ctx.fillRect(base.x - 48 * s, base.y - 155 * s, 96 * s, 155 * s);
        ctx.fillStyle = '#ffd166'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10 * s;
        ctx.fillRect(base.x - 24 * s, base.y - 115 * s, 18 * s, 20 * s); ctx.fillRect(base.x + 8 * s, base.y - 115 * s, 18 * s, 20 * s);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#39404a'; ctx.fillRect(base.x + 12 * s, base.y - 195 * s, 22 * s, 40 * s);
      } else {
        var fy = base.y - Math.sin(elapsed * 1.9 + prop.seed) * 16 * s - 36 * s;
        ctx.fillStyle = '#7353c9'; ctx.beginPath(); ctx.moveTo(base.x - 44 * s, fy); ctx.lineTo(base.x + 44 * s, fy); ctx.lineTo(base.x, fy + 64 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e6f2ff'; ctx.beginPath(); ctx.moveTo(base.x - 32 * s, fy); ctx.lineTo(base.x, fy - 170 * s); ctx.lineTo(base.x + 32 * s, fy); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    for (var poI = 0; poI < portals.length; poI++) {
      var portal = portals[poI];
      var po = project(0, 0, portal.z);
      if (!po) continue;
      ctx.save();
      var ec = rgb(WORLDS[portal.worldIdx].tileEdge);
      ctx.strokeStyle = ec; ctx.shadowColor = ec; ctx.shadowBlur = 28;
      ctx.lineWidth = Math.max(3, 14 * po.scale);
      ctx.beginPath(); ctx.arc(po.x, po.y - 95 * po.scale, 260 * po.scale, Math.PI, 0, false); ctx.stroke();
      ctx.restore();
    }

    var sortedRows = rows.slice().sort(function (a, b) { return b.z - a.z; });
    for (var rI = 0; rI < sortedRows.length; rI++) {
      var tiles = sortedRows[rI].tiles;
      for (var tI = 0; tI < tiles.length; tI++) {
        var tile = tiles[tI];
        var h = tile.size * 0.5;
        var fl = project(tile.x - h, 0, tile.z - h), fr = project(tile.x + h, 0, tile.z - h);
        var bl = project(tile.x - h, 0, tile.z + h), br = project(tile.x + h, 0, tile.z + h);
        var dfl = project(tile.x - h, -TILE_HEIGHT, tile.z - h), dfr = project(tile.x + h, -TILE_HEIGHT, tile.z - h);
        if (!fl || !fr || !bl || !br || !dfl || !dfr) continue;

        var edgeCol = rgb(p.tileEdge);
        ctx.save();
        if (tile.glow > 0.05) {
          ctx.shadowColor = tile.hitFlash > 0.2 ? '#fff4b8' : edgeCol;
          ctx.shadowBlur = 32 * tile.glow;
        }

        ctx.fillStyle = rgb(p.tileFront);
        ctx.beginPath(); ctx.moveTo(fl.x, fl.y); ctx.lineTo(fr.x, fr.y); ctx.lineTo(dfr.x, dfr.y); ctx.lineTo(dfl.x, dfl.y); ctx.closePath(); ctx.fill();

        ctx.fillStyle = tile.hitFlash > 0.15 ? 'rgba(255,244,175,0.98)' : rgb(p.tileTop);
        ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.lineTo(br.x, br.y); ctx.lineTo(fr.x, fr.y); ctx.lineTo(fl.x, fl.y); ctx.closePath(); ctx.fill();

        ctx.strokeStyle = tile.hit ? '#ffd166' : edgeCol;
        ctx.lineWidth = Math.max(1.8, (tile.glow > 0.2 ? 5.2 : 3.2) * fl.scale);
        ctx.stroke();

        if (tile.hitFlash > 0.05) {
          var cx = (fl.x + br.x) * 0.5, cy = (fl.y + bl.y) * 0.5;
          var pillar = ctx.createLinearGradient(cx, cy, cx, cy - 150 * fl.scale);
          pillar.addColorStop(0, 'rgba(255,235,140,' + (tile.hitFlash * 0.65) + ')');
          pillar.addColorStop(1, 'rgba(255,235,140,0)');
          ctx.fillStyle = pillar;
          ctx.fillRect(cx - tile.size * 0.35 * fl.scale, cy - 150 * fl.scale, tile.size * 0.7 * fl.scale, 150 * fl.scale);
        }
        ctx.restore();
      }
    }

    for (var trI = 0; trI < trail.length; trI++) {
      var tr = trail[trI];
      var tp = project(tr.x, tr.y, tr.z);
      if (!tp) continue;
      ctx.fillStyle = 'rgba(255,209,102,' + ((tr.life / 0.24) * 0.5) + ')';
      ctx.beginPath(); ctx.arc(tp.x, tp.y, Math.max(2, BALL_RADIUS * 0.65 * (tr.life / 0.24) * tp.scale), 0, Math.PI * 2); ctx.fill();
    }

    var bp = project(ball.x, ball.y + BALL_RADIUS, ball.z);
    if (bp) {
      var r = Math.max(6, BALL_RADIUS * bp.scale);
      ctx.save(); ctx.translate(bp.x, bp.y); ctx.scale(1 + ball.squash * 0.4, 1 - ball.squash * 0.3);
      ctx.shadowColor = '#ff3b5c'; ctx.shadowBlur = 22;
      ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.4, r * 0.4, Math.sin(ball.ringAngle) * 0.35, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    for (var ptI = 0; ptI < particles.length; ptI++) {
      var pt = particles[ptI];
      var pp = project(pt.x, pt.y, pt.z);
      if (!pp) continue;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = rgb(pt.color);
      ctx.beginPath(); ctx.arc(pp.x, pp.y, Math.max(1.5, pt.size * pp.scale), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = rgb(p.particle);
    for (var sI = 0; sI < snow.length; sI++) {
      var sFlake = snow[sI];
      ctx.globalAlpha = sFlake.a;
      ctx.beginPath(); ctx.arc(sFlake.x, sFlake.y, sFlake.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    var dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  initAmbient();
  resetWorld();
  showScreen('home');
  requestAnimationFrame(loop);
})();