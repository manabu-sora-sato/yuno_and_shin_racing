/*
 * Qualifying mode for FormulaStyle (v1.7.00.8).
 */
var qualifyingResults = null;
var qualifyingNpcDrivers = [];
var qualifyingLapTimes = [];
var qualifyingTimingStarted = false;
var qualifyingCompletedLaps = 0;
var qualifyingStopTimer = 0;
var qualifyingBestTime = null;
var qualifyingPreviousLapTime = null;
var qualifyingActiveLapStartPerfMs = null;

function setQualifyingResultVisible(show) {
  if (!qualifyingResultFloat) return;
  qualifyingResultFloat.classList.toggle("hidden", !show);
}

function clearQualifyingData() {
  qualifyingResults = null;
  qualifyingNpcDrivers = [];
  qualifyingLapTimes = [];
  qualifyingTimingStarted = false;
  qualifyingCompletedLaps = 0;
  qualifyingStopTimer = 0;
  qualifyingBestTime = null;
  qualifyingPreviousLapTime = null;
  qualifyingActiveLapStartPerfMs = null;
  if (qualifyingLapSummary) qualifyingLapSummary.textContent = "";
  setQualifyingResultVisible(false);
}

function getQualifyingGridRank(driverId) {
  if (!qualifyingResults || !qualifyingResults.length) return -1;
  for (var i = 0; i < qualifyingResults.length; i++) {
    if (qualifyingResults[i].driverId === driverId) return i;
  }
  return -1;
}

function resolveSelectedTeamForQualifying() {
  if (typeof careerSelectedTeam !== "undefined" && careerSelectedTeam && careerSelectedTeam.teamId) {
    return careerSelectedTeam.teamId;
  }
  if (typeof carSelect !== "undefined" && carSelect && typeof carSelect.value === "string" && carSelect.value.indexOf("team_") === 0) {
    return carSelect.value.replace(/^team_/, "");
  }
  return null;
}

function formatCharacterAndTeamLabel(charName, teamName, isPlayer) {
  var cName = isPlayer ? "YOU" : (charName || "DRIVER");
  var tName = teamName || (cars[vk] && cars[vk].name) || "チーム未定";
  return { charName: cName, teamName: tName, combined: cName + "：" + tName };
}

function formatQualifyingTimeText(sec) {
  if (typeof formatRaceTimeLabel === "function") {
    return formatRaceTimeLabel(sec);
  }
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

function formatQualifyingDeltaText(diffSec) {
  if (typeof formatRaceDeltaLabel === "function") {
    return formatRaceDeltaLabel(diffSec);
  }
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

function getQualifyingLiveLapElapsedSec(nowMs) {
  if (!qualifyingTimingStarted || qualifyingActiveLapStartPerfMs === null) return null;
  var baseMs = (typeof nowMs === "number" && isFinite(nowMs)) ? nowMs : performance.now();
  return Math.max(0, (baseMs - qualifyingActiveLapStartPerfMs) / 1000);
}

function getQualifyingConfirmedBestTime() {
  if (!qualifyingLapTimes || !qualifyingLapTimes.length) return null;
  var best = Infinity;
  for (var i = 0; i < qualifyingLapTimes.length; i++) {
    var t = qualifyingLapTimes[i];
    if (typeof t === "number" && isFinite(t) && t < best) best = t;
  }
  return isFinite(best) ? best : null;
}

function openQualifyingSettingStep() {
  unlockAudio();
  syncDesc();
  setSetupFloatVisible(false);
  if (typeof MachineSettingUI !== "undefined" && MachineSettingUI && typeof MachineSettingUI.open === "function") {
    MachineSettingUI.open({
      sessionType: "qualifying",
      courseKey: ck,
      carryFromQualifying: false,
      onBack: function() {
        setSetupFloatVisible(true);
      },
      onConfirm: function() {
        executeQualifyingSession();
      }
    });
  } else {
    executeQualifyingSession();
  }
}

function executeQualifyingSession() {
  unlockAudio();
  resetBgmState();
  clearQualifyingData();
  resultReturnBtnRect = null;
  initGrid();

  var selectedTeamId = (gameMode === "team") ? resolveSelectedTeamForQualifying() : null;
  var entrantBundle = (typeof buildThirtyCarEntrantList === "function")
    ? buildThirtyCarEntrantList(selectedTeamId)
    : { entrants: [] };

  var rivalNameToTeam = {};
  for (var ri = 0; ri < rivals.length; ri++) {
    var rv = rivals[ri];
    var matchedEntrant = entrantBundle.entrants.find(function(e) { return !e.isPlayer && e.driverId === rv.driverId; });
    var fallbackTeam = (typeof teamMasterData !== "undefined" && Array.isArray(teamMasterData))
      ? teamMasterData[ri % teamMasterData.length]
      : null;
    rivalNameToTeam[rv.name] = matchedEntrant
      ? matchedEntrant.teamName
      : ((fallbackTeam && fallbackTeam.name) || rv.name);
  }

  var playerTeamName = (selectedTeamId && typeof teamMasterData !== "undefined")
    ? ((teamMasterData.find(function(t) { return t.teamId === selectedTeamId; }) || {}).name || (cars[vk] && cars[vk].name) || "プライベーター")
    : ((cars[vk] && cars[vk].name) || "テストチーム");

  qualifyingNpcDrivers = rivals.map(function(r) {
    return {
      driverId: r.driverId,
      name: r.name,
      teamName: rivalNameToTeam[r.name] || r.name,
      maxSpeed: r.maxSpeed,
      wear: r.wear,
      turboBoost: r.turboBoost,
      qualifyingAbility: r.qualifyingAbility,
      consistency: r.consistency
    };
  });
  rivals = [];
  gridSlots = [];

  player.z = LAP - (START_STRAIGHT_Z + 1500);
  player.x = roadX(player.z);
  player.speed = 0;
  player.steer = 0;
  player.finished = false;
  player.retired = false;
  player.lapTimes = {};
  player.pitMode = "none";
  player.bodyHp = 100;
  player.tire = 100;
  player.turbo = 100;
  player.teamName = playerTeamName;

  qualifyingLapTimes = [];
  qualifyingTimingStarted = false;
  qualifyingCompletedLaps = 0;
  qualifyingStopTimer = 0;
  qualifyingBestTime = null;
  qualifyingPreviousLapTime = null;
  qualifyingActiveLapStartPerfMs = null;
  elapsed = 0;
  t0 = 0;
  bText = "OUT LAP";
  bSubText = "スタートライン通過で計測開始";
  bTimer = 2.5;
  phase = "qualifying";
  setQualifyingResultVisible(false);
  setSetupFloatVisible(false);
  openSetupBtn.textContent = "設定変更 / 最初からやり直す";
}

function startQualifying() {
  openQualifyingSettingStep();
}

function processQualifyingLapCrossing(exactLapTime) {
  if (phase !== "qualifying") return;
  var nowPerf = performance.now();
  if (!qualifyingTimingStarted) {
    qualifyingTimingStarted = true;
    qualifyingStopTimer = 0;
    elapsed = 0;
    t0 = nowPerf;
    qualifyingActiveLapStartPerfMs = nowPerf;
    bText = "TIMING START";
    bSubText = "予選タイム計測開始";
    bTimer = 1.5;
    playTone(880, 0.15, "triangle", 0.08);
    return;
  }

  var lapTime = (typeof exactLapTime === "number" && isFinite(exactLapTime))
    ? Math.max(0, exactLapTime)
    : Math.max(0, (nowPerf - (qualifyingActiveLapStartPerfMs || t0)) / 1000);
  var previousBest = qualifyingBestTime;
  qualifyingLapTimes.push(lapTime);
  qualifyingCompletedLaps = qualifyingLapTimes.length;
  player.lapTimes[qualifyingCompletedLaps + 1] = lapTime;
  qualifyingPreviousLapTime = lapTime;
  if (previousBest === null || lapTime < previousBest) qualifyingBestTime = lapTime;

  var pbText = (previousBest === null || lapTime < previousBest) ? "自己ベスト更新" : "ベスト更新なし";
  var deltaText = qualifyingCompletedLaps === 1
    ? "初回ラップ"
    : "前周比 " + formatQualifyingDeltaText(lapTime - qualifyingLapTimes[qualifyingCompletedLaps - 2]);
  bText = "LAP " + qualifyingCompletedLaps + " " + formatQualifyingTimeText(lapTime);
  bSubText = pbText + " / " + deltaText;
  bTimer = 3.2;
  playTone(qualifyingCompletedLaps >= 3 ? 1040 : 880, 0.12, "triangle", 0.07);

  if (qualifyingCompletedLaps >= 3) {
    qualifyingActiveLapStartPerfMs = null;
    finishQualifying("completed");
  } else {
    t0 = nowPerf;
    qualifyingActiveLapStartPerfMs = nowPerf;
    elapsed = 0;
  }
}

function updateQualifyingStopTimer(dt) {
  if (phase !== "qualifying") return;
  var brakeHeld = isPressed("ArrowDown") || isPressed("KeyS");
  if (brakeHeld && player.speed <= 0.05) {
    qualifyingStopTimer += dt;
    bText = "STOP TO END";
    bSubText = "停止継続 " + Math.min(3, qualifyingStopTimer).toFixed(1) + " / 3.0 秒";
    bTimer = 0.12;
    if (qualifyingStopTimer >= 3) finishQualifying("manual");
  } else {
    qualifyingStopTimer = 0;
  }
}

function getNpcQualifyingBaseFactor() {
  var courseFactors = {
    mix: 1.08,
    tech: 1.15,
    speed: 1.00,
    chicane: 1.19,
    wide: 0.98,
    narrow: 1.14
  };
  var w = weatherDefs[wk] || weatherDefs.clear;
  var weatherFactor = 1 + (1 - w.topMul) * 0.85 + (1 - w.grip) * 0.18;
  return (courseFactors[ck] || 1.08) * weatherFactor * 1.15;
}

function getQualifyingDifficultyFactor() {
  if (dk === "easy") return 1.04;
  if (dk === "hard") return 0.96;
  return 1.0;
}

function getQualifyingSeasonFactor() {
  var year = Math.max(1, Number(qualifyingSeasonYear) || 1);
  return Math.pow(0.985, year - 1);
}

function generateNpcQualifyingTime(driver) {
  var base = LAP / (Math.max(8, driver.maxSpeed) * Z_SCALE * 60);
  base *= getNpcQualifyingBaseFactor();
  base *= getQualifyingDifficultyFactor();
  base *= getQualifyingSeasonFactor();
  base *= (driver.qualifyingAbility || 1.0);

  var consistency = Math.max(0.75, Math.min(1.0, driver.consistency || 0.90));
  var variation = 0.012 + (1 - consistency) * 0.08;
  var best = Infinity;
  for (var i = 0; i < 3; i++) {
    var form = 1 + (Math.random() * 2 - 1) * variation;
    var lap = base * form;
    if (lap < best) best = lap;
  }
  return Math.round(best * 1000) / 1000;
}

function finishQualifying(reason) {
  if (phase !== "qualifying") return;
  qualifyingBestTime = qualifyingLapTimes.length ? Math.min.apply(null, qualifyingLapTimes) : null;
  qualifyingActiveLapStartPerfMs = null;
  var pTeam = player.teamName || ((cars[vk] && cars[vk].name) || "テストチーム");
  var pLabel = formatCharacterAndTeamLabel("YOU", pTeam, true);
  var results = [{
    driverId: "PLAYER",
    name: pLabel.charName,
    teamName: pLabel.teamName,
    displayName: pLabel.combined,
    isPlayer: true,
    time: qualifyingBestTime,
    completedLaps: qualifyingCompletedLaps,
    lapTimes: qualifyingLapTimes.slice(),
    status: qualifyingBestTime === null ? "タイムなし" : (reason === "manual" ? "途中終了" : "計測完了")
  }];

  for (var i = 0; i < qualifyingNpcDrivers.length; i++) {
    var npc = qualifyingNpcDrivers[i];
    var tName = npc.teamName || npc.name;
    var rLabel = formatCharacterAndTeamLabel(npc.name, tName, false);
    results.push({
      driverId: npc.driverId,
      name: rLabel.charName,
      teamName: rLabel.teamName,
      displayName: rLabel.combined,
      isPlayer: false,
      time: generateNpcQualifyingTime(npc),
      completedLaps: 3,
      lapTimes: [],
      status: "計測完了"
    });
  }

  results.sort(function(a, b) {
    if (a.time === null && b.time !== null) return 1;
    if (a.time !== null && b.time === null) return -1;
    if (a.time === null && b.time === null) return a.driverId.localeCompare(b.driverId);
    if (Math.abs(a.time - b.time) > 0.0004) return a.time - b.time;
    return a.driverId.localeCompare(b.driverId);
  });
  for (var r = 0; r < results.length; r++) results[r].rank = r + 1;
  qualifyingResults = results;

  player.finished = true;
  player.speed = 0;
  player.finishTime = qualifyingBestTime || 0;
  player.finishScreenY = player.y;
  elapsed = qualifyingBestTime || 0;
  phase = "qualifying_result";
  bText = "QUALIFYING COMPLETE";
  bSubText = "";
  bTimer = 0;
  renderQualifyingResult();
  setQualifyingResultVisible(true);
  beginBgmFadeOut();
  playTone(784, 0.14, "square", 0.09);
}

function renderQualifyingResult() {
  if (!qualifyingResultList || !qualifyingResults) return;
  qualifyingResultList.textContent = "";
  var playerResult = qualifyingResults.filter(function(r) { return r.isPlayer; })[0];
  if (qualifyingResultSummary) {
    qualifyingResultSummary.textContent = playerResult && playerResult.time !== null
      ? "あなたの予選順位：" + playerResult.rank + "位 / " + qualifyingResults.length + "台　・　ベスト " + formatQualifyingTimeText(playerResult.time) + "（" + playerResult.completedLaps + "周完了・" + playerResult.status + "）"
      : "有効なラップタイムがありません。タイムなしとして最後尾になります。";
  }
  if (qualifyingLapSummary) {
    qualifyingLapSummary.textContent = "";
    for (var lapIndex = 0; lapIndex < qualifyingLapTimes.length; lapIndex++) {
      var lapItem = document.createElement("span");
      var isBest = qualifyingLapTimes[lapIndex] === qualifyingBestTime;
      var lapDelta = lapIndex === 0
        ? "初回"
        : "前周比 " + formatQualifyingDeltaText(qualifyingLapTimes[lapIndex] - qualifyingLapTimes[lapIndex - 1]);
      lapItem.className = "qualifyingLapItem" + (isBest ? " best" : "");
      lapItem.textContent = "LAP " + (lapIndex + 1) + ": " + formatQualifyingTimeText(qualifyingLapTimes[lapIndex]) + " / " + lapDelta + (isBest ? " / ★BEST" : "");
      qualifyingLapSummary.appendChild(lapItem);
    }
  }
  for (var i = 0; i < qualifyingResults.length; i++) {
    var item = qualifyingResults[i];
    var labels = formatCharacterAndTeamLabel(item.name, item.teamName, item.isPlayer);
    var row = document.createElement("div");
    row.className = "qualifyingResultRow" + (item.isPlayer ? " player" : "");

    var rank = document.createElement("span");
    rank.className = "qualifyingResultRank";
    rank.textContent = item.rank + "位";

    var team = document.createElement("span");
    team.className = "qualifyingResultTeam";
    team.textContent = labels.teamName;

    var name = document.createElement("span");
    name.className = "qualifyingResultName";
    name.textContent = labels.charName;

    var time = document.createElement("span");
    time.className = "qualifyingResultTime";
    time.textContent = item.time === null ? "タイムなし" : formatQualifyingTimeText(item.time);

    row.appendChild(rank);
    row.appendChild(team);
    row.appendChild(name);
    row.appendChild(time);
    qualifyingResultList.appendChild(row);
  }
}

function executeMainRaceFromQualifying() {
  if (!qualifyingResults || !qualifyingResults.length) return;
  unlockAudio();
  resetBgmState();
  setQualifyingResultVisible(false);
  resultReturnBtnRect = null;
  initGrid();
  phase = "grid_intro";
  gridCamZ = gridSlots.length > 0 ? gridSlots[0].z : player.z;
  gridIntroTimer = 0;
  setSetupFloatVisible(false);
  openSetupBtn.textContent = "設定変更 / 最初からやり直す";
  playTone(440, 0.08, "square", 0.05);
}

function startRaceFromQualifying() {
  if (!qualifyingResults || !qualifyingResults.length) return;
  unlockAudio();
  syncDesc();
  setQualifyingResultVisible(false);
  if (typeof MachineSettingUI !== "undefined" && MachineSettingUI && typeof MachineSettingUI.open === "function") {
    MachineSettingUI.open({
      sessionType: "main_race",
      courseKey: ck,
      carryFromQualifying: true,
      onBack: function() {
        setQualifyingResultVisible(true);
      },
      onConfirm: function() {
        executeMainRaceFromQualifying();
      }
    });
  } else {
    executeMainRaceFromQualifying();
  }
}
