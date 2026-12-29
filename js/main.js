// Kids Edition v0.07: hard mode adds three named family rivals; grid ranks remain unique.
window.addEventListener("DOMContentLoaded", function() {
  c = document.getElementById("game");
  ctx = c.getContext("2d");
  W = c.width;
  H = c.height;
  GOAL = isFinite(LAPS) ? (LAP * LAPS) : Infinity;

  setupFloat = document.getElementById("setupFloat");
  modeFloat = document.getElementById("modeFloat");
  openSetupBtn = document.getElementById("openSetupBtn");
  registerTeamCarsInSelector();
  document.getElementById("testRaceModeBtn").onclick = function() {
    gameMode = "test";
    modeFloat.classList.add("hidden");
    if (carSelect.value.indexOf("team_") === 0) carSelect.value = "std";
    syncDesc();
    setSetupFloatVisible(true);
  };
  document.getElementById("teamRaceModeBtn").onclick = function() {
    gameMode = "team";
    modeFloat.classList.add("hidden");
    if (carSelect.value.indexOf("team_") !== 0) carSelect.value = "team_TM_0001";
    setSetupFloatVisible(true);
    syncDesc();
    initGrid();
  };
  document.getElementById("careerBackBtn").onclick = careerFlowBack;
  document.getElementById("careerNextBtn").onclick = careerFlowNext;
  floatBestLabel = document.getElementById("floatBestLabel");
  floatBestVal = document.getElementById("floatBestVal");
  qualifyingBtn = document.getElementById("qualifyingBtn");
  qualifyingResultFloat = document.getElementById("qualifyingResultFloat");
  qualifyingResultList = document.getElementById("qualifyingResultList");
  qualifyingResultSummary = document.getElementById("qualifyingResultSummary");
  qualifyingLapSummary = document.getElementById("qualifyingLapSummary");
  qualifyingRaceBtn = document.getElementById("qualifyingRaceBtn");
  qualifyingSetupBtn = document.getElementById("qualifyingSetupBtn");

  pauseFloat = document.getElementById("pauseFloat");
  pauseStatusSummary = document.getElementById("pauseStatusSummary");
  pauseResumeBtn = document.getElementById("pauseResumeBtn");
  pauseRetireBtn = document.getElementById("pauseRetireBtn");
  if (pauseResumeBtn) pauseResumeBtn.onclick = resumeFromPause;
  if (pauseRetireBtn) pauseRetireBtn.onclick = retireFromPause;

  var resultPrevBtn = document.getElementById("resultPrevBtn");
  var resultNextBtn = document.getElementById("resultNextBtn");
  var resultFinishBtn = document.getElementById("resultFinishBtn");
  var resultReplayBtn = document.getElementById("resultReplayBtn");
  if (resultPrevBtn) resultPrevBtn.onclick = function() { if (typeof goPrevRaceResultStep === "function") goPrevRaceResultStep(); };
  if (resultNextBtn) resultNextBtn.onclick = function() { if (typeof goNextRaceResultStep === "function") goNextRaceResultStep(); };
  if (resultReplayBtn) resultReplayBtn.onclick = function() { if (typeof replaySameRace === "function") replaySameRace(); };
  var postRaceModeChoices = document.querySelectorAll("[data-post-race-mode]");
  for (var prm = 0; prm < postRaceModeChoices.length; prm++) {
    postRaceModeChoices[prm].onclick = function() {
      if (typeof choosePostRaceMode === "function") choosePostRaceMode(this.getAttribute("data-post-race-mode"));
    };
  }
  var postRaceDrawChoices = document.querySelectorAll("[data-post-race-draw]");
  for (var prd = 0; prd < postRaceDrawChoices.length; prd++) {
    postRaceDrawChoices[prd].onclick = function() {
      if (typeof choosePostRaceDraw === "function") choosePostRaceDraw(this.getAttribute("data-post-race-draw") === "on");
    };
  }
  var postRaceModeStartBtn = document.getElementById("postRaceModeStartBtn");
  if (postRaceModeStartBtn) postRaceModeStartBtn.onclick = function() {
    if (typeof confirmPostRaceMode === "function") confirmPostRaceMode();
  };
  // リザルト途中で終了できる抜け道を作らない。完了は「次へ」最終段階のみ。 
  if (resultFinishBtn) {
    resultFinishBtn.style.display = "none";
    resultFinishBtn.onclick = function(e) { if (e) e.preventDefault(); };
  }

  vSteerZone = document.getElementById("vSteerZone");
  vBrakeZone = document.getElementById("vBrakeZone");
  vAccelTurboZone = document.getElementById("vAccelTurboZone");
  [
    ["vAccelButtonZone", "accelButton"], ["vBoostAboveAccelZone", "boost"], ["vBrakeButtonZone", "brake"],
    ["vSteerFlickZone", "steerFlick"], ["vLeftButtonZone", "left"],
    ["vRightButtonZone", "right"], ["vBrakeAutoZone", "brake"],
    ["vLeftButton4Zone", "left"], ["vRightButton4Zone", "right"],
    ["vBoostLeftZone", "boost"], ["vBoostRightZone", "boost"],
    ["vBrakeBoostZone", "brake"]
  ].forEach(function(item) {
    var el = document.getElementById(item[0]);
    if (el) { vPadExtraZones.push({ el: el, zone: item[1] }); }
  });

  try {
    var saved = localStorage.getItem("f1_circus_best_v140");
    if (saved) bestRecords = JSON.parse(saved) || {};
  } catch (e) {}

  openSetupBtn.onclick = returnToSetupScreen;

  c.addEventListener("pointerdown", function(e) {
    if (handleCanvasTap(e.clientX, e.clientY)) {
      e.preventDefault();
    }
  });

  window.addEventListener("keydown", function(e) {
    unlockAudio();
    if (typeof isRaceResultFlowOpen === "function" && isRaceResultFlowOpen()) {
      if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowRight") {
        e.preventDefault();
        if (typeof goNextRaceResultStep === "function") goNextRaceResultStep();
        return;
      }
      if (e.code === "ArrowLeft") {
        e.preventDefault();
        if (typeof goPrevRaceResultStep === "function") goPrevRaceResultStep();
        return;
      }
    }
    if (e.code === "Escape") {
      e.preventDefault();
      if (isPaused) {
        resumeFromPause();
      } else if (canPauseCurrentPhase()) {
        openPauseOverlay();
      }
      return;
    }
    var wasDown = !!keys[e.code];
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
    if (e.code === "Space" && !wasDown) {
      if (phase === "waiting") {
        startRace();
      } else if (phase === "qualifying_result") {
        returnToSetupScreen();
      } else if ((phase === "retired" || phase === "finished") && isNextActionButtonEnabled()) {
        if (typeof openRaceResultFlow === "function") openRaceResultFlow(getCurrentRaceRankList());
      }
    }
  });
  window.addEventListener("keyup", function(e) { keys[e.code] = false; });

  bindVirtualZone(vSteerZone, "steer");
  bindVirtualZone(vBrakeZone, "brake");
  bindVirtualZone(vAccelTurboZone, "accel");
  vPadExtraZones.forEach(function(item) { bindVirtualZone(item.el, item.zone); });

  window.addEventListener("pointerup", function(e) {
    if (activePointers[e.pointerId]) {
      delete activePointers[e.pointerId];
      recomputeTouchKeys();
    }
  });
  window.addEventListener("pointercancel", function(e) {
    if (activePointers[e.pointerId]) {
      delete activePointers[e.pointerId];
      recomputeTouchKeys();
    }
  });

  courseSelect.onchange = carSelect.onchange = diffSelect.onchange = lapsSelect.onchange = carsCountSelect.onchange = weatherRandSelect.onchange = function() {
    if (phase === "waiting") initGrid();
    else syncDesc();
  };
  weatherSelect.onchange = function() {
    if (phase === "waiting") {
      initGrid();
    } else {
      handleWeatherTransition(weatherSelect.value);
    }
  };
  bgmSelect.onchange = function() {
    if (phase === "racing" && !player.finished && !player.retired) {
      startRaceBgm();
    }
  };
  bgmVolSelect.onchange = function() {
    applyBgmVolume();
  };
  startBtn.onclick = startRace;
  qualifyingBtn.onclick = startQualifying;
  qualifyingRaceBtn.onclick = startRaceFromQualifying;
  qualifyingSetupBtn.onclick = returnToSetupScreen;

  initGrid();
  modeFloat.classList.remove("hidden");
  setSetupFloatVisible(false);
  requestAnimationFrame(loop);
});

var careerStep = "team";
var careerSelectedTeam = null;
var careerSelectedRank = "S";
var careerSelectedDifficulty = "normal";
var careerSelectedCourse = "mix";

function registerTeamCarsInSelector() {
  if (!carSelect || !Array.isArray(teamMasterData)) return;
  var group = document.createElement("optgroup");
  group.label = "チームマシン（15チーム）";
  teamMasterData.forEach(function(team) {
    var key = "team_" + team.teamId;
    cars[key] = {
      name: team.name,
      body: team.bodyColor || "#59636e",
      wing: team.wingColor || "#aab2bd",
      maxSpd: cars.std.maxSpd,
      accel: cars.std.accel,
      steer: cars.std.steer,
      wear: cars.std.wear,
      turbo: cars.std.turbo,
      teamId: team.teamId,
      desc: "チームマシン：" + team.name + "（現段階では標準性能）"
    };
    var option = document.createElement("option");
    option.value = key;
    option.textContent = team.name + "（" + team.rank + "ランク / " + team.code + "）";
    group.appendChild(option);
  });
  carSelect.appendChild(group);
}

function renderCareerFlow() {
  var panel=document.getElementById("careerFlowFloat"), title=document.getElementById("careerFlowTitle"), sub=document.getElementById("careerFlowSub"), content=document.getElementById("careerFlowContent"), next=document.getElementById("careerNextBtn");
  if(!panel) return;
  content.innerHTML="";
  next.disabled = careerStep==="team" ? !careerSelectedTeam : careerStep==="difficulty" ? !careerSelectedDifficulty : !careerSelectedCourse;
  if(careerStep==="team") {
    title.textContent="TEAM RACE / チーム選択"; sub.textContent="所属するチームを選択してください";
    var tabs=document.createElement("div"); tabs.className="careerTabs";
    ["S","A","B","C","D"].forEach(function(rank){var b=document.createElement("button");b.textContent=rank+"ランク";b.className="subBtn"+(careerSelectedRank===rank?" selected":"");b.onclick=function(){careerSelectedRank=rank;renderCareerFlow();};tabs.appendChild(b);});content.appendChild(tabs);
    var list=document.createElement("div");list.className="careerTeamList";
    teamMasterData.filter(function(t){return t.rank===careerSelectedRank;}).forEach(function(t){var b=document.createElement("button");b.className="careerTeam"+(careerSelectedTeam&&careerSelectedTeam.teamId===t.teamId?" selected":"");var body=t.bodyColor||"#59636e", wing=t.wingColor||"#aab2bd";b.innerHTML='<span class="teamSwatches"><i style="background:'+body+'"></i><i style="background:'+wing+'"></i></span><span><b>'+t.name+'</b><small>'+t.code+' / オーナー：'+t.ownerName+'</small></span><strong>'+t.rank+'</strong>';b.onclick=function(){careerSelectedTeam=t;renderCareerFlow();};list.appendChild(b);});content.appendChild(list);
  } else if(careerStep==="difficulty") {
    title.textContent="TEAM RACE / 難易度";sub.textContent="レース難易度を選択してください";
    [{v:"easy",t:"EASY"},{v:"normal",t:"NORMAL"},{v:"hard",t:"HARD"}].forEach(function(x){var b=document.createElement("button");b.className="careerChoice"+(careerSelectedDifficulty===x.v?" selected":"");b.textContent=x.t;b.onclick=function(){careerSelectedDifficulty=x.v;renderCareerFlow();};content.appendChild(b);});
  } else {
    title.textContent="TEAM RACE / コース選択";sub.textContent="コースを選択してください。天候はコース設定から自動決定されます。";
    Object.keys(courses).forEach(function(k){var b=document.createElement("button");b.className="careerCourse"+(careerSelectedCourse===k?" selected":"");b.textContent=courses[k].name;b.onclick=function(){careerSelectedCourse=k;renderCareerFlow();};content.appendChild(b);});
  }
  document.getElementById("careerBackBtn").textContent=careerStep==="team"?"モード選択へ":"戻る";
  next.textContent=careerStep==="course"?"設定画面へ":"次へ";
  panel.classList.remove("hidden");
}
function careerFlowBack(){
  if(careerStep==="team"){document.getElementById("careerFlowFloat").classList.add("hidden");modeFloat.classList.remove("hidden");return;}
  careerStep=careerStep==="course"?"difficulty":"team";renderCareerFlow();
}
function careerFlowNext(){
  if(careerStep==="team"){careerStep="difficulty";renderCareerFlow();return;}
  if(careerStep==="difficulty"){careerStep="course";renderCareerFlow();return;}
  document.getElementById("careerFlowFloat").classList.add("hidden");
  document.getElementById("courseSelect").value=careerSelectedCourse;
  document.getElementById("diffSelect").value=careerSelectedDifficulty;
  document.getElementById("weatherRandSelect").value="off";
  syncDesc();initGrid();setSetupFloatVisible(true);
}

var c = null, ctx = null, W = 740, H = 900;
var BASE_ROAD = 172;
var ROAD = 172, LAP = 25500, LAPS = 3, TOTAL_CARS = 8, GOAL = LAP * LAPS;
var Z_SCALE = 1.68, KMH_SCALE = 15.0;
var ROAD_CENTER_X = 395;
var START_STRAIGHT_Z = 1500;
var PIT_ZONE_START = LAP - 4400, PIT_START = LAP - 3700, PIT_ENTRY_END = LAP - 2450, PIT_BOX_Z = LAP - 1800, PIT_EXIT = LAP - 400, PIT_LANE_OFFSET = 112;

var keys = {};
var touchKeys = {};
var steerHistory = [];
var bestRecords = {};
var smokes = [];
var waterSprays = [];
var rainDrops = [];
var gridSlots = [];
var gridCamZ = 180;
var gridIntroTimer = 0;
var resultReturnBtnRect = null;
var qualifyingBtn = null;
var qualifyingResultFloat = null;
var qualifyingResultList = null;
var qualifyingResultSummary = null;
var qualifyingLapSummary = null;
var qualifyingRaceBtn = null;
var qualifyingSetupBtn = null;

var pauseFloat = null;
var pauseStatusSummary = null;
var pauseResumeBtn = null;
var pauseRetireBtn = null;
var isPaused = false;
var pauseStartedAt = 0;

var setupFloat = null, modeFloat = null, gameMode = "test";
var openSetupBtn = null;
var floatBestLabel = null;
var floatBestVal = null;

var ck = "mix", vk = "std", dk = "hard", wk = "clear", wRand = true, phase = "waiting", sTimer = 0, sLights = 0, prevLights = 0, t0 = 0, elapsed = 0;
var weatherCycleTimer = 0, weatherChangesCount = 0;
var prevWeatherState = "clear";
var sawHeavyRainCycle = false;
var puddles = [];
var onPuddle = false;
var puddleWarnTimer = 0;
var bText = "", bSubText = "", bTimer = 0, invTimer = 0, slip = false, chicaneWarn = false, warnSoundTimer = 0, condAlarmTimer = 0;
var isNewBest = false;
var player = {}, rivals = [];
var frameCnt = 0, fpsVal = 60, fpsLast = performance.now();
// 描画フレームレートに依存しない固定シミュレーション刻み。
var FIXED_SIMULATION_STEP = 1 / 60;
var MAX_FRAME_DELTA = 0.25;
var simulationAccumulator = 0;
var lastLoopTimestamp = null;

var vSteerZone = null;
var vBrakeZone = null;
var vAccelTurboZone = null;
var activePointers = {};
var vPadExtraZones = [];

function handleCanvasTap(clientX, clientY) {
  if ((phase !== "finished" && phase !== "retired") || !resultReturnBtnRect) return false;
  if (phase === "finished" && typeof isNextActionButtonEnabled === "function" && !isNextActionButtonEnabled()) return false;
  var rect = c.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  var cx = (clientX - rect.left) * (W / rect.width);
  var cy = (clientY - rect.top) * (H / rect.height);
  var b = resultReturnBtnRect;
  if (cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) {
    if (typeof openRaceResultFlow === "function") {
      openRaceResultFlow(getCurrentRaceRankList());
    } else {
      returnToSetupScreen();
    }
    return true;
  }
  return false;
}

function bindVirtualZone(el, zoneName) {
  el.addEventListener("pointerdown", function(e) {
    e.preventDefault();
    unlockAudio();
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    activePointers[e.pointerId] = { zone: zoneName, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY };
    recomputeTouchKeys();
  });
  el.addEventListener("pointermove", function(e) {
    var p = activePointers[e.pointerId];
    if (!p) return;
    e.preventDefault();
    p.x = e.clientX;
    p.y = e.clientY;
    recomputeTouchKeys();
  });
  function endPointer(e) {
    if (activePointers[e.pointerId]) {
      delete activePointers[e.pointerId];
      recomputeTouchKeys();
    }
  }
  el.addEventListener("pointerup", endPointer);
  el.addEventListener("pointercancel", endPointer);
}

function isPressed(code) {
  return !!(keys[code] || touchKeys[code]);
}

function resolvePlayerTeamInfo(cs) {
  if (cs && cs.teamId && Array.isArray(teamMasterData)) {
    var tm = teamMasterData.find(function(t) { return t.teamId === cs.teamId; });
    if (tm) {
      var palIdx = 0;
      for (var pIdx = 0; pIdx < teamPalette.length; pIdx++) {
        if (teamPalette[pIdx].code === tm.code) { palIdx = pIdx; break; }
      }
      return {
        teamId: tm.teamId,
        code: tm.code,
        name: tm.name,
        paletteIndex: palIdx,
        body: tm.bodyColor || cs.body || "#dc0000",
        wing: tm.wingColor || cs.wing || "#ffd60a"
      };
    }
  }
  var fallbackIdx = (vk === "spd") ? 0 : (vk === "std") ? 1 : (vk === "grip") ? 3 : 6;
  var fallbackTeam = teamPalette[fallbackIdx] || teamPalette[0];
  return {
    teamId: null,
    code: fallbackTeam.code,
    name: (cs && cs.name) || fallbackTeam.code,
    paletteIndex: fallbackIdx,
    body: (cs && cs.body) || fallbackTeam.body,
    wing: (cs && cs.wing) || fallbackTeam.wing
  };
}

function initGrid() {
  syncDesc();
  steerHistory = [];
  smokes = [];
  waterSprays = [];
  rainDrops = [];
  isNewBest = false;
  isPaused = false;
  pauseStartedAt = 0;
  if (typeof closeRaceResultFlow === "function") closeRaceResultFlow();
  var postRaceModeFloat = document.getElementById("postRaceModeFloat");
  if (postRaceModeFloat) postRaceModeFloat.classList.add("hidden");
  if (typeof postRaceModeUiState !== "undefined") postRaceModeUiState.isOpen = false;
  if (typeof resetPostFinishStandingsState === "function") resetPostFinishStandingsState();
  if (pauseFloat) pauseFloat.classList.add("hidden");
  var cs = cars[vk] || cars.std, ds = diffs[dk] || diffs.normal;
  var maxLaneSafe = Math.max(24, ROAD - 42);
  var pTeam = resolvePlayerTeamInfo(cs);
  var playerTeamCode = pTeam.code;

  var maxCarsPerTeam = 2;
  var teamCounts = {};
  teamPalette.forEach(function(tp) { teamCounts[tp.code] = 0; });
  teamCounts[playerTeamCode] = 1;

  var rivalCount = Math.max(0, TOTAL_CARS - 1);
  var totalGrid = rivalCount + 1;
  var gridSpacingZ = 115;
  var gridStaggerZ = 52;
  var leftColX = Math.min(-56, -maxLaneSafe * 0.65);
  var rightColX = Math.max(56, maxLaneSafe * 0.65);
  if (ROAD < 130) {
    leftColX = -Math.min(42, maxLaneSafe * 0.55);
    rightColX = Math.min(42, maxLaneSafe * 0.55);
  }
  function getGridPosByRank(rankIdx) {
    var row = Math.floor(rankIdx / 2);
    var isRight = (rankIdx % 2 === 1);
    var reverseRow = (Math.ceil(totalGrid / 2) - 1) - row;
    var zPos = 200 + reverseRow * gridSpacingZ + (isRight ? 0 : gridStaggerZ);
    var lanePos = isRight ? rightColX : leftColX;
    return { z: zPos, lane: lanePos };
  }

  gridSlots = [];
  for (var g = 0; g < totalGrid; g++) {
    gridSlots.push(getGridPosByRank(g));
  }

  var playerGridRank = getQualifyingGridRank("PLAYER"); // 予選なしの場合は従来どおり最後尾を既定位置にします。
  if (playerGridRank < 0 || playerGridRank >= totalGrid) playerGridRank = totalGrid - 1;
  var pSlot = gridSlots[playerGridRank];
  player = {
    driverId: "PLAYER", name: (window.kidsModeActive ? (window.kidsSelectedCharacter === "sister" ? "ゆの" : "しん") : "YOU"), teamName: pTeam.name, teamCode: playerTeamCode, isPlayer: true,
    z: pSlot.z, x: roadX(pSlot.z) + pSlot.lane, y: H - 165,
    speed: 0, maxSpeed: cs.maxSpd, steer: 0, body: pTeam.body, wing: pTeam.wing,
    bodyHp: 100, tire: 100, turbo: 100,
    pitMode: "none", pitStopTimer: 0, pitTotalTime: 0, pitDoneThisLap: false,
    pitTireRate: 0, pitTurboRate: 0, pitHpRate: 0, pitExitInvTimer: 0,
    lapTimes: { 1: 0 }, retired: false, retireTimer: 0, smokeTick: 0, finished: false, finishTime: 0, finishScreenY: H - 165
  };

  var entrantBundle = (typeof buildThirtyCarEntrantList === "function")
    ? buildThirtyCarEntrantList(pTeam.teamId)
    : { entrants: [] };
  var npcPoolFrom30 = (entrantBundle.entrants || []).filter(function(e) { return !e.isPlayer; });

  rivals = [];
  var teamOrder = [];
  for (var t = 0; t < teamPalette.length; t++) {
    teamOrder.push(t);
  }

  var assignedTeamIndices = [];
  for (var slot = 0; slot < rivalCount; slot++) {
    var picked = -1;
    for (var oi = 0; oi < teamOrder.length; oi++) {
      var cIdx = teamOrder[oi];
      var cCode = teamPalette[cIdx].code;
      if ((teamCounts[cCode] || 0) === 0) { picked = cIdx; break; }
    }
    if (picked < 0) {
      for (var oi2 = 0; oi2 < teamOrder.length; oi2++) {
        var cIdx2 = teamOrder[oi2];
        var cCode2 = teamPalette[cIdx2].code;
        if ((teamCounts[cCode2] || 0) < maxCarsPerTeam) { picked = cIdx2; break; }
      }
    }
    if (picked < 0) {
      for (var oi3 = 0; oi3 < teamOrder.length; oi3++) {
        var cIdx3 = teamOrder[oi3];
        if ((teamCounts[teamPalette[cIdx3].code] || 0) < maxCarsPerTeam) { picked = cIdx3; break; }
      }
    }
    if (picked < 0) break;
    var chosenCode = teamPalette[picked].code;
    teamCounts[chosenCode] = (teamCounts[chosenCode] || 0) + 1;
    assignedTeamIndices.push(picked);
  }

  var usedNameNum = {};
  teamPalette.forEach(function(tp) { usedNameNum[tp.code] = 0; });
  usedNameNum[playerTeamCode] = 1;
  for (var i = 0; i < assignedTeamIndices.length; i++) {
    var s = rivalSpecs[i % rivalSpecs.length];
    var cIdx = assignedTeamIndices[i];
    var col = teamPalette[cIdx];
    usedNameNum[col.code] = (usedNameNum[col.code] || 0) + 1;
    var matchedMasterTeam = (Array.isArray(teamMasterData))
      ? teamMasterData.find(function(tm) { return tm.code === col.code; })
      : null;
    var matchedNpc = npcPoolFrom30.find(function(ent) {
      return ent.teamCode === col.code && !rivals.some(function(ex) { return ex.driverId === ent.driverId; });
    });
    var driverId = matchedNpc ? matchedNpc.driverId : ("NPC_" + String(i + 1).padStart(2, "0"));
    var displayCharName = (matchedNpc && matchedNpc.driverName) ? matchedNpc.driverName : (col.code + "-" + usedNameNum[col.code]);
    var displayTeamName = matchedMasterTeam ? matchedMasterTeam.name : col.code;
    var driverProfile = driverMaster[driverId] || { qualifyingAbility: 1.0, consistency: 0.90 };
    var rivalGridRank = (window.kidsModeActive === true) ? i : getQualifyingGridRank(driverId);
    if (rivalGridRank < 0 || rivalGridRank >= totalGrid) rivalGridRank = i;
    var rSlot = gridSlots[rivalGridRank];
    var safeTLane = Math.max(-maxLaneSafe, Math.min(maxLaneSafe, s.lane));
    var rBody = (matchedMasterTeam && matchedMasterTeam.bodyColor) ? matchedMasterTeam.bodyColor : col.body;
    var rWing = (matchedMasterTeam && matchedMasterTeam.wingColor) ? matchedMasterTeam.wingColor : col.wing;
    var kidsSpecialRival = (window.kidsModeActive === true &&
      dk === "hard" &&
      Array.isArray(window.kidsHardRivalProfiles) &&
      i < window.kidsHardRivalProfiles.length)
      ? window.kidsHardRivalProfiles[i]
      : null;
    var kidsNpcColor = null;
    if (kidsSpecialRival) {
      rBody = kidsSpecialRival.body;
      rWing = kidsSpecialRival.wing;
    } else if (window.kidsModeActive === true && Array.isArray(window.kidsNpcColorPalette)) {
      var kidsNpcColorIndex = (dk === "hard") ? (i - 3) : i;
      kidsNpcColor = window.kidsNpcColorPalette[
        ((kidsNpcColorIndex % window.kidsNpcColorPalette.length) + window.kidsNpcColorPalette.length) %
        window.kidsNpcColorPalette.length
      ];
      rBody = kidsNpcColor.body;
      rWing = kidsNpcColor.wing;
    }
    // ハードモードの特別な3台以外は、実在レーサー名ではなくマシン色を選手名にします。
    var kidsRivalDisplayName = kidsSpecialRival
      ? kidsSpecialRival.name
      : ((window.kidsModeActive === true && kidsNpcColor && kidsNpcColor.name)
        ? kidsNpcColor.name
        : displayCharName);
    rivals.push({
      driverId: driverId,
      name: kidsRivalDisplayName,
      shortCodeName: kidsRivalDisplayName,
      teamName: displayTeamName,
      teamCode: col.code,
      isPlayer: false,
      z: rSlot.z, lane: rSlot.lane, tLane: safeTLane,
      speed: 0, maxSpeed: s.spd * (kidsSpecialRival ? (kidsSpecialRival.speedMultiplier || 1) : 1) * ds.rMul, body: rBody, wing: rWing,
      qualifyingAbility: driverProfile.qualifyingAbility, consistency: driverProfile.consistency,
      bodyHp: 100, tire: 100, turbo: 100, wear: s.wear, turboBoost: s.turbo,
      turboActive: false, pitMode: "none", pitStopTimer: 0, pitDoneThisLap: false,
      pitTireRate: 0, pitTurboRate: 0, pitHpRate: 0, pitExitInvTimer: 0,
      lapTimes: { 1: 0 }, invTimer: 0, retired: false, retireTimer: 0, smokeTick: 0, finished: false, finishTime: 0
    });
  }
  gridCamZ = gridSlots[0].z;
  gridIntroTimer = 0;
  elapsed = 0; sTimer = 0; sLights = 0; prevLights = 0; bText = ""; bSubText = ""; bTimer = 0; invTimer = 0; slip = false; onPuddle = false; puddleWarnTimer = 0; chicaneWarn = false; warnSoundTimer = 0; condAlarmTimer = 0; var initialWeatherRange = (typeof getWeatherCycleRange === "function") ? getWeatherCycleRange() : [35, 50]; weatherCycleTimer = initialWeatherRange[0] + Math.random() * (initialWeatherRange[1] - initialWeatherRange[0]); weatherChangesCount = 0; prevWeatherState = wk; sawHeavyRainCycle = (wk === "heavy_rain"); puddles = [];
}

function loop(now) {
  frameCnt++;
  if (now - fpsLast >= 500) { fpsVal = Math.round(frameCnt * 1000 / (now - fpsLast)); frameCnt = 0; fpsLast = now; }

  if (lastLoopTimestamp === null) lastLoopTimestamp = now;
  var frameDelta = Math.max(0, Math.min(MAX_FRAME_DELTA, (now - lastLoopTimestamp) / 1000));
  lastLoopTimestamp = now;

  if (!isPaused) {
    simulationAccumulator += frameDelta;
    // 物理更新は常に1/60秒単位。低FPS時は不足分を複数回実行する。
    while (simulationAccumulator + 0.0000001 >= FIXED_SIMULATION_STEP) {
      update(FIXED_SIMULATION_STEP);
      simulationAccumulator -= FIXED_SIMULATION_STEP;
    }
  } else {
    // ポーズ中の経過時間を復帰後にまとめて消化しない。
    simulationAccumulator = 0;
  }

  draw(now);
  requestAnimationFrame(loop);
}
