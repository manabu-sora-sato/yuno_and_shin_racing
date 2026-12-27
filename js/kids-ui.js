/*
 * FormulaStyle キッズ版 UIフロー
 * Version: 0.05
 * 第1段階：タイトルからレース開始までの画面遷移を担当します。
 * キッズ版の固定ルールと難易度別ライバル編成を設定します。
 */
(function () {
  "use strict";

  var selectedCharacter = "sister";
  var selectedDifficulty = "easy";
  var selectedCarType = "std";
  var originalCarColors = null;
  var selectedMode = "story";
  var selectedCourse = "mix";
  var tabletControlsEnabled = true;
  var progress = { easyCleared: false, hardCleared: false };
  var root = null;
  var originalReturnToSetupScreen = null;

  function loadPreferences() {
    try {
      var saved = JSON.parse(localStorage.getItem("yunoShinKidsPreferences") || "{}");
      tabletControlsEnabled = saved.tabletControls !== false;
    } catch (e) {
      tabletControlsEnabled = true;
    }
  }

  function loadProgress() {
    try {
      var saved = JSON.parse(localStorage.getItem("yunoShinKidsProgress") || "{}");
      progress.easyCleared = saved.easyCleared === true;
      progress.hardCleared = saved.hardCleared === true;
      if (progress.hardCleared) progress.easyCleared = true;
    } catch (e) {
      progress = { easyCleared: false, hardCleared: false };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem("yunoShinKidsProgress", JSON.stringify(progress));
    } catch (e) {
      // 保存できない環境では、このページを開いている間だけ解放状態を保持します。
    }
  }

  function recordStoryResult() {
    if (selectedMode !== "story" || typeof raceResultState === "undefined" || !raceResultState.summary) return;
    var player = raceResultState.summary.playerEntry;
    if (!player || player.retired || !player.finished || player.rank !== 1) return;
    if (selectedDifficulty === "easy" && !progress.easyCleared) {
      progress.easyCleared = true;
      saveProgress();
    } else if (selectedDifficulty === "hard" && !progress.hardCleared) {
      progress.easyCleared = true;
      progress.hardCleared = true;
      saveProgress();
    }
  }

  function savePreferences() {
    try {
      localStorage.setItem("yunoShinKidsPreferences", JSON.stringify({
        tabletControls: tabletControlsEnabled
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
          '<div class="kids-logo">FORMULA<span>STYLE</span></div>' +
          '<div class="kids-version">キッズ版</div>' +
          '<p class="kids-lead">レースに ちょうせんしよう！</p>' +
          makeButton("あそぶ", "open-mode", "kids-primary") +
          makeButton("せってい", "open-config", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "config") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>せってい</h2>' +
          '<p class="kids-lead">タブレットで あそぶときは ON にしてね。</p>' +
          '<div class="kids-setting-row"><span>タブレットそうさ</span>' +
            '<button type="button" class="kids-toggle" data-action="toggle-tablet">' +
              (tabletControlsEnabled ? "ON" : "OFF") +
            '</button></div>' +
          '<p class="kids-note">パソコンでは キーボードで そうさできます。</p>' +
          makeButton("もどる", "open-title", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "mode") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>どのレースにする？</h2>' +
          '<p class="kids-lead">まずは ストーリーに ちょうせん！</p>' +
          '<p class="kids-note">' + (progress.hardCleared ? "ストーリー ぜんぶ クリア！フリーレース OK！" : (progress.easyCleared ? "かんたん クリア！むずかしいが あそべるよ！" : "かんたんを クリアすると むずかしいが あそべるよ")) + '</p>' +
          makeButton("ストーリーモード", "choose-story", "kids-primary") +
          (progress.hardCleared
            ? makeButton("フリーレース", "choose-free", "kids-primary")
            : '<div class="kids-locked"><strong>フリーレース</strong><span>むずかしい ストーリーを クリアすると あそべるよ</span></div>') +
          makeButton("タイトルへ", "open-title", "kids-secondary") +
        '</section>';
      return;
    }

    if (screen === "character") {
      root.innerHTML =
        '<section class="kids-card">' +
          '<h2>どちらで はしる？</h2>' +
          '<div class="kids-choice-grid">' +
            '<button type="button" class="kids-choice ' + (selectedCharacter === "sister" ? "selected" : "") + '" data-action="choose-sister">' +
              '<span class="kids-car-swatch car-red"></span><strong>おねえちゃん</strong></button>' +
            '<button type="button" class="kids-choice ' + (selectedCharacter === "brother" ? "selected" : "") + '" data-action="choose-brother">' +
              '<span class="kids-car-swatch car-yellow"></span><strong>おとうと</strong></button>' +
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
            '<button type="button" class="kids-choice ' + (selectedDifficulty === "hard" ? "selected" : "") + '" data-action="choose-hard"' + (!progress.easyCleared ? " disabled" : "") + '>' +
              '<strong>むずかしい</strong><span>' + (progress.easyCleared ? "つよい ライバルが とうじょう" : "かんたんを クリアすると あそべるよ") + '</span></button>' +
          '</div>' +
          makeButton("つぎへ", "open-course", "kids-primary") +
          makeButton("もどる", "open-machine", "kids-secondary") +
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
          '<h2>コースを かくにんしよう</h2>' + courseHtml +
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
    var pad = document.getElementById("vPadDock");
    if (pad) pad.setAttribute("aria-hidden", tabletControlsEnabled ? "false" : "true");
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
    if (selectedMode === "story") selectedCourse = "mix"; // ストーリーは標準ミックス固定。フリーは選択コースを使います。
    courseSelect.value = selectedCourse;
    carSelect.value = selectedCarType;
    diffSelect.value = selectedDifficulty;
    lapsSelect.value = "10";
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
    // 通常NPC用の色（家族5色：赤・黄・ピンク・青・緑とは重複させません）。
    window.kidsNpcColorPalette = [
      { body: "#8b5cf6", wing: "#e9d5ff" },
      { body: "#ff8c00", wing: "#ffe0b2" },
      { body: "#a0a8b4", wing: "#f1f5f9" },
      { body: "#263238", wing: "#90a4ae" },
      { body: "#f5f5f5", wing: "#607d8b" },
      { body: "#00a6a6", wing: "#b2f5ea" },
      { body: "#8d6e63", wing: "#d7ccc8" }
    ];

    // むずかしいモード専用のシークレットライバル。先頭3枠に最速の性能を割り当てます。
    window.kidsHardRivalProfiles = [
      { name: "おかあさん", body: "#ff4fa3", wing: "#ffd1e6" },
      { name: "おとうさん", body: "#2684ff", wing: "#b8dcff" },
      { name: "おじさん", body: "#22a447", wing: "#b8f2c8" }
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
      case "choose-story": selectedMode = "story"; showScreen("character"); break;
      case "choose-free":
        if (progress.hardCleared) { selectedMode = "free"; showScreen("character"); }
        break;
      case "choose-sister": selectedCharacter = "sister"; showScreen("character"); break;
      case "choose-brother": selectedCharacter = "brother"; showScreen("character"); break;
      case "open-character": showScreen("character"); break;
      case "open-machine": showScreen("machine"); break;
      case "choose-car-std": selectedCarType = "std"; showScreen("machine"); break;
      case "choose-car-spd": selectedCarType = "spd"; showScreen("machine"); break;
      case "choose-car-grip": selectedCarType = "grip"; showScreen("machine"); break;
      case "open-difficulty": showScreen("difficulty"); break;
      case "choose-easy": selectedDifficulty = "easy"; showScreen("difficulty"); break;
      case "choose-hard":
        if (progress.easyCleared) { selectedDifficulty = "hard"; showScreen("difficulty"); }
        break;
      case "open-course": selectedCourse = selectedMode === "story" ? "mix" : "mix"; showScreen("course"); break;
      case "choose-course-mix": selectedCourse = "mix"; showScreen("course"); break;
      case "choose-course-speed": selectedCourse = "speed"; showScreen("course"); break;
      case "choose-course-tech": selectedCourse = "tech"; showScreen("course"); break;
      case "toggle-tablet":
        tabletControlsEnabled = !tabletControlsEnabled;
        savePreferences();
        applyTabletPreference();
        showScreen("config");
        break;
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

    // レース終了後は通常版の設定画面ではなくキッズ版タイトルへ戻します。
    if (typeof returnToSetupScreen === "function") {
      originalReturnToSetupScreen = returnToSetupScreen;
      returnToSetupScreen = function () {
        recordStoryResult();
        originalReturnToSetupScreen();
        if (typeof setSetupFloatVisible === "function") setSetupFloatVisible(false);
        document.body.classList.remove("kids-racing");
        showScreen("title");
      };
    }

    var openSetup = document.getElementById("openSetupBtn");
    if (openSetup) {
      openSetup.style.display = "none";
      openSetup.onclick = function () {
        if (typeof returnToSetupScreen === "function") returnToSetupScreen();
      };
    }
  });
})();
