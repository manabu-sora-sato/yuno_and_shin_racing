/*
 * FormulaStyle Vertical Machine Setting UI Controller (v1.7.00.8)
 * Connects the 11-item setting overlay and 11-item ON/OFF switch to pre-qualifying & pre-race flows.
 */
(function(global) {
  "use strict";

  var partHighlightZones = {
    engine: { label: "エンジン", rects: [{ x: 15, y: 36, w: 16, h: 18 }] },
    tire: { label: "タイヤ", rects: [{ x: 4, y: 8, w: 11, h: 15 }, { x: 31, y: 8, w: 11, h: 15 }, { x: 0, y: 42, w: 11, h: 17 }, { x: 35, y: 42, w: 11, h: 17 }] },
    suspension: { label: "サス", rects: [{ x: 11, y: 12, w: 24, h: 8 }, { x: 9, y: 46, w: 28, h: 8 }] },
    frontWing: { label: "Fウイング", rects: [{ x: 5, y: 2, w: 36, h: 9 }] },
    rearWing: { label: "Rウイング", rects: [{ x: 6, y: 56, w: 34, h: 9 }] },
    gear: { label: "ギア比", rects: [{ x: 18, y: 49, w: 10, h: 9 }] },
    brake: { label: "ブレーキ", rects: [{ x: 6, y: 11, w: 7, h: 9 }, { x: 33, y: 11, w: 7, h: 9 }, { x: 3, y: 46, w: 7, h: 9 }, { x: 36, y: 46, w: 7, h: 9 }] },
    ers: { label: "ERS", rects: [{ x: 16, y: 42, w: 14, h: 11 }] },
    chassis: { label: "ボディ", rects: [{ x: 12, y: 16, w: 22, h: 40 }] },
    steeringLock: { label: "切れ角", rects: [{ x: 6, y: 9, w: 34, h: 13 }] },
    response: { label: "応答性", rects: [{ x: 16, y: 22, w: 14, h: 12 }] }
  };

  var mechanicGuides = {
    engine: {
      title: "1. エンジン（出力・壊れにくさ・燃費・軽さ）",
      body: "マシンの動力性能と消耗を決める中核パーツです。星が多いほど有利な特性を表し、出力を重視するとストレートで伸びますが、壊れにくさや燃費は控えめになります。",
      tradeoff: "トレードオフ：出力↑ ⇔ 壊れにくさ・燃費・軽さ↓"
    },
    tire: {
      title: "2. タイヤコンパウンド（全4種）",
      body: "路面グリップと寿命を決めます。ソフトはグリップが高い反面摩耗が早く、ハードやオールラウンド・レインはコースや天候に合わせて使い分けます。",
      tradeoff: "トレードオフ：グリップ力↑ ⇔ 摩耗ライフ（寿命）↓"
    },
    suspension: {
      title: "3. サスペンション（ソフト / ノーマル / ハード）",
      body: "ハンドル入力を受けた後、足回りを経由してタイヤが反応する速さと負担を決める二重フィルタです。ハードにすると反応が速くなりますがタイヤ負荷が高まります。",
      tradeoff: "トレードオフ：操舵反応の鋭さ↑ ⇔ タイヤ摩耗負荷↑"
    },
    frontWing: {
      title: "4. フロントウイング（10° / 20° / 36°）",
      body: "コーナー進入時の曲がりやすさ（回頭性）と前方追突時の破損リスクに関わります。角度を立てると曲がりやすくなりますが、最高速は落ちます。",
      tradeoff: "トレードオフ：コーナー回頭性↑ ⇔ 最高速↓（追突破損注意）"
    },
    rearWing: {
      title: "5. リアウイング（10° / 20° / 36°）",
      body: "高速域の直進安定性と旋回後半の踏ん張りを決めます。角度を寝かせると最高速が伸びますが、高速コーナーの安定感やブロック時のリスクに注意が必要です。",
      tradeoff: "トレードオフ：高速安定・踏ん張り↑ ⇔ 最高速↓"
    },
    gear: {
      title: "6. ギア比（1：超加速 〜 5：超最高速）",
      body: "加速力と最高速の配分です。テクニカルや急シケインでは1〜2、長いストレートがあるコースでは4〜5が向いています。",
      tradeoff: "トレードオフ：立ち上がり加速↑ ⇔ 最高速の伸び↑"
    },
    brake: {
      title: "7. ブレーキ（弱 / 中 / 強）",
      body: "ブレーキ操作時の制動力の強さを調整します。強にするとしっかり減速できますが、タイヤへの摩耗負担が増えます。",
      tradeoff: "トレードオフ：制動力の強さ↑ ⇔ タイヤ摩耗↑"
    },
    ers: {
      title: "8. 回生ブレーキ［ERS］（弱 / 中 / 強）",
      body: "アクセルを離したときの回生減速の強さを調整します。強にするとアクセルオフでしっかり減速し、弱にすると惰性が伸びやすくなります。",
      tradeoff: "トレードオフ：アクセルオフ減速↑ ⇔ 惰性の伸び↓"
    },
    chassis: {
      title: "9. ボディ・シャーシ（ライト / スタンダード / ヘビー）",
      body: "車体全体の耐久上限と軽快さの土台です。ライトは軽快ですが耐久が低く、ヘビーは高耐久ですが車重で加減速・旋回が重くなります。",
      tradeoff: "トレードオフ：車体の軽快さ↑ ⇔ 耐久上限↑"
    },
    steeringLock: {
      title: "10. ステアリングロック（1：穏やか 〜 5：鋭い）",
      body: "一入力に対して実際に曲がる角度・切れ味の強さです。5に近づくほど鋭く深く曲がれますが、タイヤ横負荷が増え狭いコースでは注意が必要です。",
      tradeoff: "トレードオフ：最大舵角・切れ味↑ ⇔ 安定感・タイヤ温存↓"
    },
    response: {
      title: "11. ハンドルレスポンス（OFF：従来挙動／ON：1〜5立ち上がり速度）",
      body: "OFFのときは従来挙動で動きます。ONにすると1〜5の選択値に応じた立ち上がり速度で横移動が立ち上がります（1が最も遅く、5が最も速い）。",
      tradeoff: "検証モード：OFF（従来） / ON（1〜5段階立ち上がり）"
    }
  };

  var engineAxisPresets = {
    power: { power: 5, durable: 2, fuel: 2, light: 3 },
    balance: { power: 3, durable: 3, fuel: 3, light: 3 },
    eco: { power: 2, durable: 5, fuel: 5, light: 3 },
    light: { power: 3, durable: 3, fuel: 4, light: 5 }
  };

  var activePartKey = "engine";
  var pendingContext = {
    sessionType: "main_race",
    returnTarget: "setup",
    onConfirm: null,
    onBack: null
  };
  var activeColors = {
    body: "#1f6feb",
    wing: "#79c0ff",
    sub: "#ffd60a",
    helmet: "#ffd60a"
  };
  var uiInitialized = false;

  function renderStars(count) {
    var max = 5;
    var n = Math.max(0, Math.min(max, Number(count) || 0));
    var html = "";
    for (var i = 0; i < max; i++) {
      if (i < n) html += '<span class="starFilled">★</span>';
      else html += '<span class="starEmpty">☆</span>';
    }
    return html;
  }

  function applyEngineAxes(presetKey) {
    var ax = engineAxisPresets[presetKey] || engineAxisPresets.balance;
    var p = document.getElementById("ax-power");
    var f = document.getElementById("ax-fragile");
    var fu = document.getElementById("ax-fuel");
    var w = document.getElementById("ax-weight");
    if (p) p.innerHTML = renderStars(ax.power);
    if (f) f.innerHTML = renderStars(ax.durable);
    if (fu) fu.innerHTML = renderStars(ax.fuel);
    if (w) w.innerHTML = renderStars(ax.light);
  }

  function resolveSelectedVehicleColorsAndMeta() {
    var selectedCarKey = (typeof carSelect !== "undefined" && carSelect) ? carSelect.value : "std";
    var carDef = (typeof cars !== "undefined" && cars[selectedCarKey]) ? cars[selectedCarKey] : null;
    var bodyHex = carDef && carDef.body ? carDef.body : "#1f6feb";
    var wingHex = carDef && carDef.wing ? carDef.wing : "#79c0ff";
    var subHex = "#141820";
    var helmetHex = wingHex || "#ffd60a";
    var badgeText = carDef ? carDef.name : "STANDARD";

    if (typeof teamPalette !== "undefined" && Array.isArray(teamPalette)) {
      for (var i = 0; i < teamPalette.length; i++) {
        if (teamPalette[i].body === bodyHex && teamPalette[i].wing === wingHex) {
          subHex = teamPalette[i].sub || subHex;
          helmetHex = teamPalette[i].helmet || helmetHex;
          break;
        }
      }
    }

    if (carDef && carDef.teamId && typeof teamMasterData !== "undefined" && Array.isArray(teamMasterData)) {
      var tm = teamMasterData.find(function(t) { return t.teamId === carDef.teamId; });
      if (tm) {
        badgeText = tm.name + "（" + tm.rank + "ランク）";
      }
    }

    return {
      body: bodyHex,
      wing: wingHex,
      sub: subHex,
      helmet: helmetHex,
      badgeText: badgeText
    };
  }

  function renderCarPreview() {
    var canvas = document.getElementById("carPreviewCanvas");
    if (!canvas || typeof createSlimBCarCanvas !== "function") return;
    var ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    var sprite = createSlimBCarCanvas(activeColors.body, activeColors.wing, activeColors.sub, activeColors.helmet);
    ctx.imageSmoothingEnabled = false;
    var scale = 2.4;
    var dw = 46 * scale;
    var dh = 67 * scale;
    var ox = Math.floor((canvas.width - dw) * 0.5);
    var oy = Math.floor((canvas.height - dh) * 0.5);
    ctx.drawImage(sprite, ox, oy, dw, dh);

    var zone = partHighlightZones[activePartKey];
    if (zone) {
      var tagEl = document.getElementById("activePartTag");
      if (tagEl) tagEl.textContent = "部位：" + zone.label;
      ctx.save();
      ctx.strokeStyle = "#f2cc60";
      ctx.fillStyle = "rgba(242, 204, 96, 0.22)";
      ctx.lineWidth = 1.5;
      for (var i = 0; i < zone.rects.length; i++) {
        var r = zone.rects[i];
        ctx.fillRect(ox + r.x * scale, oy + r.y * scale, r.w * scale, r.h * scale);
        ctx.strokeRect(ox + r.x * scale, oy + r.y * scale, r.w * scale, r.h * scale);
      }
      ctx.restore();
    }
  }

  function focusPart(partKey) {
    if (!mechanicGuides[partKey]) return;
    activePartKey = partKey;

    var cards = document.querySelectorAll("#machineSettingFloat .partCard");
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle("isActive", cards[i].getAttribute("data-part") === partKey);
    }

    var info = mechanicGuides[partKey];
    var titleEl = document.getElementById("speechTitle");
    var bodyEl = document.getElementById("speechBody");
    var tradeEl = document.getElementById("speechTradeoff");
    if (titleEl) titleEl.textContent = info.title;
    if (bodyEl) bodyEl.textContent = info.body;
    if (tradeEl) tradeEl.textContent = info.tradeoff;
    renderCarPreview();
  }

  function applySettingsToDom(settingsObj) {
    if (!settingsObj) return;
    Object.keys(settingsObj).forEach(function(key) {
      if (key === "responseEnabled") return;
      var val = settingsObj[key];
      var group = document.querySelector('#machineSettingFloat .segGroup[data-key="' + key + '"]');
      if (!group) return;
      var btns = group.querySelectorAll(".segBtn");
      var matchedLabel = "";
      for (var i = 0; i < btns.length; i++) {
        var isMatch = btns[i].getAttribute("data-val") === val;
        btns[i].classList.toggle("selected", isMatch);
        if (isMatch) matchedLabel = btns[i].getAttribute("data-label") || "";
      }
      var badge = document.getElementById("badge-" + key);
      if (badge && key !== "response") {
        if (matchedLabel) badge.textContent = matchedLabel;
      }
      if (key === "engine") applyEngineAxes(val);
    });

    var isRespOn = settingsObj.responseEnabled === "on";
    var toggleBtn = document.getElementById("toggle-responseEnabled");
    if (toggleBtn) {
      toggleBtn.textContent = isRespOn ? "ON" : "OFF";
      toggleBtn.classList.toggle("selected", isRespOn);
    }
    var respGroup = document.querySelector('#machineSettingFloat .segGroup[data-key="response"]');
    if (respGroup) {
      var rBtns = respGroup.querySelectorAll(".segBtn");
      var curRespLabel = "";
      for (var r = 0; r < rBtns.length; r++) {
        var rMatch = rBtns[r].getAttribute("data-val") === settingsObj.response;
        rBtns[r].classList.toggle("selected", rMatch);
        rBtns[r].disabled = !isRespOn;
        rBtns[r].style.opacity = isRespOn ? "1" : "0.5";
        if (rMatch) curRespLabel = rBtns[r].getAttribute("data-label") || settingsObj.response;
      }
      var respBadge = document.getElementById("badge-response");
      if (respBadge) {
        respBadge.textContent = isRespOn ? ("ON：" + curRespLabel) : "OFF（従来挙動）";
      }
    }
  }

  function initSettingUiEvents() {
    if (uiInitialized) return;
    uiInitialized = true;

    var partCards = document.querySelectorAll("#machineSettingFloat .partCard");
    for (var i = 0; i < partCards.length; i++) {
      (function(card) {
        var pKey = card.getAttribute("data-part");
        card.addEventListener("mouseenter", function() { focusPart(pKey); });
        card.addEventListener("click", function() { focusPart(pKey); });
      })(partCards[i]);
    }

    var respToggleBtn = document.getElementById("toggle-responseEnabled");
    if (respToggleBtn) {
      respToggleBtn.addEventListener("click", function(e) {
        e.stopPropagation();
        if (global.MachineSettingsState) {
          var nextState = global.MachineSettingsState.toggleResponseEnabled();
          applySettingsToDom(nextState);
        }
        focusPart("response");
      });
    }

    var segGroups = document.querySelectorAll("#machineSettingFloat .segGroup");
    for (var g = 0; g < segGroups.length; g++) {
      (function(group) {
        var key = group.getAttribute("data-key");
        var btns = group.querySelectorAll(".segBtn");
        for (var b = 0; b < btns.length; b++) {
          (function(btn) {
            btn.addEventListener("click", function(e) {
              e.stopPropagation();
              if (btn.disabled) return;
              var val = btn.getAttribute("data-val");
              if (global.MachineSettingsState) {
                global.MachineSettingsState.setOption(key, val);
                applySettingsToDom(global.MachineSettingsState.getCurrent());
              }
              focusPart(key);
            });
          })(btns[b]);
        }
      })(segGroups[g]);
    }

    var resetBtn = document.getElementById("settingResetBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", function() {
        if (global.MachineSettingsState) {
          var def = global.MachineSettingsState.resetCurrentToDefault();
          applySettingsToDom(def);
        }
        focusPart("engine");
      });
    }

    var prevRaceBtn = document.getElementById("settingPrevRaceBtn");
    if (prevRaceBtn) {
      prevRaceBtn.addEventListener("click", function() {
        if (!global.MachineSettingsState || !global.MachineSettingsState.hasPreviousRaceSettings()) return;
        var prev = global.MachineSettingsState.applyPreviousRaceSettings();
        if (prev) applySettingsToDom(prev);
      });
    }

    var backBtn = document.getElementById("settingBackBtn");
    if (backBtn) {
      backBtn.addEventListener("click", function() {
        closeMachineSettingOverlay();
        if (typeof pendingContext.onBack === "function") {
          pendingContext.onBack();
        }
      });
    }

    var confirmBtn = document.getElementById("settingConfirmBtn");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", function() {
        var courseKey = (typeof ck !== "undefined") ? ck : "mix";
        if (global.MachineSettingsState) {
          global.MachineSettingsState.commitForSession(pendingContext.sessionType, courseKey);
        }
        closeMachineSettingOverlay();
        if (typeof pendingContext.onConfirm === "function") {
          pendingContext.onConfirm();
        }
      });
    }
  }

  function closeMachineSettingOverlay() {
    var floatEl = document.getElementById("machineSettingFloat");
    if (floatEl) floatEl.classList.add("hidden");
  }

  function isMachineSettingOpen() {
    var floatEl = document.getElementById("machineSettingFloat");
    return !!(floatEl && !floatEl.classList.contains("hidden"));
  }

  function openMachineSettingOverlay(options) {
    initSettingUiEvents();
    var opts = options || {};
    pendingContext.sessionType = opts.sessionType || "main_race";
    pendingContext.onConfirm = opts.onConfirm || null;
    pendingContext.onBack = opts.onBack || null;

    var courseKey = opts.courseKey || ((typeof ck !== "undefined") ? ck : "mix");
    var courseName = (typeof courses !== "undefined" && courses[courseKey]) ? courses[courseKey].name : courseKey;

    var visualMeta = resolveSelectedVehicleColorsAndMeta();
    activeColors.body = visualMeta.body;
    activeColors.wing = visualMeta.wing;
    activeColors.sub = visualMeta.sub;
    activeColors.helmet = visualMeta.helmet;

    var teamBadgeEl = document.getElementById("settingTeamBadge");
    if (teamBadgeEl) teamBadgeEl.textContent = visualMeta.badgeText;

    var titleEl = document.getElementById("settingStageTitle");
    var subEl = document.getElementById("settingStageSub");
    var confirmBtn = document.getElementById("settingConfirmBtn");
    if (pendingContext.sessionType === "qualifying") {
      if (titleEl) titleEl.textContent = "予選前マシンセッティング（QUALIFYING SETTING）";
      if (subEl) subEl.textContent = "対象コース：" + courseName + "（前回同コース設定を初期反映）";
      if (confirmBtn) confirmBtn.textContent = "決定して予選開始";
    } else {
      if (titleEl) titleEl.textContent = "本戦前マシンセッティング（RACE SETTING）";
      if (subEl) subEl.textContent = opts.carryFromQualifying
        ? ("対象コース：" + courseName + "（予選セッティングを引き継ぎ中）")
        : ("対象コース：" + courseName + "（前回同コース設定を初期反映）");
      if (confirmBtn) confirmBtn.textContent = "決定して本戦開始";
    }

    if (global.MachineSettingsState) {
      var loaded = global.MachineSettingsState.loadForCourse(courseKey, {
        carryFromQualifying: !!opts.carryFromQualifying
      });
      applySettingsToDom(loaded);

      var prevBtn = document.getElementById("settingPrevRaceBtn");
      if (prevBtn) {
        prevBtn.disabled = !global.MachineSettingsState.hasPreviousRaceSettings();
      }
    }

    var floatEl = document.getElementById("machineSettingFloat");
    if (floatEl) floatEl.classList.remove("hidden");
    focusPart("engine");
  }

  global.MachineSettingUI = {
    open: openMachineSettingOverlay,
    close: closeMachineSettingOverlay,
    isOpen: isMachineSettingOpen
  };
})(window);
