/* ==========================================================================
   Original 8/16-bit Pixel Art Sprite & Tile Renderer
   Generates crisp cached offscreen canvases (no external image assets).
   ========================================================================== */
(function (global) {
  "use strict";

  var doc = global.document;

  function makeCanvas(w, h) {
    var c = doc.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function drawGrid(rows, palette, flipX) {
    var h = rows.length;
    var w = rows[0].length;
    var c = makeCanvas(w, h);
    var ctx = c.getContext("2d");
    for (var y = 0; y < h; y++) {
      var row = rows[y];
      for (var x = 0; x < w; x++) {
        var ch = row[x];
        if (ch === "." || ch === " ") continue;
        var col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(flipX ? w - 1 - x : x, y, 1, 1);
      }
    }
    return c;
  }

  // Original Hero: Popo the Starlight Explorer (16x20)
  var HERO_PAL = {
    O: "#141824", // dark outline
    C: "#1ea7e1", // explorer cap teal
    L: "#6ce3ff", // cap highlight
    S: "#ffd447", // star emblem gold
    F: "#ffd3b0", // face skin
    E: "#1c2238", // eyes
    R: "#e63956", // fluttering crimson scarf
    D: "#a81c36", // scarf shadow
    T: "#2ecc71", // tunic emerald
    G: "#1c8f4c", // tunic shadow
    B: "#5a3a22", // boots brown
    W: "#ffffff"  // gleam
  };

  var HERO_FRAMES_RAW = {
    idle1: [
      ".....OOOOOO.....",
      "....OCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFEFFFFEFO...",
      "...OFFFFFFFFO...",
      "....ORRRRRRO....",
      "...DRRTTTTRRO...",
      "...OOTTTTTTTO...",
      "...OFTTTTTTFO...",
      "...OOGTTTTGGO...",
      "....OOTTTTOO....",
      "....OOT..TOO....",
      "....OBB..BBO....",
      "...OOBB..BBOO...",
      "...OOOO..OOOO..."
    ],
    idle2: [
      "................",
      ".....OOOOOO.....",
      "....OCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFEFFFFEFO...",
      "...OFFFFFFFFO...",
      "....ORRRRRRO....",
      "...DRRTTTTRRO...",
      "...OOTTTTTTTO...",
      "...OFTTTTTTFO...",
      "...OOGTTTTGGO...",
      "....OOTTTTOO....",
      "....OOT..TOO....",
      "....OBB..BBO....",
      "...OOBB..BBOO..."
    ],
    walk1: [
      "................",
      "................",
      ".....OOOOOO.....",
      "....OCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFEFFFFEFO...",
      "...OFFFFFFFFO...",
      "..DDRRRRRRRO....",
      "..DRRTTTTTTO....",
      "...OOTTTTTTFO...",
      "...OFTTTTTGO....",
      "....OOTTTTOO....",
      "...OOT...TOO....",
      "..OBBO...OBBO...",
      "..OOOO....OOOO.."
    ],
    walk2: [
      "................",
      "................",
      ".....OOOOOO.....",
      "....OCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFEFFFFEFO...",
      "...OFFFFFFFFO...",
      "...DRRRRRRRO....",
      "...OOTTTTTTTO...",
      "...OOTTTTTTTO...",
      "....OGTTTTGO....",
      "....OOTTTTOO....",
      ".....OOTTTOO....",
      ".....OBBBBO.....",
      ".....OOOOOO....."
    ],
    walk3: [
      "................",
      "................",
      ".....OOOOOO.....",
      "....OCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFEFFFFEFO...",
      "...OFFFFFFFFO...",
      "..DDRRRRRRRO....",
      "...DRTTTTTTFO...",
      "...OOTTTTTTTO...",
      "....OGTTTTGO....",
      "....OOTTTTOO....",
      "....TOO..OOT....",
      "...OBBO..OBBO...",
      "...OOOO..OOOO..."
    ],
    jump: [
      "................",
      ".....OOOOOO.....",
      "....OCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFEFFFFEFO...",
      "...OFFFFFFFFO...",
      ".DDDRRRRRRROF...",
      ".DRRTTTTTTTFO...",
      "...OOTTTTTTTO...",
      "....OGTTTTGO....",
      "....OOTTTTOO....",
      "...OOT....TOO...",
      "..OBBO....OBBO..",
      "..OOOO....OOOO..",
      "................"
    ],
    fall: [
      "................",
      "....FOOOOOOF....",
      "...OFCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFEFFFFEFO...",
      "...OFFFFFFFFO...",
      "..DDRRRRRRRO....",
      "..DRRTTTTTTO....",
      "....OOTTTTOO....",
      "....OGTTTTGO....",
      "....OOTTTTOO....",
      "....OOT..TOO....",
      "....OBB..BBO....",
      "....OOO..OOO....",
      "................"
    ],
    hurt: [
      "................",
      "................",
      ".....OOOOOO.....",
      "....OCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFWFFFFWFO...",
      "...OFFFFFFFFO...",
      "..DRRRRRRRRRO...",
      "..OOTTTTTTTTO...",
      "..OFTTTTTTTFO...",
      "....OGTTTTGO....",
      "....OOTTTTOO....",
      "...OOT....TOO...",
      "...OBB....BBO...",
      "...OOO....OOO..."
    ],
    win: [
      "................",
      "....FOOOOOO.....",
      "...OFCCCCCCOO...",
      "...OCLCCCCSSSO..",
      "...OCCCCCCCCOO..",
      "...OFFFFFFFFO...",
      "...OFWFFFFWFO...",
      "...OFFFFFFFFO...",
      "....ORRRRRROF...",
      "...DRRTTTTTFO...",
      "...OOTTTTTTTO...",
      "....OGTTTTGO....",
      "....OOTTTTOO....",
      "....OOT..TOO....",
      "....OBB..BBO....",
      "...OOBB..BBOO...",
      "...OOOO..OOOO..."
    ]
  };

  // Original Enemies
  var PUFF_PAL = {
    O: "#181024",
    P: "#8e44ad",
    L: "#c685e8",
    B: "#ffe6c7",
    E: "#1a1423",
    W: "#ffffff",
    R: "#ff5c7c"
  };

  var PUFF_FRAMES = {
    walk1: [
      "....OOOOOOOO....",
      "..OOPPPPPPPPOO..",
      ".OPPLPPPPPPLPPO.",
      ".OPPPPPPPPPPPPO.",
      "OPPPBBBBBBBBPPPO",
      "OPBBBEBBBBBEBBPO",
      "OPBBBWBBBBBWBBPO",
      "OPBBBBBRRBBBBBPO",
      ".OOBBBBBBBBBBOO.",
      "...OOOOOOOOOO...",
      "..OOBB....BBOO..",
      "..OOOO....OOOO.."
    ],
    walk2: [
      "....OOOOOOOO....",
      "..OOPPPPPPPPOO..",
      ".OPPLPPPPPPLPPO.",
      ".OPPPPPPPPPPPPO.",
      "OPPPBBBBBBBBPPPO",
      "OPBBBEBBBBBEBBPO",
      "OPBBBWBBBBBWBBPO",
      "OPBBBBBRRBBBBBPO",
      ".OOBBBBBBBBBBOO.",
      "...OOOOOOOOOO...",
      "....OOBBBBOO....",
      "....OOOOOOOO...."
    ],
    squish: [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      ".OOOOOOOOOOOOOO.",
      "OPPPBBBBBBBBPPPO",
      "OBBBEBBBBBBBEBB0".replace("0", "O"),
      "OBBBBBBRRBBBBBBO",
      ".OOOOOOOOOOOOOO.",
      "................"
    ]
  };

  var BEETLE_PAL = {
    O: "#101824",
    C: "#1b8a99",
    L: "#5ae0eb",
    G: "#ffd447",
    B: "#d6a16b",
    E: "#ffffff"
  };

  var BEETLE_FRAMES = {
    walk1: [
      "....OOOOOOOO....",
      "..OOCCCCCCCCOO..",
      ".OCCLCCCCCCLCCO.",
      ".OCGGGGGGGGGGCO.",
      "OCCCCCCCCCCCCCCO",
      "OOBBBBBEBBBBBBOO",
      "OOBBBBBBBBBBBBOO",
      ".OOOOOOOOOOOOOO.",
      "..OBB..OO..BBO..",
      "..OOO..OO..OOO.."
    ],
    walk2: [
      "....OOOOOOOO....",
      "..OOCCCCCCCCOO..",
      ".OCCLCCCCCCLCCO.",
      ".OCGGGGGGGGGGCO.",
      "OCCCCCCCCCCCCCCO",
      "OOBBBBBEBBBBBBOO",
      "OOBBBBBBBBBBBBOO",
      ".OOOOOOOOOOOOOO.",
      "...OBBO..OBBO...",
      "...OOOO..OOOO..."
    ],
    shell: [
      "................",
      "................",
      "................",
      "....OOOOOOOO....",
      "..OOCCCCCCCCOO..",
      ".OCCLCCCCCCLCCO.",
      ".OCGGGGGGGGGGCO.",
      "OCCCCCCCCCCCCCCO",
      "OOGGGGGGGGGGGGOO",
      ".OOOOOOOOOOOOOO."
    ]
  };

  var BAT_PAL = {
    O: "#161124",
    W: "#5c4d8a",
    L: "#8f7dc7",
    E: "#ff4769",
    F: "#ffffff"
  };

  var BAT_FRAMES = {
    fly1: [
      "OO............OO",
      "OWO...OOOO...OWO",
      "OWWO.OWLLWO.OWWO",
      "OWWWOWWWWWWOWWWO",
      ".OWWOWEWWWEOWWO.",
      "..OOOWWWWWWO.O..",
      "....OWWFFWWO....",
      ".....OOOOOO....."
    ],
    fly2: [
      "................",
      "......OOOO......",
      ".....OWLLWO.....",
      "...OOWWWWWWO....",
      "..OWWWEWWWEWWO..",
      ".OWWWWWWWWWWWWO.",
      "OWWO..OWWO..OWWO",
      "OO.....OO.....OO"
    ]
  };

  var FLAME_PAL = {
    O: "#471109",
    R: "#ff3b2f",
    A: "#ff8c1a",
    Y: "#ffe055",
    W: "#ffffff",
    E: "#1e0805"
  };

  var FLAME_FRAMES = {
    anim1: [
      ".......RR.......",
      "......RAAR......",
      "....RRAAYYRR....",
      "...RAAYYYYAAR...",
      "..RAAYYWWYYAAR..",
      "..RAYEYYYYEYAR..",
      ".ORAYYYYYYYYARO.",
      ".ORAAYYYYYYAARO.",
      "..ORRAAAAAARRO..",
      "...OOOOOOOOOO..."
    ],
    anim2: [
      ".....RR..RR.....",
      ".....RA..AR.....",
      "...RRAAYYAARR...",
      "..RAAYYYYYYAAR..",
      "..RAYYWWWWYYAR..",
      ".ORAYEYYYYEYARO.",
      ".ORAYYYYYYYYARO.",
      "..ORAAYYYYAARO..",
      "...ORRAAAARRO...",
      "....OOOOOOOO...."
    ]
  };

  var SPIKY_PAL = {
    O: "#181018",
    S: "#dce6f2",
    D: "#7b8aa1",
    R: "#c92a42",
    L: "#ff6378",
    E: "#ffd447"
  };

  var SPIKY_FRAMES = {
    walk1: [
      "...SS......SS...",
      "..OSSSO..OSSSO..",
      "..OSDSSOOSSDSO..",
      ".OORRRRRRRRRROO.",
      "ORLLRRRRRRRRLLRO",
      "ORRREERRRREERRRO",
      "ORRRRRRRRRRRRRRO",
      ".OOOOOOOOOOOOOO.",
      "..ORR..OO..RRO..",
      "..OOO..OO..OOO.."
    ],
    walk2: [
      "...SS......SS...",
      "..OSSSO..OSSSO..",
      "..OSDSSOOSSDSO..",
      ".OORRRRRRRRRROO.",
      "ORLLRRRRRRRRLLRO",
      "ORRREERRRREERRRO",
      "ORRRRRRRRRRRRRRO",
      ".OOOOOOOOOOOOOO.",
      "...ORRO..ORRO...",
      "...OOOO..OOOO..."
    ]
  };

  // Level 5 Boss: Shadow Iron Lord (24x24)
  var BOSS_PAL = {
    O: "#0f0c18",
    G: "#ffd447",
    D: "#b57b00",
    A: "#454c6b",
    L: "#7b87b8",
    C: "#a81c36",
    R: "#ff3d5e",
    E: "#ffeb57"
  };

  var BOSS_FRAMES = {
    walk1: [
      "......GG......GG......",
      ".....OGGO....OGGO.....",
      "....OGGGGOOOOGGGGO....",
      "....OAAAAAAAAAAAOO....",
      "...OALLLLLLLLLLLLAO...",
      "...OAAOOOOOOOOOOAAO...",
      "...OAOORROOOORROOAO...",
      "...OAAOOOOOOOOOOAAO...",
      "..OOCCCCCCCCCCCCCCO...",
      ".OCCLLLLLLLLLLLLLLCCO.",
      "OOCLAAAAAAAAAAAAAALCOO",
      "OOCAAAAAAAAAAAAAAAAACO",
      "OOCGGGGGGGGGGGGGGGGCCO",
      ".OOAAAAAAAAAAAAAAAAOO.",
      "..OAAAOOOOOOOOOOAAAO..",
      "..OAAAOO......OOAAAO..",
      "..OBBBOO......OOBBBO..".replace(/B/g, "D"),
      ".ODDDDDO......ODDDDDO.",
      ".OOOOOOO......OOOOOOO."
    ],
    walk2: [
      "......GG......GG......",
      ".....OGGO....OGGO.....",
      "....OGGGGOOOOGGGGO....",
      "....OAAAAAAAAAAAOO....",
      "...OALLLLLLLLLLLLAO...",
      "...OAAOOOOOOOOOOAAO...",
      "...OAOORROOOORROOAO...",
      "...OAAOOOOOOOOOOAAO...",
      "..OOCCCCCCCCCCCCCCO...",
      ".OCCLLLLLLLLLLLLLLCCO.",
      "OOCLAAAAAAAAAAAAAALCOO",
      "OOCAAAAAAAAAAAAAAAAACO",
      "OOCGGGGGGGGGGGGGGGGCCO",
      ".OOAAAAAAAAAAAAAAAAOO.",
      "...OAAAOOOOOOOOAAAO...",
      "...OAAAO......OAAAO...",
      "...ODDDDO....ODDDDO...",
      "...OOOOOO....OOOOOO...",
      "......................"
    ],
    hurt: [
      "......GG......GG......",
      ".....OGGO....OGGO.....",
      "....OGGGGOOOOGGGGO....",
      "....ORRRRRRRRRRRRO....",
      "...OREEEEEEEEEEEERO...",
      "...ORROOOOOOOOOORRO...",
      "...OROOWWOOOOWWOORO...",
      "...ORROOOOOOOOOORRO...",
      "..OORRRRRRRRRRRRRRO...",
      ".ORRAAAAAAAAAAAAAARRO.",
      "OORAAAAAAAAAAAAAAAAARO",
      "OORAAAAAAAAAAAAAAAAARO",
      "OORGGGGGGGGGGGGGGGGRRO",
      ".OORRRRRRRRRRRRRRRRO..",
      "..ORRRROOOOOOORRRRO...",
      "..ORRRRO......ORRRRO..",
      "..ODDDDO......ODDDDO..",
      ".ODDDDDO......ODDDDDO.",
      ".OOOOOOO......OOOOOOO."
    ]
  };

  // World Theme Palettes
  var THEMES = {
    meadow: {
      skyTop: "#42a5f5",
      skyBot: "#b3e5fc",
      hillFar: "#7ec88c",
      hillNear: "#4ead65",
      groundTop: "#36b854",
      groundHighlight: "#6be37e",
      groundBody: "#8b5a2b",
      groundDark: "#633c18",
      brick: "#c45b2c",
      brickHi: "#eb8349",
      brickMortar: "#632610",
      metal: "#7e8ea8",
      metalHi: "#b4c3db",
      pipeMain: "#2eb84d",
      pipeHi: "#70e87b",
      pipeDark: "#146b29",
      hazard: "#c0392b"
    },
    cavern: {
      skyTop: "#12172b",
      skyBot: "#222b4d",
      hillFar: "#1e2745",
      hillNear: "#28355c",
      groundTop: "#27a68a",
      groundHighlight: "#56e3be",
      groundBody: "#3f4663",
      groundDark: "#272c42",
      brick: "#4d597d",
      brickHi: "#7383b0",
      brickMortar: "#22293d",
      metal: "#627394",
      metalHi: "#94a6c9",
      pipeMain: "#1c9186",
      pipeHi: "#4ed9c9",
      pipeDark: "#0e544d",
      hazard: "#7d2ae8"
    },
    sky: {
      skyTop: "#2b7de9",
      skyBot: "#ffe2b0",
      hillFar: "#d9eeff",
      hillNear: "#b0d9ff",
      groundTop: "#e6b84c",
      groundHighlight: "#ffe680",
      groundBody: "#9cb5d9",
      groundDark: "#6a83ab",
      brick: "#d69345",
      brickHi: "#ffca7a",
      brickMortar: "#784919",
      metal: "#cfd9eb",
      metalHi: "#ffffff",
      pipeMain: "#38a3d1",
      pipeHi: "#80dcff",
      pipeDark: "#1b5f82",
      hazard: "#e03e52"
    },
    lava: {
      skyTop: "#240c16",
      skyBot: "#7d2219",
      hillFar: "#47151b",
      hillNear: "#330f13",
      groundTop: "#9e3b24",
      groundHighlight: "#e36d3b",
      groundBody: "#3d2a2f",
      groundDark: "#24171b",
      brick: "#6b3136",
      brickHi: "#9c4b4f",
      brickMortar: "#2b1014",
      metal: "#5e5766",
      metalHi: "#91889c",
      pipeMain: "#8a4236",
      pipeHi: "#c96f5b",
      pipeDark: "#4a1c17",
      hazard: "#ff551a"
    },
    castle: {
      skyTop: "#130d24",
      skyBot: "#3d1847",
      hillFar: "#271438",
      hillNear: "#1b0d29",
      groundTop: "#716a94",
      groundHighlight: "#a19bc7",
      groundBody: "#3a3552",
      groundDark: "#211d33",
      brick: "#544c73",
      brickHi: "#7d73a3",
      brickMortar: "#262138",
      metal: "#807a94",
      metalHi: "#b8b2cc",
      pipeMain: "#5e4687",
      pipeHi: "#9275c7",
      pipeDark: "#332252",
      hazard: "#e82c4f"
    }
  };

  function buildTileSet(themeName) {
    var p = THEMES[themeName] || THEMES.meadow;
    var tiles = {};

    // Ground top tile (16x16)
    tiles.groundTop = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.groundBody;
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = p.groundDark;
      x.fillRect(2, 8, 3, 2);
      x.fillRect(10, 11, 4, 2);
      x.fillRect(6, 13, 2, 2);
      x.fillStyle = p.groundTop;
      x.fillRect(0, 0, 16, 5);
      x.fillRect(2, 5, 3, 2);
      x.fillRect(9, 5, 4, 2);
      x.fillStyle = p.groundHighlight;
      x.fillRect(0, 0, 16, 2);
      x.fillRect(1, 2, 2, 1);
      x.fillRect(11, 2, 3, 1);
      return c;
    })();

    // Ground deep tile
    tiles.groundDeep = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.groundBody;
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = p.groundDark;
      x.fillRect(1, 2, 4, 3);
      x.fillRect(9, 6, 5, 3);
      x.fillRect(3, 11, 4, 3);
      x.fillRect(12, 13, 3, 2);
      return c;
    })();

    // Breakable brick tile
    tiles.brick = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.brick;
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = p.brickHi;
      x.fillRect(0, 0, 16, 1);
      x.fillRect(0, 8, 16, 1);
      x.fillStyle = p.brickMortar;
      x.fillRect(0, 7, 16, 1);
      x.fillRect(0, 15, 16, 1);
      x.fillRect(7, 0, 1, 7);
      x.fillRect(3, 8, 1, 7);
      x.fillRect(11, 8, 1, 7);
      return c;
    })();

    // Metal / Solid block
    tiles.metal = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.metal;
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = p.metalHi;
      x.fillRect(0, 0, 16, 2);
      x.fillRect(0, 0, 2, 16);
      x.fillStyle = "#161a26";
      x.fillRect(14, 0, 2, 16);
      x.fillRect(0, 14, 16, 2);
      x.fillRect(3, 3, 2, 2);
      x.fillRect(11, 3, 2, 2);
      x.fillRect(3, 11, 2, 2);
      x.fillRect(11, 11, 2, 2);
      return c;
    })();

    // Spent block
    tiles.spent = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = "#5c4d3c";
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = "#8a755d";
      x.fillRect(1, 1, 14, 1);
      x.fillStyle = "#2b2218";
      x.fillRect(0, 0, 16, 1);
      x.fillRect(0, 15, 16, 1);
      x.fillRect(0, 0, 1, 16);
      x.fillRect(15, 0, 1, 16);
      x.fillRect(3, 3, 2, 2);
      x.fillRect(11, 3, 2, 2);
      x.fillRect(3, 11, 2, 2);
      x.fillRect(11, 11, 2, 2);
      return c;
    })();

    // Question block (2 frames for pulsing shimmer)
    tiles.question = [0, 1].map(function (f) {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = f === 0 ? "#f5a623" : "#ffd447";
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = "#fff1a8";
      x.fillRect(1, 1, 14, 2);
      x.fillStyle = "#8c4a00";
      x.fillRect(0, 0, 16, 1);
      x.fillRect(0, 15, 16, 1);
      x.fillRect(0, 0, 1, 16);
      x.fillRect(15, 0, 1, 16);
      x.fillRect(1, 14, 14, 1);
      // Pixel '?'
      x.fillStyle = "#6e3200";
      x.fillRect(6, 4, 5, 2);
      x.fillRect(9, 6, 2, 2);
      x.fillRect(7, 8, 3, 2);
      x.fillRect(7, 11, 2, 2);
      x.fillStyle = "#ffffff";
      x.fillRect(5, 3, 5, 2);
      x.fillRect(8, 5, 2, 2);
      x.fillRect(6, 7, 3, 2);
      x.fillRect(6, 10, 2, 2);
      return c;
    });

    // One-way platform
    tiles.oneway = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.groundTop;
      x.fillRect(0, 0, 16, 5);
      x.fillStyle = p.groundHighlight;
      x.fillRect(0, 0, 16, 2);
      x.fillStyle = "#2b1d12";
      x.fillRect(0, 5, 16, 2);
      x.fillStyle = p.brickMortar;
      x.fillRect(2, 7, 2, 3);
      x.fillRect(12, 7, 2, 3);
      return c;
    })();

    // Pipe tile helper
    tiles.pipeTopL = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.pipeMain;
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = p.pipeHi;
      x.fillRect(2, 1, 4, 14);
      x.fillStyle = "#0e141a";
      x.fillRect(0, 0, 16, 1);
      x.fillRect(0, 0, 1, 16);
      x.fillRect(0, 15, 16, 1);
      return c;
    })();

    tiles.pipeTopR = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.pipeMain;
      x.fillRect(0, 0, 16, 16);
      x.fillStyle = p.pipeDark;
      x.fillRect(10, 1, 5, 14);
      x.fillStyle = "#0e141a";
      x.fillRect(0, 0, 16, 1);
      x.fillRect(15, 0, 1, 16);
      x.fillRect(0, 15, 16, 1);
      return c;
    })();

    tiles.pipeBodyL = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.pipeMain;
      x.fillRect(2, 0, 14, 16);
      x.fillStyle = p.pipeHi;
      x.fillRect(4, 0, 3, 16);
      x.fillStyle = "#0e141a";
      x.fillRect(1, 0, 1, 16);
      return c;
    })();

    tiles.pipeBodyR = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = p.pipeMain;
      x.fillRect(0, 0, 14, 16);
      x.fillStyle = p.pipeDark;
      x.fillRect(9, 0, 5, 16);
      x.fillStyle = "#0e141a";
      x.fillRect(14, 0, 1, 16);
      return c;
    })();

    // Spike / Hazard tile
    tiles.spike = (function () {
      var c = makeCanvas(16, 16);
      var x = c.getContext("2d");
      x.fillStyle = "#cfd9e6";
      for (var i = 0; i < 2; i++) {
        var ox = i * 8;
        x.fillRect(ox + 3, 4, 2, 12);
        x.fillRect(ox + 2, 7, 4, 9);
        x.fillRect(ox + 1, 10, 6, 6);
        x.fillRect(ox, 13, 8, 3);
      }
      x.fillStyle = "#5c687a";
      x.fillRect(4, 6, 1, 10);
      x.fillRect(12, 6, 1, 10);
      return c;
    })();

    return tiles;
  }

  // Collectibles & World Objects
  var COIN_PAL = {
    O: "#7a4900",
    G: "#ffd447",
    L: "#fff5a8",
    D: "#d99200"
  };

  var COIN_FRAMES = [
    [
      "...OOOOOO...",
      "..OGGGGGGO..",
      ".OGLGGGDDGO.",
      ".OGLLGGDDGO.",
      ".OGLLGGDDGO.",
      ".OGLLGGDDGO.",
      ".OGGGGGDDGO.",
      "..OGGDDDGO..",
      "...OOOOOO..."
    ],
    [
      "....OOOO....",
      "...OGGGGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGDDGO...",
      "....OOOO...."
    ],
    [
      ".....OO.....",
      "....OGGO....",
      "....OLDO....",
      "....OLDO....",
      "....OLDO....",
      "....OLDO....",
      "....OLDO....",
      "....OGGO....",
      ".....OO....."
    ],
    [
      "....OOOO....",
      "...OGGGGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGLDGO...",
      "...OGDDGO...",
      "....OOOO...."
    ]
  ];

  var ITEM_SPRITES = {
    heart: drawGrid([
      "..OOO....OOO..",
      ".ORWRO..ORRRO.",
      "ORWWRRORRRRRRO",
      "ORWRRRRRRRRRRO",
      "ORRRRRRRRRRDRO",
      ".ORRRRRRRRDRO.",
      "..ORRRRRRDRO..",
      "...ORRRRDRO...",
      "....ORRDRO....",
      ".....ORRO.....",
      "......OO......"
    ], { O: "#330710", R: "#ff3355", W: "#ffb3c0", D: "#b81430" }),

    star: drawGrid([
      "......OO......",
      ".....OYYO.....",
      "....OYWWYO....",
      ".OOOOYYYYOOOO.",
      "OYYYYYYYYYYYYO",
      ".OYYYYEEYYYYO.",
      "..OYYEEEEYYO..",
      "..OYYYYYYYYO..",
      ".OYYYO..OYYYO.",
      ".OYOO....OOYO.",
      ".OO........OO."
    ], { O: "#5e3d00", Y: "#ffd447", W: "#ffffff", E: "#241900" }),

    clover: drawGrid([
      "...OOO..OOO...",
      "..OLLLOOLLLO..",
      ".OLLGGLLGGLLO.",
      "..OGGGGGGGGO..",
      "OOOGGGGGGGGOOO",
      "OLLGGGGGGGGLLO",
      "OLLGGGGGGGGLLO",
      ".OOGGGGGGGGOO.",
      "....OOGGOO....",
      ".....OGGO.....",
      ".....OGGO....."
    ], { O: "#0d381b", G: "#2ecc71", L: "#8affb5" }),

    gem: drawGrid([
      "...OOOOOOOO...",
      "..OCCCCCCCCO..",
      ".OCWWCCCCDDCO.",
      "OCWWCCCCCCDDCO",
      "OCCCCCCCCDDDCO",
      ".OCCCCCCCCDCO.",
      "..OCCCCCCDDCO.",
      "...OCCCCDDCO..",
      "....OCCDDCO...",
      ".....OCDCO....",
      "......OOO....."
    ], { O: "#08303b", C: "#2ee6d6", W: "#ffffff", D: "#11948e" })
  };

  function makeSpriteBank() {
    var hero = { R: {}, L: {} };
    Object.keys(HERO_FRAMES_RAW).forEach(function (k) {
      hero.R[k] = drawGrid(HERO_FRAMES_RAW[k], HERO_PAL, false);
      hero.L[k] = drawGrid(HERO_FRAMES_RAW[k], HERO_PAL, true);
    });

    function buildEnemy(frames, pal) {
      var out = { R: {}, L: {} };
      Object.keys(frames).forEach(function (k) {
        out.R[k] = drawGrid(frames[k], pal, false);
        out.L[k] = drawGrid(frames[k], pal, true);
      });
      return out;
    }

    var coins = COIN_FRAMES.map(function (g) {
      return drawGrid(g, COIN_PAL, false);
    });

    var tilesByTheme = {};
    Object.keys(THEMES).forEach(function (t) {
      tilesByTheme[t] = buildTileSet(t);
    });

    return {
      hero: hero,
      enemies: {
        puff: buildEnemy(PUFF_FRAMES, PUFF_PAL),
        beetle: buildEnemy(BEETLE_FRAMES, BEETLE_PAL),
        bat: buildEnemy(BAT_FRAMES, BAT_PAL),
        flame: buildEnemy(FLAME_FRAMES, FLAME_PAL),
        spiky: buildEnemy(SPIKY_FRAMES, SPIKY_PAL),
        boss: buildEnemy(BOSS_FRAMES, BOSS_PAL)
      },
      coins: coins,
      items: ITEM_SPRITES,
      themes: THEMES,
      tiles: tilesByTheme
    };
  }

  var bank = null;

  global.Sprites = {
    init: function () {
      if (!bank) bank = makeSpriteBank();
      return bank;
    },
    getBank: function () {
      return bank || global.Sprites.init();
    },
    getTheme: function (name) {
      return THEMES[name] || THEMES.meadow;
    }
  };
})(window);
