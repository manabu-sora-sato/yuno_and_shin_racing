/*
 * FormulaStyle キッズ版 UIフロー
 * Version: 0.36
 * タイトル画像・キャラクター選択画像・ハードモード演出を担当します。
 * キッズ版の固定ルールと難易度別ライバル編成を設定します。
 */
(function () {
  "use strict";

  // ヒント本文はユーザー提供分のみ登録します。空配列の間はヒント画面を出しません。
  window.kidsRetireHints = window.kidsRetireHints || [];
  window.kidsHardFinishHints = [
    "ブーストがとてもだいじ。うまくつかおう。",
    "スタートはゆっくりでもいいからぶつからないことがたいせつです。",
    "ブーストはいちどへっても、はしっていればかいふくするよ。",
    "ダメージがたまりすぎるとくるまがこわれてリタイアになるよ。",
    "ダメージははしっていればすこしずつかいふくするよ。",
    "こんざつしているときにはブーストでにげよう。",
    "いつもぜんりょくではしるひつようはないよ。あぶないときはアクセルをゆるめよう。",
    "コースのそとにでると、くるまのそくどが おおきくおちるよ。",
    "みどりがいちばんはやいよ。",
    "ハンドルはすこしずつおしてみよう。おしすぎるとコースアウトするよ。",
    "コースをおぼえるとはしるのがらくになるよ。",
    "おいぬきのときにブーストをつかえばぶつかりにくくなるかも。",
    "うまくいかないときはおじさんにそうだんしよう。"
  ];
  var selectedCharacter = "sister";
  var selectedDifficulty = "easy";
  var selectedCarType = "std";
  var originalCarColors = null;
  var selectedMode = "story";
  // 共通結果画面にも現在のモードを伝え、ストーリー専用演出を誤表示しない。
  window.kidsSelectedMode = selectedMode;
  var selectedCourse = "mix";
  var tabletControlsEnabled = true;
  var tabletControlLayout = 1;
  var progressByCharacter = { sister: { easyCleared: false, hardCleared: false }, brother: { easyCleared: false, hardCleared: false } };
  var steeringLevel = 3;
  // 難しいモードのライバル速度。normalが従来設定、assistがやさしい設定。
  var hardRivalLevel = "normal";
  var resetConfirmOpen = false;
  function getProgress() { return progressByCharacter[selectedCharacter]; }
  var root = null;
  var originalReturnToSetupScreen = null;

  function loadPreferences() {
    try {
      var saved = JSON.parse(localStorage.getItem("yunoShinKidsPreferences") || "{}");
      tabletControlsEnabled = saved.tabletControls !== false;
      tabletControlLayout = [1, 2, 3, 4].indexOf(Number(saved.tabletControlLayout)) >= 0 ? Number(saved.tabletControlLayout) : 1;
      steeringLevel = [1, 3, 5].indexOf(Number(saved.steeringLevel)) >= 0 ? Number(saved.steeringLevel) : 3;
      hardRivalLevel = saved.hardRivalLevel === "assist" ? "assist" : "normal";
    } catch (e) {
      tabletControlsEnabled = true;
    }
  }

  function loadProgress() {
    try {
      var saved = JSON.parse(localStorage.getItem("yunoShinKidsProgressByCharacter") || "{}");
      ["sister", "brother"].forEach(function(ch) {
        var item = saved[ch] || {};
        progressByCharacter[ch].easyCleared = item.easyCleared === true;
        progressByCharacter[ch].hardCleared = item.hardCleared === true;
        if (progressByCharacter[ch].hardCleared) progressByCharacter[ch].easyCleared = true;
      });
    } catch (e) {}
  }
  function saveProgress() {
    try { localStorage.setItem("yunoShinKidsProgressByCharacter", JSON.stringify(progressByCharacter)); } catch (e) {}
  }
  function resetAllProgress() {
    progressByCharacter = { sister: { easyCleared: false, hardCleared: false }, brother: { easyCleared: false, hardCleared: false } };
    try { localStorage.removeItem("yunoShinKidsProgressByCharacter"); localStorage.removeItem("yunoShinKidsProgress"); } catch (e) {}
  }

  function recordStoryResult() {
    if (selectedMode !== "story" || typeof raceResultState === "undefined" || !raceResultState.summary) return;
    var player = raceResultState.summary.playerEntry;
    if (!player || player.retired || !player.finished || player.rank !== 1) return;
    var progress = getProgress();
    if (selectedDifficulty === "easy" && !getProgress().easyCleared) {
      getProgress().easyCleared = true; saveProgress();
    } else if (selectedDifficulty === "hard" && !getProgress().hardCleared) {
      getProgress().easyCleared = true; getProgress().hardCleared = true; saveProgress();
    }
  }

  function savePreferences() {
    try {
      localStorage.setItem("yunoShinKidsPreferences", JSON.stringify({
        tabletControls: tabletControlsEnabled,
        tabletControlLayout: tabletControlLayout,
        steeringLevel: steeringLevel,
        hardRivalLevel: hardRivalLevel
      }));
    } catch (e) {
      // 保存できない環境でもゲームは続けられます。
    }
  }

  function makeButton(label, action, extraClass, disabled) {
    return '<button type="button" class="kids-button ' + (extraClass || "") + '" data-action="' + action + '"' +
      (disabled ? " disabled" : "") + ">" + label + "</button>";
  }

  function showScreen(screen) {
    if (!root) return;
    root.classList.remove("hidden");
    root.dataset.screen = screen;
    root.innerHTML = "";

    if (screen === "title") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<img class="kids-title-logo" src="img/yunoshinlogo.jpeg?v=028" alt="ユノ＆シンレーシング" loading="eager">' +
          '<div class="kids-version">キッズ版 <span>v0.39</span></div>' +

          '<p class="kids-lead">どちらで あそぶ？</p>' +
          '<div class="kids-choice-grid">' +
            '<button type="button" class="kids-choice kids-character-yuno" data-action="choose-sister"><strong>ユノ</strong></button>' +
            '<button type="button" class="kids-choice kids-character-shin" data-action="choose-brother"><strong>シン</strong></button>' +
          '</div>' + makeButton("せってい", "open-config", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "controls") {
      root.innerHTML =
        '<section class="kids-card kids-controls-card">' +
          '<h2>くるまの そうさ</h2>' +
          '<p class="kids-lead">キーの つかいかたと、くるまの ゲージを おぼえよう！</p>' +
          '<div class="kids-control-list">' +
            '<div class="kids-control-item"><b class="kids-control-key">↑</b><span><strong>アクセル</strong>：くるまが まえにすすむよ。</span></div>' +
            '<div class="kids-control-item"><b class="kids-control-key">←</b><span><strong>ひだり</strong>：くるまが ひだりに まがるよ。</span></div>' +
            '<div class="kids-control-item"><b class="kids-control-key">→</b><span><strong>みぎ</strong>：くるまが みぎに まがるよ。</span></div>' +
            '<div class="kids-control-item"><b class="kids-control-key kids-boost-key">Space</b><span><strong>ブースト</strong>：アクセルと いっしょに おすと はやくなるよ。</span></div>' +
            '<div class="kids-control-item"><b class="kids-control-key kids-brake-key">↓</b><span><strong>ブレーキ</strong>：くるまの スピードを おとすよ。</span></div>' +
            '<div class="kids-control-item"><b class="kids-control-key kids-retire-key">↓<br>3びょう</b><span><strong>リタイア</strong>：ブレーキを 3びょう おしつづけると レースを やめるよ。</span></div>' +
            '<div class="kids-control-item"><b class="kids-control-key kids-explain-gauge kids-explain-durability"><span>たいきゅう</span><i class="kids-gauge-track"><i></i></i></b><span><strong>たいきゅうゲージ</strong>：ぶつかると へるよ。のこりに きをつけよう。</span></div>' +
            '<div class="kids-control-item"><b class="kids-control-key kids-explain-gauge kids-explain-boost"><span>ブースト</span><i class="kids-gauge-track"><i></i></i></b><span><strong>ブーストゲージ</strong>：つかうと へるよ。はしると かいふくするよ。</span></div>' +
          '</div>' +
          '<p class="kids-note">スマホ・タブレットは、がめんの下にある そうさボタンをつかってね。</p>' +
          makeButton("わかった！ つぎへ", "open-mode", "kids-primary") +
        '</section>';
      return;
    }

    if (screen === "config") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>せってい</h2>' +
          '<p class="kids-lead">そうさを えらぼう</p>' +
          '<div class="kids-setting-row"><span>タブレットそうさ</span><button type="button" class="kids-toggle" data-action="toggle-tablet">' + (tabletControlsEnabled ? "ON" : "OFF") + '</button></div>' +
          '<div class="kids-tablet-layout-setting"><strong>そうさパネル</strong><div class="kids-tablet-layout-list">' +
            '<label class="kids-tablet-layout-card ' + (tabletControlLayout === 1 ? "selected" : "") + '"><input type="radio" name="kidsTabletLayout" data-action="tablet-layout-1" ' + (tabletControlLayout === 1 ? "checked" : "") + '><span class="kids-layout-number">1</span><span class="kids-layout-preview"><b class="mini-steer">← →</b><b class="mini-brake">ブレーキ</b><b class="mini-accel">アクセル<br>↑ブースト</b></span><span class="kids-layout-description">アクセルを上フリックでブースト</span></label>' +
            '<label class="kids-tablet-layout-card ' + (tabletControlLayout === 2 ? "selected" : "") + '"><input type="radio" name="kidsTabletLayout" data-action="tablet-layout-2" ' + (tabletControlLayout === 2 ? "checked" : "") + '><span class="kids-layout-number">2</span><span class="kids-layout-preview"><b class="mini-accel">アクセル</b><b class="mini-brake">ブレーキ</b><b class="mini-steer">← →<small>↑フリック</small></b></span><span class="kids-layout-description">左右エリアを上フリックでブースト</span></label>' +
            '<label class="kids-tablet-layout-card ' + (tabletControlLayout === 3 ? "selected" : "") + '"><input type="radio" name="kidsTabletLayout" data-action="tablet-layout-3" ' + (tabletControlLayout === 3 ? "checked" : "") + '><span class="kids-layout-number">3</span><span class="kids-layout-preview"><b class="mini-steer">←</b><b class="mini-brake">ブレーキ</b><b class="mini-steer">→</b></span><span class="kids-layout-description">アクセル自動・左右同時押しでブースト</span></label>' +
            '<label class="kids-tablet-layout-card ' + (tabletControlLayout === 4 ? "selected" : "") + '"><input type="radio" name="kidsTabletLayout" data-action="tablet-layout-4" ' + (tabletControlLayout === 4 ? "checked" : "") + '><span class="kids-layout-number">4</span><span class="kids-layout-preview"><b class="mini-steer">←</b><b class="mini-boost">ブースト</b><b class="mini-brake">ブレーキ</b><b class="mini-boost">ブースト</b><b class="mini-steer">→</b></span><span class="kids-layout-description">アクセル自動・左右にブーストボタン</span></label>' +
          '</div></div>' +
          '<div class="kids-setting-row"><span>ハンドルのうごき</span><button type="button" class="kids-toggle" data-action="cycle-steering">' + (steeringLevel === 1 ? "1：かるい" : (steeringLevel === 5 ? "5：おもい" : "3：ふつう")) + '</button></div>' +
          '<p class="kids-note">かるい：すばやくまがる ／ おもい：ゆっくりまがる</p>' +
          '<div class="kids-rival-level"><div class="kids-rival-level-options">' +
            '<label class="kids-rival-level-option" aria-label="左の設定"><input type="radio" name="kidsHardRivalLevel" data-action="set-rival-assist" ' + (hardRivalLevel === "assist" ? "checked" : "") + '></label>' +
            '<label class="kids-rival-level-option" aria-label="右の設定"><input type="radio" name="kidsHardRivalLevel" data-action="set-rival-normal" ' + (hardRivalLevel === "normal" ? "checked" : "") + '></label>' +
          '</div></div>' +
          makeButton("セーブデータを リセット", "confirm-reset", "kids-secondary") +
          (resetConfirmOpen ? '<div class="kids-reset-confirm"><strong>セーブデータを リセットしますか？</strong>' + makeButton("はい","reset-progress","kids-primary") + makeButton("いいえ","cancel-reset","kids-secondary") + '</div>' : '') +
          makeButton("もどる", "open-title", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "mode") {
      var progress = getProgress();
      var chosenName = selectedCharacter === "sister" ? "ユノ" : "シン";
      var startVisualClass = selectedCharacter === "sister" ? "kids-start-yuno" : "kids-start-shin";
      root.innerHTML =
        '<section class="kids-card"><h2>どのレースにする？</h2>' +
          '<div class="kids-start-visual ' + startVisualClass + '">' +
            '<img src="img/yunoshin_start.jpeg" alt="ユノとシン。えらんだキャラクターがひかってみえるよ。">' +
            '<span class="kids-start-name kids-start-name-yuno">ユノ</span>' +
            '<span class="kids-start-name kids-start-name-shin">シン</span>' +
          '</div>' +
          '<p class="kids-lead">' + chosenName + 'で あそぼう！</p>' +
          makeButton("ストーリーモード", "choose-story", "kids-primary") +
          (progress.hardCleared ? makeButton("フリーレース", "choose-free", "kids-primary") : '<div class="kids-locked"><strong>フリーレース</strong><span>むずかしい ストーリーを クリアすると あそべるよ</span></div>') +
          makeButton("キャラクターを かえる", "open-title", "kids-secondary") + '</section>';
      return;
    }

    if (screen === "character") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>どちらで はしる？</h2>' +
          '<div class="kids-choice-grid">' +
            '<button type="button" class="kids-choice ' + (selectedCharacter === "sister" ? "selected" : "") + '" data-action="choose-sister">' +
              '<span class="kids-car-swatch car-red"></span><strong>ユノ</strong></button>' +
            '<button type="button" class="kids-choice ' + (selectedCharacter === "brother" ? "selected" : "") + '" data-action="choose-brother">' +
              '<span class="kids-car-swatch car-yellow"></span><strong>シン</strong></button>' +
          '</div>' +
          makeButton("つぎへ", "open-machine", "kids-primary") +
          makeButton("もどる", "open-mode", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "machine") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>マシンを えらぼう</h2>' +
          '<div class="kids-choice-grid kids-machine-grid">' +
            '<button type="button" class="kids-choice ' + (selectedCarType === "std" ? "selected" : "") + '" data-action="choose-car-std"><strong>バランス</strong><span>はやさも カーブも とくい</span></button>' +
            '<button type="button" class="kids-choice ' + (selectedCarType === "spd" ? "selected" : "") + '" data-action="choose-car-spd"><strong>スピード</strong><span>まっすぐが はやい</span></button>' +
            '<button type="button" class="kids-choice ' + (selectedCarType === "grip" ? "selected" : "") + '" data-action="choose-car-grip"><strong>カーブ</strong><span>まがるのが とくい</span></button>' +
          '</div>' +
          makeButton("つぎへ", "open-difficulty", "kids-primary") +
          makeButton("もどる", "open-character", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "difficulty") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>むずかしさを えらぼう</h2>' +
          '<div class="kids-choice-grid">' +
            '<button type="button" class="kids-choice ' + (selectedDifficulty === "easy" ? "selected" : "") + '" data-action="choose-easy">' +
              '<strong>かんたん</strong><span>はじめてでも あんしん</span></button>' +
            '<button type="button" class="kids-choice ' + (selectedDifficulty === "hard" ? "selected" : "") + (!getProgress().easyCleared ? " kids-choice-locked" : "") + '" data-action="choose-hard"' + (!getProgress().easyCleared ? " disabled aria-disabled=\"true\"" : "") + '>' +
              '<strong>むずかしい</strong><span>' + (getProgress().easyCleared ? (selectedMode === "story" ? "なぞの ライバルが とうじょう" : "はやい ライバルが とうじょう") : "かんたんを くりあすると あそべるよ") + '</span></button>' +
          '</div>' +
          (selectedMode === "story" ? "" : makeButton("つぎへ", "open-course", "kids-primary")) +
          makeButton("もどる", selectedMode === "story" ? "open-mode" : "open-machine", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "hard-intro") {
      root.innerHTML =
        '<section class="kids-card kids-hard-intro-card">' +
          '<h2>なぞの ライバルが あらわれた！</h2>' +
          '<img class="kids-story-image" src="img/3viser.jpeg" alt="ヘルメットをかぶった3にんのライバル">' +
          '<div class="kids-message-frame">この3にんに かてるかな？<br>さいごまで あきらめずに はしろう！</div>' +
          makeButton("レースへ！", "start-race", "kids-primary") +
        '</section>';
      return;
    }

    if (screen === "course") {
      var courseHtml = selectedMode === "story"
        ? '<div class="kids-course-fixed"><strong>いろいろコース</strong><span>ストーリーの レースは このコースだよ</span></div>'
        : '<div class="kids-choice-grid">' +
            courseChoice("mix", "いろいろ", "いろいろなカーブ") +
            courseChoice("speed", "こうそく", "まっすぐが おおい") +
            courseChoice("tech", "ぐにゃぐにゃ", "カーブが おおい") +
          '</div>';
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>コースを えらぼう</h2>' + courseHtml +
          makeButton("レースへ！", "start-race", "kids-primary") +
          makeButton("もどる", "open-difficulty", "kids-secondary") +
        '</section>';
      return;
    }
  }

  function courseChoice(key, title, description) {
    return '<button type="button" class="kids-choice ' + (selectedCourse === key ? "selected" : "") + '" data-action="choose-course-' + key + '">' +
      '<strong>' + title + '</strong><span>' + description + '</span></button>';
  }

  function applyTabletPreference() {
    document.body.classList.toggle("kids-tablet-controls", tabletControlsEnabled);
    document.body.dataset.kidsTabletLayout = String(tabletControlLayout);
    var pad = document.getElementById("vPadDock");
    if (pad) {
      pad.setAttribute("aria-hidden", tabletControlsEnabled ? "false" : "true");
      pad.setAttribute("data-layout", String(tabletControlLayout));
    }
  }

  function startKidsRace() {
    // 既存の設定UIを使わず、キッズ版の固定ルールをセットします。
    var courseSelect = document.getElementById("courseSelect");
    var carSelect = document.getElementById("carSelect");
    var diffSelect = document.getElementById("diffSelect");
    var lapsSelect = document.getElementById("lapsSelect");
    var carsCountSelect = document.getElementById("carsCountSelect");
    var weatherSelect = document.getElementById("weatherSelect");
    var weatherRandSelect = document.getElementById("weatherRandSelect");

    if (!courseSelect || !carSelect || !diffSelect || typeof syncDesc !== "function") return;

    // キッズ版の基本ルールを毎回ここで強制します。
    if (selectedMode === "story") { selectedCourse = "mix"; selectedCarType = "std"; }
    courseSelect.value = selectedCourse;
    carSelect.value = selectedCarType;
    diffSelect.value = selectedDifficulty;
    lapsSelect.value = "5";
    carsCountSelect.value = "8";
    weatherSelect.value = "clear";
    weatherRandSelect.value = "off";

    // 元の車体色を一度だけ保存し、選択中のマシンだけをキャラクター色にします。
    if (window.cars) {
      if (!originalCarColors) {
        originalCarColors = {};
        Object.keys(cars).forEach(function (key) {
          originalCarColors[key] = { body: cars[key].body, wing: cars[key].wing };
        });
      }
      Object.keys(originalCarColors).forEach(function (key) {
        if (cars[key]) {
          cars[key].body = originalCarColors[key].body;
          cars[key].wing = originalCarColors[key].wing;
        }
      });
      if (cars[selectedCarType]) {
        cars[selectedCarType].body = selectedCharacter === "sister" ? "#e53935" : "#ffd21f";
        cars[selectedCarType].wing = selectedCharacter === "sister" ? "#ffb3b3" : "#fff0a6";
      }
    }

    window.kidsModeActive = true;
    window.kidsSelectedDifficulty = selectedDifficulty;
    window.kidsSelectedMode = selectedMode;
    // キッズ版で実際に見える共通HUD・タッチ操作を、ひらがな中心の表示にする。
    function setKidsText(id, value) {
      var el = document.getElementById(id);
      if (el) el.textContent = value;
    }
    setKidsText("openSetupBtn", "タイトルにもどる");
    var sidePanels = document.querySelectorAll(".side .panel");
    if (sidePanels[0]) {
      var title = sidePanels[0].querySelector(".ptitle");
      if (title) title.textContent = "レースのようす";
      var labels = sidePanels[0].querySelectorAll(".row span");
      if (labels[0]) labels[0].textContent = "しゅんい：";
      if (labels[1]) labels[1].textContent = "しゅうかい：";
      if (labels[2]) labels[2].textContent = "スピード：";
      if (labels[3]) labels[3].textContent = "じょうたい：";
      if (labels[4]) labels[4].textContent = "タイム：";
      var fpsRow = sidePanels[0].querySelector("#fpsDisplay");
      if (fpsRow && fpsRow.parentElement) fpsRow.parentElement.style.display = "none";
    }
    if (sidePanels[1]) {
      var conditionTitle = sidePanels[1].querySelector(".ptitle");
      if (conditionTitle) conditionTitle.textContent = "くるまのじょうたい";
      var conditionLabels = sidePanels[1].querySelectorAll(".row span");
      if (conditionLabels[0]) conditionLabels[0].textContent = "くるま：";
      if (conditionLabels[1]) conditionLabels[1].textContent = "タイヤ：";
      if (conditionLabels[2]) conditionLabels[2].textContent = "ブースト：";
    }
    if (sidePanels[2]) {
      sidePanels[2].innerHTML = '<div class="ptitle">そうさ</div>Space：ブースト<br>↓を 3びょう おすと リタイア<br>スマホは がめんのボタンを つかってね。';
    }
    var steerHint = document.querySelector(".vSteerSub");
    if (steerHint) steerHint.textContent = "ひだり・みぎ";
    var brakeZone = document.getElementById("vBrakeZone");
    if (brakeZone) brakeZone.innerHTML = "ブレーキ";
    var turboBadge = document.querySelector(".vTurboBadge");
    if (turboBadge) turboBadge.textContent = "▲ ブースト";
    var accelMain = document.querySelector(".vAccelMain");
    if (accelMain) accelMain.textContent = "アクセル";
    var accelSub = document.querySelector(".vAccelSub");
    if (accelSub) accelSub.textContent = "おすと はしる／うえで ブースト";
    window.kidsSelectedCharacter = selectedCharacter;
    window.kidsSteeringLevel = steeringLevel;
    // 通常NPC用の色（家族5色：赤・黄・ピンク・青・緑とは重複させません）。
    window.kidsNpcColorPalette = [
      { name: "むらさき", body: "#8b5cf6", wing: "#e9d5ff" },
      { name: "オレンジ", body: "#ff8c00", wing: "#ffe0b2" },
      { name: "グレー", body: "#a0a8b4", wing: "#f1f5f9" },
      { name: "くろ", body: "#263238", wing: "#90a4ae" },
      { name: "しろ", body: "#f5f5f5", wing: "#607d8b" },
      { name: "みずいろ", body: "#00a6a6", wing: "#b2f5ea" },
      { name: "ちゃいろ", body: "#8d6e63", wing: "#d7ccc8" }
    ];

    // むずかしいモード専用のシークレットライバル。先頭3枠に最速の性能を割り当てます。
    var rivalSpeedMultipliers = hardRivalLevel === "assist"
      ? [1.010, 1.005, 1.002]
      : [1.020, 1.015, 1.010];
    window.kidsHardRivalProfiles = [
      // 緑・青・ピンクの速度倍率は設定画面の難易度選択に連動します。
      { name: "みどり", body: "#22a447", wing: "#b8f2c8", speedMultiplier: rivalSpeedMultipliers[0] },
      { name: "あお", body: "#2684ff", wing: "#b8dcff", speedMultiplier: rivalSpeedMultipliers[1] },
      { name: "ピンク", body: "#ff4fa3", wing: "#ffd1e6", speedMultiplier: rivalSpeedMultipliers[2] }
    ];

    if (typeof gameMode !== "undefined") gameMode = "test";
    syncDesc();

    root.classList.add("hidden");
    document.body.classList.add("kids-racing");
    if (typeof executeDirectMainRace === "function") {
      executeDirectMainRace();
    } else if (typeof startRace === "function") {
      startRace();
    }
  }

  function handleAction(action) {
    switch (action) {
      case "open-title": showScreen("title"); break;
      case "open-config": showScreen("config"); break;
      case "open-mode": showScreen("mode"); break;
      case "choose-story": selectedMode = "story"; window.kidsSelectedMode = selectedMode; selectedCarType = "std"; showScreen("difficulty"); break;
      case "choose-free": if (getProgress().hardCleared) { selectedMode = "free"; window.kidsSelectedMode = selectedMode; showScreen("machine"); } break;
      case "choose-sister": selectedCharacter = "sister"; selectedMode = "story"; window.kidsSelectedMode = selectedMode; showScreen("controls"); break;
      case "choose-brother": selectedCharacter = "brother"; selectedMode = "story"; window.kidsSelectedMode = selectedMode; showScreen("controls"); break;
      case "open-character": showScreen("character"); break;
      case "open-machine": showScreen("machine"); break;
      case "choose-car-std": selectedCarType = "std"; showScreen("machine"); break;
      case "choose-car-spd": selectedCarType = "spd"; showScreen("machine"); break;
      case "choose-car-grip": selectedCarType = "grip"; showScreen("machine"); break;
      case "open-difficulty": showScreen("difficulty"); break;
      case "choose-easy":
        selectedDifficulty = "easy";
        if (selectedMode === "story") startKidsRace();
        else showScreen("difficulty");
        break;
      case "choose-hard":
        if (getProgress().easyCleared) {
          selectedDifficulty = "hard";
          if (selectedMode === "story") showScreen("hard-intro");
          else showScreen("difficulty");
        }
        break;
      case "open-course": selectedCourse = selectedMode === "story" ? "mix" : "mix"; showScreen("course"); break;
      case "show-hard-intro": if (selectedMode === "story" && selectedDifficulty === "hard") showScreen("hard-intro"); break;
      case "choose-course-mix": selectedCourse = "mix"; showScreen("course"); break;
      case "choose-course-speed": selectedCourse = "speed"; showScreen("course"); break;
      case "choose-course-tech": selectedCourse = "tech"; showScreen("course"); break;
      case "toggle-tablet":
        tabletControlsEnabled = !tabletControlsEnabled; savePreferences(); applyTabletPreference(); showScreen("config"); break;
      case "tablet-layout-1": case "tablet-layout-2": case "tablet-layout-3": case "tablet-layout-4":
        tabletControlLayout = Number(action.slice(-1)); savePreferences(); applyTabletPreference(); showScreen("config"); break;
      case "cycle-steering":
        steeringLevel = steeringLevel === 1 ? 3 : (steeringLevel === 3 ? 5 : 1); savePreferences(); showScreen("config"); break;
      case "set-rival-assist":
        hardRivalLevel = "assist"; savePreferences(); showScreen("config"); break;
      case "set-rival-normal":
        hardRivalLevel = "normal"; savePreferences(); showScreen("config"); break;
      case "confirm-reset": resetConfirmOpen = true; showScreen("config"); break;
      case "reset-progress": resetAllProgress(); resetConfirmOpen = false; showScreen("config"); break;
      case "cancel-reset": resetConfirmOpen = false; showScreen("config"); break;
      case "start-race": startKidsRace(); break;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadPreferences();
    loadProgress();
    document.body.classList.add("kids-mode");

    root = document.createElement("div");
    root.id = "kidsFlow";
    root.className = "kids-flow";
    root.addEventListener("click", function (event) {
      var button = event.target.closest("[data-action]");
      if (!button || button.disabled) return;
      if (typeof unlockAudio === "function") unlockAudio();
      handleAction(button.getAttribute("data-action"));
    });
    document.body.appendChild(root);

    // メニュー表示中にSpaceキーで通常版のレース開始処理へ抜けないようにします。
    window.addEventListener("keydown", function (event) {
      if (root && !root.classList.contains("hidden") && event.code === "Space") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);

    // 既存の通常版メニューは表示せず、キッズ版の画面を入口にします。
    ["modeFloat", "careerFlowFloat", "setupFloat", "qualifyingResultFloat", "machineSettingFloat"].forEach(function (id) {
      var element = document.getElementById(id);
      if (element) element.classList.add("hidden");
    });

    applyTabletPreference();
    showScreen("title");
    // キッズ版タイトルを用意してから通常版の初期非表示を解除します。
    document.documentElement.classList.remove("kids-startup");

    // レース終了後は通常版の設定画面ではなくキッズ版タイトルへ戻します。
    if (typeof returnToSetupScreen === "function") {
      originalReturnToSetupScreen = returnToSetupScreen;
      returnToSetupScreen = function () {
        recordStoryResult();
        originalReturnToSetupScreen();
        if (typeof setSetupFloatVisible === "function") setSetupFloatVisible(false);
        document.body.classList.remove("kids-racing");
        showScreen("mode");
      };
    }


    // v0.15: ハードモード初ゆうしょう時の5画面記念セレモニー。
    // 既存のレース結果処理を残し、ゆうしょう時だけ表示内容とページ数を拡張します。
    var originalOpenRaceResultFlow = window.openRaceResultFlow;
    var originalRenderRaceResultStep = window.renderRaceResultStep;

    window.renderRaceResultStep = function () {
      var summary = window.raceResultState && window.raceResultState.summary;
      var player = summary && summary.playerEntry;
      var playerRank = player ? Number(player.rank) : NaN;
      var isHardStory = selectedMode === "story" &&
        window.kidsModeActive === true &&
        window.kidsSelectedDifficulty === "hard";
      var isKidsVictory = isHardStory &&
        player && player.finished && !player.retired && playerRank === 1 &&
        window.raceResultState.maxStep === 6;
      var isHardLowerFinish = isHardStory &&
        player && player.finished && !player.retired && playerRank > 1 &&
        window.raceResultState.maxStep === 2;
      // フリーレースの難しいで1位なら、3人のストーリー演出を使わず表彰台写真だけを表示。
      var isFreeHardVictory = selectedMode === "free" &&
        window.kidsModeActive === true &&
        window.kidsSelectedDifficulty === "hard" &&
        player && player.finished && !player.retired && playerRank === 1 &&
        window.raceResultState.maxStep === 1;

      if (!isKidsVictory && !isHardLowerFinish && !isFreeHardVictory) {
        if (typeof originalRenderRaceResultStep === "function") originalRenderRaceResultStep();
        return;
      }

      var step = window.raceResultState.step;
      var titleEl = document.getElementById("resultScreenTitle");
      var subEl = document.getElementById("resultScreenSub");
      var badgeEl = document.getElementById("resultStepBadge");
      var bodyEl = document.getElementById("resultScreenBody");
      var prevBtn = document.getElementById("resultPrevBtn");
      var nextBtn = document.getElementById("resultNextBtn");
      var finishBtn = document.getElementById("resultFinishBtn");
      if (!titleEl || !bodyEl || !nextBtn) return;

      if (badgeEl) badgeEl.style.display = "none";
      if (subEl) subEl.style.display = "none";
      if (prevBtn) prevBtn.style.display = "none";
      if (finishBtn) finishBtn.style.display = "none";
      var headerEl = titleEl.closest(".raceResultHeader");
      if (headerEl) headerEl.style.display = "none";
      titleEl.textContent = "";

      if (isFreeHardVictory) {
        var freeWinnerImage = window.kidsSelectedCharacter === "brother"
          ? "img/shin_winner.jpeg"
          : "img/yuno_winner.jpeg";
        var freeWinnerName = window.kidsSelectedCharacter === "brother" ? "シン" : "ユノ";
        bodyEl.innerHTML =
          '<div class="kids-result-scene">' +
            '<img class="kids-story-image kids-winner-image" src="' + freeWinnerImage + '" alt="' + freeWinnerName + 'のゆうしょう写真">' +
            '<div class="kids-message-frame">1いで ゴール！<br>' + freeWinnerName + '、ゆうしょうおめでとう！</div>' +
          '</div>';
      } else if (isHardLowerFinish && step === 1) {
        bodyEl.innerHTML =
          '<div class="kids-result-scene">' +
            '<img class="kids-story-image" src="img/3viser.jpeg" alt="ヘルメットをかぶった3にん">' +
            '<div class="kids-message-frame">まだまだ れんしゅうが たりないな。<br>つぎは がんばってね。</div>' +
          '</div>';
      } else if (isHardLowerFinish && step === 2) {
        var hints = window.kidsHardFinishHints || [];
        var hint = hints.length ? hints[Math.floor(Math.random() * hints.length)] : "";
        bodyEl.innerHTML =
          '<div class="kids-result-scene">' +
            '<img class="kids-story-image" src="img/3viser.jpeg" alt="ヘルメットをかぶった3人">' +
            '<div class="kids-message-frame"><strong>ヒント</strong><br>' + hint + '</div>' +
          '</div>';
      } else if (step === 1) {
        bodyEl.innerHTML =
          '<div class="kids-result-scene">' +
            '<img class="kids-story-image" src="img/3viser.jpeg" alt="ヘルメットをかぶった3人">' +
            '<div class="kids-message-frame">すばらしい はしりだったね！<br>ゆうしょうおめでとう！</div>' +
          '</div>';
      } else if (step === 2) {
        bodyEl.innerHTML =
          '<div class="kids-result-scene">' +
            '<img class="kids-story-image" src="img/3members.jpeg" alt="ヘルメットをとった3にん">' +
            '<div class="kids-message-frame">ヘルメットを とってみると……<br>なんと レーサーは<br>おかあさん、おとうさん、おじさんだった！</div>' +
          '</div>';
      } else if (step === 3) {
        bodyEl.innerHTML =
          '<div class="kids-result-scene">' +
            '<img class="kids-story-image kids-polaroid-photo" src="img/family.jpeg" alt="かぞくみんなのきねんしゃしん">' +
            '<div class="kids-message-frame">みんなで きねんさつえい！</div>' +
          '</div>';
      } else if (step === 4) {
        var winnerImage = window.kidsSelectedCharacter === "brother"
          ? "img/shin_winner.jpeg"
          : "img/yuno_winner.jpeg";
        var winnerAlt = window.kidsSelectedCharacter === "brother" ? "シンのゆうしょうきねんしゃしん" : "ユノのゆうしょうきねんしゃしん";
        bodyEl.innerHTML =
          '<div class="kids-result-scene">' +
            '<img class="kids-story-image kids-winner-image" src="' + winnerImage + '" alt="' + winnerAlt + '">' +
            '<div class="kids-message-frame">こんかいの ゆうしょうは<br>' + (window.kidsSelectedCharacter === "brother" ? "しんさんです！" : "ゆのさんです！") + '<br>おめでとうございます！</div>' +
          '</div>';
      } else if (step === 5) {
        bodyEl.innerHTML =
          '<div class="kids-prize-scene"><img class="kids-prize-card" src="img/card.jpeg" alt="きねんひんのカード"><div class="kids-message-frame">おじさんから プレゼントがあるよ！<br>このがめんを おじさんにみせてね。</div></div>';
      } else {
        bodyEl.innerHTML =
          '<div class="kids-result-scene"><div class="kids-message-frame">フリーレースで<br>あそべるようになったよ！</div></div>';
      }

      nextBtn.textContent = isHardLowerFinish ? (step < 2 ? "つぎへ" : "もどる") : (step < 6 ? "つぎへ" : "もどる");
      bodyEl.scrollTop = 0;
    };

    window.openRaceResultFlow = function (sortedAll) {
      if (typeof originalOpenRaceResultFlow !== "function") return;
      originalOpenRaceResultFlow(sortedAll);
      var summary = window.raceResultState && window.raceResultState.summary;
      var player = summary && summary.playerEntry;
      var playerRank = player ? Number(player.rank) : NaN;
      var isKidsVictory = selectedMode === "story" &&
        window.kidsModeActive === true &&
        window.kidsSelectedDifficulty === "hard" &&
        player && player.finished && !player.retired && playerRank === 1;
      var isFreeHardVictory = selectedMode === "free" &&
        window.kidsModeActive === true &&
        window.kidsSelectedDifficulty === "hard" &&
        player && player.finished && !player.retired && playerRank === 1;
      if (isKidsVictory) {
        window.raceResultState.step = 1;
        window.raceResultState.maxStep = 6;
        window.renderRaceResultStep();
      } else if (isFreeHardVictory) {
        window.raceResultState.step = 1;
        window.raceResultState.maxStep = 1;
        window.renderRaceResultStep();
      } else if (selectedMode === "story" && window.kidsModeActive === true &&
        player && player.finished && !player.retired &&
        window.kidsSelectedDifficulty === "hard" && player.rank > 1) {
        window.raceResultState.step = 1;
        window.raceResultState.maxStep = 2;
        window.renderRaceResultStep();
      } else if (selectedMode === "story" && window.kidsModeActive === true &&
        player && player.retired) {
        var availableHints = Array.isArray(window.kidsRetireHints)
          ? window.kidsRetireHints.filter(function(h) { return typeof h === "string" && h.trim(); })
          : [];
        window.raceResultState.step = 1;
        window.raceResultState.maxStep = availableHints.length ? 2 : 1;
        window.renderRaceResultStep();
      }
    };

    var openSetup = document.getElementById("openSetupBtn");
    if (openSetup) {
      openSetup.style.display = "none";
      openSetup.onclick = function () {
        if (typeof returnToSetupScreen === "function") returnToSetupScreen();
      };
    }
  });
})();
