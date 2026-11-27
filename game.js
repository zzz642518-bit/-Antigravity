/* ==========================================================================
   Starlight Pixel Legend - Core Platformer Engine
   Native HTML5 Canvas + Fixed-Timestep Physics + Offline Persistence
   ========================================================================== */
(function (global) {
  "use strict";

  var TILE = 16;
  var VIEW_W = 480;
  var VIEW_H = 270;
  var FIXED_DT = 1 / 60;

  var STORAGE_BEST = "starlight_pixel_best_v1";
  var STORAGE_CLEARED = "starlight_pixel_cleared_v1";

  var doc = global.document;
  var canvas = doc.getElementById("game-canvas");
  var ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  // UI Elements
  var shellEl = doc.getElementById("game-shell");
  var hudBar = doc.getElementById("hud-bar");
  var hudScore = doc.getElementById("hud-score");
  var hudCoins = doc.getElementById("hud-coins");
  var hudHearts = doc.getElementById("hud-hearts");
  var hudLives = doc.getElementById("hud-lives");
  var hudLevel = doc.getElementById("hud-level");
  var hudBuffPill = doc.getElementById("hud-buff-pill");
  var hudBuffText = doc.getElementById("hud-buff-text");

  var screens = {
    menu: doc.getElementById("screen-menu"),
    levels: doc.getElementById("screen-levels"),
    guide: doc.getElementById("screen-guide"),
    pause: doc.getElementById("screen-pause"),
    clear: doc.getElementById("screen-clear"),
    gameover: doc.getElementById("screen-gameover"),
    victory: doc.getElementById("screen-victory")
  };

  var touchControlsEl = doc.getElementById("touch-controls");

  // Persistence helpers
  function loadBestScore() {
    try {
      return parseInt(global.localStorage.getItem(STORAGE_BEST) || "0", 10) || 0;
    } catch (e) {
      return 0;
    }
  }

  function saveBestScore(score) {
    try {
      var prev = loadBestScore();
      if (score > prev) global.localStorage.setItem(STORAGE_BEST, String(score));
    } catch (e) {}
  }

  function loadClearedSet() {
    try {
      var raw = global.localStorage.getItem(STORAGE_CLEARED);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function markLevelCleared(idx) {
    var arr = loadClearedSet();
    if (arr.indexOf(idx) === -1) {
      arr.push(idx);
      try {
        global.localStorage.setItem(STORAGE_CLEARED, JSON.stringify(arr));
      } catch (e) {}
    }
  }

  // =========================================================================
  // Game State
  // =========================================================================
  var gameState = "MENU"; // MENU, PLAYING, PAUSED, DYING, CLEARING, CLEAR, GAMEOVER, VICTORY
  var activeScreen = "menu";
  var currentLevelIdx = 0;
  var level = null;
  var inSecretRoom = false;
  var activeReturnPipe = null;
  var savedWorldState = null;

  var score = 0;
  var coins = 0;
  var lives = 3;
  var levelEntrySnapshot = { score: 0, coins: 0, lives: 3 };
  var bestScore = loadBestScore();
  var worldTime = 0;
  var stateTimer = 0;
  var shakeTimer = 0;
  var pipeCooldown = 0;

  var checkpointPos = { x: 48, y: 200 };
  var activatedCheckpoints = {};

  var player = {
    x: 48,
    y: 200,
    w: 12,
    h: 16,
    vx: 0,
    vy: 0,
    dir: 1,
    onGround: false,
    coyoteTimer: 0,
    jumpBuffer: 0,
    canCutJump: true,
    hp: 3,
    maxHp: 3,
    invulnTimer: 0,
    starTimer: 0,
    stompCombo: 0,
    animTime: 0,
    standingPlatform: null,
    nearWarpPipe: null
  };

  var cam = { x: 0, y: 0 };
  var platforms = [];
  var enemies = [];
  var boss = null;
  var pickups = [];
  var particles = [];
  var blockBumps = [];
  var floatingTexts = [];
  var toastMsg = { key: "", timer: 0 };

  // Input state
  var keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpPressed: false
  };
  var jumpPrev = false;
  var downPrev = false;

  // =========================================================================
  // Screen & UI Helpers
  // =========================================================================
  function showScreen(name) {
    activeScreen = name;
    Object.keys(screens).forEach(function (k) {
      screens[k].classList.toggle("hidden", k !== name);
    });
  }

  function updateAudioButtons() {
    var bgmOn = global.AudioEngine.isBgmEnabled();
    var sfxOn = global.AudioEngine.isSfxEnabled();
    var bgmTxt = global.I18N.t(bgmOn ? "btnMusicOn" : "btnMusicOff");
    var sfxTxt = global.I18N.t(sfxOn ? "btnSfxOn" : "btnSfxOff");

    ["btn-hud-bgm", "btn-menu-bgm", "btn-pause-bgm"].forEach(function (id) {
      var el = doc.getElementById(id);
      if (el) el.textContent = bgmTxt;
    });
    ["btn-hud-sfx", "btn-menu-sfx", "btn-pause-sfx"].forEach(function (id) {
      var el = doc.getElementById(id);
      if (el) el.textContent = sfxTxt;
    });

    var fullEl = !!(doc.fullscreenElement || doc.webkitFullscreenElement);
    var fullTxt = global.I18N.t(fullEl ? "btnExitFullscreen" : "btnFullscreen");
    ["btn-hud-full", "btn-menu-full", "btn-pause-full"].forEach(function (id) {
      var el = doc.getElementById(id);
      if (el) el.textContent = fullTxt;
    });
  }

  function refreshMenuMeta() {
    bestScore = Math.max(bestScore, loadBestScore());
    var cleared = loadClearedSet();
    var bestEl = doc.getElementById("menu-best-score");
    var clearedEl = doc.getElementById("menu-cleared-count");
    if (bestEl) bestEl.textContent = String(bestScore).padStart(6, "0");
    if (clearedEl) clearedEl.textContent = cleared.length + " / " + global.LEVELS.length;
    renderLevelCards();
  }

  function renderLevelCards() {
    var grid = doc.getElementById("level-grid");
    if (!grid) return;
    grid.innerHTML = "";
    var cleared = loadClearedSet();

    for (var i = 0; i < global.LEVELS.length; i++) {
      (function (idx) {
        var lvl = global.LEVELS[idx];
        var meta = global.I18N.getLevelInfo(idx);
        var theme = global.Sprites.getTheme(lvl.theme);
        var isCleared = cleared.indexOf(idx) !== -1;

        var card = doc.createElement("button");
        card.type = "button";
        card.className = "level-card";
        card.setAttribute("data-level-index", String(idx));

        var swatch = doc.createElement("div");
        swatch.className = "level-card-swatch";
        swatch.style.background = "linear-gradient(180deg, " + theme.skyTop + ", " + theme.skyBot + ")";
        swatch.style.borderBottom = "6px solid " + theme.groundTop;

        var codeSpan = doc.createElement("span");
        codeSpan.textContent = meta.code;
        var diffSpan = doc.createElement("span");
        diffSpan.textContent = meta.difficulty;
        diffSpan.style.fontSize = "12px";
        diffSpan.style.color = "#ffd447";
        swatch.appendChild(codeSpan);
        swatch.appendChild(diffSpan);

        var nameEl = doc.createElement("div");
        nameEl.className = "level-card-name";
        nameEl.textContent = meta.name;

        var descEl = doc.createElement("div");
        descEl.className = "level-card-desc";
        descEl.textContent = meta.desc;

        var footEl = doc.createElement("div");
        footEl.className = "level-card-meta";

        var tag = doc.createElement("span");
        if (isCleared) {
          tag.className = "cleared-tag";
          tag.textContent = global.I18N.t("levelClearedTag");
        } else {
          tag.textContent = global.I18N.t("levelReadyTag");
        }

        var goSpan = doc.createElement("span");
        goSpan.textContent = global.I18N.t("levelStartAction");

        footEl.appendChild(tag);
        footEl.appendChild(goSpan);

        card.appendChild(swatch);
        card.appendChild(nameEl);
        card.appendChild(descEl);
        card.appendChild(footEl);

        card.addEventListener("click", function () {
          global.AudioEngine.unlock();
          startCampaignAt(idx, true);
        });
        grid.appendChild(card);
      })(i);
    }
  }

  function updateHUD() {
    if (!hudScore) return;
    hudScore.textContent = String(score).padStart(6, "0");
    hudCoins.textContent = String(coins).padStart(2, "0");
    hudLives.textContent = "×" + lives;

    var info = global.I18N.getLevelInfo(currentLevelIdx);
    hudLevel.textContent = info.code + " " + info.name;

    // Hearts display
    var html = "";
    for (var i = 0; i < player.maxHp; i++) {
      html += '<span class="heart-icon' + (i >= player.hp ? " empty" : "") + '"></span>';
    }
    hudHearts.innerHTML = html;

    if (player.starTimer > 0) {
      hudBuffPill.classList.remove("hidden");
      hudBuffText.textContent = global.I18N.t("hudBuffStar") + " " + Math.ceil(player.starTimer) + global.I18N.t("unitSec");
    } else {
      hudBuffPill.classList.add("hidden");
    }
  }

  function showToast(key, duration) {
    toastMsg.key = key;
    toastMsg.timer = duration || 2.0;
  }

  // =========================================================================
  // Level Loading & Entity Initialization
  // =========================================================================
  function getActiveArea() {
    return inSecretRoom && level && level.secretRoom ? level.secretRoom : level;
  }

  function initMovingPlatformsAndEnemies() {
    platforms = [];
    enemies = [];
    pickups = [];
    boss = null;

    if (inSecretRoom) return;

    (level.movingPlatforms || []).forEach(function (mp) {
      platforms.push({
        baseX: mp.col * TILE,
        baseY: mp.row * TILE,
        x: mp.col * TILE,
        y: mp.row * TILE,
        dx: 0,
        dy: 0,
        w: mp.w * TILE,
        h: 8,
        rangeX: (mp.rangeX || 0) * TILE,
        rangeY: (mp.rangeY || 0) * TILE,
        speed: mp.speed || 1.5,
        phase: 0
      });
    });

    (level.enemies || []).forEach(function (e) {
      enemies.push(createEnemy(e));
    });

    if (level.boss) {
      boss = {
        x: level.boss.col * TILE,
        y: level.boss.row * TILE - 3,
        w: 22,
        h: 19,
        vx: -55,
        vy: 0,
        dir: -1,
        minX: level.boss.minCol * TILE,
        maxX: level.boss.maxCol * TILE,
        hp: level.boss.hp || 3,
        maxHp: level.boss.hp || 3,
        invulnTimer: 0,
        hopTimer: 1.6,
        onGround: true,
        defeated: false,
        animTime: 0
      };
    }
  }

  function createEnemy(e) {
    var base = {
      type: e.type,
      x: e.col * TILE,
      y: e.row * TILE,
      w: 14,
      h: 12,
      vx: -36,
      vy: 0,
      dir: -1,
      minX: e.minCol * TILE,
      maxX: e.maxCol * TILE,
      alive: true,
      squishTimer: 0,
      shell: false,
      shellMoving: false,
      shellGrace: 0,
      animTime: Math.random() * 2,
      baseY: e.row * TILE,
      jumpPower: e.jumpPower || 410,
      jumpCooldown: 0.6 + Math.random() * 1.1
    };

    if (e.type === "beetle") {
      base.h = 10;
      base.y = e.row * TILE + 6;
      base.vx = -44;
    } else if (e.type === "puff") {
      base.h = 12;
      base.y = e.row * TILE + 4;
      base.vx = -34;
    } else if (e.type === "bat") {
      base.h = 10;
      base.vx = -48;
      base.baseY = e.row * TILE;
    } else if (e.type === "flame") {
      base.w = 12;
      base.h = 12;
      base.vx = 0;
      base.baseY = e.row * TILE;
    } else if (e.type === "spiky") {
      base.h = 12;
      base.y = e.row * TILE + 4;
      base.vx = -42;
    }
    return base;
  }

  function loadLevel(idx, resetStats) {
    currentLevelIdx = idx;
    level = global.cloneLevelData(idx);
    inSecretRoom = false;
    activeReturnPipe = null;
    savedWorldState = null;
    activatedCheckpoints = {};
    particles = [];
    blockBumps = [];
    floatingTexts = [];
    toastMsg.timer = 0;

    if (resetStats) {
      score = 0;
      coins = 0;
      lives = 3;
    }
    levelEntrySnapshot = { score: score, coins: coins, lives: lives };

    checkpointPos = {
      x: level.spawn.col * TILE,
      y: level.spawn.row * TILE
    };

    resetPlayerToSpawn(true);
    initMovingPlatformsAndEnemies();
    snapCamera();

    gameState = "PLAYING";
    showScreen(null);
    hudBar.classList.remove("hidden");
    updateHUD();
    global.AudioEngine.startBgm(level.theme);
  }

  function startCampaignAt(idx, resetStats) {
    loadLevel(idx, resetStats);
  }

  function resetPlayerToSpawn(fullHp) {
    player.x = checkpointPos.x;
    player.y = checkpointPos.y;
    player.vx = 0;
    player.vy = 0;
    player.dir = 1;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.jumpBuffer = 0;
    player.canCutJump = true;
    if (fullHp) player.hp = player.maxHp;
    player.invulnTimer = 1.4;
    player.starTimer = 0;
    player.stompCombo = 0;
    player.standingPlatform = null;
    player.nearWarpPipe = null;
  }

  // =========================================================================
  // Tile Collision Helpers
  // =========================================================================
  function getTile(area, col, row) {
    if (col < 0 || col >= area.width) return "#";
    if (row < 0) return ".";
    if (row >= area.height) return ".";
    return area.grid[row][col];
  }

  function isSolidTile(ch) {
    return ch === "#" || ch === "B" || ch === "?" || ch === "U" || ch === "M" ||
           ch === "[" || ch === "]" || ch === "{" || ch === "}";
  }

  function isOnewayTile(ch) {
    return ch === "=";
  }

  function aabbOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  // =========================================================================
  // Particles & Floating Text
  // =========================================================================
  function spawnParticles(x, y, color, count, speed, gravity) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = (0.4 + Math.random() * 0.8) * (speed || 90);
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 2 + Math.floor(Math.random() * 2),
        color: color,
        gravity: gravity !== undefined ? gravity : 360,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75
      });
    }
  }

  function spawnBrickDebris(col, row) {
    var theme = global.Sprites.getTheme(getActiveArea().theme);
    var cx = col * TILE + 8;
    var cy = row * TILE + 8;
    var dirs = [
      { vx: -55, vy: -190 },
      { vx: 55, vy: -190 },
      { vx: -35, vy: -130 },
      { vx: 35, vy: -130 }
    ];
    for (var i = 0; i < dirs.length; i++) {
      particles.push({
        x: cx,
        y: cy,
        vx: dirs[i].vx,
        vy: dirs[i].vy,
        size: 5,
        color: theme.brick,
        gravity: 650,
        life: 0.75,
        maxLife: 0.75
      });
    }
  }

  function addFloatingText(x, y, text, color) {
    floatingTexts.push({
      x: x,
      y: y,
      text: text,
      color: color || "#ffd447",
      life: 0.85
    });
  }

  function addScore(pts, x, y) {
    score += pts;
    if (score > bestScore) {
      bestScore = score;
      saveBestScore(bestScore);
    }
    if (x !== undefined && y !== undefined) {
      addFloatingText(x, y, "+" + pts, "#ffe57f");
    }
  }

  function collectCoin(x, y) {
    coins += 1;
    addScore(50, x, y);
    global.AudioEngine.sfxCoin();
    spawnParticles(x, y, "#ffd447", 6, 70, 220);
    if (coins >= 100) {
      coins -= 100;
      lives += 1;
      global.AudioEngine.sfxPowerup();
      showToast("toastExtraLife", 2.0);
    }
    updateHUD();
  }

  function spawnItemFromBlock(area, col, row) {
    var key = col + "," + row;
    var itemType = (area.blockItems && area.blockItems[key]) || "coin";
    var px = col * TILE + 2;
    var py = row * TILE - 12;

    if (itemType === "coin") {
      collectCoin(col * TILE + 8, row * TILE - 4);
      return;
    }

    global.AudioEngine.sfxPowerup();
    pickups.push({
      type: itemType,
      x: px,
      y: py,
      w: 12,
      h: 12,
      vx: itemType === "gem" ? 0 : 42,
      vy: -90,
      bobPhase: 0
    });
  }

  function hitBlockFromBelow(area, col, row) {
    var ch = getTile(area, col, row);
    if (ch !== "?" && ch !== "H" && ch !== "B") return;

    blockBumps.push({ col: col, row: row, timer: 0.16 });

    if (ch === "?") {
      area.grid[row][col] = "U";
      spawnItemFromBlock(area, col, row);
    } else if (ch === "H") {
      area.grid[row][col] = "U";
      showToast("toastHiddenBlock", 1.8);
      spawnParticles(col * TILE + 8, row * TILE + 8, "#ffd447", 10, 95, 220);
      spawnItemFromBlock(area, col, row);
    } else if (ch === "B") {
      area.grid[row][col] = ".";
      global.AudioEngine.sfxBreak();
      spawnBrickDebris(col, row);
      addScore(25, col * TILE + 8, row * TILE);
      // Knock out any stompable enemy standing directly on this brick
      for (var i = 0; i < enemies.length; i++) {
        var en = enemies[i];
        if (!en.alive) continue;
        if (aabbOverlap(en.x, en.y, en.w, en.h, col * TILE, row * TILE - 8, TILE, 10)) {
          if (en.type !== "flame") {
            en.alive = false;
            addScore(100, en.x + 7, en.y);
            spawnParticles(en.x + 7, en.y + 6, "#ffffff", 8, 90, 280);
          }
        }
      }
      updateHUD();
    }
  }

  // =========================================================================
  // Warp Pipe Transitions
  // =========================================================================
  function enterSecretRoom(wp) {
    if (!level.secretRoom) return;
    savedWorldState = {
      platforms: platforms,
      enemies: enemies,
      pickups: pickups,
      boss: boss
    };
    inSecretRoom = true;
    activeReturnPipe = wp;
    pipeCooldown = 0.6;
    global.AudioEngine.sfxPipe();
    showToast("toastSecretFound", 2.2);

    player.x = level.secretRoom.spawn.col * TILE + 2;
    player.y = level.secretRoom.spawn.row * TILE;
    player.vx = 0;
    player.vy = 0;
    player.canCutJump = true;
    player.standingPlatform = null;
    initMovingPlatformsAndEnemies();
    snapCamera();
  }

  function exitSecretRoom() {
    var wp = activeReturnPipe || (level.warpPipes && level.warpPipes[0]);
    inSecretRoom = false;
    pipeCooldown = 0.6;
    global.AudioEngine.sfxPipe();

    var retCol = wp ? wp.returnCol : level.spawn.col;
    var retRow = wp ? wp.returnRow : level.spawn.row;
    player.x = retCol * TILE + 8;
    player.y = retRow * TILE - player.h;
    player.vx = 0;
    player.vy = -120;
    player.canCutJump = false;
    player.standingPlatform = null;
    if (savedWorldState) {
      platforms = savedWorldState.platforms;
      enemies = savedWorldState.enemies;
      pickups = savedWorldState.pickups;
      boss = savedWorldState.boss;
      savedWorldState = null;
    } else {
      initMovingPlatformsAndEnemies();
    }
    snapCamera();
  }

  // =========================================================================
  // Damage & Life Handling
  // =========================================================================
  function damagePlayer(sourceX) {
    if (player.invulnTimer > 0 || player.starTimer > 0 || gameState !== "PLAYING") return;

    player.hp -= 1;
    player.invulnTimer = 1.5;
    shakeTimer = 0.22;
    global.AudioEngine.sfxHurt();
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#ff5268", 12, 110, 320);

    if (player.hp <= 0) {
      loseLife();
    } else {
      player.vy = -210;
      player.vx = player.x + player.w / 2 < sourceX ? -130 : 130;
      player.canCutJump = false;
      player.onGround = false;
      updateHUD();
    }
  }

  function loseLife() {
    if (gameState !== "PLAYING") return;
    lives -= 1;
    player.hp = 0;
    updateHUD();
    global.AudioEngine.sfxHurt();
    global.AudioEngine.stopBgm(true);

    if (lives <= 0) {
      gameState = "DYING";
      stateTimer = 1.0;
      player.vy = -260;
      player.vx = 0;
    } else {
      gameState = "DYING";
      stateTimer = 0.85;
      player.vy = -240;
      player.vx = 0;
    }
  }

  function finishLevel() {
    if (gameState !== "PLAYING") return;
    gameState = "CLEARING";
    stateTimer = 1.45;
    player.vx = 0;
    player.vy = 0;
    global.AudioEngine.stopBgm(true);

    var hpBonus = player.hp * 150;
    var lifeBonus = currentLevelIdx === global.LEVELS.length - 1 ? lives * 200 : 0;
    var totalBonus = 300 + hpBonus + lifeBonus;
    addScore(totalBonus);
    markLevelCleared(currentLevelIdx);

    if (currentLevelIdx === global.LEVELS.length - 1) {
      global.AudioEngine.sfxVictory();
    } else {
      global.AudioEngine.sfxClear();
    }

    // Fireworks burst!
    for (var i = 0; i < 4; i++) {
      var cols = ["#ffd447", "#38d975", "#4db8ff", "#ff5268"];
      spawnParticles(player.x + (i - 1.5) * 28, player.y - 36 - (i % 2) * 18, cols[i], 14, 130, 180);
    }

    updateHUD();
    canvas._lastBonus = totalBonus;
  }

  // =========================================================================
  // Fixed-Timestep Physics Update
  // =========================================================================
  function stepPhysics(dt) {
    worldTime += dt;
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (pipeCooldown > 0) pipeCooldown = Math.max(0, pipeCooldown - dt);
    if (toastMsg.timer > 0) toastMsg.timer = Math.max(0, toastMsg.timer - dt);

    updateParticles(dt);
    updateFloatingTexts(dt);
    updateBlockBumps(dt);

    if (gameState === "DYING") {
      player.vy += 900 * dt;
      player.y += player.vy * dt;
      stateTimer -= dt;
      if (stateTimer <= 0) {
        if (lives <= 0) {
          gameState = "GAMEOVER";
          global.AudioEngine.sfxGameOver();
          saveBestScore(score);
          refreshMenuMeta();
          doc.getElementById("over-score").textContent = String(score);
          doc.getElementById("over-coins").textContent = String(coins);
          doc.getElementById("over-best").textContent = String(Math.max(bestScore, score));
          showScreen("gameover");
        } else {
          if (inSecretRoom) {
            inSecretRoom = false;
            activeReturnPipe = null;
          }
          resetPlayerToSpawn(true);
          initMovingPlatformsAndEnemies();
          snapCamera();
          gameState = "PLAYING";
          global.AudioEngine.startBgm(level.theme);
          updateHUD();
        }
      }
      return;
    }

    if (gameState === "CLEARING") {
      stateTimer -= dt;
      if (Math.random() < 0.12) {
        var fc = ["#ffd447", "#38d975", "#4db8ff", "#ff5268"][Math.floor(Math.random() * 4)];
        spawnParticles(player.x + (Math.random() - 0.5) * 90, player.y - 25 - Math.random() * 45, fc, 8, 110, 160);
      }
      if (stateTimer <= 0) {
        saveBestScore(score);
        refreshMenuMeta();
        if (currentLevelIdx === global.LEVELS.length - 1) {
          gameState = "VICTORY";
          doc.getElementById("win-score").textContent = String(score);
          doc.getElementById("win-coins").textContent = String(coins);
          doc.getElementById("win-lives").textContent = String(lives);
          doc.getElementById("win-rank").textContent = score >= 6500 ? "S" : score >= 4000 ? "A" : "B";
          showScreen("victory");
        } else {
          gameState = "CLEAR";
          var info = global.I18N.getLevelInfo(currentLevelIdx);
          doc.getElementById("clear-level-name").textContent = info.code + " · " + info.name;
          doc.getElementById("clear-score").textContent = String(score);
          doc.getElementById("clear-coins").textContent = String(coins);
          doc.getElementById("clear-bonus").textContent = "+" + (canvas._lastBonus || 300);
          showScreen("clear");
        }
      }
      return;
    }

    if (gameState !== "PLAYING") return;

    var area = getActiveArea();

    // Update moving platforms first so player rides cleanly
    for (var p = 0; p < platforms.length; p++) {
      var mp = platforms[p];
      var oldX = mp.x;
      var oldY = mp.y;
      mp.phase += dt * mp.speed;
      mp.x = mp.baseX + Math.sin(mp.phase) * mp.rangeX;
      mp.y = mp.baseY + Math.sin(mp.phase) * mp.rangeY;
      mp.dx = mp.x - oldX;
      mp.dy = mp.y - oldY;
    }

    updatePlayer(area, dt);
    updatePickups(area, dt);
    updateEnemies(area, dt);
    updateBoss(area, dt);
    updateCamera(area, dt);
    updateHUD();
  }

  function updatePlayer(area, dt) {
    // Edge-triggered jump & down inputs
    keys.jumpPressed = keys.jumpHeld && !jumpPrev;
    jumpPrev = keys.jumpHeld;

    var downPressed = keys.down && !downPrev;
    downPrev = keys.down;

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.starTimer > 0) player.starTimer = Math.max(0, player.starTimer - dt);

    // Carry player along standing moving platform
    if (player.onGround && player.standingPlatform) {
      player.x += player.standingPlatform.dx;
      player.y += player.standingPlatform.dy;
    }
    player.standingPlatform = null;

    // Horizontal Acceleration & Deceleration
    var moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    var maxSpeed = 130;
    var accel = player.onGround ? 920 : 640;
    var decel = player.onGround ? 1120 : 280;

    if (moveDir !== 0) {
      player.dir = moveDir;
      // Snappier turnaround when braking
      var turnBoost = (player.vx * moveDir < 0) ? 1.85 : 1.0;
      player.vx += moveDir * accel * turnBoost * dt;
      if (Math.abs(player.vx) > maxSpeed) player.vx = moveDir * maxSpeed;

      if (player.onGround && player.vx * moveDir < -40 && Math.random() < 0.45) {
        spawnParticles(player.x + player.w / 2, player.y + player.h, "#d7e3fc", 1, 35, 120);
      }
    } else {
      if (Math.abs(player.vx) <= decel * dt) {
        player.vx = 0;
      } else {
        player.vx -= Math.sign(player.vx) * decel * dt;
      }
    }

    // Coyote time & Jump buffering
    if (player.onGround) {
      player.coyoteTimer = 0.10;
      player.stompCombo = 0;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (keys.jumpPressed) {
      player.jumpBuffer = 0.12;
    } else {
      player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    }

    if (player.jumpBuffer > 0 && player.coyoteTimer > 0) {
      player.vy = -372;
      player.onGround = false;
      player.coyoteTimer = 0;
      player.jumpBuffer = 0;
      player.canCutJump = true;
      global.AudioEngine.sfxJump();
      spawnParticles(player.x + player.w / 2, player.y + player.h, "#e6f2ff", 4, 45, 160);
    }

    // Variable jump height & gravity (do not cut spring/stomp bounces)
    var grav = (player.vy < 0 && (keys.jumpHeld || !player.canCutJump)) ? 1000 : 1520;
    if (player.vy < 0 && !keys.jumpHeld && player.canCutJump) {
      player.vy = Math.max(player.vy, -140);
    }
    player.vy = Math.min(460, player.vy + grav * dt);

    // Move X + tile collision
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }
    if (player.x + player.w > area.width * TILE) {
      player.x = area.width * TILE - player.w;
      player.vx = 0;
    }
    if (!inSecretRoom && boss && !boss.defeated && player.x + player.w > 169 * TILE) {
      player.x = 169 * TILE - player.w;
      player.vx = 0;
      showToast("toastBossLocked", 1.8);
    }

    resolveTileX(area);

    // Move Y + tile collision
    var prevBottom = player.y + player.h;
    player.y += player.vy * dt;
    player.onGround = false;

    resolveTileY(area, prevBottom);
    resolveMovingPlatforms(prevBottom);

    // Interactive tiles inside player bounds (coins, gems, checkpoints, springs, spikes, lava, goal)
    checkInteractiveTiles(area);

    // Warp pipe check
    checkWarpPipes(area, downPressed);

    // Pit fall check
    if (player.y > area.height * TILE + 24) {
      loseLife();
    }

    player.animTime += dt * (Math.abs(player.vx) > 15 ? 1.6 : 1.0);
  }

  function resolveTileX(area) {
    var topRow = Math.floor((player.y + 2) / TILE);
    var botRow = Math.floor((player.y + player.h - 2) / TILE);

    if (player.vx > 0) {
      var rightCol = Math.floor((player.x + player.w) / TILE);
      for (var r = topRow; r <= botRow; r++) {
        if (isSolidTile(getTile(area, rightCol, r))) {
          player.x = rightCol * TILE - player.w - 0.01;
          player.vx = 0;
          break;
        }
      }
    } else if (player.vx < 0) {
      var leftCol = Math.floor(player.x / TILE);
      for (var r2 = topRow; r2 <= botRow; r2++) {
        if (isSolidTile(getTile(area, leftCol, r2))) {
          player.x = (leftCol + 1) * TILE + 0.01;
          player.vx = 0;
          break;
        }
      }
    }
  }

  function resolveTileY(area, prevBottom) {
    var leftCol = Math.floor((player.x + 1) / TILE);
    var rightCol = Math.floor((player.x + player.w - 1) / TILE);

    if (player.vy >= 0) {
      var botRow = Math.floor((player.y + player.h) / TILE);
      for (var c = leftCol; c <= rightCol; c++) {
        var ch = getTile(area, c, botRow);
        var tileTop = botRow * TILE;
        if (isSolidTile(ch) || (isOnewayTile(ch) && prevBottom <= tileTop + 5)) {
          player.y = tileTop - player.h;
          player.vy = 0;
          player.onGround = true;
          break;
        }
      }
    } else if (player.vy < 0) {
      var topRow = Math.floor(player.y / TILE);
      var hitCols = [];
      for (var c2 = leftCol; c2 <= rightCol; c2++) {
        var ch2 = getTile(area, c2, topRow);
        if (isSolidTile(ch2) || ch2 === "H") {
          hitCols.push(c2);
        }
      }
      if (hitCols.length > 0) {
        // Choose closest column to player's horizontal center
        var center = player.x + player.w / 2;
        var bestCol = hitCols[0];
        var bestDist = 9999;
        for (var i = 0; i < hitCols.length; i++) {
          var d = Math.abs(hitCols[i] * TILE + 8 - center);
          if (d < bestDist) {
            bestDist = d;
            bestCol = hitCols[i];
          }
        }
        player.y = (topRow + 1) * TILE + 0.01;
        player.vy = 20;
        var hitTile = getTile(area, bestCol, topRow);
        if (hitTile === "?" || hitTile === "H" || hitTile === "B") {
          hitBlockFromBelow(area, bestCol, topRow);
        } else {
          global.AudioEngine.sfxBump();
        }
      }
    }
  }

  function resolveMovingPlatforms(prevBottom) {
    if (player.vy < 0) return;
    for (var i = 0; i < platforms.length; i++) {
      var mp = platforms[i];
      if (player.x + player.w > mp.x + 1 && player.x < mp.x + mp.w - 1) {
        if (prevBottom <= mp.y + 6 && player.y + player.h >= mp.y - 1) {
          player.y = mp.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.standingPlatform = mp;
          break;
        }
      }
    }
  }

  function checkInteractiveTiles(area) {
    var c0 = Math.max(0, Math.floor(player.x / TILE));
    var c1 = Math.min(area.width - 1, Math.floor((player.x + player.w) / TILE));
    var r0 = Math.max(0, Math.floor(player.y / TILE));
    var r1 = Math.min(area.height - 1, Math.floor((player.y + player.h) / TILE));

    for (var r = r0; r <= r1; r++) {
      for (var c = c0; c <= c1; c++) {
        var ch = area.grid[r][c];
        if (ch === "o") {
          area.grid[r][c] = ".";
          collectCoin(c * TILE + 8, r * TILE + 8);
        } else if (ch === "G") {
          area.grid[r][c] = ".";
          global.AudioEngine.sfxPowerup();
          addScore(500, c * TILE + 8, r * TILE);
          spawnParticles(c * TILE + 8, r * TILE + 8, "#2ee6d6", 14, 110, 220);
          updateHUD();
        } else if (ch === "^") {
          if (player.vy >= -40 && player.y + player.h >= r * TILE + 6) {
            player.y = r * TILE - player.h;
            player.vy = -525;
            player.onGround = false;
            player.coyoteTimer = 0;
            player.canCutJump = false;
            global.AudioEngine.sfxSpring();
            blockBumps.push({ col: c, row: r, timer: 0.18 });
            spawnParticles(c * TILE + 8, r * TILE + 8, "#ffd447", 8, 85, 220);
          }
        } else if (ch === "C" && !inSecretRoom) {
          var ck = c + "," + r;
          if (!activatedCheckpoints[ck]) {
            activatedCheckpoints[ck] = true;
            checkpointPos = { x: c * TILE, y: (r - 1) * TILE };
            global.AudioEngine.sfxCheckpoint();
            addScore(100, c * TILE + 8, r * TILE - 12);
            showToast("toastCheckpoint", 2.0);
            spawnParticles(c * TILE + 8, r * TILE, "#38d975", 14, 95, 200);
          }
        } else if (ch === "X") {
          if (aabbOverlap(player.x, player.y, player.w, player.h, c * TILE + 2, r * TILE + 6, 12, 10)) {
            damagePlayer(c * TILE + 8);
          }
        } else if (ch === "~") {
          if (aabbOverlap(player.x, player.y, player.w, player.h, c * TILE, r * TILE + 4, TILE, TILE - 4)) {
            loseLife();
            return;
          }
        } else if (ch === "F" && !inSecretRoom) {
          if (boss && !boss.defeated) {
            showToast("toastBossLocked", 1.8);
          } else {
            finishLevel();
            return;
          }
        }
      }
    }
  }

  function checkWarpPipes(area, downPressed) {
    player.nearWarpPipe = null;
    if (pipeCooldown > 0 || !player.onGround) return;

    var centerCol = (player.x + player.w / 2) / TILE;
    var footRow = Math.round((player.y + player.h) / TILE);

    if (!inSecretRoom) {
      var list = level.warpPipes || [];
      for (var i = 0; i < list.length; i++) {
        var wp = list[i];
        if (centerCol >= wp.col - 0.1 && centerCol <= wp.col + 2.1 && footRow === wp.topRow) {
          player.nearWarpPipe = wp;
          if (downPressed) {
            enterSecretRoom(wp);
            return;
          }
        }
      }
    } else {
      var sr = level.secretRoom;
      if (centerCol >= sr.exitPipeCol - 0.1 && centerCol <= sr.exitPipeCol + 2.1 && footRow === sr.exitPipeTopRow) {
        player.nearWarpPipe = { col: sr.exitPipeCol, topRow: sr.exitPipeTopRow, isExit: true };
        if (downPressed || keys.up) {
          exitSecretRoom();
        }
      }
    }
  }

  // =========================================================================
  // Pickups Update
  // =========================================================================
  function updatePickups(area, dt) {
    for (var i = pickups.length - 1; i >= 0; i--) {
      var pk = pickups[i];
      pk.bobPhase += dt * 4;
      pk.vy = Math.min(340, pk.vy + 780 * dt);
      pk.x += pk.vx * dt;

      // Wall bounce
      var leftC = Math.floor(pk.x / TILE);
      var rightC = Math.floor((pk.x + pk.w) / TILE);
      var midR = Math.floor((pk.y + pk.h / 2) / TILE);
      if (pk.vx > 0 && isSolidTile(getTile(area, rightC, midR))) {
        pk.vx = -Math.abs(pk.vx);
      } else if (pk.vx < 0 && isSolidTile(getTile(area, leftC, midR))) {
        pk.vx = Math.abs(pk.vx);
      }

      pk.y += pk.vy * dt;
      var botR = Math.floor((pk.y + pk.h) / TILE);
      var cA = Math.floor((pk.x + 2) / TILE);
      var cB = Math.floor((pk.x + pk.w - 2) / TILE);
      if (pk.vy >= 0 && (isSolidTile(getTile(area, cA, botR)) || isSolidTile(getTile(area, cB, botR)))) {
        pk.y = botR * TILE - pk.h;
        pk.vy = pk.type === "star" ? -210 : 0;
      }

      if (aabbOverlap(player.x, player.y, player.w, player.h, pk.x, pk.y, pk.w, pk.h)) {
        applyPickup(pk);
        pickups.splice(i, 1);
      } else if (pk.y > area.height * TILE + 30) {
        pickups.splice(i, 1);
      }
    }
  }

  function applyPickup(pk) {
    global.AudioEngine.sfxPowerup();
    var cx = pk.x + 6;
    var cy = pk.y + 6;
    if (pk.type === "heart") {
      if (player.hp < player.maxHp) {
        player.hp += 1;
        showToast("toastHeartHeal", 1.8);
      } else {
        addScore(150, cx, cy);
      }
      spawnParticles(cx, cy, "#ff5268", 10, 90, 200);
    } else if (pk.type === "star") {
      player.starTimer = 8.0;
      addScore(200, cx, cy);
      showToast("toastStarPower", 2.0);
      spawnParticles(cx, cy, "#ffd447", 14, 110, 180);
    } else if (pk.type === "clover") {
      lives += 1;
      addScore(250, cx, cy);
      showToast("toastExtraLife", 2.0);
      spawnParticles(cx, cy, "#38d975", 14, 110, 180);
    } else if (pk.type === "gem") {
      addScore(500, cx, cy);
      spawnParticles(cx, cy, "#2ee6d6", 14, 110, 180);
    }
    updateHUD();
  }

  // =========================================================================
  // Enemy AI & Collision
  // =========================================================================
  function updateEnemies(area, dt) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var en = enemies[i];
      if (!en.alive) {
        en.squishTimer -= dt;
        if (en.squishTimer <= 0) enemies.splice(i, 1);
        continue;
      }
      if (en.shellGrace > 0) en.shellGrace = Math.max(0, en.shellGrace - dt);
      en.animTime += dt;

      if (en.type === "bat") {
        en.x += en.vx * dt;
        if (en.x < en.minX) { en.x = en.minX; en.vx = Math.abs(en.vx); }
        if (en.x + en.w > en.maxX + TILE) { en.x = en.maxX + TILE - en.w; en.vx = -Math.abs(en.vx); }
        en.y = en.baseY + Math.sin(en.animTime * 3.4) * 14;
        en.dir = en.vx >= 0 ? 1 : -1;
      } else if (en.type === "flame") {
        if (en.jumpCooldown > 0) {
          en.jumpCooldown -= dt;
          en.y = en.baseY + 12;
        } else {
          en.vy += 680 * dt;
          en.y += en.vy * dt;
          if (en.y >= en.baseY + 12) {
            en.y = en.baseY + 12;
            en.vy = -en.jumpPower;
            en.jumpCooldown = 1.15;
          }
        }
      } else {
        // Ground patrol AI (puff, beetle, spiky, shell)
        if (!en.shell || en.shellMoving) {
          en.x += en.vx * dt;
        }

        // Wall check
        var midRow = Math.floor((en.y + en.h / 2) / TILE);
        if (en.vx > 0) {
          var rc = Math.floor((en.x + en.w) / TILE);
          if (isSolidTile(getTile(area, rc, midRow)) || (!en.shellMoving && en.x + en.w > en.maxX + TILE)) {
            en.vx = -Math.abs(en.vx);
          }
        } else if (en.vx < 0) {
          var lc = Math.floor(en.x / TILE);
          if (isSolidTile(getTile(area, lc, midRow)) || (!en.shellMoving && en.x < en.minX)) {
            en.vx = Math.abs(en.vx);
          }
        }

        // Gravity for ground walkers & kicked shells
        en.vy = Math.min(380, en.vy + 900 * dt);
        en.y += en.vy * dt;
        var br = Math.floor((en.y + en.h) / TILE);
        var cl = Math.floor((en.x + 2) / TILE);
        var cr = Math.floor((en.x + en.w - 2) / TILE);
        if (en.vy >= 0 && (isSolidTile(getTile(area, cl, br)) || isSolidTile(getTile(area, cr, br)))) {
          en.y = br * TILE - en.h;
          en.vy = 0;
        }

        // Ledge avoidance for smart walkers (not moving shells)
        if (!en.shellMoving && en.vy === 0) {
          var aheadCol = en.vx > 0 ? Math.floor((en.x + en.w + 2) / TILE) : Math.floor((en.x - 2) / TILE);
          var belowRow = Math.floor((en.y + en.h + 2) / TILE);
          if (!isSolidTile(getTile(area, aheadCol, belowRow))) {
            en.vx = -en.vx;
          }
        }

        en.dir = en.vx >= 0 ? 1 : -1;

        // Moving shell knocks out other enemies!
        if (en.shellMoving) {
          for (var j = 0; j < enemies.length; j++) {
            if (i === j) continue;
            var other = enemies[j];
            if (!other.alive) continue;
            if (aabbOverlap(en.x, en.y, en.w, en.h, other.x, other.y, other.w, other.h)) {
              other.alive = false;
              other.squishTimer = 0.25;
              global.AudioEngine.sfxStomp();
              addScore(200, other.x + 7, other.y);
              spawnParticles(other.x + 7, other.y + 6, "#ffd447", 8, 95, 250);
            }
          }
        }

        if (en.y > area.height * TILE + 24) {
          enemies.splice(i, 1);
          continue;
        }
      }

      // Player vs Enemy Interaction
      if (aabbOverlap(player.x, player.y, player.w, player.h, en.x, en.y, en.w, en.h)) {
        if (player.starTimer > 0) {
          en.alive = false;
          en.squishTimer = 0.2;
          global.AudioEngine.sfxStomp();
          addScore(200, en.x + 7, en.y);
          spawnParticles(en.x + 7, en.y + 6, "#ffd447", 10, 110, 220);
          continue;
        }

        var isStompable = en.type !== "flame" && en.type !== "spiky";
        var playerBottom = player.y + player.h;
        var stomping = player.vy > 0 && (playerBottom - en.y) <= 10;

        if (en.shell && !en.shellMoving) {
          // Kick stationary beetle shell!
          en.shellMoving = true;
          en.shellGrace = 0.22;
          en.vx = (player.x + player.w / 2 < en.x + en.w / 2) ? 185 : -185;
          global.AudioEngine.sfxStomp();
          if (stomping) {
            player.vy = -240;
            player.canCutJump = false;
          }
          addScore(100, en.x + 7, en.y);
          continue;
        }

        if (isStompable && stomping) {
          player.vy = -270;
          player.canCutJump = false;
          player.stompCombo = Math.min(4, player.stompCombo + 1);
          var pts = 100 * Math.pow(2, player.stompCombo - 1);
          global.AudioEngine.sfxStomp();
          addScore(pts, en.x + 7, en.y);
          spawnParticles(en.x + 7, en.y + 4, "#ffffff", 7, 80, 240);

          if (en.type === "beetle" && !en.shell) {
            en.shell = true;
            en.shellMoving = false;
            en.vx = 0;
          } else if (en.type === "beetle" && en.shellMoving) {
            en.shellMoving = false;
            en.vx = 0;
          } else {
            en.alive = false;
            en.squishTimer = 0.25;
          }
        } else if (!en.shellMoving || en.shellGrace <= 0) {
          damagePlayer(en.x + en.w / 2);
        }
      }
    }
  }

  function updateBoss(area, dt) {
    if (!boss || boss.defeated || inSecretRoom) return;
    boss.animTime += dt;
    if (boss.invulnTimer > 0) boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);

    // Only activate boss patrol when player approaches arena
    if (Math.abs(player.x - boss.x) > 360) return;

    var speedMult = 1 + (boss.maxHp - boss.hp) * 0.28;
    boss.x += boss.vx * speedMult * dt;
    if (boss.x < boss.minX) {
      boss.x = boss.minX;
      boss.vx = Math.abs(boss.vx);
    }
    if (boss.x + boss.w > boss.maxX + TILE) {
      boss.x = boss.maxX + TILE - boss.w;
      boss.vx = -Math.abs(boss.vx);
    }
    boss.dir = boss.vx >= 0 ? 1 : -1;

    // Periodic menacing hop
    boss.hopTimer -= dt;
    if (boss.hopTimer <= 0 && boss.onGround) {
      boss.vy = -245;
      boss.onGround = false;
      boss.hopTimer = 1.5 + Math.random() * 0.8;
    }

    boss.vy = Math.min(400, boss.vy + 880 * dt);
    boss.y += boss.vy * dt;
    var br = Math.floor((boss.y + boss.h) / TILE);
    if (boss.vy >= 0 && isSolidTile(getTile(area, Math.floor((boss.x + boss.w / 2) / TILE), br))) {
      boss.y = br * TILE - boss.h;
      boss.vy = 0;
      boss.onGround = true;
    }

    // Player vs Boss collision
    if (aabbOverlap(player.x, player.y, player.w, player.h, boss.x, boss.y, boss.w, boss.h)) {
      var stomping = player.vy > 0 && (player.y + player.h - boss.y) <= 11;
      if ((stomping || player.starTimer > 0) && boss.invulnTimer <= 0) {
        boss.hp -= 1;
        boss.invulnTimer = 1.05;
        player.vy = -295;
        player.canCutJump = false;
        shakeTimer = 0.25;
        global.AudioEngine.sfxBossHit();
        spawnParticles(boss.x + boss.w / 2, boss.y + 4, "#ffd447", 14, 120, 260);

        if (boss.hp <= 0) {
          boss.defeated = true;
          addScore(1500, boss.x + 11, boss.y - 10);
          global.AudioEngine.sfxPowerup();
          showToast("toastBossDefeated", 3.0);
          spawnParticles(boss.x + 11, boss.y + 10, "#ff5268", 24, 150, 220);
        } else {
          addScore(300, boss.x + 11, boss.y - 8);
          showToast("toastBossHit", 1.6);
        }
      } else if (boss.invulnTimer <= 0 && player.starTimer <= 0) {
        damagePlayer(boss.x + boss.w / 2);
      }
    }
  }

  // =========================================================================
  // Camera & Effects
  // =========================================================================
  function snapCamera() {
    var area = getActiveArea();
    var targetX = player.x + player.w / 2 - VIEW_W * 0.38;
    var targetY = player.y + player.h / 2 - VIEW_H * 0.56;
    cam.x = Math.max(0, Math.min(area.width * TILE - VIEW_W, targetX));
    cam.y = Math.max(0, Math.min(area.height * TILE - VIEW_H, targetY));
  }

  function updateCamera(area, dt) {
    var targetX = player.x + player.w / 2 - VIEW_W * 0.38;
    var targetY = player.y + player.h / 2 - VIEW_H * 0.56;
    targetX = Math.max(0, Math.min(area.width * TILE - VIEW_W, targetX));
    targetY = Math.max(0, Math.min(area.height * TILE - VIEW_H, targetY));
    cam.x += (targetX - cam.x) * Math.min(1, dt * 8.5);
    cam.y += (targetY - cam.y) * Math.min(1, dt * 7.5);
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  function updateFloatingTexts(dt) {
    for (var i = floatingTexts.length - 1; i >= 0; i--) {
      var ft = floatingTexts[i];
      ft.life -= dt;
      ft.y -= 26 * dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
  }

  function updateBlockBumps(dt) {
    for (var i = blockBumps.length - 1; i >= 0; i--) {
      blockBumps[i].timer -= dt;
      if (blockBumps[i].timer <= 0) blockBumps.splice(i, 1);
    }
  }

  // =========================================================================
  // Rendering (Parallax Sky, Tiles, Sprites, Particles, Prompts)
  // =========================================================================
  function render() {
    var bank = global.Sprites.getBank();
    if (!level) {
      renderMenuBackdrop(bank);
      return;
    }

    var area = getActiveArea();
    var themeName = area.theme || "meadow";
    var theme = global.Sprites.getTheme(themeName);
    var tileSprites = bank.tiles[themeName] || bank.tiles.meadow;

    var sx = shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    var sy = shakeTimer > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
    var cx = Math.round(cam.x) + sx;
    var cy = Math.round(cam.y) + sy;

    // 1. Sky Gradient + Parallax Scenic Layers
    renderParallax(themeName, theme, cx, cy);

    // 2. Visible Tile Range
    var cStart = Math.max(0, Math.floor(cx / TILE) - 1);
    var cEnd = Math.min(area.width - 1, Math.ceil((cx + VIEW_W) / TILE) + 1);
    var rStart = Math.max(0, Math.floor(cy / TILE) - 1);
    var rEnd = Math.min(area.height - 1, Math.ceil((cy + VIEW_H) / TILE) + 1);

    var qFrame = Math.floor(worldTime * 4) % 2;
    var coinFrame = Math.floor(worldTime * 8) % bank.coins.length;

    for (var r = rStart; r <= rEnd; r++) {
      for (var c = cStart; c <= cEnd; c++) {
        var ch = area.grid[r][c];
        if (ch === "." || ch === "H") continue; // H is hidden!

        var bumpY = 0;
        for (var b = 0; b < blockBumps.length; b++) {
          if (blockBumps[b].col === c && blockBumps[b].row === r) {
            bumpY = -Math.round(Math.sin((blockBumps[b].timer / 0.16) * Math.PI) * 5);
          }
        }

        var dx = c * TILE - cx;
        var dy = r * TILE - cy + bumpY;

        if (ch === "#") {
          var above = r > 0 ? area.grid[r - 1][c] : ".";
          var img = (above !== "#") ? tileSprites.groundTop : tileSprites.groundDeep;
          ctx.drawImage(img, dx, dy);
        } else if (ch === "B") {
          ctx.drawImage(tileSprites.brick, dx, dy);
        } else if (ch === "?") {
          ctx.drawImage(tileSprites.question[qFrame], dx, dy);
        } else if (ch === "U") {
          ctx.drawImage(tileSprites.spent, dx, dy);
        } else if (ch === "M") {
          ctx.drawImage(tileSprites.metal, dx, dy);
        } else if (ch === "=") {
          ctx.drawImage(tileSprites.oneway, dx, dy);
        } else if (ch === "[") {
          ctx.drawImage(tileSprites.pipeTopL, dx, dy);
        } else if (ch === "]") {
          ctx.drawImage(tileSprites.pipeTopR, dx, dy);
        } else if (ch === "{") {
          ctx.drawImage(tileSprites.pipeBodyL, dx, dy);
        } else if (ch === "}") {
          ctx.drawImage(tileSprites.pipeBodyR, dx, dy);
        } else if (ch === "X") {
          ctx.drawImage(tileSprites.spike, dx, dy);
        } else if (ch === "~") {
          renderLavaTile(dx, dy, c, r);
        } else if (ch === "o") {
          var coinImg = bank.coins[coinFrame];
          var bob = Math.round(Math.sin(worldTime * 4 + c * 0.5) * 1.5);
          ctx.drawImage(coinImg, dx + Math.floor((16 - coinImg.width) / 2), dy + 3 + bob);
        } else if (ch === "G") {
          var bobG = Math.round(Math.sin(worldTime * 4 + c) * 2);
          ctx.drawImage(bank.items.gem, dx + 1, dy + 2 + bobG);
        } else if (ch === "^") {
          renderSpring(dx, dy, bumpY !== 0);
        } else if (ch === "C") {
          renderCheckpoint(dx, dy, !!activatedCheckpoints[c + "," + r]);
        } else if (ch === "F") {
          renderGoalFlag(dx, dy, boss && !boss.defeated);
        } else if (ch === "d") {
          renderDecoration(themeName, dx, dy, c);
        }
      }
    }

    // 3. Signposts (localized floating hints when near)
    if (!inSecretRoom && level.signs) {
      renderSigns(cx, cy);
    }

    // 4. Warp Pipe downward arrow indicators
    renderWarpPipeMarkers(cx, cy);

    // 5. Moving Platforms
    for (var p = 0; p < platforms.length; p++) {
      var mp = platforms[p];
      var px = Math.round(mp.x - cx);
      var py = Math.round(mp.y - cy);
      ctx.fillStyle = "#161d2e";
      ctx.fillRect(px, py, mp.w, mp.h);
      ctx.fillStyle = theme.pipeMain;
      ctx.fillRect(px + 1, py + 1, mp.w - 2, mp.h - 2);
      ctx.fillStyle = theme.pipeHi;
      ctx.fillRect(px + 1, py + 1, mp.w - 2, 2);
    }

    // 6. Pickups
    for (var k = 0; k < pickups.length; k++) {
      var pk = pickups[k];
      var spr = bank.items[pk.type] || bank.items.heart;
      ctx.drawImage(spr, Math.round(pk.x - cx) - 1, Math.round(pk.y - cy));
    }

    // 7. Enemies
    for (var e = 0; e < enemies.length; e++) {
      renderEnemy(bank, enemies[e], cx, cy);
    }

    // 8. Boss (Level 5) & Boss Barrier Gate
    if (boss && !boss.defeated && !inSecretRoom) {
      renderBoss(bank, cx, cy);
      var gateX = 169 * TILE - cx;
      var gateTop = 3 * TILE - cy;
      var gateH = 13 * TILE;
      ctx.fillStyle = "rgba(255, 61, 94, 0.35)";
      ctx.fillRect(gateX, gateTop, 6, gateH);
      ctx.fillStyle = (Math.floor(worldTime * 10) % 2 === 0) ? "#ff3d5e" : "#ffd447";
      for (var gy = 0; gy < gateH; gy += 8) {
        ctx.fillRect(gateX + 2, gateTop + gy, 2, 5);
      }
    }

    // 9. Hero
    renderPlayer(bank, cx, cy);

    // 10. Particles & Floating Popups
    for (var ptIdx = 0; ptIdx < particles.length; ptIdx++) {
      var pt = particles[ptIdx];
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - cx), Math.round(pt.y - cy), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.font = "bold 10px 'Microsoft YaHei', 'PingFang SC', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
    ctx.textAlign = "center";
    for (var f = 0; f < floatingTexts.length; f++) {
      var ft = floatingTexts[f];
      ctx.fillStyle = "#000000";
      ctx.fillText(ft.text, Math.round(ft.x - cx) + 1, Math.round(ft.y - cy) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x - cx), Math.round(ft.y - cy));
    }

    // 11. Warp Pipe Interactive Prompt or Toast Notification
    renderScreenBanner();
  }

  function renderMenuBackdrop(bank) {
    var theme = global.Sprites.getTheme("meadow");
    renderParallax("meadow", theme, Math.floor(worldTime * 25), 0);
    var tileSprites = bank.tiles.meadow;
    for (var c = 0; c < 32; c++) {
      ctx.drawImage(tileSprites.groundTop, c * TILE, VIEW_H - 32);
      ctx.drawImage(tileSprites.groundDeep, c * TILE, VIEW_H - 16);
    }
    var frame = (Math.floor(worldTime * 8) % 2 === 0) ? "walk1" : "walk2";
    ctx.drawImage(bank.hero.R[frame], 84, VIEW_H - 49);
  }

  function renderParallax(themeName, theme, cx, cy) {
    var grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Distant celestial elements
    if (themeName === "meadow" || themeName === "sky") {
      // Sun + drifting clouds
      ctx.fillStyle = "rgba(255, 248, 178, 0.9)";
      ctx.fillRect(390, 26, 26, 26);
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      for (var i = 0; i < 6; i++) {
        var cloudX = ((i * 110 - cx * 0.16 - worldTime * 6) % (VIEW_W + 90) + VIEW_W + 90) % (VIEW_W + 90) - 60;
        var cloudY = 26 + (i % 3) * 28;
        ctx.fillRect(Math.round(cloudX), cloudY, 34, 10);
        ctx.fillRect(Math.round(cloudX) + 6, cloudY - 5, 20, 6);
      }
    } else if (themeName === "cavern" || themeName === "castle") {
      // Twinkling background sparkles / torches
      ctx.fillStyle = themeName === "cavern" ? "rgba(100, 240, 210, 0.35)" : "rgba(220, 140, 255, 0.35)";
      for (var s = 0; s < 18; s++) {
        var starX = ((s * 67 - cx * 0.12) % VIEW_W + VIEW_W) % VIEW_W;
        var starY = 24 + (s * 31) % 150;
        if (((Math.floor(worldTime * 3) + s) % 3) !== 0) {
          ctx.fillRect(Math.round(starX), starY, 2, 2);
        }
      }
    } else if (themeName === "lava") {
      // Rising glowing embers
      ctx.fillStyle = "rgba(255, 160, 60, 0.7)";
      for (var em = 0; em < 16; em++) {
        var ex = ((em * 53 - cx * 0.2) % VIEW_W + VIEW_W) % VIEW_W;
        var ey = VIEW_H - ((worldTime * 22 + em * 35) % VIEW_H);
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }
    }

    // Far hills / silhouettes (0.25x scroll)
    ctx.fillStyle = theme.hillFar;
    for (var h1 = -1; h1 < 8; h1++) {
      var hx = Math.round(h1 * 96 - (cx * 0.25) % 96);
      if (themeName === "castle") {
        ctx.fillRect(hx + 10, 145, 58, 130);
        ctx.fillRect(hx + 10, 135, 12, 12);
        ctx.fillRect(hx + 33, 135, 12, 12);
        ctx.fillRect(hx + 56, 135, 12, 12);
      } else {
        ctx.fillRect(hx + 8, 168, 76, 110);
        ctx.fillRect(hx + 20, 150, 52, 20);
        ctx.fillRect(hx + 34, 138, 24, 14);
      }
    }

    // Near hills / ruins (0.45x scroll)
    ctx.fillStyle = theme.hillNear;
    for (var h2 = -1; h2 < 8; h2++) {
      var nx = Math.round(h2 * 112 - (cx * 0.45) % 112);
      ctx.fillRect(nx + 6, 194, 82, 85);
      ctx.fillRect(nx + 22, 178, 48, 18);
    }
  }

  function renderLavaTile(dx, dy, c, r) {
    var wave = Math.sin(worldTime * 5 + c * 0.9) > 0 ? 1 : 0;
    ctx.fillStyle = "#d92b1c";
    ctx.fillRect(dx, dy, TILE, TILE);
    if (r === 18) {
      ctx.fillStyle = "#ff991a";
      ctx.fillRect(dx, dy + wave, TILE, 4);
      ctx.fillStyle = "#ffe55c";
      ctx.fillRect(dx + 2 + wave * 3, dy + wave, 5, 2);
      ctx.fillRect(dx + 10 - wave * 2, dy + 1, 4, 2);
    }
  }

  function renderSpring(dx, dy, compressed) {
    var topY = compressed ? dy + 9 : dy + 5;
    ctx.fillStyle = "#2b3248";
    ctx.fillRect(dx + 2, dy + 13, 12, 3);
    ctx.fillStyle = "#a8b5cf";
    ctx.fillRect(dx + 5, topY + 3, 6, 10 - (topY - dy));
    ctx.fillStyle = "#e63956";
    ctx.fillRect(dx + 1, topY, 14, 4);
    ctx.fillStyle = "#ff8fa3";
    ctx.fillRect(dx + 2, topY, 12, 1);
  }

  function renderCheckpoint(dx, dy, lit) {
    ctx.fillStyle = "#252b3d";
    ctx.fillRect(dx + 6, dy - 16, 3, 32);
    ctx.fillStyle = "#ffd447";
    ctx.fillRect(dx + 5, dy - 18, 5, 4);
    ctx.fillStyle = lit ? "#38d975" : "#6c7a9c";
    var wave = lit ? Math.round(Math.sin(worldTime * 8) * 1.5) : 0;
    ctx.fillRect(dx + 9, dy - 15 + wave, 11, 8);
    if (lit) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(dx + 12, dy - 13 + wave, 3, 3);
    }
  }

  function renderGoalFlag(dx, dy, locked) {
    // Tall flagpole (4.5 tiles tall)
    ctx.fillStyle = "#161a26";
    ctx.fillRect(dx + 6, dy - 58, 4, 74);
    ctx.fillStyle = "#e8eef7";
    ctx.fillRect(dx + 7, dy - 58, 2, 74);
    // Golden finial
    ctx.fillStyle = locked ? "#8891a8" : "#ffd447";
    ctx.fillRect(dx + 4, dy - 64, 8, 7);

    // Flag pennant
    var flagY = gameState === "CLEARING" ? dy - 16 : dy - 54;
    ctx.fillStyle = locked ? "#5c647d" : "#ff4060";
    ctx.fillRect(dx + 10, flagY, 16, 11);
    ctx.fillStyle = "#ffd447";
    ctx.fillRect(dx + 14, flagY + 3, 5, 5);

    // Base stone
    ctx.fillStyle = "#525e7d";
    ctx.fillRect(dx + 2, dy + 11, 12, 5);
  }

  function renderDecoration(themeName, dx, dy, col) {
    if (themeName === "meadow" || themeName === "sky") {
      ctx.fillStyle = themeName === "sky" ? "#ffffff" : "#27a84a";
      ctx.fillRect(dx + 1, dy + 8, 14, 8);
      ctx.fillRect(dx + 4, dy + 4, 8, 5);
      if (col % 2 === 0 && themeName === "meadow") {
        ctx.fillStyle = "#ffd447";
        ctx.fillRect(dx + 5, dy + 9, 2, 2);
        ctx.fillStyle = "#ff5e84";
        ctx.fillRect(dx + 10, dy + 11, 2, 2);
      }
    } else if (themeName === "cavern") {
      ctx.fillStyle = "#2ee6d6";
      ctx.fillRect(dx + 4, dy + 7, 3, 9);
      ctx.fillRect(dx + 9, dy + 10, 3, 6);
      ctx.fillStyle = "#b5fff8";
      ctx.fillRect(dx + 5, dy + 7, 1, 5);
    } else {
      // Torch for lava & castle!
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(dx + 7, dy + 6, 2, 10);
      var f = Math.floor(worldTime * 10 + col) % 2;
      ctx.fillStyle = "#ff6b1a";
      ctx.fillRect(dx + 5, dy + 1 + f, 6, 5);
      ctx.fillStyle = "#ffe55c";
      ctx.fillRect(dx + 6, dy + 2 + f, 4, 3);
    }
  }

  function renderSigns(cx, cy) {
    for (var i = 0; i < level.signs.length; i++) {
      var s = level.signs[i];
      var sx = s.col * TILE - cx;
      var sy = s.row * TILE - cy;
      // Draw wooden pixel sign
      ctx.fillStyle = "#6e4726";
      ctx.fillRect(sx + 6, sy + 9, 4, 7);
      ctx.fillStyle = "#b57b42";
      ctx.fillRect(sx + 1, sy + 2, 14, 8);
      ctx.fillStyle = "#fff1c7";
      ctx.fillRect(sx + 3, sy + 4, 10, 1);
      ctx.fillRect(sx + 3, sy + 7, 8, 1);

      if (Math.abs(player.x - s.col * TILE) < 92) {
        var txt = global.I18N.t(s.key);
        ctx.font = "bold 9px 'Microsoft YaHei', 'PingFang SC', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
        var w = Math.max(40, ctx.measureText(txt).width + 12);
        var bx = Math.max(4, Math.min(VIEW_W - w - 4, sx + 8 - w / 2));
        var by = Math.max(8, sy - 22);
        ctx.fillStyle = "rgba(15, 21, 38, 0.85)";
        ctx.fillRect(bx, by, w, 16);
        ctx.strokeStyle = "#ffd447";
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 15);
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(txt, bx + w / 2, by + 11);
      }
    }
  }

  function renderWarpPipeMarkers(cx, cy) {
    var bob = Math.round(Math.sin(worldTime * 5) * 2);
    if (!inSecretRoom && level.warpPipes) {
      for (var i = 0; i < level.warpPipes.length; i++) {
        var wp = level.warpPipes[i];
        var px = wp.col * TILE + 16 - cx;
        var py = wp.topRow * TILE - 12 + bob - cy;
        ctx.fillStyle = "#ffd447";
        ctx.fillRect(px - 2, py, 4, 5);
        ctx.fillRect(px - 5, py + 4, 10, 2);
        ctx.fillRect(px - 3, py + 6, 6, 2);
        ctx.fillRect(px - 1, py + 8, 2, 2);
      }
    } else if (inSecretRoom && level.secretRoom) {
      var ex = level.secretRoom.exitPipeCol * TILE + 16 - cx;
      var ey = level.secretRoom.exitPipeTopRow * TILE - 12 + bob - cy;
      ctx.fillStyle = "#38d975";
      ctx.fillRect(ex - 1, ey, 2, 2);
      ctx.fillRect(ex - 3, ey + 2, 6, 2);
      ctx.fillRect(ex - 5, ey + 4, 10, 2);
      ctx.fillRect(ex - 2, ey + 6, 4, 5);
    }
  }

  function renderEnemy(bank, en, cx, cy) {
    var sprSet = bank.enemies[en.type];
    if (!sprSet) return;
    var face = en.dir >= 0 ? "R" : "L";
    var frameName = "walk1";

    if (!en.alive) {
      frameName = "squish";
    } else if (en.type === "beetle" && en.shell) {
      frameName = "shell";
    } else if (en.type === "bat") {
      frameName = Math.floor(en.animTime * 8) % 2 === 0 ? "fly1" : "fly2";
    } else if (en.type === "flame") {
      frameName = Math.floor(en.animTime * 10) % 2 === 0 ? "anim1" : "anim2";
    } else {
      frameName = Math.floor(en.animTime * 6) % 2 === 0 ? "walk1" : "walk2";
    }

    var img = sprSet[face][frameName] || sprSet[face].walk1;
    var dx = Math.round(en.x - cx) - Math.floor((img.width - en.w) / 2);
    var dy = Math.round(en.y - cy) + (en.h - img.height);
    ctx.drawImage(img, dx, dy);
  }

  function renderBoss(bank, cx, cy) {
    var flashing = boss.invulnTimer > 0 && Math.floor(worldTime * 18) % 2 === 0;
    var face = boss.dir >= 0 ? "R" : "L";
    var frame = boss.invulnTimer > 0 ? "hurt" : (Math.floor(boss.animTime * 6) % 2 === 0 ? "walk1" : "walk2");
    var img = bank.enemies.boss[face][frame];
    var dx = Math.round(boss.x - cx);
    var dy = Math.round(boss.y - cy);
    if (flashing) ctx.globalAlpha = 0.45;
    ctx.drawImage(img, dx, dy);
    ctx.globalAlpha = 1;

    // Floating Boss HP pips
    var barW = boss.maxHp * 10;
    var bx = dx + Math.floor(boss.w / 2 - barW / 2);
    var by = dy - 9;
    ctx.fillStyle = "#101422";
    ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
    for (var i = 0; i < boss.maxHp; i++) {
      ctx.fillStyle = i < boss.hp ? "#ff3d5e" : "#3a3f57";
      ctx.fillRect(bx + i * 10 + 1, by, 8, 4);
    }
  }

  function renderPlayer(bank, cx, cy) {
    if (player.invulnTimer > 0 && gameState === "PLAYING" && Math.floor(worldTime * 18) % 2 === 0) {
      return;
    }

    var face = player.dir >= 0 ? "R" : "L";
    var frame = "idle1";
    if (gameState === "DYING") {
      frame = "hurt";
    } else if (gameState === "CLEARING") {
      frame = "win";
    } else if (!player.onGround) {
      frame = player.vy < 0 ? "jump" : "fall";
    } else if (Math.abs(player.vx) > 15) {
      var fIdx = Math.floor(player.animTime * 9) % 3;
      frame = fIdx === 0 ? "walk1" : fIdx === 1 ? "walk2" : "walk3";
    } else {
      frame = Math.floor(worldTime * 2) % 2 === 0 ? "idle1" : "idle2";
    }

    var img = bank.hero[face][frame] || bank.hero[face].idle1;
    var dx = Math.round(player.x - cx) - Math.floor((img.width - player.w) / 2);
    var dy = Math.round(player.y - cy) + (player.h - img.height);

    // Starlight Invincibility Aura!
    if (player.starTimer > 0) {
      var auraCols = ["#ffd447", "#38d975", "#4db8ff", "#ff6bd6"];
      ctx.strokeStyle = auraCols[Math.floor(worldTime * 16) % auraCols.length];
      ctx.lineWidth = 1.5;
      ctx.strokeRect(dx - 1, dy - 1, img.width + 2, img.height + 2);
    }

    ctx.drawImage(img, dx, dy);
  }

  function renderScreenBanner() {
    var msg = "";
    if (toastMsg.timer > 0 && toastMsg.key) {
      msg = global.I18N.t(toastMsg.key);
    } else if (player.nearWarpPipe) {
      msg = global.I18N.t(player.nearWarpPipe.isExit ? "toastPipeExitHint" : "toastPipeHint");
    }
    if (!msg) return;

    ctx.font = "bold 11px 'Microsoft YaHei', 'PingFang SC', 'Malgun Gothic', 'Apple SD Gothic Neo', sans-serif";
    var w = Math.max(96, ctx.measureText(msg).width + 20);
    var bx = Math.round((VIEW_W - w) / 2);
    var by = 10;
    ctx.fillStyle = "rgba(15, 20, 36, 0.88)";
    ctx.fillRect(bx, by, w, 20);
    ctx.strokeStyle = "#ffd447";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, w - 1, 19);
    ctx.fillStyle = "#ffd447";
    ctx.textAlign = "center";
    ctx.fillText(msg, VIEW_W / 2, by + 14);
  }

  // =========================================================================
  // Pause, Fullscreen, Input & Event Wiring
  // =========================================================================
  function togglePause() {
    if (gameState === "PLAYING") {
      gameState = "PAUSED";
      var info = global.I18N.getLevelInfo(currentLevelIdx);
      doc.getElementById("pause-level-name").textContent = info.code + " · " + info.name;
      showScreen("pause");
    } else if (gameState === "PAUSED") {
      gameState = "PLAYING";
      showScreen(null);
    }
  }

  function returnToMenu() {
    gameState = "MENU";
    global.AudioEngine.stopBgm(false);
    hudBar.classList.add("hidden");
    refreshMenuMeta();
    showScreen("menu");
  }

  function toggleFullscreen() {
    if (doc.fullscreenElement || doc.webkitFullscreenElement) {
      if (doc.exitFullscreen) doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
    } else {
      if (shellEl.requestFullscreen) shellEl.requestFullscreen().catch(function () {});
      else if (shellEl.webkitRequestFullscreen) shellEl.webkitRequestFullscreen();
    }
  }

  function bindKeyboard() {
    global.addEventListener("keydown", function (e) {
      global.AudioEngine.unlock();
      var code = e.code;

      if (code === "ArrowLeft" || code === "KeyA") {
        keys.left = true;
      } else if (code === "ArrowRight" || code === "KeyD") {
        keys.right = true;
      } else if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
        if (gameState === "PLAYING") e.preventDefault();
        keys.jumpHeld = true;
        keys.up = true;
      } else if (code === "ArrowDown" || code === "KeyS") {
        if (gameState === "PLAYING") e.preventDefault();
        keys.down = true;
      } else if (code === "Escape" || code === "KeyP") {
        if (gameState === "PLAYING" || gameState === "PAUSED") {
          e.preventDefault();
          togglePause();
        }
      }
    });

    global.addEventListener("keyup", function (e) {
      var code = e.code;
      if (code === "ArrowLeft" || code === "KeyA") {
        keys.left = false;
      } else if (code === "ArrowRight" || code === "KeyD") {
        keys.right = false;
      } else if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
        keys.jumpHeld = false;
        keys.up = false;
      } else if (code === "ArrowDown" || code === "KeyS") {
        keys.down = false;
      }
    });

    global.addEventListener("blur", function () {
      keys.left = false;
      keys.right = false;
      keys.jumpHeld = false;
      keys.up = false;
      keys.down = false;
    });
  }

  function bindTouchControls() {
    var hasTouch = ("ontouchstart" in global) || (global.navigator.maxTouchPoints > 0);
    if (hasTouch) {
      touchControlsEl.classList.remove("hidden");
    }

    function wireTouch(btnId, keyName) {
      var btn = doc.getElementById(btnId);
      if (!btn) return;
      var setVal = function (val) {
        global.AudioEngine.unlock();
        if (keyName === "jump") keys.jumpHeld = val;
        else keys[keyName] = val;
        btn.classList.toggle("pressed", val);
      };
      btn.addEventListener("touchstart", function (e) { e.preventDefault(); setVal(true); }, { passive: false });
      btn.addEventListener("touchend", function (e) { e.preventDefault(); setVal(false); }, { passive: false });
      btn.addEventListener("touchcancel", function () { setVal(false); });
      btn.addEventListener("mousedown", function () { setVal(true); });
      btn.addEventListener("mouseup", function () { setVal(false); });
      btn.addEventListener("mouseleave", function () { setVal(false); });
    }

    wireTouch("touch-left", "left");
    wireTouch("touch-right", "right");
    wireTouch("touch-down", "down");
    wireTouch("touch-jump", "jump");

    global.addEventListener("touchstart", function onFirstTouch() {
      touchControlsEl.classList.remove("hidden");
      global.removeEventListener("touchstart", onFirstTouch);
    }, { passive: true });
  }

  function bindUIButtons() {
    // Language switchers (Menu, Pause, HUD)
    doc.getElementById("btn-lang-zh").addEventListener("click", function () { global.I18N.setLang("zh"); });
    doc.getElementById("btn-lang-ko").addEventListener("click", function () { global.I18N.setLang("ko"); });
    doc.getElementById("btn-pause-lang-zh").addEventListener("click", function () { global.I18N.setLang("zh"); });
    doc.getElementById("btn-pause-lang-ko").addEventListener("click", function () { global.I18N.setLang("ko"); });
    doc.getElementById("btn-hud-lang").addEventListener("click", function () { global.I18N.toggleLang(); });

    // BGM & SFX toggles
    ["btn-hud-bgm", "btn-menu-bgm", "btn-pause-bgm"].forEach(function (id) {
      doc.getElementById(id).addEventListener("click", function () {
        global.AudioEngine.unlock();
        global.AudioEngine.toggleBgm();
        updateAudioButtons();
      });
    });
    ["btn-hud-sfx", "btn-menu-sfx", "btn-pause-sfx"].forEach(function (id) {
      doc.getElementById(id).addEventListener("click", function () {
        global.AudioEngine.unlock();
        global.AudioEngine.toggleSfx();
        updateAudioButtons();
      });
    });

    // Fullscreen toggles
    ["btn-hud-full", "btn-menu-full", "btn-pause-full"].forEach(function (id) {
      doc.getElementById(id).addEventListener("click", toggleFullscreen);
    });
    doc.addEventListener("fullscreenchange", updateAudioButtons);
    doc.addEventListener("webkitfullscreenchange", updateAudioButtons);

    // Main Menu navigation
    doc.getElementById("btn-start-game").addEventListener("click", function () {
      global.AudioEngine.unlock();
      startCampaignAt(0, true);
    });
    doc.getElementById("btn-level-select").addEventListener("click", function () {
      renderLevelCards();
      showScreen("levels");
    });
    doc.getElementById("btn-guide").addEventListener("click", function () {
      showScreen("guide");
    });
    doc.getElementById("btn-levels-back").addEventListener("click", function () {
      showScreen(gameState === "PAUSED" ? "pause" : "menu");
    });
    doc.getElementById("btn-guide-back").addEventListener("click", function () {
      showScreen("menu");
    });

    // Pause Menu
    doc.getElementById("btn-hud-pause").addEventListener("click", togglePause);
    doc.getElementById("btn-resume").addEventListener("click", togglePause);
    doc.getElementById("btn-pause-restart").addEventListener("click", function () {
      score = levelEntrySnapshot.score;
      coins = levelEntrySnapshot.coins;
      lives = levelEntrySnapshot.lives;
      loadLevel(currentLevelIdx, false);
    });
    doc.getElementById("btn-pause-levels").addEventListener("click", function () {
      renderLevelCards();
      showScreen("levels");
    });
    doc.getElementById("btn-pause-menu").addEventListener("click", returnToMenu);

    // Level Clear Overlay
    doc.getElementById("btn-next-level").addEventListener("click", function () {
      if (currentLevelIdx + 1 < global.LEVELS.length) {
        loadLevel(currentLevelIdx + 1, false);
      }
    });
    doc.getElementById("btn-clear-replay").addEventListener("click", function () {
      score = levelEntrySnapshot.score;
      coins = levelEntrySnapshot.coins;
      lives = levelEntrySnapshot.lives;
      loadLevel(currentLevelIdx, false);
    });
    doc.getElementById("btn-clear-menu").addEventListener("click", returnToMenu);

    // Game Over Overlay
    doc.getElementById("btn-retry-level").addEventListener("click", function () {
      score = levelEntrySnapshot.score;
      coins = levelEntrySnapshot.coins;
      lives = 3;
      loadLevel(currentLevelIdx, false);
    });
    doc.getElementById("btn-restart-campaign").addEventListener("click", function () {
      startCampaignAt(0, true);
    });
    doc.getElementById("btn-over-menu").addEventListener("click", returnToMenu);

    // Grand Victory Overlay
    doc.getElementById("btn-win-replay").addEventListener("click", function () {
      startCampaignAt(0, true);
    });
    doc.getElementById("btn-win-levels").addEventListener("click", function () {
      hudBar.classList.add("hidden");
      gameState = "MENU";
      renderLevelCards();
      showScreen("levels");
    });
    doc.getElementById("btn-win-menu").addEventListener("click", returnToMenu);
  }

  // =========================================================================
  // Main Animation Loop (Fixed 60Hz Physics Accumulator)
  // =========================================================================
  var lastTs = 0;
  var accumulator = 0;

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    var delta = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (gameState === "MENU") {
      worldTime += delta;
    } else if (gameState !== "PAUSED") {
      accumulator += delta;
      while (accumulator >= FIXED_DT) {
        stepPhysics(FIXED_DT);
        accumulator -= FIXED_DT;
      }
    }

    render();
    global.requestAnimationFrame(loop);
  }

  // =========================================================================
  // Boot
  // =========================================================================
  function init() {
    global.Sprites.init();
    global.I18N.applyDOM();
    global.I18N.onChange(function () {
      updateAudioButtons();
      renderLevelCards();
      updateHUD();
      if (gameState === "PAUSED" || gameState === "CLEAR") {
        var info = global.I18N.getLevelInfo(currentLevelIdx);
        var pName = doc.getElementById("pause-level-name");
        var cName = doc.getElementById("clear-level-name");
        if (pName) pName.textContent = info.code + " · " + info.name;
        if (cName) cName.textContent = info.code + " · " + info.name;
      }
    });

    bindKeyboard();
    bindTouchControls();
    bindUIButtons();
    updateAudioButtons();
    refreshMenuMeta();
    showScreen("menu");

    global.requestAnimationFrame(loop);
  }

  init();
})(window);
