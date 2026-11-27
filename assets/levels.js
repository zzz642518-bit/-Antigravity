/* ==========================================================================
   5 Complete Handcrafted Levels + Secret Bonus Chambers
   Every level has 20 rows (tile size 16px = 320px height).
   Gaps <= 4 tiles without platform; climbs <= 3 tiles without spring/platform.
   ========================================================================== */
(function (global) {
  "use strict";

  // Helper to construct a 20-row grid cleanly from sparse overlays or full strings
  function normalizeGrid(rows) {
    var width = 0;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].length > width) width = rows[i].length;
    }
    var out = [];
    for (var r = 0; r < rows.length; r++) {
      var line = rows[r];
      while (line.length < width) line += ".";
      out.push(line.split(""));
    }
    return { width: width, height: rows.length, grid: out };
  }

  // Helper to stamp strings onto an empty 20xW grid for super clean readable maps
  function createCanvasGrid(width, height) {
    var grid = [];
    for (var r = 0; r < height; r++) {
      var row = [];
      for (var c = 0; c < width; c++) row.push(".");
      grid.push(row);
    }
    return grid;
  }

  function fillRect(grid, c0, r0, w, h, ch) {
    for (var r = r0; r < r0 + h; r++) {
      if (!grid[r]) continue;
      for (var c = c0; c < c0 + w; c++) {
        if (c >= 0 && c < grid[r].length) grid[r][c] = ch;
      }
    }
  }

  function putRow(grid, c0, r, str) {
    if (!grid[r]) return;
    for (var i = 0; i < str.length; i++) {
      var c = c0 + i;
      if (c >= 0 && c < grid[r].length && str[i] !== " ") {
        grid[r][c] = str[i];
      }
    }
  }

  function putPipe(grid, c, topRow, bottomRow) {
    putRow(grid, c, topRow, "[]");
    for (var r = topRow + 1; r <= bottomRow; r++) {
      putRow(grid, c, r, "{}");
    }
  }

  // =========================================================================
  // LEVEL 1: VERDANT MEADOW (Tutorial + Secret Pipe + Meadow Platforming)
  // =========================================================================
  function buildLevel1() {
    var W = 156, H = 20;
    var g = createCanvasGrid(W, H);

    // Base ground with 3 small safe gaps
    fillRect(g, 0, 16, 42, 4, "#");
    fillRect(g, 45, 16, 36, 4, "#");
    fillRect(g, 84, 16, 30, 4, "#");
    fillRect(g, 118, 16, 38, 4, "#");

    // Intro coin trail & blocks
    putRow(g, 8, 13, "ooo");
    putRow(g, 14, 12, "B?B?B");
    putRow(g, 16, 8, "?"); // high bonus above middle
    putRow(g, 15, 11, "ooo");

    // Decorative meadow bushes & flowers
    putRow(g, 4, 15, "d");
    putRow(g, 20, 15, "dd");
    putRow(g, 52, 15, "d");
    putRow(g, 92, 15, "dd");
    putRow(g, 130, 15, "d");

    // First small pipe (jump tutorial) & Warp Pipe #1
    putPipe(g, 26, 14, 15);
    putRow(g, 26, 11, "oo");

    putPipe(g, 35, 13, 15); // Warp pipe at col 35!
    putRow(g, 39, 12, "H"); // Hidden clover near warp pipe!

    // Bridge over first small pit (42..44 = 3 tiles)
    putRow(g, 42, 13, "ooo");

    // Second section: bricks, coins, spring pad to sky coins
    putRow(g, 50, 12, "BB?BB");
    putRow(g, 58, 15, "^"); // bounce spring!
    putRow(g, 56, 9, "====");
    putRow(g, 56, 8, "oooo");
    putRow(g, 61, 6, "G"); // High emerald reachable via spring + platform!

    // Stair step & elevated platforms
    fillRect(g, 67, 15, 4, 1, "M");
    fillRect(g, 69, 14, 2, 1, "M");
    putRow(g, 73, 12, "B?B");
    putRow(g, 77, 15, "C"); // Mid-level Checkpoint!

    // Pit 81..83 (3 tiles)
    putRow(g, 81, 13, "ooo");

    // Section 3: moving platform route & high coins
    putRow(g, 87, 13, "===");
    putRow(g, 87, 12, "ooo");
    putRow(g, 95, 11, "H"); // Hidden star powerup!
    putRow(g, 99, 12, "B?B");
    putPipe(g, 107, 13, 15); // Return pipe exit / obstacle

    // Pit 114..117 (4 tiles, with moving platform helper!)
    // Staircase up to final flag
    fillRect(g, 123, 15, 6, 1, "M");
    fillRect(g, 125, 14, 4, 1, "M");
    fillRect(g, 127, 13, 2, 1, "M");
    putRow(g, 129, 10, "ooo");

    // Goal Flagpole
    g[15][144] = "F";
    fillRect(g, 148, 13, 4, 3, "M"); // Small shrine backdrop

    return {
      id: 0,
      theme: "meadow",
      spawn: { col: 3, row: 14 },
      width: W,
      height: H,
      grid: g,
      blockItems: {
        "15,12": "heart",
        "17,12": "coin",
        "16,8": "star",
        "39,12": "clover",
        "52,12": "coin",
        "74,12": "heart",
        "95,11": "star",
        "100,12": "coin"
      },
      movingPlatforms: [
        { col: 113.5, row: 14, w: 3, rangeX: 2.5, rangeY: 0, speed: 1.5 }
      ],
      enemies: [
        { type: "puff", col: 18, row: 15, minCol: 11, maxCol: 24 },
        { type: "puff", col: 31, row: 15, minCol: 28, maxCol: 34 },
        { type: "puff", col: 54, row: 15, minCol: 46, maxCol: 57 },
        { type: "beetle", col: 64, row: 15, minCol: 60, maxCol: 66 },
        { type: "puff", col: 91, row: 15, minCol: 85, maxCol: 98 },
        { type: "beetle", col: 103, row: 15, minCol: 99, maxCol: 106 },
        { type: "puff", col: 121, row: 15, minCol: 118, maxCol: 123 },
        { type: "puff", col: 135, row: 15, minCol: 130, maxCol: 142 }
      ],
      signs: [
        { col: 5, row: 15, key: "signMove" },
        { col: 13, row: 15, key: "signStomp" },
        { col: 34, row: 15, key: "signPipe" }
      ],
      warpPipes: [
        { col: 35, topRow: 13, toSecret: true, returnCol: 107, returnRow: 12 }
      ],
      secretRoom: buildSecretRoom("cavern", "meadow_secret")
    };
  }

  // =========================================================================
  // LEVEL 2: SHADOW CAVERN (Underground, Hidden Blocks, Bats & Beetles)
  // =========================================================================
  function buildLevel2() {
    var W = 166, H = 20;
    var g = createCanvasGrid(W, H);

    // Cavern ceiling roof with natural openings
    fillRect(g, 0, 0, W, 2, "#");
    fillRect(g, 28, 2, 12, 1, "#");
    fillRect(g, 64, 2, 16, 1, "#");
    fillRect(g, 112, 2, 14, 1, "#");

    // Cavern ground segments
    fillRect(g, 0, 16, 32, 4, "#");
    fillRect(g, 35, 16, 28, 4, "#");
    fillRect(g, 67, 15, 22, 5, "#");
    fillRect(g, 93, 16, 30, 4, "#");
    fillRect(g, 127, 16, 39, 4, "#");

    // Crystal decorations
    putRow(g, 6, 15, "d");
    putRow(g, 21, 15, "dd");
    putRow(g, 43, 15, "d");
    putRow(g, 74, 14, "dd");
    putRow(g, 108, 15, "d");
    putRow(g, 138, 15, "dd");

    // Early cavern blocks + hidden block staircase to upper secret gem shelf!
    putRow(g, 10, 13, "oo");
    putRow(g, 14, 13, "B?B");
    putRow(g, 19, 13, "H"); // Hidden block #1
    putRow(g, 22, 10, "====");
    putRow(g, 22, 9, "oGo");

    // Pit 32..34 (3 tiles) with spikes below in recessed pit
    fillRect(g, 32, 19, 3, 1, "X");
    putRow(g, 32, 13, "ooo");

    // Mid-cavern double tier
    putRow(g, 39, 13, "===");
    putRow(g, 45, 10, "B?B?B");
    putRow(g, 47, 7, "H"); // Hidden 1-UP!
    putPipe(g, 55, 13, 15); // Warp pipe to secret cavern treasury!
    putRow(g, 60, 15, "^"); // Spring to cross wide pit & reach elevated plateau 67

    // Pit 63..66 (4 tiles)
    putRow(g, 63, 11, "ooo");

    // Elevated cavern shelf (row 15) + Checkpoint
    putRow(g, 70, 11, "B?B");
    putRow(g, 78, 14, "C"); // Checkpoint!
    putRow(g, 83, 12, "===");
    putRow(g, 83, 11, "ooo");

    // Pit 89..92 (4 tiles, moving lift assists)
    // Lower spike hazard pocket with overhead bridge
    fillRect(g, 99, 15, 6, 1, "X");
    putRow(g, 98, 13, "========");
    putRow(g, 100, 12, "oooo");
    putRow(g, 101, 9, "?");
    putRow(g, 112, 12, "B?B");
    putRow(g, 114, 8, "H"); // Hidden Starlight!
    putPipe(g, 119, 13, 15); // Return pipe

    // Pit 123..126 (4 tiles)
    putRow(g, 123, 12, "ooo");

    // Final cavern stretch with stone pillars & goal
    fillRect(g, 131, 14, 3, 2, "M");
    fillRect(g, 137, 13, 3, 3, "M");
    putRow(g, 137, 11, "ooo");
    putRow(g, 144, 12, "B?B");
    g[15][154] = "F";
    fillRect(g, 158, 13, 4, 3, "M");

    return {
      id: 1,
      theme: "cavern",
      spawn: { col: 3, row: 14 },
      width: W,
      height: H,
      grid: g,
      blockItems: {
        "15,13": "heart",
        "19,13": "coin",
        "46,10": "coin",
        "48,10": "heart",
        "47,7": "clover",
        "71,11": "star",
        "101,9": "coin",
        "113,12": "heart",
        "114,8": "star",
        "145,12": "gem"
      },
      movingPlatforms: [
        { col: 89.5, row: 14, w: 3, rangeX: 2.0, rangeY: 0, speed: 1.7 },
        { col: 123.5, row: 13, w: 3, rangeX: 0, rangeY: 2.0, speed: 1.5 }
      ],
      enemies: [
        { type: "beetle", col: 16, row: 15, minCol: 10, maxCol: 26 },
        { type: "bat", col: 28, row: 9, minCol: 24, maxCol: 34 },
        { type: "puff", col: 44, row: 15, minCol: 36, maxCol: 53 },
        { type: "bat", col: 50, row: 7, minCol: 45, maxCol: 58 },
        { type: "beetle", col: 72, row: 14, minCol: 67, maxCol: 76 },
        { type: "bat", col: 85, row: 8, minCol: 80, maxCol: 92 },
        { type: "beetle", col: 96, row: 15, minCol: 93, maxCol: 98 },
        { type: "puff", col: 110, row: 15, minCol: 106, maxCol: 118 },
        { type: "bat", col: 134, row: 9, minCol: 128, maxCol: 143 },
        { type: "beetle", col: 147, row: 15, minCol: 141, maxCol: 152 }
      ],
      signs: [
        { col: 17, row: 15, key: "signCaveHidden" },
        { col: 54, row: 15, key: "signPipe" }
      ],
      warpPipes: [
        { col: 55, topRow: 13, toSecret: true, returnCol: 119, returnRow: 12 }
      ],
      secretRoom: buildSecretRoom("cavern", "cavern_secret")
    };
  }

  // =========================================================================
  // LEVEL 3: SKYLINE SPIRE (High-Altitude Floating Islands, Springs & Lifts)
  // =========================================================================
  function buildLevel3() {
    var W = 172, H = 20;
    var g = createCanvasGrid(W, H);

    // Floating island islands instead of continuous floor!
    fillRect(g, 0, 16, 20, 4, "#");
    fillRect(g, 23, 15, 11, 2, "#");
    fillRect(g, 37, 13, 10, 2, "#");
    fillRect(g, 51, 15, 14, 2, "#");
    fillRect(g, 72, 14, 15, 2, "#");
    fillRect(g, 97, 15, 14, 2, "#");
    fillRect(g, 121, 14, 14, 2, "#");
    fillRect(g, 145, 16, 27, 4, "#");

    // Sky decorations
    putRow(g, 5, 15, "d");
    putRow(g, 26, 14, "d");
    putRow(g, 55, 14, "d");
    putRow(g, 152, 15, "dd");

    // Island 1 -> 2
    putRow(g, 8, 13, "ooo");
    putRow(g, 13, 12, "B?B");
    putRow(g, 18, 15, "^"); // Spring jump onto Island 2!

    // Island 2 & 3
    putRow(g, 25, 11, "B?B");
    putRow(g, 30, 11, "H"); // Hidden heart/star
    putRow(g, 39, 10, "====");
    putRow(g, 39, 9, "oGo");
    putRow(g, 45, 12, "^"); // High arc to Island 4

    // Island 4 + Warp Pipe in the clouds!
    putRow(g, 54, 11, "B?B");
    putPipe(g, 61, 12, 14); // Warp pipe!

    // Gap 65..71 bridged by moving platform!
    // Island 5: Checkpoint + high cloud path
    putRow(g, 74, 13, "C"); // Checkpoint
    putRow(g, 78, 10, "=====");
    putRow(g, 79, 9, "ooo");
    putRow(g, 83, 13, "^"); // Spring to upper cloud bridge

    // Gap 87..96 bridged by two moving platforms (88 & 93)
    putRow(g, 91, 8, "B?B"); // Reward reachable from moving platform!

    // Island 6: Sky tower steps + secret hidden blocks
    putRow(g, 100, 11, "H"); // Hidden 1-UP!
    putRow(g, 104, 11, "B?B");
    putPipe(g, 108, 12, 14); // Return pipe

    // Gap 111..120 bridged by vertical & horizontal lifts
    // Island 7: Precision stepping stones + enemy patrol
    putRow(g, 124, 11, "====");
    putRow(g, 125, 10, "oGo");
    putRow(g, 133, 13, "^"); // Spring over gap 135..144 (with platform helper!)

    // Final sky plaza
    fillRect(g, 149, 14, 3, 2, "M");
    putRow(g, 154, 12, "B?B");
    g[15][161] = "F";
    fillRect(g, 165, 13, 4, 3, "M");

    return {
      id: 2,
      theme: "sky",
      spawn: { col: 3, row: 14 },
      width: W,
      height: H,
      grid: g,
      blockItems: {
        "14,12": "heart",
        "26,11": "coin",
        "30,11": "star",
        "55,11": "heart",
        "92,8": "star",
        "100,11": "clover",
        "105,11": "heart",
        "155,12": "gem"
      },
      movingPlatforms: [
        { col: 66.5, row: 14, w: 3, rangeX: 2.5, rangeY: 0, speed: 1.8 },
        { col: 88, row: 13, w: 3, rangeX: 1.8, rangeY: 0, speed: 1.7 },
        { col: 93, row: 14, w: 3, rangeX: 1.8, rangeY: 0, speed: -1.7 },
        { col: 113, row: 13, w: 3, rangeX: 0, rangeY: 2.5, speed: 1.6 },
        { col: 117.5, row: 14, w: 3, rangeX: 2.0, rangeY: 0, speed: 1.8 },
        { col: 138.5, row: 14, w: 3, rangeX: 3.0, rangeY: 0, speed: 2.0 }
      ],
      enemies: [
        { type: "puff", col: 12, row: 15, minCol: 8, maxCol: 17 },
        { type: "bat", col: 28, row: 8, minCol: 22, maxCol: 36 },
        { type: "beetle", col: 41, row: 12, minCol: 37, maxCol: 44 },
        { type: "bat", col: 58, row: 8, minCol: 51, maxCol: 65 },
        { type: "puff", col: 79, row: 13, minCol: 75, maxCol: 85 },
        { type: "bat", col: 94, row: 7, minCol: 88, maxCol: 99 },
        { type: "beetle", col: 103, row: 14, minCol: 97, maxCol: 107 },
        { type: "bat", col: 126, row: 7, minCol: 120, maxCol: 134 },
        { type: "spiky", col: 128, row: 13, minCol: 122, maxCol: 132 },
        { type: "beetle", col: 153, row: 15, minCol: 152, maxCol: 159 }
      ],
      signs: [
        { col: 10, row: 15, key: "signSkyPlatform" },
        { col: 60, row: 14, key: "signPipe" }
      ],
      warpPipes: [
        { col: 61, topRow: 12, toSecret: true, returnCol: 108, returnRow: 11 }
      ],
      secretRoom: buildSecretRoom("sky", "sky_secret")
    };
  }

  // =========================================================================
  // LEVEL 4: MOLTEN CALDERA (Volcanic Lava Pools, Flame Jumpers & Spikes)
  // =========================================================================
  function buildLevel4() {
    var W = 176, H = 20;
    var g = createCanvasGrid(W, H);

    // Fill lava pit floor across the bottom (row 18..19) where ground isn't solid!
    fillRect(g, 0, 18, W, 2, "~");

    // Basalt shore & stepping rock platforms
    fillRect(g, 0, 16, 22, 4, "#");
    fillRect(g, 25, 15, 7, 5, "#");
    fillRect(g, 35, 14, 8, 6, "#");
    fillRect(g, 46, 16, 20, 4, "#");
    fillRect(g, 76, 15, 18, 5, "#");
    fillRect(g, 102, 16, 18, 4, "#");
    fillRect(g, 130, 15, 12, 5, "#");
    fillRect(g, 146, 16, 30, 4, "#");

    // Volcanic crystals / torches
    putRow(g, 5, 15, "d");
    putRow(g, 48, 15, "d");
    putRow(g, 82, 14, "d");
    putRow(g, 149, 15, "dd");

    // Intro basalt area
    putRow(g, 9, 12, "B?B");
    putRow(g, 15, 12, "H"); // Hidden heart
    putRow(g, 18, 15, "ooo");

    // Stepping islands over lava (gaps 22..24 = 3, 32..34 = 3, 43..45 = 3)
    putRow(g, 27, 11, "ooo");
    putRow(g, 37, 10, "B?B");

    // Middle volcanic fortress ruins
    putRow(g, 50, 13, "====");
    putRow(g, 51, 12, "ooo");
    fillRect(g, 56, 15, 2, 1, "X"); // Avoidable spike strip
    putRow(g, 55, 11, "B?B?B");
    putPipe(g, 62, 13, 15); // Secret magma vault pipe!

    // Wide magma river 66..75 (crossed via moving basalt ferries!)
    // Island 76..93: Checkpoint + high spring path
    putRow(g, 77, 14, "C"); // Checkpoint!
    putRow(g, 84, 11, "B?B");
    putRow(g, 89, 14, "^"); // Spring jump over lava gap 94..101 (with bridge!)
    putRow(g, 94, 10, "====");
    putRow(g, 95, 9, "oGo");

    // Island 102..119: Spiked enemies & flame corridor
    putRow(g, 105, 12, "B?B");
    putRow(g, 109, 11, "H"); // Hidden Starlight Cloak!
    putPipe(g, 114, 13, 15); // Return pipe

    // Lava river 120..129 with 2 ferries
    // Island 130..141
    putRow(g, 133, 12, "====");
    putRow(g, 134, 11, "ooo");

    // Final lava gap 142..145 (4 tiles) -> Final ridge
    fillRect(g, 150, 14, 3, 2, "M");
    fillRect(g, 153, 13, 2, 3, "M");
    putRow(g, 157, 12, "B?B");
    g[15][165] = "F";
    fillRect(g, 169, 13, 4, 3, "M");

    return {
      id: 3,
      theme: "lava",
      spawn: { col: 3, row: 14 },
      width: W,
      height: H,
      grid: g,
      blockItems: {
        "10,12": "heart",
        "15,12": "heart",
        "38,10": "star",
        "56,11": "coin",
        "58,11": "heart",
        "85,11": "clover",
        "106,12": "heart",
        "109,11": "star",
        "158,12": "gem"
      },
      movingPlatforms: [
        { col: 68, row: 14, w: 3, rangeX: 2.5, rangeY: 0, speed: 1.9 },
        { col: 72.5, row: 13, w: 3, rangeX: 2.0, rangeY: 0, speed: -1.9 },
        { col: 98, row: 14, w: 3, rangeX: 2.5, rangeY: 0, speed: 1.8 },
        { col: 122, row: 14, w: 3, rangeX: 2.2, rangeY: 0, speed: 2.0 },
        { col: 126.5, row: 13, w: 3, rangeX: 2.2, rangeY: 0, speed: -2.0 }
      ],
      enemies: [
        { type: "spiky", col: 14, row: 15, minCol: 9, maxCol: 20 },
        { type: "flame", col: 23, row: 17, minCol: 23, maxCol: 23, jumpPower: 410 },
        { type: "beetle", col: 28, row: 14, minCol: 25, maxCol: 31 },
        { type: "flame", col: 33, row: 17, minCol: 33, maxCol: 33, jumpPower: 420 },
        { type: "flame", col: 44, row: 17, minCol: 44, maxCol: 44, jumpPower: 415 },
        { type: "spiky", col: 52, row: 15, minCol: 47, maxCol: 55 },
        { type: "bat", col: 70, row: 9, minCol: 65, maxCol: 76 },
        { type: "spiky", col: 83, row: 14, minCol: 79, maxCol: 88 },
        { type: "flame", col: 96, row: 17, minCol: 96, maxCol: 96, jumpPower: 430 },
        { type: "spiky", col: 107, row: 15, minCol: 102, maxCol: 113 },
        { type: "bat", col: 125, row: 8, minCol: 120, maxCol: 130 },
        { type: "beetle", col: 135, row: 14, minCol: 130, maxCol: 140 },
        { type: "flame", col: 143, row: 17, minCol: 143, maxCol: 143, jumpPower: 420 },
        { type: "spiky", col: 158, row: 15, minCol: 155, maxCol: 163 }
      ],
      signs: [
        { col: 6, row: 15, key: "signLavaDanger" },
        { col: 61, row: 15, key: "signPipe" }
      ],
      warpPipes: [
        { col: 62, topRow: 13, toSecret: true, returnCol: 114, returnRow: 12 }
      ],
      secretRoom: buildSecretRoom("lava", "lava_secret")
    };
  }

  // =========================================================================
  // LEVEL 5: CITADEL OF SHADOWS (Fortress Gauntlet + Boss Arena + Crown Goal)
  // =========================================================================
  function buildLevel5() {
    var W = 186, H = 20;
    var g = createCanvasGrid(W, H);

    // Fortress roof battlements & interior pillars
    fillRect(g, 0, 0, W, 2, "#");
    for (var bx = 4; bx < W - 4; bx += 8) {
      fillRect(g, bx, 2, 2, 1, "#");
    }

    // Lava moat floor under gaps
    fillRect(g, 0, 18, W, 2, "~");

    // Fortress stone floor segments
    fillRect(g, 0, 16, 30, 4, "#");
    fillRect(g, 33, 15, 16, 5, "#");
    fillRect(g, 52, 14, 16, 6, "#");
    fillRect(g, 78, 16, 26, 4, "#");
    fillRect(g, 114, 16, 22, 4, "#");
    // Final Boss Arena + Victory Throne Terrace (139..185)
    fillRect(g, 139, 16, 47, 4, "#");

    // Fortress torches & banners
    putRow(g, 6, 15, "d");
    putRow(g, 20, 15, "d");
    putRow(g, 40, 14, "d");
    putRow(g, 84, 15, "dd");
    putRow(g, 120, 15, "d");
    putRow(g, 144, 15, "d");
    putRow(g, 164, 15, "d");

    // Section 1: Fortress Hallway
    putRow(g, 10, 12, "B?B?B");
    putRow(g, 17, 11, "H"); // Hidden Star!
    fillRect(g, 22, 15, 2, 1, "X");
    putRow(g, 21, 13, "====");
    putRow(g, 22, 12, "ooo");

    // Section 2: Elevated Gauntlet + Secret Armory Pipe
    putRow(g, 36, 11, "B?B");
    putRow(g, 43, 14, "^"); // Spring to high gem ledge
    putRow(g, 46, 9, "====");
    putRow(g, 47, 8, "oGo");
    putPipe(g, 56, 11, 13); // Secret Citadel Pipe
    putRow(g, 62, 10, "B?B");

    // Moat 68..77 with moving lifts
    // Section 3: Midpoint Checkpoint + Gauntlet
    putRow(g, 80, 15, "C"); // Checkpoint #1!
    fillRect(g, 87, 15, 2, 1, "X");
    putRow(g, 86, 13, "=====");
    putRow(g, 87, 12, "ooo");
    putRow(g, 88, 9, "?");
    putRow(g, 95, 12, "H"); // Hidden 1-UP Clover!
    putPipe(g, 99, 13, 15); // Return pipe

    // Moat 104..113 with vertical/horizontal lifts
    // Section 4: Pre-Boss Supply & Checkpoint #2
    putRow(g, 117, 15, "C"); // Pre-boss Checkpoint!
    putRow(g, 122, 12, "B?B?B"); // Contains Heart + Star!
    putRow(g, 127, 11, "H"); // Extra Heart!

    // Gap 136..138 (3 tiles) into Boss Arena
    // Boss Arena (140..167) with side helper platforms to leap & stomp the boss!
    fillRect(g, 140, 13, 2, 3, "M"); // Left arena parapet
    putRow(g, 145, 12, "====");
    putRow(g, 159, 12, "====");
    fillRect(g, 166, 13, 2, 3, "M"); // Right arena parapet

    // Royal Crown Goal Shrine behind boss arena
    putRow(g, 170, 13, "ooo");
    g[15][176] = "F";
    fillRect(g, 179, 12, 5, 4, "M"); // Grand castle altar

    return {
      id: 4,
      theme: "castle",
      spawn: { col: 3, row: 14 },
      width: W,
      height: H,
      grid: g,
      blockItems: {
        "11,12": "heart",
        "13,12": "coin",
        "17,11": "star",
        "37,11": "heart",
        "63,10": "star",
        "88,9": "heart",
        "95,12": "clover",
        "123,12": "heart",
        "125,12": "star",
        "127,11": "heart"
      },
      movingPlatforms: [
        { col: 70, row: 14, w: 3, rangeX: 2.5, rangeY: 0, speed: 2.0 },
        { col: 74.5, row: 13, w: 3, rangeX: 2.2, rangeY: 0, speed: -2.0 },
        { col: 106, row: 14, w: 3, rangeX: 2.2, rangeY: 0, speed: 2.1 },
        { col: 110.5, row: 13, w: 3, rangeX: 0, rangeY: 2.2, speed: 1.8 }
      ],
      enemies: [
        { type: "beetle", col: 14, row: 15, minCol: 8, maxCol: 20 },
        { type: "spiky", col: 27, row: 15, minCol: 24, maxCol: 29 },
        { type: "bat", col: 39, row: 8, minCol: 33, maxCol: 46 },
        { type: "spiky", col: 54, row: 13, minCol: 52, maxCol: 55 },
        { type: "beetle", col: 63, row: 13, minCol: 58, maxCol: 67 },
        { type: "flame", col: 72, row: 17, minCol: 72, maxCol: 72, jumpPower: 430 },
        { type: "spiky", col: 83, row: 15, minCol: 81, maxCol: 86 },
        { type: "bat", col: 93, row: 8, minCol: 88, maxCol: 98 },
        { type: "beetle", col: 101, row: 15, minCol: 98, maxCol: 103 },
        { type: "flame", col: 108, row: 17, minCol: 108, maxCol: 108, jumpPower: 430 },
        { type: "spiky", col: 124, row: 15, minCol: 119, maxCol: 133 }
      ],
      boss: {
        col: 154,
        row: 15,
        minCol: 143,
        maxCol: 164,
        hp: 3
      },
      signs: [
        { col: 55, row: 13, key: "signPipe" },
        { col: 131, row: 15, key: "signBossAhead" }
      ],
      warpPipes: [
        { col: 56, topRow: 11, toSecret: true, returnCol: 99, returnRow: 12 }
      ],
      secretRoom: buildSecretRoom("castle", "castle_secret")
    };
  }

  // =========================================================================
  // SECRET BONUS ROOM TEMPLATE (Reached via Warp Pipes!)
  // =========================================================================
  function buildSecretRoom(theme, roomId) {
    var W = 30, H = 20;
    var g = createCanvasGrid(W, H);
    fillRect(g, 0, 0, W, 2, "#");
    fillRect(g, 0, 2, 2, 14, "#");
    fillRect(g, W - 2, 2, 2, 14, "#");
    fillRect(g, 0, 16, W, 4, "#");

    // Coin vault rows + secret reward blocks + exit pipe!
    putRow(g, 7, 14, "oooooooooooo");
    putRow(g, 8, 11, "oooooooooo");
    putRow(g, 10, 10, "==G==G==");
    putRow(g, 12, 13, "B?B?B");
    putRow(g, 4, 15, "d");
    putRow(g, 20, 15, "d");

    // Exit pipe on right side (col 24..25)
    putPipe(g, 24, 13, 15);

    return {
      id: roomId,
      theme: theme,
      width: W,
      height: H,
      spawn: { col: 4, row: 14 },
      exitPipeCol: 24,
      exitPipeTopRow: 13,
      grid: g,
      blockItems: {
        "13,13": "clover",
        "15,13": "heart"
      }
    };
  }

  global.LEVELS = [
    buildLevel1(),
    buildLevel2(),
    buildLevel3(),
    buildLevel4(),
    buildLevel5()
  ];

  // Utility to clone level map cleanly on start/restart so mutations don't persist
  global.cloneLevelData = function (index) {
    var src = global.LEVELS[index];
    if (!src) return null;

    function cloneGrid(grid) {
      return grid.map(function (row) { return row.slice(); });
    }

    return {
      id: src.id,
      theme: src.theme,
      spawn: { col: src.spawn.col, row: src.spawn.row },
      width: src.width,
      height: src.height,
      grid: cloneGrid(src.grid),
      blockItems: Object.assign({}, src.blockItems),
      movingPlatforms: (src.movingPlatforms || []).map(function (p) { return Object.assign({}, p); }),
      enemies: (src.enemies || []).map(function (e) { return Object.assign({}, e); }),
      boss: src.boss ? Object.assign({}, src.boss) : null,
      signs: (src.signs || []).map(function (s) { return Object.assign({}, s); }),
      warpPipes: (src.warpPipes || []).map(function (wp) { return Object.assign({}, wp); }),
      secretRoom: src.secretRoom ? {
        id: src.secretRoom.id,
        theme: src.secretRoom.theme,
        width: src.secretRoom.width,
        height: src.secretRoom.height,
        spawn: { col: src.secretRoom.spawn.col, row: src.secretRoom.spawn.row },
        exitPipeCol: src.secretRoom.exitPipeCol,
        exitPipeTopRow: src.secretRoom.exitPipeTopRow,
        grid: cloneGrid(src.secretRoom.grid),
        blockItems: Object.assign({}, src.secretRoom.blockItems)
      } : null
    };
  };
})(window);
