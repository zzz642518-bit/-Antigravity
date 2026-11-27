/* ==========================================================================
   Unified Bilingual Localization System (Simplified Chinese & Korean)
   No English primary UI strings; instant live switching without restart.
   ========================================================================== */
(function (global) {
  "use strict";

  var STORAGE_KEY = "starlight_pixel_lang_v1";

  var STRINGS = {
    zh: {
      docTitle: "星旅大冒险：像素传说",
      gameTitle: "星旅大冒险：像素传说",
      gameSubtitle: "经典复古横版跳跃闯关",
      gameTagline: "扮演星旅少年波波，跨越五大奇幻世界，收集星辉金币，击败暗影军团！",
      labelLanguage: "语言",
      bestScoreLabel: "最高分数",
      clearedCountLabel: "通关进度",
      btnStartGame: "开始游戏",
      btnLevelSelect: "选择关卡",
      btnGuide: "操作与道具说明",
      btnBackMenu: "返回主菜单",
      btnResume: "继续游戏",
      btnRestartLevel: "重玩本关",
      btnRestartGame: "从头开始",
      btnNextLevel: "进入下一关",
      btnPlayAgain: "重新开始冒险",
      btnPause: "暂停",
      btnFullscreen: "全屏",
      btnExitFullscreen: "退出全屏",
      btnMusicOn: "音乐:开",
      btnMusicOff: "音乐:关",
      btnSfxOn: "音效:开",
      btnSfxOff: "音效:关",
      btnLangShort: "한/中",
      touchJump: "跳跃",
      menuControlsHint: "操作提示：A / D 或 ← / → 移动，空格 / W / ↑ 跳跃，↓ / S 进入隐藏管道，ESC 暂停",

      hudScoreLabel: "分数",
      hudCoinsLabel: "金币",
      hudHpLabel: "生命值",
      hudLivesLabel: "剩余生命",
      hudLevelLabel: "关卡",
      hudBuffStar: "星辉无敌",
      unitSec: "秒",

      levelSelectTitle: "选择关卡",
      levelSelectSub: "五大主题世界已全部开放，点击任意关卡立即出发！",
      levelClearedTag: "已通关",
      levelReadyTag: "可挑战",
      levelStartAction: "进入关卡 ▶",

      guideTitle: "操作与冒险指南",
      guideControlsHeader: "按键操作",
      guideCtrlMove: "A / D 或 ← / → ：左右奔跑与急停",
      guideCtrlJump: "空格 / W / ↑ ：跳跃（长按跳得更高）",
      guideCtrlPipe: "S / ↓ ：站在带箭头管道上进入隐藏密室",
      guideCtrlPause: "ESC / P ：暂停与继续游戏",
      guideMissionHeader: "闯关任务",
      guideMissionText: "从起点出发，跳跃跨越障碍并踩踏普通敌人；顶开问号砖块与隐藏砖块获取宝物，点亮检查点，最终抵达关卡终点旗帜！带尖刺或火焰的敌人不可踩踏，请注意躲避。",
      guideItemsHeader: "道具与机关",
      guideItemCoin: "金币：+50 分，每集齐 100 枚额外获得 1 条生命",
      guideItemHeart: "红心果：恢复 1 点生命值（满血时 +150 分）",
      guideItemStar: "星辉无敌：8 秒内免疫伤害并直接撞飞敌人",
      guideItemClover: "幸运四叶草：剩余生命 +1",
      guideItemGem: "秘宝钻石：隐藏区域稀有奖励，+500 分",
      guideItemWorld: "弹跳垫 / 移动平台 / 隐藏砖块：灵活利用到达高处秘宝",

      pauseTitle: "游戏暂停",
      clearBadge: "区域突破",
      clearTitle: "关卡通关！",
      statScore: "当前分数",
      statGameOverScore: "最终分数",
      statCoins: "收集金币",
      statBonus: "通关奖励",
      statFinalScore: "通关总分",
      statLivesLeft: "剩余生命",
      statRank: "冒险评级",

      gameoverBadge: "冒险受挫",
      gameoverTitle: "游戏失败",
      gameoverDesc: "剩余生命已耗尽，别灰心，再试一次吧！",

      victoryBadge: "传说诞生",
      victoryTitle: "恭喜全部通关！",
      victoryDesc: "你成功击败了暗影要塞守卫，夺回了失落的星辉王冠，让五大世界重归和平与光明！",

      // Floating in-world notices & prompts
      toastCheckpoint: "检查点已激活！",
      toastSecretFound: "发现隐藏区域！",
      toastHiddenBlock: "发现隐藏砖块！",
      toastExtraLife: "生命 +1！",
      toastHeartHeal: "生命值恢复！",
      toastStarPower: "星辉无敌启动！",
      toastPipeHint: "按 ↓ 或 S 进入管道",
      toastPipeExitHint: "按 ↑ / ↓ / W / S 返回主关卡",
      toastBossHit: "击中要塞领主！",
      toastBossDefeated: "要塞领主已被击败！终点已开启！",
      toastBossLocked: "先击败暗影领主再冲向终点！",

      // Level specific tutorial signposts rendered in canvas
      signMove: "A/D 或 ←/→ 移动",
      signJump: "空格 / W / ↑ 跳跃",
      signStomp: "踩踏软绵怪，顶开 ？砖块",
      signPipe: "在箭头管道按 ↓ 探秘",
      signCaveHidden: "上方跳跃可顶出隐藏砖块",
      signSkyPlatform: "乘移动平台与弹跳垫飞跃",
      signLavaDanger: "小心岩浆与熔岩火灵！",
      signBossAhead: "前方领主：踩踏头顶 3 次击败！",

      // 5 Levels metadata
      levels: [
        {
          code: "1-1",
          name: "绿色草地世界",
          desc: "阳光明媚的新手教学关，熟悉跳跃、金币与踩踏。",
          difficulty: "★☆☆☆☆"
        },
        {
          code: "2-1",
          name: "地下洞穴世界",
          desc: "幽深晶石地窟，搜寻隐藏砖块与地下秘密通道。",
          difficulty: "★★☆☆☆"
        },
        {
          code: "3-1",
          name: "高空平台世界",
          desc: "云端悬浮遗迹，运用移动平台与弹跳垫精准飞跃。",
          difficulty: "★★★☆☆"
        },
        {
          code: "4-1",
          name: "熔岩火山世界",
          desc: "炙热火山断崖，越过翻涌岩浆与跃动火灵组合。",
          difficulty: "★★★★☆"
        },
        {
          code: "5-1",
          name: "最终城堡世界",
          desc: "暗影要塞终极试炼，击败铁甲领主夺回星辉王冠！",
          difficulty: "★★★★★"
        }
      ]
    },

    ko: {
      docTitle: "별빛 대모험: 픽셀 전설",
      gameTitle: "별빛 대모험: 픽셀 전설",
      gameSubtitle: "클래식 레트로 횡스크롤 점프 액션",
      gameTagline: "별빛 탐험가 포포가 되어 다섯 개의 환상적인 세계를 모험하고 그림자 군단을 물리치세요!",
      labelLanguage: "언어",
      bestScoreLabel: "최고 점수",
      clearedCountLabel: "클리어 현황",
      btnStartGame: "게임 시작",
      btnLevelSelect: "스테이지 선택",
      btnGuide: "조작 및 아이템 안내",
      btnBackMenu: "메인 메뉴로",
      btnResume: "계속하기",
      btnRestartLevel: "스테이지 다시하기",
      btnRestartGame: "처음부터 다시하기",
      btnNextLevel: "다음 스테이지",
      btnPlayAgain: "다시 모험하기",
      btnPause: "일시정지",
      btnFullscreen: "전체 화면",
      btnExitFullscreen: "전체 화면 종료",
      btnMusicOn: "배경음:켬",
      btnMusicOff: "배경음:끔",
      btnSfxOn: "효과음:켬",
      btnSfxOff: "효과음:끔",
      btnLangShort: "中/한",
      touchJump: "점프",
      menuControlsHint: "조작법: A / D 또는 ← / → 이동, 스페이스 / W / ↑ 점프, ↓ / S 숨겨진 파이프, ESC 일시정지",

      hudScoreLabel: "점수",
      hudCoinsLabel: "코인",
      hudHpLabel: "체력",
      hudLivesLabel: "남은 목숨",
      hudLevelLabel: "스테이지",
      hudBuffStar: "별빛 무적",
      unitSec: "초",

      levelSelectTitle: "스테이지 선택",
      levelSelectSub: "다섯 가지 테마 세계가 모두 열려 있습니다. 원하는 스테이지를 선택하세요!",
      levelClearedTag: "클리어",
      levelReadyTag: "도전 가능",
      levelStartAction: "입장하기 ▶",

      guideTitle: "조작 및 모험 가이드",
      guideControlsHeader: "키보드 조작법",
      guideCtrlMove: "A / D 또는 ← / → : 좌우 이동 및 정지",
      guideCtrlJump: "스페이스 / W / ↑ : 점프 (길게 누르면 더 높이 점프)",
      guideCtrlPipe: "S / ↓ : 화살표 파이프 위에서 숨겨진 방 입장",
      guideCtrlPause: "ESC / P : 게임 일시정지 및 재개",
      guideMissionHeader: "모험 목표",
      guideMissionText: "출발점에서 장애물을 뛰어넘고 일반 적을 밟아 처치하세요! 물음표 블록과 숨겨진 블록에서 보물을 찾고 체크포인트를 활성화한 뒤 결승 깃발에 도달하세요. 가시나 불꽃 적은 밟을 수 없으니 피해 가세요.",
      guideItemsHeader: "아이템 및 장치",
      guideItemCoin: "코인: +50점, 100개 모을 때마다 목숨 +1",
      guideItemHeart: "하트 열매: 체력 1칸 회복 (만땅일 경우 +150점)",
      guideItemStar: "별빛 무적: 8초 동안 무적 상태가 되어 적을 밀쳐냄",
      guideItemClover: "행운 네잎클로버: 남은 목숨 +1",
      guideItemGem: "비보 다이아몬드: 숨겨진 구역 희귀 보상, +500점",
      guideItemWorld: "점프대 / 움직이는 발판 / 숨겨진 블록으로 높은 보물에 도달",

      pauseTitle: "일시정지",
      clearBadge: "구역 돌파",
      clearTitle: "스테이지 클리어!",
      statScore: "현재 점수",
      statGameOverScore: "최종 점수",
      statCoins: "수집 코인",
      statBonus: "클리어 보너스",
      statFinalScore: "최종 점수",
      statLivesLeft: "남은 목숨",
      statRank: "모험 등급",

      gameoverBadge: "도전 실패",
      gameoverTitle: "게임 오버",
      gameoverDesc: "남은 목숨을 모두 소진했습니다. 포기하지 말고 다시 도전하세요!",

      victoryBadge: "전설의 탄생",
      victoryTitle: "축하합니다! 완전 클리어!",
      victoryDesc: "어둠의 성채 수호자를 물리치고 잃어버린 별빛 왕관을 되찾아 다섯 세계에 평화를 가져왔습니다!",

      toastCheckpoint: "체크포인트 활성화!",
      toastSecretFound: "숨겨진 구역 발견!",
      toastHiddenBlock: "숨겨진 블록 발견!",
      toastExtraLife: "목숨 +1!",
      toastHeartHeal: "체력 회복!",
      toastStarPower: "별빛 무적 발동!",
      toastPipeHint: "↓ 또는 S 키로 파이프 진입",
      toastPipeExitHint: "↑ / ↓ / W / S 키로 본 스테이지 복귀",
      toastBossHit: "성채 군주 명중!",
      toastBossDefeated: "성채 군주 격파! 결승문이 열렸습니다!",
      toastBossLocked: "먼저 그림자 군주를 물리치세요!",

      signMove: "A/D 또는 ←/→ 이동",
      signJump: "스페이스 / W / ↑ 점프",
      signStomp: "적 머리 밟기 & ? 블록 치기",
      signPipe: "화살표 파이프에서 ↓ 누르기",
      signCaveHidden: "위쪽 점프로 숨겨진 블록 찾기",
      signSkyPlatform: "움직이는 발판과 점프대 활용",
      signLavaDanger: "용암과 불꽃 정령을 조심하세요!",
      signBossAhead: "보스전: 머리 위를 3번 밟아 격파!",

      levels: [
        {
          code: "1-1",
          name: "푸른 초원 세계",
          desc: "상쾌한 햇살 아래 기본 점프, 코인 수집, 적 밟기를 익히는 입문 스테이지.",
          difficulty: "★☆☆☆☆"
        },
        {
          code: "2-1",
          name: "지하 동굴 세계",
          desc: "빛나는 수정이 가득한 동굴, 숨겨진 블록과 비밀 통로를 탐험하세요.",
          difficulty: "★★☆☆☆"
        },
        {
          code: "3-1",
          name: "고공 발판 세계",
          desc: "구름 위 떠 있는 유적지, 움직이는 발판과 점프대로 정교하게 도약하세요.",
          difficulty: "★★★☆☆"
        },
        {
          code: "4-1",
          name: "용암 화산 세계",
          desc: "끓어오르는 용암 계곡과 불꽃 정령들을 피해 아슬아슬하게 건너가세요.",
          difficulty: "★★★★☆"
        },
        {
          code: "5-1",
          name: "최후의 성채 세계",
          desc: "어둠의 성채 최종 결전! 철갑 군주를 쓰러뜨리고 왕관을 되찾으세요!",
          difficulty: "★★★★★"
        }
      ]
    }
  };

  function safeReadLang() {
    try {
      var saved = global.localStorage.getItem(STORAGE_KEY);
      if (saved === "zh" || saved === "ko") return saved;
    } catch (e) {}
    return "zh";
  }

  function safeSaveLang(lang) {
    try {
      global.localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {}
  }

  var currentLang = safeReadLang();
  var listeners = [];

  var I18N = {
    getLang: function () {
      return currentLang;
    },
    setLang: function (lang) {
      if (lang !== "zh" && lang !== "ko") return;
      currentLang = lang;
      safeSaveLang(lang);
      I18N.applyDOM();
      for (var i = 0; i < listeners.length; i++) {
        listeners[i](lang);
      }
    },
    toggleLang: function () {
      I18N.setLang(currentLang === "zh" ? "ko" : "zh");
    },
    onChange: function (fn) {
      listeners.push(fn);
    },
    t: function (key) {
      var pack = STRINGS[currentLang] || STRINGS.zh;
      return pack[key] !== undefined ? pack[key] : key;
    },
    getLevelInfo: function (index) {
      var pack = STRINGS[currentLang] || STRINGS.zh;
      return pack.levels[index] || pack.levels[0];
    },
    applyDOM: function () {
      var doc = global.document;
      if (!doc) return;
      doc.documentElement.lang = currentLang === "ko" ? "ko" : "zh-CN";
      doc.title = I18N.t("docTitle");

      var nodes = doc.querySelectorAll("[data-i18n]");
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var key = el.getAttribute("data-i18n");
        var text = I18N.t(key);
        if (text !== key) {
          el.textContent = text;
        }
      }

      var zhBtns = doc.querySelectorAll("#btn-lang-zh, #btn-pause-lang-zh");
      var koBtns = doc.querySelectorAll("#btn-lang-ko, #btn-pause-lang-ko");
      for (var j = 0; j < zhBtns.length; j++) {
        zhBtns[j].classList.toggle("active", currentLang === "zh");
      }
      for (var k = 0; k < koBtns.length; k++) {
        koBtns[k].classList.toggle("active", currentLang === "ko");
      }
    }
  };

  global.I18N = I18N;
})(window);
