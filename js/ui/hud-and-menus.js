function formatLapsLabel(lapsVal) {
  return isFinite(lapsVal) ? (lapsVal + "周") : "∞周";
}

function formatRaceTimeLabel(sec) {
  if (typeof sec !== "number" || !isFinite(sec)) return "--.---";
  var totalMs = Math.max(0, Math.round(sec * 1000));
  var hours = Math.floor(totalMs / 3600000);
  var remAfterHours = totalMs % 3600000;
  var mins = Math.floor(remAfterHours / 60000);
  var remSec = (remAfterHours % 60000) / 1000;
  if (hours > 0) {
    return String(hours).padStart(2, "0") + ":" + String(mins).padStart(2, "0") + ":" + remSec.toFixed(3).padStart(6, "0");
  }
  if (mins > 0) {
    return String(mins).padStart(2, "0") + ":" + remSec.toFixed(3).padStart(6, "0");
  }
  return remSec.toFixed(3);
}

function formatRaceDeltaLabel(diffSec, compactUnit) {
  if (typeof diffSec !== "number" || !isFinite(diffSec)) return "--.---";
  var sign = diffSec >= 0 ? "+" : "-";
  var absMs = Math.round(Math.abs(diffSec) * 1000);
  var hours = Math.floor(absMs / 3600000);
  var remAfterHours = absMs % 3600000;
  var mins = Math.floor(remAfterHours / 60000);
  var remSec = (remAfterHours % 60000) / 1000;
  if (hours > 0) {
    return sign + String(hours).padStart(2, "0") + ":" + String(mins).padStart(2, "0") + ":" + remSec.toFixed(3).padStart(6, "0");
  }
  if (mins > 0) {
    return sign + String(mins).padStart(2, "0") + ":" + remSec.toFixed(3).padStart(6, "0");
  }
  return sign + remSec.toFixed(3);
}

var DISPLAY_SPEED_REFERENCE_KMH = 460;
var DISPLAY_SPEED_TARGETS = {
  clear: { normal: 360, turbo: 395 },
  cloudy: { normal: 350, turbo: 385 },
  rain: { normal: 320, turbo: 350 },
  heavy_rain: { normal: 280, turbo: 305 }
};

function getDisplayDistanceScale() {
  var target = DISPLAY_SPEED_TARGETS[wk] || DISPLAY_SPEED_TARGETS.clear;
  return target.normal / DISPLAY_SPEED_REFERENCE_KMH;
}

function getDisplaySpeedScale() {
  return getDisplayDistanceScale();
}

function getDisplayDistanceMeters(internalDistance) {
  return internalDistance / 8.5 * getDisplayDistanceScale();
}

function getBestKey() {
  return ck + "__" + dk + "__" + (isFinite(LAPS) ? LAPS : "inf");
}

function refreshBestDisplay() {
  var key = getBestKey();
  var condTxt = courses[ck].name + " / " + diffs[dk].label + " / " + formatLapsLabel(LAPS);
  var timeTxt = (typeof bestRecords[key] === "number") ? formatRaceTimeLabel(bestRecords[key]) : "--.---";
  bestCondLabel.textContent = condTxt;
  bestTimeVal.textContent = timeTxt;
  floatBestLabel.textContent = "最速記録 (" + diffs[dk].label + " / " + formatLapsLabel(LAPS) + ")";
  floatBestVal.textContent = timeTxt;
}

function recordBestIfNeeded(sec) {
  if (!isFinite(LAPS)) return;
  var key = getBestKey();
  if (typeof bestRecords[key] !== "number" || sec < bestRecords[key]) {
    bestRecords[key] = sec;
    isNewBest = true;
    try { localStorage.setItem("f1_circus_best_v140", JSON.stringify(bestRecords)); } catch (e) {}
  } else {
    isNewBest = false;
  }
  refreshBestDisplay();
}

function applyConditionStyle(el, val, now) {
  el.classList.remove("blinkRed");
  if (val >= 80) {
    el.style.color = "#e6edf3";
  } else if (val >= 50) {
    el.style.color = "#79c0ff";
  } else if (val >= 30) {
    el.style.color = "#f2cc60";
  } else {
    el.classList.add("blinkRed");
    el.style.color = (Math.floor(now / 220) % 2 === 0) ? "#ff7b72" : "#f85149";
  }
}

function buildLapGapSummary(passedLapNum) {
  var all = [player].concat(rivals).sort(function(a, b) {
    if (a.retired && !b.retired) return 1;
    if (!a.retired && b.retired) return -1;
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.z - a.z;
  });
  var rkIdx = all.findIndex(function(x) { return x.isPlayer; });
  var rk = rkIdx + 1;
  if (window.kidsModeActive === true) return "いまは " + rk + "いだよ";
  var parts = [rk + "位/" + all.length + "台"];
  if (rkIdx > 0) {
    var ahead = all[rkIdx - 1];
    if (ahead.retired) {
      parts.push("前:なし");
    } else if (ahead.lapTimes && ahead.lapTimes[passedLapNum] !== undefined) {
      var playerLapStamp = (player.lapTimes && player.lapTimes[passedLapNum] !== undefined) ? player.lapTimes[passedLapNum] : elapsed;
      var gapAhead = Math.max(0.001, playerLapStamp - ahead.lapTimes[passedLapNum]);
      parts.push("前差 " + formatRaceDeltaLabel(-gapAhead, true));
    } else {
      var estAhead = Math.max(0.005, (ahead.z - player.z) / (Math.max(10, player.speed) * Z_SCALE * 60));
      parts.push("前差 " + formatRaceDeltaLabel(-estAhead, true));
    }
  } else {
    parts.push("TOP走行");
  }
  if (rkIdx < all.length - 1 && !all[rkIdx + 1].retired) {
    var behind = all[rkIdx + 1];
    var estBehind = Math.max(0.005, (player.z - behind.z) / (Math.max(10, behind.speed) * Z_SCALE * 60));
    parts.push("後差 " + formatRaceDeltaLabel(estBehind, true));
  }
  return parts.join(" | ");
}

function canPauseCurrentPhase() {
  if (phase !== "qualifying" && phase !== "racing") return false;
  if (phase === "racing" && (player.finished || player.retired)) return false;
  if (typeof setupFloat !== "undefined" && setupFloat && !setupFloat.classList.contains("hidden")) return false;
  if (typeof modeFloat !== "undefined" && modeFloat && !modeFloat.classList.contains("hidden")) return false;
  if (typeof qualifyingResultFloat !== "undefined" && qualifyingResultFloat && !qualifyingResultFloat.classList.contains("hidden")) return false;
  if (typeof MachineSettingUI !== "undefined" && MachineSettingUI && typeof MachineSettingUI.isOpen === "function" && MachineSettingUI.isOpen()) return false;
  return true;
}

function getCurrentRaceRankList() {
  return [player].concat(rivals).sort(function(a, b) {
    if (a.retired && !b.retired) return 1;
    if (!a.retired && b.retired) return -1;
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.z - a.z;
  });
}

function openPauseOverlay() {
  if (isPaused || !canPauseCurrentPhase()) return;
  isPaused = true;
  pauseStartedAt = performance.now();
  keys = {};
  touchKeys = {};
  activePointers = {};
  if (typeof updateVirtualPadVisuals === "function") updateVirtualPadVisuals();

  if (pauseStatusSummary) {
    var cName = (courses[ck] && courses[ck].name) ? courses[ck].name : ck;
    if (phase === "qualifying") {
      var qLapTxt = qualifyingTimingStarted ? ((qualifyingCompletedLaps + 1) + " / 3周") : "アウトラップ";
      var qTimeTxt = qualifyingTimingStarted ? formatRaceTimeLabel(getQualifyingLiveLapElapsedSec(pauseStartedAt)) : "--.---";
      pauseStatusSummary.textContent = "予選タイムアタック / " + cName + " / " + qLapTxt + " / 経過 " + qTimeTxt;
    } else {
      var allNow = getCurrentRaceRankList();
      var rkNow = allNow.findIndex(function(x) { return x.isPlayer; }) + 1;
      var clNow = Math.floor(player.z / LAP) + 1;
      if (isFinite(LAPS)) clNow = Math.min(LAPS, clNow);
      pauseStatusSummary.textContent = "決勝レース / " + cName + " / " + rkNow + "位・" + clNow + "/" + formatLapsLabel(LAPS) + " / 経過 " + formatRaceTimeLabel(elapsed);
    }
  }
  if (pauseFloat) pauseFloat.classList.remove("hidden");
  playTone(520, 0.08, "triangle", 0.06);
}

function resumeFromPause() {
  if (!isPaused) return;
  var nowPerf = performance.now();
  var pausedDurationMs = pauseStartedAt > 0 ? Math.max(0, nowPerf - pauseStartedAt) : 0;
  if (t0 > 0) t0 += pausedDurationMs;
  if (typeof qualifyingActiveLapStartPerfMs === "number" && qualifyingActiveLapStartPerfMs !== null) {
    qualifyingActiveLapStartPerfMs += pausedDurationMs;
  }
  isPaused = false;
  pauseStartedAt = 0;
  if (pauseFloat) pauseFloat.classList.add("hidden");
  playTone(740, 0.08, "triangle", 0.06);
}

function retireFromPause() {
  if (!isPaused) return;
  var currentPhase = phase;
  isPaused = false;
  pauseStartedAt = 0;
  keys = {};
  touchKeys = {};
  activePointers = {};
  if (pauseFloat) pauseFloat.classList.add("hidden");

  if (currentPhase === "qualifying") {
    finishQualifying("manual");
  } else if (currentPhase === "racing") {
    triggerPlayerRetire();
  }
}

function syncDesc() {
  ck = courseSelect.value;
  vk = carSelect.value;
  dk = diffSelect.value;
  var activeCourse = courses[ck] || {};
  if (activeCourse.indoor) {
    weatherSelect.value = "clear";
    weatherRandSelect.value = "off";
    weatherSelect.disabled = true;
    weatherRandSelect.disabled = true;
  } else if (gameMode === "team") {
    weatherSelect.value = activeCourse.initialWeather || "clear";
    weatherRandSelect.value = "off";
    weatherSelect.disabled = true;
    weatherRandSelect.disabled = true;
  } else {
    weatherSelect.disabled = false;
    weatherRandSelect.disabled = false;
  }
  wk = weatherSelect.value;
  wRand = (weatherRandSelect.value === "on") && !activeCourse.indoor;
  if (lapsSelect.value === "infinite") {
    LAPS = Infinity;
  } else {
    LAPS = parseInt(lapsSelect.value, 10) || 5;
  }
  var parsedCars = parseInt(carsCountSelect.value, 10);
  TOTAL_CARS = isNaN(parsedCars) ? 12 : parsedCars;
  ROAD = (courses[ck] && courses[ck].roadWidth) ? courses[ck].roadWidth : (typeof BASE_ROAD === "number" ? BASE_ROAD : 172);
  GOAL = isFinite(LAPS) ? (LAP * LAPS) : Infinity;
  var wLabel = weatherDefs[wk] ? weatherDefs[wk].label : "晴天";
  var rLabel = (activeCourse.indoor) ? "屋内固定" : (wRand ? "コース別変化" : "固定");
  specDesc.textContent = cars[vk].desc + " / " + courses[ck].name + " / 天候:" + wLabel + "(" + rLabel + ") / " + formatLapsLabel(LAPS) + " / " + TOTAL_CARS + "台";
  refreshBestDisplay();
}

function setSetupFloatVisible(show) {
  if (show) setupFloat.classList.remove("hidden");
  else setupFloat.classList.add("hidden");
}

function returnToSetupScreen() {
  unlockAudio();
  isPaused = false;
  pauseStartedAt = 0;
  if (typeof closeRaceResultFlow === "function") closeRaceResultFlow();
  if (pauseFloat) pauseFloat.classList.add("hidden");
  clearQualifyingData();
  if (typeof MachineSettingUI !== "undefined" && MachineSettingUI && typeof MachineSettingUI.close === "function") {
    MachineSettingUI.close();
  }
  phase = "waiting";
  resultReturnBtnRect = null;
  initGrid();
  setQualifyingResultVisible(false);
  setSetupFloatVisible(true);
  playTone(520, 0.08, "triangle", 0.06);
}

// 現在のコース・難易度・車両・ゲームモードを維持して、同じレースを最初から再開します。
function replaySameRace() {
  if (!raceResultState || !raceResultState.isOpen || !raceResultState.summary) return;
  var playerResult = raceResultState.summary.playerEntry;
  if (!playerResult || Number(playerResult.rank) <= 1) return;
  executeDirectMainRace();
}

function executeDirectMainRace() {
  unlockAudio();
  clearQualifyingData();
  setQualifyingResultVisible(false);
  resetBgmState();
  resultReturnBtnRect = null;
  initGrid();
  phase = "grid_intro";
  gridCamZ = gridSlots.length > 0 ? gridSlots[0].z : player.z;
  gridIntroTimer = 0;
  setSetupFloatVisible(false);
  openSetupBtn.textContent = "設定変更 / 最初からやり直す";
  playTone(440, 0.08, "square", 0.05);
}

function startRace() {
  unlockAudio();
  syncDesc();
  setSetupFloatVisible(false);
  if (typeof MachineSettingUI !== "undefined" && MachineSettingUI && typeof MachineSettingUI.open === "function") {
    MachineSettingUI.open({
      sessionType: "main_race",
      courseKey: ck,
      carryFromQualifying: false,
      onBack: function() {
        setSetupFloatVisible(true);
      },
      onConfirm: function() {
        executeDirectMainRace();
      }
    });
  } else {
    executeDirectMainRace();
  }
}

function updateVirtualPadVisuals() {
  if (vSteerZone) {
    vSteerZone.classList.toggle("activeL", !!touchKeys.ArrowLeft);
    vSteerZone.classList.toggle("activeR", !!touchKeys.ArrowRight);
  }
  if (vBrakeZone) vBrakeZone.classList.toggle("active", !!touchKeys.ArrowDown);
  if (vAccelTurboZone) {
    vAccelTurboZone.classList.toggle("accelOn", !!touchKeys.ArrowUp && !touchKeys.Space);
    vAccelTurboZone.classList.toggle("turboOn", !!touchKeys.Space);
  }
  var visualStates = [
    ["vAccelButtonZone", !!touchKeys.ArrowUp && !touchKeys.Space],
    ["vBoostAboveAccelZone", !!touchKeys.Space],
    ["vBrakeButtonZone", !!touchKeys.ArrowDown], ["vBrakeAutoZone", !!touchKeys.ArrowDown],
    ["vBrakeBoostZone", !!touchKeys.ArrowDown],
    ["vSteerFlickZone", !!touchKeys.ArrowLeft || !!touchKeys.ArrowRight],
    ["vLeftButtonZone", !!touchKeys.ArrowLeft], ["vLeftButton4Zone", !!touchKeys.ArrowLeft],
    ["vRightButtonZone", !!touchKeys.ArrowRight], ["vRightButton4Zone", !!touchKeys.ArrowRight],
    ["vBoostLeftZone", !!touchKeys.Space], ["vBoostRightZone", !!touchKeys.Space]
  ];
  visualStates.forEach(function(item) {
    var el = document.getElementById(item[0]);
    if (el) el.classList.toggle("active", item[1]);
  });
}

function recomputeTouchKeys() {
  var next = {};
  var brakeHeld = false;
  var leftHeld = false;
  var rightHeld = false;
  var boostHeld = false;
  var layout = Number(document.body.dataset.kidsTabletLayout || 1);
  var ids = Object.keys(activePointers);
  for (var i = 0; i < ids.length; i++) {
    var p = activePointers[ids[i]];
    if (p.zone === "steer" || p.zone === "steerFlick") {
      var steerEl = p.zone === "steer" ? vSteerZone : document.getElementById("vSteerFlickZone");
      var rect = steerEl.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5;
      var dead = rect.width * 0.06;
      var dx = p.x - cx;
      if (dx < -dead) next.ArrowLeft = true;
      else if (dx > dead) next.ArrowRight = true;
    } else if (p.zone === "left") {
      leftHeld = true;
    } else if (p.zone === "right") {
      rightHeld = true;
    } else if (p.zone === "brake") {
      brakeHeld = true;
    } else if (p.zone === "accel") {
      next.ArrowUp = true;
      if (p.startY - p.y > 22) boostHeld = true;
    } else if (p.zone === "accelButton") {
      next.ArrowUp = true;
    } else if (p.zone === "boost") {
      boostHeld = true;
    }
  }
  if (layout === 3 || layout === 4) next.ArrowUp = true;
  if (leftHeld) next.ArrowLeft = true;
  if (rightHeld) next.ArrowRight = true;
  if (layout === 3 && leftHeld && rightHeld) boostHeld = true;
  if (boostHeld) next.Space = true;
  if (brakeHeld) {
    next.ArrowDown = true;
    delete next.ArrowUp;
    delete next.Space;
  }
  touchKeys = next;
  updateVirtualPadVisuals();
}

function drawLeftDistanceGauge() {
  var isQual = (phase === "qualifying");
  var gaugeLaps = isQual ? 4 : LAPS;
  var gaugeGoal = isQual ? (LAP * 4) : GOAL;
  var gx = 22, gyTop = 215, gyBot = 855, gh = gyBot - gyTop, gw = 14;
  ctx.save();
  ctx.fillStyle = "rgba(13,17,23,0.88)";
  ctx.fillRect(10, gyTop - 28, 70, gh + 52);
  ctx.strokeStyle = "#444c56"; ctx.lineWidth = 1.5;
  ctx.strokeRect(10, gyTop - 28, 70, gh + 52);

  ctx.textAlign = "center";
  ctx.font = "bold 11px sans-serif";
  ctx.fillStyle = isQual ? "#7ee787" : "#f2cc60";
  ctx.fillText(isFinite(gaugeGoal) ? "GOAL" : "∞ LAP", 45, gyTop - 12);

  if (isFinite(gaugeLaps)) {
    for (var l = 1; l < gaugeLaps; l++) {
      var ly = gyBot - (l / gaugeLaps) * gh;
      ctx.strokeStyle = "rgba(255,255,255,0.92)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(gx - 3, ly); ctx.lineTo(gx + gw + 3, ly); ctx.stroke();
    }
  }

  ctx.fillStyle = "#21262d";
  ctx.fillRect(gx, gyTop, gw, gh);
  var spanGauge = isFinite(gaugeGoal) ? gaugeGoal : Math.max(LAP * 5, player.z + LAP * 2);
  var pProg = Math.max(0, Math.min(1, player.z / spanGauge));
  var elevationProfile = (courses && courses[ck] && typeof courses[ck].elevationFn === "function")
    ? courses[ck].elevationFn
    : null;
  if (typeof elevationProfile === "function") {
    var hMin = Infinity, hMax = -Infinity;
    for (var hs = 0; hs < 120; hs++) {
      var hv = elevationProfile((hs / 120) * Math.PI * 2);
      hMin = Math.min(hMin, hv);
      hMax = Math.max(hMax, hv);
    }
    var hRange = Math.max(1, hMax - hMin);
    var bands = 160;
    var bandH = gh / bands;
    for (var bi = 0; bi < bands; bi++) {
      var distanceFromStart = (1 - (bi + 0.5) / bands) * spanGauge;
      var lapPos = ((distanceFromStart % LAP) + LAP) % LAP / LAP;
      var altitude = elevationProfile(lapPos * Math.PI * 2);
      var level = Math.max(0, Math.min(1, (altitude - hMin) / hRange));
      var gray = Math.round(48 + level * 190);
      ctx.fillStyle = "rgb(" + gray + "," + gray + "," + gray + ")";
      ctx.fillRect(gx, gyTop + bi * bandH, gw, bandH + 1);
    }
    ctx.fillStyle = "rgba(56,139,253,0.14)";
    ctx.fillRect(gx, gyBot - pProg * gh, gw, pProg * gh);
  } else {
    var pFillH = pProg * gh;
    ctx.fillStyle = "rgba(56,139,253,0.55)";
    ctx.fillRect(gx, gyBot - pFillH, gw, pFillH);
  }
  ctx.strokeStyle = "#8b949e"; ctx.lineWidth = 1;
  ctx.strokeRect(gx, gyTop, gw, gh);

  if (!isQual) {
    for (var i = 0; i < rivals.length; i++) {
      var r = rivals[i];
      if (r.retired) continue;
      var rProg = Math.max(0, Math.min(1, r.z / spanGauge));
      var ry = gyBot - rProg * gh;
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = r.body;
      ctx.fillRect(gx + gw + 4, ry - 3, 9, 6);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 0.8;
      ctx.strokeRect(gx + gw + 4, ry - 3, 9, 6);
    }
    ctx.globalAlpha = 1;
  }

  var py = gyBot - pProg * gh;
  ctx.fillStyle = "#79c0ff";
  ctx.beginPath();
  ctx.moveTo(gx - 7, py);
  ctx.lineTo(gx + 1, py - 5);
  ctx.lineTo(gx + 1, py + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(gx - 1, py - 3.5, gw + 2, 7);

  var remM = isFinite(gaugeGoal) ? Math.max(0, Math.round(getDisplayDistanceMeters(gaugeGoal - player.z))) : Math.round(getDisplayDistanceMeters(player.z));
  ctx.fillStyle = "#e6edf3";
  ctx.font = "bold 11px sans-serif";
  ctx.fillText((isFinite(gaugeGoal) ? "残" : "走") + remM + "m", 45, gyBot + 15);
  ctx.restore();
}

function drawQualifyingTopLapWindow(nowMs) {
  var boxX = 10, boxY = 12, boxW = 216, boxH = 104;
  ctx.save();
  ctx.fillStyle = "rgba(13,17,23,0.88)";
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = "#3fb950";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  ctx.textAlign = "left";
  ctx.font = "bold 11px sans-serif";
  ctx.fillStyle = "#7ee787";
  ctx.fillText("QUALIFYING LAPS (3)", 18, 29);

  var confirmedTimes = Array.isArray(qualifyingLapTimes) ? qualifyingLapTimes : [];
  var bestConfirmed = null;
  var bestLapIdx = -1;
  for (var cIdx = 0; cIdx < confirmedTimes.length; cIdx++) {
    var tVal = confirmedTimes[cIdx];
    if (typeof tVal === "number" && isFinite(tVal)) {
      if (bestConfirmed === null || tVal < bestConfirmed) {
        bestConfirmed = tVal;
        bestLapIdx = cIdx;
      }
    }
  }

  var activeLapIndex = qualifyingTimingStarted ? qualifyingCompletedLaps : -1;
  var liveElapsedSec = getQualifyingLiveLapElapsedSec(nowMs);

  for (var rowIdx = 0; rowIdx < 3; rowIdx++) {
    var ry = 49 + rowIdx * 20;
    var rowLabel = "LAP " + (rowIdx + 1);
    var valueText = "--:--.---";
    var isConfirmedBestRow = (rowIdx === bestLapIdx && bestConfirmed !== null);
    var isActiveRow = (rowIdx === activeLapIndex && rowIdx < 3);

    if (rowIdx < confirmedTimes.length && typeof confirmedTimes[rowIdx] === "number" && isFinite(confirmedTimes[rowIdx])) {
      valueText = formatRaceTimeLabel(confirmedTimes[rowIdx]);
    } else if (isActiveRow && liveElapsedSec !== null) {
      valueText = formatRaceTimeLabel(liveElapsedSec);
    }

    ctx.textAlign = "left";
    ctx.font = isConfirmedBestRow ? "bold 12px sans-serif" : "12px sans-serif";
    ctx.fillStyle = isConfirmedBestRow ? "#f2cc60" : (isActiveRow ? "#79c0ff" : "#c9d1d9");
    ctx.fillText(rowLabel, 18, ry);

    ctx.textAlign = "right";
    ctx.font = isConfirmedBestRow ? "bold 12px sans-serif" : "12px sans-serif";
    ctx.fillStyle = isConfirmedBestRow ? "#f2cc60" : (isActiveRow ? "#e6edf3" : "#8b949e");
    ctx.fillText(valueText, boxX + boxW - 10, ry);
  }

  ctx.restore();
}

function drawHudRank(all, rk) {
  var idx = rk - 1, s = Math.max(0, idx - 1), e = Math.min(all.length - 1, idx + 1);
  if (s === 0) e = Math.min(all.length - 1, 2);
  if (e === all.length - 1) s = Math.max(0, all.length - 3);
  var rows = e - s + 1, bh = 30 + rows * 26;
  ctx.fillStyle = "rgba(13,17,23,0.86)"; ctx.fillRect(10, 12, 216, bh);
  ctx.strokeStyle = "#444c56"; ctx.lineWidth = 1.5; ctx.strokeRect(10, 12, 216, bh);
  ctx.textAlign = "left"; ctx.font = "bold 12px sans-serif"; ctx.fillStyle = "#8b949e";
  ctx.fillText(window.kidsModeActive === true ? ("じゅんい " + rk + "/" + all.length) : ("POS " + rk + "/" + all.length + (rivals.length === 0 ? " (ソロ)" : " (前後マシン)")), 20, 30);
  for (var i = s; i <= e; i++) {
    var item = all[i], ry = 52 + (i - s) * 26, isMe = item.isPlayer;
    if (isMe) { ctx.fillStyle = "rgba(31,111,235,0.35)"; ctx.fillRect(14, ry - 15, 208, 21); }
    ctx.fillStyle = item.body; ctx.fillRect(20, ry - 10, 10, 10);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.strokeRect(20, ry - 10, 10, 10);
    ctx.font = isMe ? "bold 13px sans-serif" : "13px sans-serif";
    ctx.fillStyle = isMe ? "#79c0ff" : (item.retired ? "#8b949e" : "#e6edf3");
    ctx.fillText((i + 1) + "位 " + item.name, 36, ry);
    ctx.textAlign = "right";
    if (isMe) {
      var curLap = Math.floor(item.z / LAP) + 1;
      if (isFinite(LAPS)) curLap = Math.min(LAPS, curLap);
      ctx.fillStyle = "#f2cc60";
      ctx.fillText(curLap + "/" + formatLapsLabel(LAPS), 216, ry);
    } else if (item.retired) {
      ctx.fillStyle = "#f85149"; ctx.fillText(window.kidsModeActive === true ? "リタイア" : "OUT", 216, ry);
    } else if (item.finished) {
      ctx.fillStyle = "#7ee787"; ctx.fillText(window.kidsModeActive === true ? "ゴール" : "GOAL", 216, ry);
    } else {
      var dm = Math.round(getDisplayDistanceMeters(item.z - player.z));
      ctx.fillStyle = dm > 0 ? "#ff7b72" : "#7ee787";
      ctx.fillText((dm > 0 ? "+" + dm : dm) + "m", 216, ry);
    }
    ctx.textAlign = "left";
  }
}

function drawChicaneWarning(now) {
  var blink = Math.floor(now / 160) % 2 === 0;
  ctx.save();
  ctx.fillStyle = blink ? "rgba(210,153,34,0.92)" : "rgba(248,81,73,0.92)";
  ctx.fillRect(ROAD_CENTER_X - 125, 14, 250, 42);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.strokeRect(ROAD_CENTER_X - 125, 14, 250, 42);
  ctx.fillStyle = "#111418";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("！ 急シケイン注意 ！", ROAD_CENTER_X, 42);
  ctx.restore();
}

function isNextActionButtonEnabled() {
  if ((phase === "finished" || phase === "retired") && isFinite(LAPS)) {
    if (typeof postFinishStandingsLocked !== "undefined") {
      return !!postFinishStandingsLocked;
    }
    if (typeof areAllRaceEntrantsSettled === "function") {
      return !!areAllRaceEntrantsSettled();
    }
  }
  return true;
}

function drawResultReturnButton(x, y, w, h) {
  var enabled = isNextActionButtonEnabled();
  resultReturnBtnRect = enabled ? { x: x, y: y, w: w, h: h } : null;
  ctx.fillStyle = enabled ? "#1f6feb" : "#30363d";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = enabled ? "#79c0ff" : "#484f58";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = enabled ? "#ffffff" : "#8b949e";
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(enabled ? "リザルト・ポイント画面へ進む" : "全車結果集計中（完了まで次に進めません）", x + w / 2, y + h * 0.64);
}

function drawGridBracket(cx, cy, w, h, col) {
  var leg = Math.min(12, h * 0.32);
  ctx.save();
  ctx.strokeStyle = col || "rgba(255,255,255,0.88)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h / 2 + leg);
  ctx.lineTo(cx - w / 2, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy - h / 2 + leg);
  ctx.stroke();
  ctx.restore();
}

function drawWaterSprays(camZ) {
  if (waterSprays.length === 0) return;
  ctx.save();
  for (var i = 0; i < waterSprays.length; i++) {
    var sp = waterSprays[i];
    var relZ = getTrackRelZ(sp.z, camZ);
    var sy = player.y - relZ;
    if (sy < -60 || sy > H + 60) continue;
    var t = sp.life / sp.maxLife;
    var alpha = (1 - t) * (sp.heavy ? 0.58 : 0.42);
    ctx.fillStyle = "rgba(215,235,255," + alpha.toFixed(3) + ")";
    ctx.beginPath();
    ctx.arc(sp.x, sy, sp.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRainDrops() {
  if (!rainDrops || rainDrops.length === 0) return;
  var isHeavy = (wk === "heavy_rain");
  ctx.save();
  ctx.strokeStyle = isHeavy ? "rgba(195,222,255,0.52)" : "rgba(185,215,252,0.36)";
  ctx.lineWidth = isHeavy ? 1.5 : 1.1;
  ctx.beginPath();
  for (var i = 0; i < rainDrops.length; i++) {
    var rd = rainDrops[i];
    ctx.moveTo(rd.x, rd.y);
    ctx.lineTo(rd.x - rd.len * 0.22, rd.y + rd.len);
  }
  ctx.stroke();
  ctx.restore();
}

var puddleSpriteCache = null;

function traceOrganicBlob(tctx, cx, cy, rad, phaseOffset, steps) {
  var n = steps || 36;
  tctx.beginPath();
  for (var i = 0; i <= n; i++) {
    var th = (i / n) * Math.PI * 2;
    var wave = 1.0
      + 0.16 * Math.sin(2 * th + phaseOffset)
      + 0.11 * Math.sin(3 * th - phaseOffset * 1.3 + 0.8)
      + 0.06 * Math.cos(4 * th + phaseOffset * 0.7);
    var r = rad * wave;
    var px = cx + Math.cos(th) * r;
    var py = cy + Math.sin(th) * r;
    if (i === 0) tctx.moveTo(px, py);
    else tctx.lineTo(px, py);
  }
  tctx.closePath();
}

function getPuddleSprites() {
  if (puddleSpriteCache) return puddleSpriteCache;
  var size = 160;
  var half = size * 0.5;
  var baseRad = 48;
  var baseCanvas = document.createElement("canvas");
  baseCanvas.width = size;
  baseCanvas.height = size;
  var bctx = baseCanvas.getContext("2d");

  traceOrganicBlob(bctx, half, half, baseRad, 0.35, 36);
  bctx.fillStyle = "rgba(45,125,245,0.34)";
  bctx.fill();
  bctx.strokeStyle = "rgba(165,214,255,0.72)";
  bctx.lineWidth = 1.6;
  bctx.stroke();

  traceOrganicBlob(bctx, half + 3, half - 2, baseRad * 0.72, 1.45, 32);
  bctx.fillStyle = "rgba(30,100,220,0.36)";
  bctx.fill();

  traceOrganicBlob(bctx, half - 10, half + 11, baseRad * 0.36, 2.2, 24);
  bctx.fillStyle = "rgba(225,242,255,0.28)";
  bctx.fill();

  var variants = [];
  for (var rotIdx = 0; rotIdx < 4; rotIdx++) {
    var oc = document.createElement("canvas");
    oc.width = size;
    oc.height = size;
    var octx = oc.getContext("2d");
    octx.save();
    octx.translate(half, half);
    octx.rotate((rotIdx * Math.PI) * 0.5);
    octx.drawImage(baseCanvas, -half, -half);
    octx.restore();
    variants.push(oc);
  }
  puddleSpriteCache = variants;
  return puddleSpriteCache;
}

function drawPuddles(camZ) {
  if (puddles.length === 0) return;
  var sprites = getPuddleSprites();
  ctx.save();
  for (var pi = 0; pi < puddles.length; pi++) {
    var pd = puddles[pi];
    var relZ = getTrackRelZ(pd.z, camZ);
    var py = player.y - relZ;
    var rad = Math.max(24, Math.min(72, (pd.halfW * 2 + pd.halfLen * 0.35) * 0.55));
    if (py + rad < -60 || py - rad > H + 60) continue;
    var px = roadX(pd.z) + pd.offsetX;
    var drawSize = rad * 2.85;
    var sprite = sprites[pi % sprites.length];
    ctx.drawImage(sprite, px - drawSize * 0.5, py - drawSize * 0.5, drawSize, drawSize);
  }
  ctx.restore();
}

function drawStartingGridMarkers(camZ) {
  var baseLap = Math.floor(camZ / LAP) * LAP;
  for (var lapShift = -LAP; lapShift <= LAP; lapShift += LAP) {
    var lapOrigin = baseLap + lapShift;
    if (lapOrigin < 0 || lapOrigin >= GOAL) continue;
    for (var i = 0; i < gridSlots.length; i++) {
      var slot = gridSlots[i];
      var gz = lapOrigin + slot.z;
      var sy = player.y - (gz - camZ);
      if (sy > -80 && sy < H + 80) {
        var gx = roadX(gz) + slot.lane;
        drawGridBracket(gx, sy, 52, 70, "rgba(240,246,252,0.88)");
        if (lapOrigin === 0 && (phase === "grid_intro" || phase === "signal" || phase === "waiting")) {
          ctx.save();
          ctx.fillStyle = "rgba(240,246,252,0.72)";
          ctx.font = "bold 11px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("P" + (i + 1), gx, sy + 46);
          ctx.restore();
        }
      }
    }
  }
}

function drawRaceResultTable(all, crs) {
  var rowStep = (all.length <= 8) ? 35 : ((all.length <= 10) ? 32 : ((all.length <= 12) ? 29 : ((all.length <= 14) ? 27 : 23)));
  var fontSize = (all.length <= 10) ? 18 : ((all.length <= 12) ? 16 : ((all.length <= 14) ? 15 : 13));
  var boxTop = (all.length > 14) ? 48 : Math.max(70, 185 - (all.length - 8) * 18);
  var isProcessing = !!postRaceProcessingActive && !postFinishStandingsLocked && isFinite(LAPS);
  var showPostRaceMetric = isProcessing || (postFinishStandingsLocked && postRaceStartWallTime > 0);
  var listStartY = boxTop + ((all.length > 14) ? 68 : 82) + (showPostRaceMetric ? 25 : 0);
  var boxH = (listStartY - boxTop) + (all.length - 1) * rowStep + ((all.length > 14) ? 78 : 94);

  var boxX = 65, boxW = W - 130;
  ctx.save();
  ctx.fillStyle = "rgba(13,17,23,0.92)";
  ctx.fillRect(boxX, boxTop, boxW, boxH);
  ctx.strokeStyle = "#f2cc60";
  ctx.lineWidth = 3;
  ctx.strokeRect(boxX, boxTop, boxW, boxH);

  ctx.textAlign = "center";
  ctx.fillStyle = "#f2cc60";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText((player.retired ? "RETIRED" : "GOAL!") + " " + crs.name + " (" + diffs[dk].label + " / " + formatLapsLabel(LAPS) + ")", boxX + boxW / 2, boxTop + 38);

  if (isProcessing) {
    var progress = (typeof getPostRaceStandingsProgress === "function") ? getPostRaceStandingsProgress() : 0;
    var barX = boxX + 34;
    var barW = boxW - 68;
    var barY = boxTop + 59;
    ctx.textAlign = "left";
    ctx.fillStyle = "#c9d1d9";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("残りのライバル車を集計中...（" + ((POST_RACE_MODE_SETTINGS[postRaceSelectedMode] || POST_RACE_MODE_SETTINGS.standard).label) + "）", barX, barY - 5);
    ctx.textAlign = "right";
    ctx.fillText(Math.floor(progress * 100) + "%", barX + barW, barY - 5);
    ctx.fillStyle = "#30363d";
    ctx.fillRect(barX, barY + 2, barW, 8);
    ctx.fillStyle = "#2f81f7";
    ctx.fillRect(barX, barY + 2, barW * progress, 8);
  } else if (showPostRaceMetric && postFinishStandingsLocked) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#9da7b3";
    ctx.font = "bold 12px sans-serif";
    var modeMeta = POST_RACE_MODE_SETTINGS[postRaceSelectedMode] || POST_RACE_MODE_SETTINGS.standard;
    ctx.fillText("集計方式：" + modeMeta.label + "　描画：" + (postRaceDrawEnabled ? "あり" : "なし") + "　処理時間：" + postRaceElapsedWallTime.toFixed(2) + "秒", boxX + 34, boxTop + 66);
  }

  var colRankX = boxX + 22;
  var colTeamX = boxX + 76;
  var colNameX = boxX + 218;
  var colTimeRightX = boxX + boxW - 22;

  ctx.font = "bold " + fontSize + "px sans-serif";
  for (var k = 0; k < all.length; k++) {
    var item = all[k];
    var ry = listStartY + k * rowStep;
    var rowColor = item.isPlayer ? "#79c0ff" : (item.retired ? "#8b949e" : "#e6edf3");
    var labels = (typeof formatCharacterAndTeamLabel === "function")
      ? formatCharacterAndTeamLabel(item.name, item.teamName, item.isPlayer)
      : { charName: item.name, teamName: item.teamName || "-" };

    var ts = item.retired
      ? "RETIRED"
      : (item.finished
          ? formatRaceTimeLabel(item.finishTime)
          : ("走行中 (" + (isFinite(GOAL) ? Math.max(0, Math.round(getDisplayDistanceMeters(GOAL - item.z))) + "m" : Math.round(getDisplayDistanceMeters(item.z)) + "m") + ")"));
    if (item.isPlayer && isNewBest) ts += " ★NEW RECORD!";

    ctx.textAlign = "left";
    ctx.fillStyle = "#f2cc60";
    ctx.fillText((k + 1) + "位", colRankX, ry);

    ctx.fillStyle = "#9da7b3";
    ctx.fillText(labels.teamName, colTeamX, ry);

    ctx.fillStyle = rowColor;
    ctx.fillText(labels.charName, colNameX, ry);

    ctx.textAlign = "right";
    ctx.fillStyle = item.retired ? "#f85149" : rowColor;
    ctx.fillText(ts, colTimeRightX, ry);
  }

  drawResultReturnButton(boxX + boxW / 2 - 210, boxTop + boxH - 54, 420, 40);
  ctx.restore();
}

function draw(now) {
  var effectiveNow = (isPaused && pauseStartedAt > 0) ? pauseStartedAt : now;
  var crs = courses[ck], cs = cars[vk], wInfo = weatherDefs[wk] || weatherDefs.clear;
  var minimalPostRaceDraw = !!postRaceProcessingActive && !postRaceDrawEnabled;
  if (!minimalPostRaceDraw) {
  ctx.fillStyle = getActiveGrassColor(crs); ctx.fillRect(0, 0, W, H);
  var camZ = (phase === "grid_intro") ? gridCamZ : ((player.finished && phase !== "qualifying_result") ? GOAL : player.z);
  var step = 14;
  for (var y = H; y >= -step; y -= step) {
    var wz = camZ + (player.y - y), cx = roadX(wz), st = Math.floor(wz / 64) % 2 === 0, lm = ((wz % LAP) + LAP) % LAP;
    if (lm >= PIT_ZONE_START) {
      ctx.fillStyle = "#22272e";
      ctx.fillRect(90, y, W - 90, step + 1);
      ctx.fillStyle = st ? "#8b949e" : "#484f58";
      ctx.fillRect(cx - ROAD - 22, y, 8, step + 1);
    }
    var pGeo = getPitGeometry(wz, lm);
    if (pGeo !== null) {
      ctx.fillStyle = st ? "#f2cc60" : "#484f58";
      ctx.fillRect(pGeo.cx - pGeo.halfW, y, pGeo.halfW * 2, step + 1);
      ctx.fillStyle = crs.road;
      ctx.fillRect(pGeo.cx - pGeo.halfW + 7, y, (pGeo.halfW - 7) * 2, step + 1);
      if (Math.abs(lm - PIT_BOX_Z) < 70) {
        ctx.fillStyle = "rgba(63,185,80,0.5)";
        ctx.fillRect(pGeo.cx - 32, y, 64, step + 1);
      }
    }
    var sharp = (ck === "chicane" && Math.abs(roadX(wz + 120) - cx) > 32);
    ctx.fillStyle = sharp ? (st ? "#f2cc60" : "#16191e") : (st ? "#da3633" : "#e6edf3");
    ctx.fillRect(cx - ROAD - 15, y, (ROAD + 15) * 2, step + 1);
    ctx.fillStyle = getActiveRoadColor(crs); ctx.fillRect(cx - ROAD, y, ROAD * 2, step + 1);
    if (lm < 42) { ctx.fillStyle = Math.floor(lm / 21) % 2 === 0 ? "#fff" : "#111"; ctx.fillRect(cx - ROAD, y, ROAD * 2, step + 1); }
  }

  drawPuddles(camZ);

  var curLapBase = Math.floor(camZ / LAP) * LAP;
  var pitSignOffsets = [PIT_START - 1050, PIT_START - 620, PIT_START - 200];
  for (var ps = 0; ps < pitSignOffsets.length; ps++) {
    var sz = curLapBase + pitSignOffsets[ps];
    if (sz < camZ - 140) sz += LAP;
    var sy = player.y - (sz - camZ);
    if (sy > -40 && sy < H + 40 && sz < GOAL) {
      var sx = (ck === "wide") ? Math.min(W - 68, roadX(sz) + ROAD - 56) : (roadX(sz) + ROAD - 56);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(1, 2);
      ctx.font = "900 18px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#111418";
      ctx.fillText("PIT→", 1, 1);
      ctx.fillStyle = "#f2cc60";
      ctx.fillText("PIT→", 0, 0);
      ctx.restore();
    }
  }

  var all = getCurrentRaceRankList();
  var rk = all.findIndex(function(x) { return x.isPlayer; }) + 1;
  var rankMap = {};
  for (var rmIdx = 0; rmIdx < all.length; rmIdx++) {
    rankMap[all[rmIdx].name] = (rmIdx + 1) + "位";
  }

  drawStartingGridMarkers(camZ);
  for (var i = 0; i < rivals.length; i++) {
    var r = rivals[i];
    if (r.retired && r.retireTimer > 5.5) continue;
    var relZ = r.finished ? (r.z - camZ) : getTrackRelZ(r.z, camZ);
    var sy = player.y - relZ;
    if (sy > -90 && sy < H + 60) {
      var rx = roadX(r.z) + r.lane;
      var rPitInv = (r.pitExitInvTimer > 0 && (Math.floor(effectiveNow / 80) % 2 === 0));
      var rRankLabel = (phase === "racing" && !r.retired && !r.isLapped) ? rankMap[r.name] : "";
      var lookAhead = 150;
      var curveDx = roadX(r.z + lookAhead) - roadX(r.z - lookAhead);
      var rivalTilt = Math.max(-0.30, Math.min(0.30, Math.atan2(curveDx, lookAhead * 2) * 1.25));
      drawCar(rx, sy, r.body, r.wing, rivalTilt, false, r.turboActive, r.retired, r.isLapped, rPitInv, rRankLabel);
    }
  }
  var pDrawY = (phase === "grid_intro" || phase === "signal") ? (player.y - (player.z - camZ)) : (player.finished ? player.finishScreenY : player.y);
  if (pDrawY > -90) {
    var pTurbo = (isPressed("Space") && player.turbo > 0 && !player.finished && !player.retired && player.pitMode === "none" && (phase === "racing" || phase === "qualifying"));
    var pPitInv = (player.pitExitInvTimer > 0 && (Math.floor(effectiveNow / 80) % 2 === 0));
    var pRankLabel = (phase === "racing" && !player.retired) ? rankMap[player.name] : "";
    drawCar(player.x, pDrawY, cs.body, cs.wing, player.steer, slip, pTurbo, player.retired, false, pPitInv, pRankLabel);
  }
  drawWaterSprays(camZ);
  drawSmokes(camZ);

  if (wk !== "clear") {
    ctx.save();
    ctx.fillStyle = wInfo.tint;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  drawRainDrops();
  if (!player.finished && phase !== "retired" && phase !== "qualifying") {
    drawHudRank(all, rk);
    drawLeftDistanceGauge();
  }
  if (phase === "qualifying") {
    drawQualifyingTopLapWindow(effectiveNow);
    drawLeftDistanceGauge();

    if (!qualifyingTimingStarted) {
      var qBoxW = 240, qBoxH = 54;
      var qBoxX = Math.max(20, Math.min(W - qBoxW - 20, ROAD_CENTER_X - qBoxW / 2));
      var qCx = qBoxX + qBoxW / 2;
      ctx.save();
      ctx.fillStyle = "rgba(13,17,23,0.82)";
      ctx.fillRect(qBoxX, 22, qBoxW, qBoxH);
      ctx.strokeStyle = "#3fb950";
      ctx.lineWidth = 2;
      ctx.strokeRect(qBoxX, 22, qBoxW, qBoxH);
      ctx.textAlign = "center";
      ctx.fillStyle = "#7ee787";
      ctx.font = "bold 17px sans-serif";
      ctx.fillText("QUALIFYING", qCx, 44);
      ctx.fillStyle = "#e6edf3";
      ctx.font = "12px sans-serif";
      ctx.fillText("スタートライン通過で計測開始", qCx, 65);
      ctx.restore();
    }
  }
  if (chicaneWarn) { drawChicaneWarning(effectiveNow); }
  if (currentBgmFile && !bgmAudio.paused) {
    var songName = currentBgmFile.split("/").pop();
    ctx.save();
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#000000";
    ctx.strokeText("♪[" + songName + "]", 14, H - 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("♪[" + songName + "]", 14, H - 14);
    ctx.restore();
  }

  resultReturnBtnRect = null;
  ctx.textAlign = "center";
  if (phase === "grid_intro") {
    ctx.fillStyle = "rgba(13,17,23,0.82)";
    ctx.fillRect(ROAD_CENTER_X - 155, 74, 310, 44);
    ctx.strokeStyle = "#58a6ff"; ctx.lineWidth = 2;
    ctx.strokeRect(ROAD_CENTER_X - 155, 74, 310, 44);
    ctx.fillStyle = "#f2cc60"; ctx.font = "bold 18px sans-serif";
    ctx.fillText("STARTING GRID (" + TOTAL_CARS + "台)", ROAD_CENTER_X, 102);
  } else if (phase === "signal") {
    ctx.fillStyle = "rgba(13,17,23,0.85)"; ctx.fillRect(W / 2 - 170, 135, 340, 84);
    for (var i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(W / 2 - 120 + i * 60, 177, 20, 0, Math.PI * 2);
      ctx.fillStyle = i < sLights ? "#f85149" : "#21262d"; ctx.fill();
      ctx.strokeStyle = "#8b949e"; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  if (phase === "retired") {
    if (typeof playerRetireSmokeElapsed === "number" && playerRetireSmokeElapsed < 2.5) {
      ctx.save();
      ctx.fillStyle = "rgba(13,17,23,0.78)";
      ctx.fillRect(W / 2 - 155, 72, 310, 64);
      ctx.strokeStyle = "#f85149";
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 155, 72, 310, 64);
      ctx.textAlign = "center";
      ctx.fillStyle = "#ff7b72";
      ctx.font = "bold 22px sans-serif";
      ctx.fillText(window.kidsModeActive === true ? "リタイア" : "RETIRED", W / 2, 100);
      ctx.fillStyle = "#c9d1d9";
      ctx.font = "13px sans-serif";
      ctx.fillText("リタイア処理中...", W / 2, 122);
      ctx.restore();
    } else {
      drawRaceResultTable(all, crs);
    }
  } else if (phase === "finished") {
    drawRaceResultTable(all, crs);
  } else if (bTimer > 0 && !(window.kidsModeActive === true && /CRASH|BLOCK|WALL HIT|PIT WALL/i.test(bText || ""))) {
    if (bSubText) {
      ctx.font = "bold 22px sans-serif";
      var w1 = ctx.measureText(bText).width;
      var w2 = ctx.measureText(bSubText).width;
      var boxW = Math.min(W - 40, Math.max(390, Math.max(w1, w2) + 48));
      var boxX = Math.max(20, Math.min(W - boxW - 20, ROAD_CENTER_X - boxW / 2));
      var textCx = boxX + boxW / 2;
      ctx.fillStyle = "rgba(13,17,23,0.82)";
      ctx.fillRect(boxX, 212, boxW, 56);
      ctx.strokeStyle = "#f2cc60"; ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, 212, boxW, 56);
      ctx.fillStyle = "#f2cc60"; ctx.fillText(bText, textCx, 235);
      ctx.fillStyle = "#f2cc60"; ctx.fillText(bSubText, textCx, 261);
    } else {
      ctx.fillStyle = "#f2cc60"; ctx.font = "bold 30px sans-serif"; ctx.fillText(bText, ROAD_CENTER_X, 240);
    }
  }
  } else {
    // 描画なし検証：コース・車両・天候・エフェクトを描かず、順位表だけ更新する。
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, W, H);
    var all = getCurrentRaceRankList();
    var rk = all.findIndex(function(x) { return x.isPlayer; }) + 1;
    drawRaceResultTable(all, crs);
  }
  if (frameCnt % 3 === 0) {
    eventDisplay.textContent = window.kidsModeActive === true ? "レース" : ("第" + ((courses[ck] && courses[ck].round) || 1) + "戦");
    raceCourseDisplay.textContent = (courses[ck] && courses[ck].name) ? courses[ck].name : ck;
    rankDisplay.textContent = window.kidsModeActive === true ? (rk + "い / " + all.length + "だい") : ((phase === "qualifying") ? "予選タイムアタック" : (rk + "位 / " + all.length + "台"));
    var cl = Math.floor(player.z / LAP) + 1;
    if (isFinite(LAPS)) cl = Math.min(LAPS, cl);
    if (phase === "qualifying") {
      lapDisplay.textContent = qualifyingTimingStarted ? ("予選 " + (qualifyingCompletedLaps + 1) + " / 3周") : "アウトラップ";
    } else if (phase === "qualifying_result") {
      lapDisplay.textContent = "予選終了";
    } else if (phase === "retired") {
      lapDisplay.textContent = window.kidsModeActive === true ? "リタイア" : "リタイア";
    } else if (player.finished) {
      lapDisplay.textContent = window.kidsModeActive === true ? "ゴール！" : "ゴール";
    } else {
      var remainingLapsText = isFinite(LAPS) ? Math.max(0, LAPS - cl) : "∞";
      lapDisplay.textContent = cl + "しゅうめ、のこり" + remainingLapsText + "しゅう";
    }
    spdDisplay.textContent = Math.round(player.speed * KMH_SCALE * getDisplaySpeedScale()) + (window.kidsModeActive === true ? " キロ" : " km/h");
    var stLabel = window.kidsModeActive === true ? (onPuddle ? "みずたまり" : (slip ? "スリップしているよ" : "ふつうにはしっているよ")) : ((onPuddle ? "水たまり走行(大雨相当)!" : (slip ? "スリップストリーム!" : "通常走行")) + " [" + (onPuddle ? "大雨(水たまり)" : wInfo.label) + "]");
    if (phase === "qualifying") {
      stLabel = qualifyingStopTimer > 0 ? ("終了判定中 " + qualifyingStopTimer.toFixed(1) + " / 3.0秒") : "予選タイムアタック";
    } else if (phase === "retired") stLabel = "リタイア";
    else if (player.finished) {
      stLabel = window.kidsModeActive === true ? "ゴール！" : ((!isFinite(LAPS) || isNextActionButtonEnabled()) ? "完走（ウイニングラン）" : "他車結果集計中");
    }
    else if (player.pitMode === "entering") stLabel = window.kidsModeActive === true ? "ピットにはいるよ" : "ピット進入中";
    else if (player.pitMode === "stopped") stLabel = window.kidsModeActive === true ? "くるまをなおしているよ" : "ピット作業中";
    else if (player.pitMode === "exiting") stLabel = window.kidsModeActive === true ? "コースにもどるよ" : "ピット発進合流中";
    slipDisplay.textContent = stLabel;
    slipDisplay.style.color = (phase === "retired") ? "#ff7b72" : ((player.finished || player.pitMode !== "none") ? "#7ee787" : (slip ? "#79c0ff" : "#e6edf3"));
    if (phase === "qualifying" && !qualifyingTimingStarted) {
      timeDisplay.textContent = "未計測";
    } else if (phase === "qualifying" && qualifyingTimingStarted) {
      var liveLapSec = getQualifyingLiveLapElapsedSec(effectiveNow);
      timeDisplay.textContent = formatRaceTimeLabel(liveLapSec !== null ? liveLapSec : elapsed);
    } else if (phase === "qualifying_result") {
      var qBest = getQualifyingConfirmedBestTime();
      timeDisplay.textContent = (qBest === null ? "タイムなし" : formatRaceTimeLabel(qBest));
    } else {
      timeDisplay.textContent = formatRaceTimeLabel(player.finished ? player.finishTime : elapsed);
    }
    fpsDisplay.textContent = fpsVal + " fps";
    var bhp = Math.round(player.bodyHp), tp = Math.round(player.tire), tbp = Math.round(player.turbo);
    if (cars[vk] && cars[vk].noTurbo) { tbp = 0; turboDisplay.textContent = "なし"; turboBar.style.width = "0%"; }
    else { turboDisplay.textContent = tbp + "%"; turboBar.style.width = tbp + "%"; }
    bodyDisplay.textContent = bhp + "%"; bodyBar.style.width = bhp + "%";
    tireDisplay.textContent = tp + "%"; tireBar.style.width = tp + "%";
    var kbv = document.getElementById("kidsBodyValue"), kbb = document.getElementById("kidsBodyBar");
    var ktv = document.getElementById("kidsBoostValue"), ktb = document.getElementById("kidsBoostBar");
    if (kbv) kbv.textContent = bhp + "%"; if (kbb) kbb.style.width = bhp + "%";
    if (ktv) ktv.textContent = tbp + "%"; if (ktb) ktb.style.width = tbp + "%";
    applyConditionStyle(bodyDisplay, bhp, effectiveNow);
    applyConditionStyle(tireDisplay, tp, effectiveNow);
  }
}
