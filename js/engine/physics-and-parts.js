/*
 * FormulaStyle キッズ版 専用物理処理対応
 * Version: 0.07
 * キッズ版ではタイヤ消耗・タイヤ性能低下・ピット作業を無効化し、
 * HPとターボの自動回復、および一定量の衝突ダメージを適用します。
 */
var heavyRainAccumSec = 0;

// 11番ハンドルレスポンス ON 時の1〜5段階立ち上がり速度テーブル（後から数値だけ変更可能）
var RESPONSE_RISE_RATES = {
  1: 0.14,
  2: 0.24,
  3: 0.40,
  4: 0.65,
  5: 1.00
};
var currentResponseSteerRate = 0;

function getActiveResponseSetting() {
  if (typeof MachineSettingsState === "undefined" || !MachineSettingsState || typeof MachineSettingsState.getCurrent !== "function") {
    return { enabled: false, level: 3 };
  }
  var cur = MachineSettingsState.getCurrent();
  var enabled = (cur && cur.responseEnabled === "on");
  var lvl = parseInt(cur && cur.response, 10);
  if (isNaN(lvl) || lvl < 1 || lvl > 5) lvl = 3;
  return { enabled: enabled, level: lvl };
}

function applyWeatherShade(baseColor) {
  var shade = 1;
  if (wk === "cloudy") shade = 0.84;
  else if (wk === "rain") shade = 0.70;
  else if (wk === "heavy_rain") shade = 0.58;

  var match = /^#([0-9a-f]{6})$/i.exec(baseColor || "");
  if (!match || shade === 1) return baseColor;
  var hex = match[1];
  var r = Math.round(parseInt(hex.slice(0, 2), 16) * shade);
  var g = Math.round(parseInt(hex.slice(2, 4), 16) * shade);
  var b = Math.round(parseInt(hex.slice(4, 6), 16) * shade);
  return "#" + [r, g, b].map(function(v) {
    return v.toString(16).padStart(2, "0");
  }).join("");
}

function getActiveRoadColor(crs) {
  return applyWeatherShade(crs.road || "#343942");
}

function getActiveGrassColor(crs) {
  return applyWeatherShade(crs.grass || "#26632b");
}

function calcPuddleCountFromHeavyRain(rainSec) {
  if (rainSec < 60) return 0;
  var rawCount = Math.floor(rainSec / 60.0);
  return Math.max(0, Math.min(10, rawCount));
}

function halvePuddlesRandomlyCeil() {
  if (!puddles || puddles.length === 0) return;
  var keepCount = Math.ceil(puddles.length / 2.0);
  if (keepCount >= puddles.length) return;
  var pool = puddles.slice();
  for (var i = pool.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  puddles = pool.slice(0, keepCount);
}

function spawnPuddlesForTrack(countOverride) {
  puddles = [];
  var count = (typeof countOverride === "number") ? countOverride : calcPuddleCountFromHeavyRain(heavyRainAccumSec);
  if (count <= 0) return;
  var maxSpreadX = Math.max(12, ROAD - 56);
  var spanZ = isFinite(GOAL) ? (GOAL - START_STRAIGHT_Z - 3200) : (LAP * 20);
  for (var i = 0; i < count; i++) {
    var pz = START_STRAIGHT_Z + 1600 + ((i + 0.5) / count) * spanZ;
    var lm = ((pz % LAP) + LAP) % LAP;
    if (lm >= PIT_ZONE_START - 800) pz += 1400;
    var side = ((i % 2 === 0) ? -1 : 1) * (15 + Math.random() * maxSpreadX);
    var halfLen = 130 + Math.random() * 95;
    var halfW = Math.min(38, Math.max(18, ROAD * 0.16 + Math.random() * 10));
    puddles.push({ z: pz, offsetX: side, halfLen: halfLen, halfW: halfW });
  }
}

function clearPuddles() {
  puddles = [];
  sawHeavyRainCycle = false;
  onPuddle = false;
}

function handleWeatherTransition(nextW) {
  var prevW = wk;
  wk = nextW;
  weatherSelect.value = nextW;

  if (nextW === "heavy_rain") {
    clearPuddles();
    heavyRainAccumSec = 0;
    sawHeavyRainCycle = true;
  } else if (nextW === "clear") {
    clearPuddles();
    heavyRainAccumSec = 0;
  } else if (sawHeavyRainCycle && prevW === "heavy_rain" && nextW === "rain") {
    var spawnCnt = calcPuddleCountFromHeavyRain(heavyRainAccumSec);
    if (spawnCnt > 0) spawnPuddlesForTrack(spawnCnt);
  } else if (nextW === "cloudy") {
    if (puddles.length > 0) {
      halvePuddlesRandomlyCeil();
    }
  }

  prevWeatherState = nextW;
  bText = "WEATHER: " + weatherDefs[nextW].label + "!";
  if (nextW === "rain" && puddles.length > 0) {
    bSubText = "大雨の水たまり発生（" + puddles.length + "個）！大雨相当の速度に注意";
  } else if (nextW === "cloudy" && puddles.length > 0) {
    bSubText = "水たまりが減少（残り" + puddles.length + "個）！大雨相当の速度に注意";
  } else if (nextW === "clear") {
    bSubText = "晴れ間が戻り水たまりが乾燥";
  } else {
    bSubText = (nextW === "heavy_rain") ? "視界悪化・ハンドル超重！" : ((nextW === "rain") ? "路面ウェット・ハンドル低下" : "天候変化");
  }
  bTimer = 2.0;
  playTone(nextW === "heavy_rain" || nextW === "rain" ? 360 : 660, 0.18, "triangle", 0.08, nextW === "heavy_rain" || nextW === "rain" ? 260 : 880);
  syncDesc();
}

function chooseWeatherTarget(profile) {
  var weights = profile && profile.weights ? profile.weights : [55,28,13,4];
  var total = weights.reduce(function(sum, value) { return sum + Math.max(0, value); }, 0);
  if (total <= 0) return "clear";
  var roll = Math.random() * total;
  for (var i = 0; i < weights.length; i++) {
    roll -= Math.max(0, weights[i]);
    if (roll < 0) return weatherOrder[i];
  }
  return "clear";
}

function getWeatherCycleRange() {
  var profile = courseWeatherProfiles[ck] || { volatility:"medium" };
  if (profile.volatility === "low") return [55, 75];
  if (profile.volatility === "high") return [20, 30];
  if (profile.volatility === "very_high") return [12, 20];
  return [35, 50];
}

function triggerRandomWeatherChange() {
  var profile = courseWeatherProfiles[ck] || { weights:[55,28,13,4] };
  if (profile.fixed) return;
  var target = chooseWeatherTarget(profile);
  var idx = weatherOrder.indexOf(wk);
  var targetIdx = weatherOrder.indexOf(target);
  if (idx < 0) idx = 0;
  if (targetIdx === idx) return false;
  var nextW = weatherOrder[idx + (targetIdx > idx ? 1 : -1)];
  handleWeatherTransition(nextW);
  return true;
}

function isCarOnPuddle(z, x) {
  if (puddles.length === 0) return false;
  for (var i = 0; i < puddles.length; i++) {
    var pd = puddles[i];
    if (Math.abs(z - pd.z) <= pd.halfLen) {
      var px = roadX(pd.z) + pd.offsetX;
      if (Math.abs(x - px) <= pd.halfW) return true;
    }
  }
  return false;
}

function shapeCurve(rawOffset, z) {
  if (z <= START_STRAIGHT_Z) return 0;
  var lm = ((z % LAP) + LAP) % LAP;
  if (lm >= PIT_ZONE_START) return 0;
  var blendStart = Math.min(1, (z - START_STRAIGHT_Z) / 1600);
  var smoothStart = blendStart * blendStart * (3 - 2 * blendStart);
  var blendPit = 1;
  if (lm > PIT_ZONE_START - 1400) {
    var t = (PIT_ZONE_START - lm) / 1400;
    blendPit = t * t * (3 - 2 * t);
  }
  return rawOffset * smoothStart * blendPit;
}

function singleSharpChicane(p, centerP, dir) {
  var d = (p - centerP) / 0.14;
  var env = Math.exp(-d * d);
  var bend = Math.tanh(d * 2.4) * 170 * dir;
  var snap = Math.exp(-Math.pow(d * 2.8, 2)) * 110 * (-dir);
  return env * (bend + snap);
}

function chicaneWave(p) {
  var base = Math.sin(p) * 50;
  var ch1 = singleSharpChicane(p, 1.95, 1);
  var ch2 = singleSharpChicane(p, 4.15, -1);
  return base + ch1 + ch2;
}

function roadX(z) {
  var p = ((z % LAP) + LAP) % LAP / LAP * Math.PI * 2;
  return ROAD_CENTER_X + shapeCurve(courses[ck].fn(p), z);
}

function getPitGeometry(z, lm) {
  if (lm < PIT_START || lm > PIT_EXIT) return null;
  var rx = roadX(z);
  var pitOffset = (ck === "wide") ? Math.min(PIT_LANE_OFFSET, Math.max(48, (W - 24) - (rx + ROAD) - 52)) : PIT_LANE_OFFSET;
  var baseCx = rx + ROAD + pitOffset;
  var halfW = 46;
  if (lm < PIT_START + 950) {
    var tIn = (lm - PIT_START) / 950;
    var sIn = tIn * tIn * (3 - 2 * tIn);
    var cx = rx + ROAD * 0.85 + (baseCx - (rx + ROAD * 0.85)) * sIn;
    var entryHalfW = 46 + (1 - sIn) * 42;
    return { cx: cx, halfW: entryHalfW };
  }
  if (lm > PIT_EXIT - 700) {
    var tOut = (PIT_EXIT - lm) / 700;
    var sOut = tOut * tOut * (3 - 2 * tOut);
    var cxOut = rx + ROAD * 0.85 + (baseCx - (rx + ROAD * 0.85)) * sOut;
    return { cx: cxOut, halfW: 46 + (1 - sOut) * 26 };
  }
  return { cx: baseCx, halfW: halfW };
}

function getTrackRelZ(targetZ, refZ) {
  var raw = targetZ - refZ;
  if (phase !== "racing" && phase !== "finished" && phase !== "retired") return raw;
  if (Math.abs(raw) <= LAP * 0.5) return raw;
  var wrapped = ((raw % LAP) + LAP) % LAP;
  if (wrapped > LAP * 0.5) wrapped -= LAP;
  return wrapped;
}

function curveAt(z) {
  var d1 = Math.abs(roadX(z + 220) - roadX(z));
  var d2 = Math.abs(roadX(z + 480) - roadX(z + 220));
  return Math.max(d1 * 1.45, d2 * 1.15);
}

function getElevationGrade(z) {
  var profile = courseElevationProfiles && courseElevationProfiles[ck];
  if (typeof profile !== "function") return 0;
  var sampleDistance = 300;
  var pAhead = (((z + sampleDistance) % LAP) + LAP) % LAP / LAP * Math.PI * 2;
  var pBehind = (((z - sampleDistance) % LAP) + LAP) % LAP / LAP * Math.PI * 2;
  var heightAhead = profile(pAhead);
  var heightBehind = profile(pBehind);
  var rawGrade = (heightAhead - heightBehind) / (sampleDistance * 2);
  return Math.max(-0.18, Math.min(0.18, rawGrade * 8));
}

function getSlopeEffects(z, maxSpeed, acceleration) {
  var grade = getElevationGrade(z);
  return {
    grade: grade,
    accelMul: Math.max(0.70, Math.min(1.30, 1 - grade * 1.5)),
    topMul: Math.max(0.92, Math.min(1.08, 1 - grade * 0.45)),
    gravityAccel: -grade * (0.45 + acceleration * 0.8 + maxSpeed * 0.015) * 0.25
  };
}

function checkChicaneWarning(z) {
  if (ck !== "chicane" || z <= START_STRAIGHT_Z) return false;
  var lapBase = Math.floor(z / LAP) * LAP;
  for (var i = 0; i < chicaneCenters.length; i++) {
    var cz = lapBase + (chicaneCenters[i] / (Math.PI * 2)) * LAP;
    if (cz < z) cz += LAP;
    var dist = cz - z;
    if (dist > 450 && dist < 2400) return true;
  }
  return false;
}

function calcPitDuration(tireVal, turboVal, hpVal) {
  var tireTime = 0.75;
  var turboTime = ((100 - turboVal) / 100) * 0.45;
  var hpTime = ((100 - hpVal) / 100) * 1.25;
  return Math.max(tireTime, turboTime, hpTime);
}

function getSteerDelayFrames(tireVal) {
  if (tireVal <= 0) return 32;
  if (tireVal <= 10) return 24;
  if (tireVal <= 30) return 15;
  if (tireVal <= 50) return 7;
  return 0;
}

function getTireSteerDullness(tireVal) {
  if (tireVal <= 0) return 0.42;
  if (tireVal <= 10) return 0.56;
  if (tireVal <= 30) return 0.72;
  if (tireVal <= 50) return 0.86;
  return 1.0;
}

function computeInterpolatedCrossingTime(prevZ, nextZ, targetZ, curTime, dt) {
  var span = nextZ - prevZ;
  var ratio = (span > 0.0001) ? Math.max(0, Math.min(1, (targetZ - prevZ) / span)) : 1;
  var exact = Math.max(0, curTime - (1 - ratio) * dt);
  return Math.round(exact * 1000) / 1000;
}

function spawnRetireSmoke(z, x, isDark) {
  if (smokes.length > 140) smokes.shift();
  smokes.push({
    z: z - 18,
    x: x + (Math.random() * 14 - 7),
    vx: (Math.random() * 24 - 12),
    vz: -18 - Math.random() * 26,
    r: 5 + Math.random() * 4,
    grow: 16 + Math.random() * 12,
    life: 0,
    maxLife: 0.75 + Math.random() * 0.45,
    dark: !!isDark
  });
}

function spawnWaterSpray(z, x, spd, intensity) {
  if (spd < 4.5 || intensity <= 0) return;
  var spdRatio = Math.min(1.4, spd / 20.0);
  var count = (intensity === 2) ? (spdRatio > 0.85 ? 3 : 2) : 2;
  for (var k = 0; k < count; k++) {
    if (waterSprays.length > 260) waterSprays.shift();
    var side = (k % 2 === 0) ? -1 : 1;
    var spread = (intensity === 2 ? 24 : 16) * spdRatio;
    waterSprays.push({
      z: z - 24 - Math.random() * 8,
      x: x + side * (7 + Math.random() * 5),
      vx: side * (spread * (0.5 + Math.random() * 0.8)),
      vz: -28 - spd * 2.2 - Math.random() * 22,
      r: ((intensity === 2 ? 4.2 : 3.0) + spdRatio * 2.8) * (intensity === 2 ? 2.0 : 1.0),
      grow: ((intensity === 2 ? 16 : 11) * spdRatio) * (intensity === 2 ? 1.6 : 1.0),
      life: 0,
      maxLife: (intensity === 2 ? 0.36 : 0.28) + Math.random() * 0.12,
      heavy: (intensity === 2)
    });
  }
}

function updateWaterSprays(dt) {
  for (var i = waterSprays.length - 1; i >= 0; i--) {
    var sp = waterSprays[i];
    sp.life += dt;
    if (sp.life >= sp.maxLife) {
      waterSprays.splice(i, 1);
      continue;
    }
    sp.x += sp.vx * dt;
    sp.z += sp.vz * dt;
    sp.r += sp.grow * dt;
  }
}

function updateRainDrops(dt) {
  var isIndoor = !!(courses[ck] && courses[ck].indoor);
  var targetCount = 0;
  if (!isIndoor) {
    if (wk === "rain") targetCount = 38;
    else if (wk === "heavy_rain") targetCount = 95;
  }
  if (targetCount === 0) {
    if (rainDrops.length > 0) rainDrops = [];
    return;
  }
  var isHeavy = (wk === "heavy_rain");
  while (rainDrops.length < targetCount) {
    rainDrops.push({
      x: Math.random() * (W + 140),
      y: Math.random() * H,
      len: isHeavy ? (16 + Math.random() * 14) : (10 + Math.random() * 9),
      speed: isHeavy ? (920 + Math.random() * 340) : (640 + Math.random() * 240)
    });
  }
  if (rainDrops.length > targetCount) {
    rainDrops.length = targetCount;
  }
  for (var i = 0; i < rainDrops.length; i++) {
    var rd = rainDrops[i];
    var travel = rd.speed * dt;
    rd.x -= travel * 0.22;
    rd.y += travel;
    if (rd.y > H + 24) {
      rd.y = -20 - Math.random() * 40;
      rd.x = Math.random() * (W + 140);
      rd.len = isHeavy ? (16 + Math.random() * 14) : (10 + Math.random() * 9);
      rd.speed = isHeavy ? (920 + Math.random() * 340) : (640 + Math.random() * 240);
    }
    if (rd.x < -40) {
      rd.x += W + 140;
    }
  }
}

function updateSmokes(dt) {
  for (var i = smokes.length - 1; i >= 0; i--) {
    var sm = smokes[i];
    sm.life += dt;
    if (sm.life >= sm.maxLife) {
      smokes.splice(i, 1);
      continue;
    }
    sm.x += sm.vx * dt;
    sm.z += sm.vz * dt;
    sm.r += sm.grow * dt;
  }
}

var postFinishStandingsLocked = false;
var postRaceProcessingActive = false;
var postRaceModeSelectionPending = false;
var postRaceModeSelectionShown = false;
var postRaceSimulationClock = 0;
var postRaceCutoffTime = null;
var postRaceNoWinnerSafetyTime = null;
var postRaceSelectedMode = "standard";
var postRaceStepsPerFrame = 30;
var postRaceDrawEnabled = true;
var postRaceStartWallTime = 0;
var postRaceElapsedWallTime = 0;
var playerRetireSmokeElapsed = 0;
var playerRetireSmokeTick = 0;
var POST_RACE_MODE_SETTINGS = {
  standard:  { label: "標準", stepsPerFrame: 30, stepDt: 1 / 60, description: "標準の処理単位。時間刻みは常に1/60秒です。" },
  fast:      { label: "高速", stepsPerFrame: 60, stepDt: 1 / 60, description: "1フレーム内の処理ステップ数を2倍にします。計算精度は標準と同じです。" },
  superfast: { label: "超高速", stepsPerFrame: 120, stepDt: 1 / 60, description: "1フレーム内の処理ステップ数を4倍にします。計算精度は標準と同じです。" }
};
var POST_RACE_STEP_DT = 1 / 60;

function resetPostFinishStandingsState() {
  postFinishStandingsLocked = false;
  postRaceProcessingActive = false;
  postRaceModeSelectionPending = false;
  postRaceModeSelectionShown = false;
  postRaceSimulationClock = 0;
  postRaceCutoffTime = null;
  postRaceNoWinnerSafetyTime = null;
  postRaceSelectedMode = "standard";
  postRaceStepsPerFrame = POST_RACE_MODE_SETTINGS.standard.stepsPerFrame;
  POST_RACE_STEP_DT = 1 / 60;
  postRaceDrawEnabled = true;
  postRaceStartWallTime = 0;
  postRaceElapsedWallTime = 0;
  playerRetireSmokeElapsed = 0;
  playerRetireSmokeTick = 0;
}

function beginPostRaceStandingsProcessing() {
  // キッズ版はプレイヤーの完走・リタイア時点で結果を確定し、NPCの後処理を行わない。
  if (window.kidsModeActive === true) {
    postFinishStandingsLocked = true;
    postRaceProcessingActive = false;
    postRaceModeSelectionPending = false;
    postRaceModeSelectionShown = false;
    return;
  }
  if (!isFinite(GOAL) || areAllRaceEntrantsSettled()) {
    postFinishStandingsLocked = true;
    postRaceProcessingActive = false;
    postRaceModeSelectionPending = false;
    return;
  }
  postRaceSimulationClock = elapsed;
  postRaceProcessingActive = false;
  postRaceModeSelectionPending = true;
  postRaceModeSelectionShown = false;
  postRaceCutoffTime = null;
  postRaceNoWinnerSafetyTime = calculateNoWinnerSafetyTime();
}

function calculateNoWinnerSafetyTime() {
  // 1位が一台も出ない異常ケース用。固定秒数ではなく、最速車の性能と残距離から算出する。
  var fastestMaxSpeed = 0;
  for (var i = 0; i < rivals.length; i++) fastestMaxSpeed = Math.max(fastestMaxSpeed, Number(rivals[i].maxSpeed) || 0);
  if (player && player.finished) fastestMaxSpeed = Math.max(fastestMaxSpeed, Number(player.maxSpeed) || 0);
  fastestMaxSpeed = Math.max(1, fastestMaxSpeed);
  var remaining = Math.max(0, GOAL);
  var estimatedFullRaceSec = remaining / Math.max(1, fastestMaxSpeed * Z_SCALE * 60);
  return Math.max(elapsed + 60, elapsed + estimatedFullRaceSec * 3);
}

function startPostRaceStandingsProcessing(mode) {
  if (!postRaceModeSelectionPending || postRaceProcessingActive || postFinishStandingsLocked) return;
  var chosen = POST_RACE_MODE_SETTINGS[mode] ? mode : "standard";
  postRaceSelectedMode = chosen;
  postRaceStepsPerFrame = POST_RACE_MODE_SETTINGS[chosen].stepsPerFrame;
  // 高速モードでも物理時間刻みは固定し、距離・速度・ラップ時刻の整合性を保つ。
  POST_RACE_STEP_DT = 1 / 60;
  postRaceModeSelectionPending = false;
  postRaceProcessingActive = true;
  postRaceSimulationClock = elapsed;
  postRaceStartWallTime = performance.now();
  postRaceElapsedWallTime = 0;
  updatePostRaceCutoffTime();
}

function updatePostRaceCutoffTime() {
  if (postRaceCutoffTime !== null) return;
  var firstFinishTime = null;
  if (player && player.finished && isFinite(player.finishTime) && player.finishTime > 0) firstFinishTime = player.finishTime;
  for (var i = 0; i < rivals.length; i++) {
    var r = rivals[i];
    if (r.finished && isFinite(r.finishTime) && r.finishTime > 0 && (firstFinishTime === null || r.finishTime < firstFinishTime)) {
      firstFinishTime = r.finishTime;
    }
  }
  if (firstFinishTime !== null) postRaceCutoffTime = firstFinishTime * 2;
}

function getPostRaceStandingsProgress() {
  if (postFinishStandingsLocked) return 1;
  var total = rivals.length + 1;
  var settled = (player.finished || player.retired) ? 1 : 0;
  for (var i = 0; i < rivals.length; i++) {
    if (rivals[i].finished || rivals[i].retired) settled++;
  }
  return total > 0 ? Math.max(0, Math.min(1, settled / total)) : 1;
}

function updatePostRaceStandingsInChunks(dt) {
  if (!postRaceProcessingActive || postFinishStandingsLocked) return;
  var stepCount = postRaceStepsPerFrame;
  for (var i = 0; i < stepCount && postRaceProcessingActive; i++) {
    postRaceSimulationClock += POST_RACE_STEP_DT;
    elapsed = postRaceSimulationClock;
    updatePostRaceCutoffTime();
    stepRemainingRaceStandings(POST_RACE_STEP_DT, true);
    if (postFinishStandingsLocked) postRaceProcessingActive = false;
  }
  if (postRaceStartWallTime > 0) postRaceElapsedWallTime = (performance.now() - postRaceStartWallTime) / 1000;
}

function areAllRaceEntrantsSettled() {
  if (!player.finished && !player.retired) return false;
  for (var i = 0; i < rivals.length; i++) {
    var r = rivals[i];
    if (!r.finished && !r.retired) return false;
  }
  return true;
}

function stepRemainingRaceStandings(dt, allowCutoff) {
  if (!isFinite(GOAL)) {
    postFinishStandingsLocked = true;
    return;
  }
  var ds = diffs[dk] || diffs.normal;
  var isInfLaps = false;

  if (allowCutoff) updatePostRaceCutoffTime();

  for (var i = 0; i < rivals.length; i++) {
    var r = rivals[i];
    if (r.retired || r.finished) continue;

    var cutoffReached = allowCutoff && (
      (postRaceCutoffTime !== null && postRaceSimulationClock >= postRaceCutoffTime) ||
      (postRaceCutoffTime === null && postRaceNoWinnerSafetyTime !== null && postRaceSimulationClock >= postRaceNoWinnerSafetyTime)
    );
    if (cutoffReached) {
      r.retired = true;
      r.retireTimer = 0;
      r.speed = 0;
      r.turboActive = false;
      r.pitMode = "none";
      continue;
    }

    var rLm = ((r.z % LAP) + LAP) % LAP;
    if (rLm < PIT_START) { r.pitDoneThisLap = false; }
    var rPitGeo = getPitGeometry(r.z, rLm);

    if (window.kidsModeActive !== true && r.pitMode === "none" && !r.pitDoneThisLap && (!isInfLaps && Math.floor(r.z / LAP) < LAPS - 1) && (r.tire < 40 || r.bodyHp < 45) && rLm >= PIT_START && rLm <= PIT_ENTRY_END) {
      r.pitMode = "entering";
    }

    if (r.pitMode === "entering") {
      var rTarget = (rPitGeo !== null) ? (rPitGeo.cx - roadX(r.z)) : (ROAD + PIT_LANE_OFFSET);
      r.lane += (rTarget - r.lane) * 0.12;
      var rDistBox = (Math.floor(r.z / LAP) * LAP + PIT_BOX_Z) - r.z;
      var rDesire = Math.max(2.0, Math.min(9.5, rDistBox / 120));
      r.speed += (rDesire - r.speed) * 0.14;
      r.z += r.speed * Z_SCALE;
      if (Math.abs(rDistBox) < 42) {
        r.pitMode = "stopped";
        var rDur = calcPitDuration(r.tire, r.turbo, r.bodyHp);
        r.pitStopTimer = rDur;
        r.pitTireRate = (100 - r.tire) / 0.75;
        r.pitTurboRate = (100 - r.turbo) / Math.max(0.05, ((100 - r.turbo) / 100) * 0.45);
        r.pitHpRate = (100 - r.bodyHp) / Math.max(0.05, ((100 - r.bodyHp) / 100) * 1.25);
        r.speed = 0;
      }
    } else if (r.pitMode === "stopped") {
      r.lane += ((ROAD + PIT_LANE_OFFSET) - r.lane) * 0.2;
      r.speed = 0;
      r.pitStopTimer -= dt;
      r.tire = Math.min(100, r.tire + r.pitTireRate * dt);
      r.turbo = Math.min(100, r.turbo + r.pitTurboRate * dt);
      r.bodyHp = Math.min(100, r.bodyHp + r.pitHpRate * dt);
      if (r.pitStopTimer <= 0) {
        r.tire = 100; r.turbo = 100; r.bodyHp = 100;
        r.pitMode = "exiting"; r.pitDoneThisLap = true; r.pitExitInvTimer = 1.0; r.speed = 4.2;
      }
    } else if (r.pitMode === "exiting") {
      var exitLane = (rPitGeo !== null) ? (rPitGeo.cx - roadX(r.z)) : (ROAD * 0.45);
      r.lane += (exitLane - r.lane) * 0.20;
      r.speed = Math.min(r.maxSpeed * 0.76, r.speed + 0.24);
      var rPrevZExit = r.z;
      var rPrevLapExit = Math.floor(rPrevZExit / LAP) + 1;
      r.z += r.speed * Z_SCALE;
      var rNextLapExit = Math.floor(r.z / LAP) + 1;
      if (rNextLapExit > rPrevLapExit) {
        r.lapTimes[rNextLapExit] = computeInterpolatedCrossingTime(rPrevZExit, r.z, (rNextLapExit - 1) * LAP, elapsed, dt);
      }
      if (!isInfLaps && r.z >= GOAL) {
        r.turboActive = false;
        r.pitMode = "none";
        r.finished = true;
        r.finishTime = computeInterpolatedCrossingTime(rPrevZExit, r.z, GOAL, elapsed, dt);
        r.lapTimes[LAPS + 1] = r.finishTime;
      } else if (rLm >= PIT_EXIT) {
        r.pitMode = "none"; r.tLane = r.lane;
      }
    } else {
      var cv = curveAt(r.z);
      var baseWInfoR = weatherDefs[wk] || weatherDefs.clear;
      if (window.kidsModeActive === true) {
        r.tire = 100;
        r.bodyHp = Math.min(100, r.bodyHp + 0.35 * dt);
        r.turbo = Math.min(100, r.turbo + 18.0 * dt);
      }
      var rTf = (window.kidsModeActive === true) ? 1.0 : (0.88 + 0.12 * (r.tire / 100));
      var rHpF = 0.88 + 0.12 * (r.bodyHp / 100);
      var rBaseMaxSpeed = r.maxSpeed / ds.rMul;
      var rAccelBase = 0.34 * (rBaseMaxSpeed / 21.2);
      var rSlope = getSlopeEffects(r.z, rBaseMaxSpeed, rAccelBase);
      var curveMul = 1;
      if (cv > 115) curveMul = ds.cBrake * 0.62 * (0.8 + 0.2 * baseWInfoR.grip);
      else if (cv > 65) curveMul = ds.cBrake * (0.85 + 0.15 * baseWInfoR.grip);
      else if (cv > 35) curveMul = 1 - (1 - ds.cBrake) * 0.45;
      var ts = r.maxSpeed * rTf * rHpF * curveMul * baseWInfoR.topMul * rSlope.topMul;
      if (r.speed < ts) r.speed += (0.34 + (r.noTurbo ? 0.025 : 0)) * rTf * rSlope.accelMul;
      else r.speed += (ts - r.speed) * 0.14;
      r.speed += rSlope.gravityAccel * rTf;
      if (r.speed < 0) r.speed = 0;
      if (window.kidsModeActive !== true && r.speed > 1) {
        r.tire = Math.max(0, r.tire - 0.68 * r.wear * ds.wMul * baseWInfoR.wear * (r.speed / r.maxSpeed) * dt);
      }
      var rPrevZ = r.z;
      var rPrevLap = Math.floor(rPrevZ / LAP) + 1;
      r.z += r.speed * Z_SCALE;
      var rNextLap = Math.floor(r.z / LAP) + 1;
      if (rNextLap > rPrevLap) {
        r.lapTimes[rNextLap] = computeInterpolatedCrossingTime(rPrevZ, r.z, (rNextLap - 1) * LAP, elapsed, dt);
      }
      if (!isInfLaps && r.z >= GOAL) {
        r.turboActive = false;
        r.pitMode = "none";
        r.finished = true;
        r.finishTime = computeInterpolatedCrossingTime(rPrevZ, r.z, GOAL, elapsed, dt);
        r.lapTimes[LAPS + 1] = r.finishTime;
      }
    }
  }

  if (areAllRaceEntrantsSettled()) {
    postFinishStandingsLocked = true;
  }
}

function finalizeRaceResultAfterPlayerRetire() {
  beginPostRaceStandingsProcessing();
}

var brakeRetireHoldTime = 0;

function triggerPlayerRetire() {
  if (player.retired) return;
  player.retired = true;
  player.retireTimer = 0;
  player.speed = 0;
  player.steer = 0;
  isPaused = false;
  pauseStartedAt = 0;
  if (pauseFloat) pauseFloat.classList.add("hidden");
  phase = "retired";
  playerRetireSmokeElapsed = 0;
  playerRetireSmokeTick = 0;
  finalizeRaceResultAfterPlayerRetire();
  beginBgmFadeOut();
  for (var psk = 0; psk < 8; psk++) spawnRetireSmoke(player.z, player.x, psk % 2 === 0);
}

function update(dt) {
  var cs = cars[vk], ds = diffs[dk];

  // レース中にブレーキを3秒連続で押すとプレイヤーはリタイアします。
  if (phase === "racing" && player && !player.finished && !player.retired && isPressed("ArrowDown")) {
    brakeRetireHoldTime += dt;
    var retireCountdownEl = document.getElementById("kidsRetireCountdown");
    if (retireCountdownEl && window.kidsModeActive === true) {
      retireCountdownEl.textContent = "リタイアまで " + Math.max(1, Math.ceil(3.0 - brakeRetireHoldTime));
      retireCountdownEl.classList.add("visible");
    }
    if (brakeRetireHoldTime >= 3.0) {
      brakeRetireHoldTime = 0;
      triggerPlayerRetire();
      return;
    }
  } else {
    brakeRetireHoldTime = 0;
    var retireCountdownEl = document.getElementById("kidsRetireCountdown");
    if (retireCountdownEl) retireCountdownEl.classList.remove("visible");
  }
  var isInv = !!(cs && cs.invincible);
  var isInfLaps = !isFinite(LAPS);

  // キッズ版：停止中も含めてHPとターボを自動回復。HP回復はゆっくり、ターボは速め。
  if (window.kidsModeActive === true && phase === "racing" && player && !player.finished && !player.retired) {
    player.tire = 100;
    player.bodyHp = Math.min(100, player.bodyHp + 0.35 * dt);
    player.turbo = Math.min(100, player.turbo + 18.0 * dt);
  }

  if (bTimer > 0) { bTimer -= dt; if (bTimer <= 0) bSubText = ""; }
  if (invTimer > 0) invTimer -= dt;
  if (player.pitExitInvTimer > 0) player.pitExitInvTimer = Math.max(0, player.pitExitInvTimer - dt);
  if (warnSoundTimer > 0) warnSoundTimer -= dt;
  if (condAlarmTimer > 0) condAlarmTimer -= dt;
  if (puddleWarnTimer > 0) puddleWarnTimer -= dt;

  if (isInv && player && player.bodyHp !== undefined) {
    player.bodyHp = 100;
    player.tire = 100;
    player.turbo = 100;
  }

  updateSmokes(dt);
  updateWaterSprays(dt);
  updateRainDrops(dt);
  updateBgmFade(dt);
  if (phase === "waiting" || phase === "qualifying_result") return;
  if (phase === "qualifying" && qualifyingTimingStarted) {
    elapsed += dt;
  }

  if (phase === "grid_intro") {
    gridIntroTimer += dt;
    var leadHold = 0.45;
    var scrollDur = Math.max(1.2, Math.min(2.6, (gridSlots[0].z - player.z) / 950));
    var endHold = 0.35;
    if (gridIntroTimer <= leadHold) {
      gridCamZ = gridSlots[0].z;
    } else if (gridIntroTimer <= leadHold + scrollDur) {
      var t = (gridIntroTimer - leadHold) / scrollDur;
      var ease = t * t * (3 - 2 * t);
      gridCamZ = gridSlots[0].z + (player.z - gridSlots[0].z) * ease;
    } else {
      gridCamZ = player.z;
      if (gridIntroTimer >= leadHold + scrollDur + endHold) {
        phase = "signal";
        sTimer = 0;
        sLights = 0;
        prevLights = 0;
      }
    }
    return;
  }

  if (phase === "signal") {
    sTimer += dt;
    var countElapsed = Math.max(0, sTimer - 0.5);
    sLights = (sTimer < 0.5) ? 0 : Math.min(5, Math.floor(countElapsed / 0.7) + 1);
    if (sLights > prevLights) {
      prevLights = sLights;
      playTone(520, 0.12, "square", 0.07);
    }
    if (sTimer >= 4.7) {
      phase = "racing"; t0 = performance.now(); elapsed = 0; resetPostFinishStandingsState(); bText = "GO!!"; bSubText = ""; bTimer = 1.2;
      startRaceBgm();
      playTone(1040, 0.32, "square", 0.10);
    }
    return;
  }

  if (phase === "racing") elapsed += dt;
  if (phase === "racing" && !player.finished && !player.retired && wk === "heavy_rain") {
    heavyRainAccumSec += dt;
  }
  if (phase === "racing" && wRand && weatherChangesCount < 4 && !player.finished && !player.retired && !(courses[ck] && courses[ck].indoor)) {
    weatherCycleTimer -= dt;
    if (weatherCycleTimer <= 0) {
      var cycleRange = getWeatherCycleRange();
      weatherCycleTimer = cycleRange[0] + Math.random() * (cycleRange[1] - cycleRange[0]);
      if (Math.random() < 0.55 && triggerRandomWeatherChange()) weatherChangesCount++;
    }
  }
  chicaneWarn = (phase === "racing" && !player.finished && !player.retired) ? checkChicaneWarning(player.z) : false;
  if (chicaneWarn && warnSoundTimer <= 0) {
    warnSoundTimer = 0.45;
    playTone(920, 0.09, "sawtooth", 0.06, 740);
  }

  if (!isInv && phase === "racing" && !player.finished && !player.retired && player.pitMode === "none") {
    var minCond = (window.kidsModeActive === true) ? player.bodyHp : Math.min(player.tire, player.bodyHp);
    if (minCond <= 50 && condAlarmTimer <= 0) {
      var isCritical = (minCond < 30);
      condAlarmTimer = isCritical ? 0.32 : 0.65;
      playTone(isCritical ? 980 : 780, 0.08, "square", 0.055, isCritical ? 740 : 640);
    }
  }

  var rawLt = !!(isPressed("ArrowLeft") || isPressed("KeyA"));
  var rawRt = !!(isPressed("ArrowRight") || isPressed("KeyD"));
  steerHistory.push({ lt: rawLt, rt: rawRt });
  if (steerHistory.length > 45) steerHistory.shift();

  var rc = roadX(player.z), dc = player.x - rc, lm = ((player.z % LAP) + LAP) % LAP;
  var inPitZone = (window.kidsModeActive !== true && phase === "racing" && lm >= PIT_ZONE_START);
  var off = (!inPitZone) && (Math.abs(dc) > ROAD);
  if (lm < PIT_START) { player.pitDoneThisLap = false; }

  var pitGeo = (window.kidsModeActive === true) ? null : getPitGeometry(player.z, lm);
  if (window.kidsModeActive !== true && !player.finished && !player.retired && phase === "racing" && player.pitMode === "none" && !player.pitDoneThisLap && lm >= PIT_START && lm <= PIT_ENTRY_END) {
    var enterMaxDc = (pitGeo !== null) ? (pitGeo.cx - rc + pitGeo.halfW + 20) : (ROAD + 170);
    if (dc > ROAD - 6 && dc < enterMaxDc) {
      player.pitMode = "entering";
      bText = "PIT LANE IN"; bSubText = ""; bTimer = 0.8;
      playTone(660, 0.16, "triangle", 0.08, 440);
    }
  }

  slip = false;
  if (!player.finished && !player.retired && phase === "racing" && player.pitMode === "none" && !off && player.speed > 10) {
    for (var s = 0; s < rivals.length; s++) {
      var rv = rivals[s];
      if (rv.retired || rv.finished || rv.pitMode !== "none") continue;
      var dz = getTrackRelZ(rv.z, player.z);
      if (dz > 65 && dz < 380 && Math.abs(roadX(rv.z) + rv.lane - player.x) < 32) { slip = true; break; }
    }
  }

  if (!player.finished && !player.retired) {
    if (window.kidsModeActive !== true && player.pitMode === "entering") {
      currentResponseSteerRate = 0;
      var targetX = (pitGeo !== null) ? pitGeo.cx : (rc + ROAD + PIT_LANE_OFFSET);
      player.x += (targetX - player.x) * 0.16;
      player.steer = (targetX - player.x) * 0.004;
      var distBox = (Math.floor(player.z / LAP) * LAP + PIT_BOX_Z) - player.z;
      var desireSpd = Math.max(2.0, Math.min(10.0, distBox / 115));
      player.speed += (desireSpd - player.speed) * 0.15;
      player.z += player.speed * Z_SCALE;
      if (Math.abs(distBox) < 38) {
        player.pitMode = "stopped";
        var totalDur = calcPitDuration(player.tire, player.turbo, player.bodyHp);
        player.pitStopTimer = totalDur;
        player.pitTotalTime = totalDur;
        player.pitTireRate = (100 - player.tire) / 0.75;
        player.pitTurboRate = (100 - player.turbo) / Math.max(0.05, ((100 - player.turbo) / 100) * 0.45);
        player.pitHpRate = (100 - player.bodyHp) / Math.max(0.05, ((100 - player.bodyHp) / 100) * 1.25);
        player.speed = 0;
        bText = "PIT WORK (" + totalDur.toFixed(1) + "s)"; bSubText = ""; bTimer = totalDur;
        playTone(300, 0.14, "square", 0.08);
      }
    } else if (window.kidsModeActive !== true && player.pitMode === "stopped") {
      currentResponseSteerRate = 0;
      var stopX = (pitGeo !== null) ? pitGeo.cx : (rc + ROAD + PIT_LANE_OFFSET);
      player.x += (stopX - player.x) * 0.25;
      player.steer = 0;
      player.speed = 0;
      player.pitStopTimer -= dt;
      player.tire = Math.min(100, player.tire + player.pitTireRate * dt);
      player.turbo = Math.min(100, player.turbo + player.pitTurboRate * dt);
      player.bodyHp = Math.min(100, player.bodyHp + player.pitHpRate * dt);
      if (player.pitStopTimer <= 0) {
        player.tire = 100; player.turbo = 100; player.bodyHp = 100;
        player.pitMode = "exiting";
        player.pitDoneThisLap = true;
        player.pitExitInvTimer = 1.0;
        player.speed = 4.2;
        bText = "PIT OUT!"; bSubText = ""; bTimer = 0.9;
        playTone(580, 0.18, "triangle", 0.09, 880);
      }
    } else if (window.kidsModeActive !== true && player.pitMode === "exiting") {
      currentResponseSteerRate = 0;
      var followX = (pitGeo !== null) ? pitGeo.cx : (rc + ROAD * 0.45);
      player.x += (followX - player.x) * 0.22;
      player.steer = (followX - player.x) * 0.0025;
      player.speed = Math.min(player.maxSpeed * 0.76, player.speed + cs.accel * 0.70);
      player.z += player.speed * Z_SCALE;
      if (lm >= PIT_EXIT) {
        player.pitMode = "none";
      }
    } else {
      var up = isPressed("ArrowUp") || isPressed("KeyW"), dn = isPressed("ArrowDown") || isPressed("KeyS");

      var delayFrames = (window.kidsModeActive === true || isInv) ? 0 : getSteerDelayFrames(player.tire);
      var delayedIdx = Math.max(0, steerHistory.length - 1 - delayFrames);
      var delayedInput = steerHistory[delayedIdx] || { lt: false, rt: false };
      var lt = delayedInput.lt, rt = delayedInput.rt;
      var dullness = (window.kidsModeActive === true || isInv) ? 1.0 : getTireSteerDullness(player.tire);

      onPuddle = (!off && isCarOnPuddle(player.z, player.x));
      var baseWInfo = weatherDefs[wk] || weatherDefs.clear;
      var heavyWInfo = weatherDefs.heavy_rain || baseWInfo;
      var wInfo = onPuddle ? {
        label: baseWInfo.label,
        grip: Math.min(baseWInfo.grip, heavyWInfo.grip),
        steerMul: Math.min(baseWInfo.steerMul, heavyWInfo.steerMul),
        wear: Math.max(baseWInfo.wear, heavyWInfo.wear),
        topMul: Math.min(baseWInfo.topMul, heavyWInfo.topMul),
        turboMul: Math.min(baseWInfo.turboMul !== undefined ? baseWInfo.turboMul : 1.0, heavyWInfo.turboMul !== undefined ? heavyWInfo.turboMul : 1.0),
        tint: baseWInfo.tint,
        sprayRate: Math.max(baseWInfo.sprayRate || 0, 2)
      } : baseWInfo;
      if (onPuddle && puddleWarnTimer <= 0) {
        puddleWarnTimer = 0.55;
        playTone(320, 0.09, "sawtooth", 0.06, 240);
      }
      var turboAvailable = !cs.noTurbo;
      var tb = turboAvailable && isPressed("Space") && (isInv || player.turbo > 0) && !off && up;
      var tf = (window.kidsModeActive === true || isInv) ? 1.0 : (0.88 + 0.12 * (player.tire / 100));
      var hpFactor = isInv ? 1.0 : (0.88 + 0.12 * (player.bodyHp / 100));
      var slope = getSlopeEffects(player.z, player.maxSpeed, cs.accel);
      var ms = player.maxSpeed * tf * hpFactor * wInfo.topMul * slope.topMul;
      if (off) ms *= 0.44;
      if (slip) ms *= 1.09;
      var tMul = wInfo.turboMul !== undefined ? wInfo.turboMul : 1.0;
      var difficultyTurbo = ds.turboPower !== undefined ? ds.turboPower : 0.70;
      var turboFactor = difficultyTurbo * tMul;
      if (window.kidsModeActive === true) turboFactor *= 3.0; // キッズ版：ブーストの加速力・最高速上昇をさらに強化
      if (tb) {
        var turboTopAdd = (0.08 + Math.max(0, cs.turbo - 1) * 0.08) * turboFactor;
        ms += cs.maxSpd * turboTopAdd;
        if (!isInv) player.turbo = Math.max(0, player.turbo - (window.kidsModeActive === true ? 30 : 22) * dt);
        else player.turbo = 100;
      } else if (isInv) {
        player.turbo = 100;
      }
      var turboAccelAdd = tb ? (0.040 + cs.accel * 0.05) * turboFactor : 0;
      var ac = (cs.accel + turboAccelAdd) * (slip ? 1.18 : 1) * (0.75 + 0.25 * wInfo.grip) * slope.accelMul;
      if (up) player.speed += ac * tf; else if (dn) player.speed -= 0.72; else player.speed *= 0.985;
      player.speed += slope.gravityAccel * tf;
      if (player.speed > ms) player.speed += (ms - player.speed) * 0.15;
      if (player.speed < 0) player.speed = 0;
      if (window.kidsModeActive === true || isInv) {
        player.tire = 100;
      } else if (player.speed > 1) {
        player.tire = Math.max(0, player.tire - (off ? 3.6 : 0.72) * cs.wear * ds.wMul * wInfo.wear * (player.speed / player.maxSpeed) * dt);
      }
      var wSteerMul = wInfo.steerMul || 1.0;
      var st = player.speed > 0.3 ? (6.2 + player.speed * 0.22) * cs.steer * tf * dullness * wSteerMul : 0;
      var steerVis = 0.15 * dullness * (0.65 + 0.35 * wSteerMul);

      var respCfg = getActiveResponseSetting();
      if (window.kidsModeActive === true) {
        var kidsLevel = [1, 3, 5].indexOf(Number(window.kidsSteeringLevel)) >= 0 ? Number(window.kidsSteeringLevel) : 3;
        respCfg = { enabled: true, level: kidsLevel };
        st *= kidsLevel === 1 ? 1.25 : (kidsLevel === 5 ? 0.75 : 1.0);
      }
      if (!respCfg.enabled) {
        currentResponseSteerRate = 0;
        if (lt) { player.x -= st; player.steer = -steerVis; }
        else if (rt) { player.x += st; player.steer = steerVis; }
        else player.steer *= 0.7;
      } else {
        var riseRate = window.kidsModeActive === true ? (respCfg.level === 1 ? 0.75 : (respCfg.level === 5 ? 0.18 : 0.40)) : (RESPONSE_RISE_RATES[respCfg.level] !== undefined ? RESPONSE_RISE_RATES[respCfg.level] : 0.40);
        var targetSignedSteer = 0;
        if (lt && !rt) targetSignedSteer = -1;
        else if (rt && !lt) targetSignedSteer = 1;
        currentResponseSteerRate += (targetSignedSteer - currentResponseSteerRate) * riseRate;
        if (Math.abs(currentResponseSteerRate) < 0.001 && targetSignedSteer === 0) {
          currentResponseSteerRate = 0;
        }
        player.x += st * currentResponseSteerRate;
        if (targetSignedSteer !== 0) {
          player.steer = steerVis * currentResponseSteerRate;
        } else {
          player.steer *= 0.7;
        }
      }

      if (inPitZone) {
        var leftWall = rc - ROAD + 16;
        var rightWall = (pitGeo !== null) ? (pitGeo.cx + pitGeo.halfW - 12) : (rc + ROAD - 10);
        if (player.x < leftWall) {
          player.x = leftWall;
          player.speed *= 0.82;
          if (bTimer <= 0) { bText = "WALL HIT!"; bSubText = ""; bTimer = 0.35; playTone(180, 0.08, "sawtooth", 0.07); }
        } else if (player.x > rightWall) {
          player.x = rightWall;
          player.speed *= 0.80;
          if (bTimer <= 0) { bText = "PIT WALL!"; bSubText = ""; bTimer = 0.35; playTone(180, 0.08, "sawtooth", 0.07); }
        }
      } else {
        if (player.x < 24) player.x = 24;
        if (player.x > W - 24) player.x = W - 24;
      }

      var prevPlayerZ = player.z;
      var previousLapIndex = Math.floor(prevPlayerZ / LAP);
      player.z += player.speed * Z_SCALE;
      var nextLapIndex = Math.floor(player.z / LAP);
      if (phase === "qualifying") {
        if (nextLapIndex > previousLapIndex) {
          var qLineZ = nextLapIndex * LAP;
          var exactQLap = qualifyingTimingStarted
            ? computeInterpolatedCrossingTime(prevPlayerZ, player.z, qLineZ, elapsed, dt)
            : 0;
          processQualifyingLapCrossing(exactQLap);
        }
      } else {
        var pl = previousLapIndex + 1;
        var nl = nextLapIndex + 1;
        if (!isInfLaps && player.z >= GOAL) {
          player.finished = true;
          player.finishTime = computeInterpolatedCrossingTime(prevPlayerZ, player.z, GOAL, elapsed, dt);
          player.lapTimes[LAPS + 1] = player.finishTime;
          player.finishScreenY = player.y;
          phase = "finished";
          resetPostFinishStandingsState();
          beginPostRaceStandingsProcessing();
          beginBgmFadeOut();
          recordBestIfNeeded(player.finishTime);
          playTone(784, 0.14, "square", 0.09);
          setTimeout(function() { playTone(1046, 0.28, "square", 0.10); }, 130);
        } else if (nl > pl) {
          var lapLineZ = nextLapIndex * LAP;
          player.lapTimes[nl] = computeInterpolatedCrossingTime(prevPlayerZ, player.z, lapLineZ, elapsed, dt);
          if (window.kidsModeActive === true) {
            // キッズ版は英語のLAP表記を使わず、残り周回数をひらがなで表示する。
            if (!isInfLaps && nl === LAPS) {
              bText = "さいごの 1しゅう！";
              playFinalLapBell();
            } else if (isInfLaps) {
              bText = nl + "しゅうめ！";
              playTone(880, 0.15, "triangle", 0.08);
            } else {
              bText = "のこり " + Math.max(0, LAPS - nl) + "しゅう！";
              playTone(880, 0.15, "triangle", 0.08);
            }
          } else if (!isInfLaps && nl === LAPS) {
            bText = "FINAL LAP!";
            playFinalLapBell();
          } else {
            bText = isInfLaps ? ("LAP " + nl + " (∞)") : ("LAP " + nl + " / " + LAPS);
            playTone(880, 0.15, "triangle", 0.08);
          }
          bSubText = buildLapGapSummary(nl);
          bTimer = 2.2;
        }
      }
    }
  } else {
    currentResponseSteerRate = 0;
    player.speed = Math.max(0, player.speed * 0.985);
    player.steer *= 0.85;
    player.z += player.speed * Z_SCALE;
    if (player.finishScreenY > -90) {
      player.finishScreenY -= Math.max(10, player.speed * 0.85);
    }
  }

  if (phase === "finished" && postRaceModeSelectionPending && !postRaceModeSelectionShown) {
    postRaceModeSelectionShown = true;
    if (typeof showPostRaceModeSelector === "function") showPostRaceModeSelector();
  }

  if (phase === "retired" && playerRetireSmokeElapsed < 2.5) {
    playerRetireSmokeElapsed += dt;
    playerRetireSmokeTick += dt;
    if (playerRetireSmokeTick >= 0.055) {
      playerRetireSmokeTick = 0;
      spawnRetireSmoke(player.z, player.x, Math.random() < 0.5);
    }
  }
  if (phase === "retired" && playerRetireSmokeElapsed >= 2.5 && postRaceModeSelectionPending && !postRaceModeSelectionShown) {
    postRaceModeSelectionShown = true;
    if (typeof showPostRaceModeSelector === "function") showPostRaceModeSelector();
  }
  if ((phase === "finished" || phase === "retired") && !isInfLaps) {
    updatePostRaceStandingsInChunks(dt);
  }

  if (phase === "qualifying") updateQualifyingStopTimer(dt);
  if (phase === "qualifying_result") return;

  for (var i = 0; i < rivals.length; i++) {
    var r = rivals[i];
    // キッズ版はプレイヤーの結果確定後、NPCをその場で停止させる。
    if (window.kidsModeActive === true && (phase === "finished" || phase === "retired")) continue;
    // 集計中は、すでに結果が確定した車の走行・退避・煙アニメーション更新を省略する。
    if (postRaceProcessingActive && (r.finished || r.retired)) continue;
    if (r.invTimer > 0) r.invTimer -= dt;
    if (r.pitExitInvTimer > 0) r.pitExitInvTimer = Math.max(0, r.pitExitInvTimer - dt);
    r.isLapped = (!r.retired && !r.finished && phase === "racing" && (player.z - r.z) >= LAP * 0.95);
    if (r.retired) {
      r.retireTimer += dt;
      r.turboActive = false;
      r.pitMode = "none";
      if (r.speed > 0.08) {
        r.speed *= 0.966;
        r.z += r.speed * Z_SCALE;
        var sidePull = (r.lane >= 0) ? (ROAD - 26) : (-ROAD + 26);
        r.lane += (sidePull - r.lane) * 0.025;
      } else {
        r.speed = 0;
      }
      r.smokeTick += dt;
      if (r.retireTimer < 4.8 && r.smokeTick >= 0.055) {
        r.smokeTick = 0;
        spawnRetireSmoke(r.z, roadX(r.z) + r.lane, Math.random() < 0.65);
      }
      continue;
    }
    if (r.finished) {
      r.turboActive = false;
      r.pitMode = "none";
      r.speed = Math.max(0, r.speed * 0.985);
      r.z += r.speed * Z_SCALE;
      continue;
    }
    if (postRaceProcessingActive) continue;

    var rLm = ((r.z % LAP) + LAP) % LAP;
    if (rLm < PIT_START) { r.pitDoneThisLap = false; }
    var rPitGeo = getPitGeometry(r.z, rLm);

    if (window.kidsModeActive !== true && phase === "racing" && r.pitMode === "none" && !r.pitDoneThisLap && (!isInfLaps && Math.floor(r.z / LAP) < LAPS - 1) && (r.tire < 40 || r.bodyHp < 45) && rLm >= PIT_START && rLm <= PIT_ENTRY_END) {
      r.pitMode = "entering";
    }

    if (r.pitMode === "entering") {
      var rTarget = (rPitGeo !== null) ? (rPitGeo.cx - roadX(r.z)) : (ROAD + PIT_LANE_OFFSET);
      r.lane += (rTarget - r.lane) * 0.12;
      var rDistBox = (Math.floor(r.z / LAP) * LAP + PIT_BOX_Z) - r.z;
      var rDesire = Math.max(2.0, Math.min(9.5, rDistBox / 120));
      r.speed += (rDesire - r.speed) * 0.14;
      r.z += r.speed * Z_SCALE;
      if (Math.abs(rDistBox) < 42) {
        r.pitMode = "stopped";
        var rDur = calcPitDuration(r.tire, r.turbo, r.bodyHp);
        r.pitStopTimer = rDur;
        r.pitTireRate = (100 - r.tire) / 0.75;
        r.pitTurboRate = (100 - r.turbo) / Math.max(0.05, ((100 - r.turbo) / 100) * 0.45);
        r.pitHpRate = (100 - r.bodyHp) / Math.max(0.05, ((100 - r.bodyHp) / 100) * 1.25);
        r.speed = 0;
      }
    } else if (r.pitMode === "stopped") {
      r.lane += ((ROAD + PIT_LANE_OFFSET) - r.lane) * 0.2;
      r.speed = 0;
      r.pitStopTimer -= dt;
      r.tire = Math.min(100, r.tire + r.pitTireRate * dt);
      r.turbo = Math.min(100, r.turbo + r.pitTurboRate * dt);
      r.bodyHp = Math.min(100, r.bodyHp + r.pitHpRate * dt);
      if (r.pitStopTimer <= 0) {
        r.tire = 100; r.turbo = 100; r.bodyHp = 100;
        r.pitMode = "exiting"; r.pitDoneThisLap = true; r.pitExitInvTimer = 1.0; r.speed = 4.2;
      }
    } else if (r.pitMode === "exiting") {
      var exitLane = (rPitGeo !== null) ? (rPitGeo.cx - roadX(r.z)) : (ROAD * 0.45);
      r.lane += (exitLane - r.lane) * 0.20;
      r.speed = Math.min(r.maxSpeed * 0.76, r.speed + 0.24);
      var rPrevZExit = r.z;
      var rPrevLapExit = Math.floor(rPrevZExit / LAP) + 1;
      r.z += r.speed * Z_SCALE;
      var rNextLapExit = Math.floor(r.z / LAP) + 1;
      if (rNextLapExit > rPrevLapExit) {
        r.lapTimes[rNextLapExit] = computeInterpolatedCrossingTime(rPrevZExit, r.z, (rNextLapExit - 1) * LAP, elapsed, dt);
      }
      if (!isInfLaps && r.z >= GOAL) {
        r.turboActive = false;
        r.pitMode = "none";
        r.finished = true;
        r.finishTime = computeInterpolatedCrossingTime(rPrevZExit, r.z, GOAL, elapsed, dt);
        r.lapTimes[LAPS + 1] = r.finishTime;
      } else if (rLm >= PIT_EXIT) {
        r.pitMode = "none"; r.tLane = r.lane;
      }
    } else {
      var rMaxLane = Math.max(24, ROAD - 36);
      if (Math.random() < ds.lFreq) r.tLane = (Math.random() * 2 - 1) * rMaxLane;
      r.lane += (r.tLane - r.lane) * 0.04;
      var cv = curveAt(r.z);
      var aiAheadGap = Infinity;
      for (var ag = 0; ag < rivals.length; ag++) {
        var otherAi = rivals[ag];
        if (otherAi !== r && otherAi.z > r.z) aiAheadGap = Math.min(aiAheadGap, otherAi.z - r.z);
      }
      if (player.z > r.z) aiAheadGap = Math.min(aiAheadGap, player.z - r.z);
      var aiStartOpportunity = phase === "racing" && elapsed < 3.2 && r.z < START_STRAIGHT_Z + 950 && aiAheadGap > 150;
      var aiCornerOpportunity = phase === "racing" && cv < 28;
      if (r.noTurbo) {
        r.turboActive = false;
      } else if (r.turbo > 15 && (aiStartOpportunity || aiCornerOpportunity)) {
        var aiUseChance = aiStartOpportunity ? 0.10 : 0.018;
        if (!r.turboActive && Math.random() < aiUseChance) r.turboActive = true;
      } else {
        r.turboActive = false;
      }
      if (r.turboActive) {
        r.turbo = Math.max(0, r.turbo - 22 * dt);
        if (r.turbo <= 0) r.turboActive = false;
      }
      var rOnPuddle = (r.pitMode === "none" && isCarOnPuddle(r.z, roadX(r.z) + r.lane));
      var baseWInfoR = weatherDefs[wk] || weatherDefs.clear;
      var heavyWInfoR = weatherDefs.heavy_rain || baseWInfoR;
      var wInfoR = rOnPuddle ? {
        label: baseWInfoR.label,
        grip: Math.min(baseWInfoR.grip, heavyWInfoR.grip),
        steerMul: Math.min(baseWInfoR.steerMul, heavyWInfoR.steerMul),
        wear: Math.max(baseWInfoR.wear, heavyWInfoR.wear),
        topMul: Math.min(baseWInfoR.topMul, heavyWInfoR.topMul),
        turboMul: Math.min(baseWInfoR.turboMul !== undefined ? baseWInfoR.turboMul : 1.0, heavyWInfoR.turboMul !== undefined ? heavyWInfoR.turboMul : 1.0)
      } : baseWInfoR;
      if (window.kidsModeActive === true) {
        r.tire = 100;
        r.bodyHp = Math.min(100, r.bodyHp + 0.35 * dt);
        r.turbo = Math.min(100, r.turbo + 18.0 * dt);
      }
      var rTf = (window.kidsModeActive === true) ? 1.0 : (0.88 + 0.12 * (r.tire / 100));
      var rHpF = 0.88 + 0.12 * (r.bodyHp / 100);
      var rBaseMaxSpeed = r.maxSpeed / ds.rMul;
      var rAccelBase = 0.34 * (rBaseMaxSpeed / 21.2);
      var rSlope = getSlopeEffects(r.z, rBaseMaxSpeed, rAccelBase);
      var curveMul = 1;
      if (cv > 115) curveMul = ds.cBrake * 0.62 * (0.8 + 0.2 * baseWInfoR.grip);
      else if (cv > 65) curveMul = ds.cBrake * (0.85 + 0.15 * baseWInfoR.grip);
      else if (cv > 35) curveMul = 1 - (1 - ds.cBrake) * 0.45;
      var ts = r.maxSpeed * rTf * rHpF * curveMul * wInfoR.topMul * rSlope.topMul;
      // キッズ版ではNPCのブーストを無効化し、プレイヤーとの速度差を抑えます。
      var npcTurboEnabled = window.kidsModeActive !== true;
      if (npcTurboEnabled && r.turboActive && !r.noTurbo) {
        var rTMul = wInfoR.turboMul !== undefined ? wInfoR.turboMul : 1.0;
        var aiTurboPower = ds.turboPower !== undefined ? ds.turboPower : 0.70;
        ts += r.maxSpeed * (0.08 + Math.max(0, r.turboBoost - 1) * 0.08) * rTMul * aiTurboPower;
      }
      if (r.speed < ts) r.speed += (0.34 + (r.noTurbo ? 0.025 : 0) + (npcTurboEnabled && r.turboActive ? 0.075 * (ds.turboPower || 0.70) * (wInfoR.turboMul !== undefined ? wInfoR.turboMul : 1) : 0)) * rTf * rSlope.accelMul; else r.speed += (ts - r.speed) * 0.14;
      r.speed += rSlope.gravityAccel * rTf;
      if (r.speed < 0) r.speed = 0;
      if (window.kidsModeActive !== true && r.speed > 1) {
        r.tire = Math.max(0, r.tire - 0.68 * r.wear * ds.wMul * wInfoR.wear * (r.speed / r.maxSpeed) * dt);
      }
      var rPrevZ = r.z;
      var rPrevLap = Math.floor(rPrevZ / LAP) + 1;
      r.z += r.speed * Z_SCALE;
      var rNextLap = Math.floor(r.z / LAP) + 1;
      if (rNextLap > rPrevLap) {
        r.lapTimes[rNextLap] = computeInterpolatedCrossingTime(rPrevZ, r.z, (rNextLap - 1) * LAP, elapsed, dt);
      }
      if (!isInfLaps && r.z >= GOAL) {
        r.turboActive = false;
        r.pitMode = "none";
        r.finished = true;
        r.finishTime = computeInterpolatedCrossingTime(rPrevZ, r.z, GOAL, elapsed, dt);
        r.lapTimes[LAPS + 1] = r.finishTime;
      }
    }
  }

  var sprayLevel = Math.max((weatherDefs[wk] ? weatherDefs[wk].sprayRate : 0), (onPuddle ? 2 : 0));
  if (sprayLevel > 0 && (phase === "racing" || phase === "finished" || phase === "qualifying")) {
    if (player.speed > 4.5) {
      spawnWaterSpray(player.z, player.x, player.speed, sprayLevel);
    }
    for (var si = 0; si < rivals.length; si++) {
      var sr = rivals[si];
      if (sr.speed > 4.5) {
        var sLm = ((sr.z % LAP) + LAP) % LAP;
        var sPit = (sr.pitMode !== "none") ? getPitGeometry(sr.z, sLm) : null;
        var srx = (sPit !== null) ? sPit.cx : (roadX(sr.z) + sr.lane);
        spawnWaterSpray(sr.z, srx, sr.speed, sprayLevel);
      }
    }
  }

  if (phase === "racing") {
    for (var i = 0; i < rivals.length; i++) {
      var a = rivals[i];
      if (a.retired || a.finished || a.pitMode !== "none" || a.pitExitInvTimer > 0) continue;
      for (var j = i + 1; j < rivals.length; j++) {
        var b = rivals[j];
        if (b.retired || b.finished || b.pitMode !== "none" || b.pitExitInvTimer > 0) continue;
        var dz = getTrackRelZ(b.z, a.z), dl = b.lane - a.lane;
        if (Math.abs(dl) < 30 && Math.abs(dz) < 150) {
          var rear = (dz > 0) ? a : b, front = (dz > 0) ? b : a;
          if (rear.speed > front.speed) {
            var passGap = Math.min(52, Math.max(24, ROAD * 0.3));
            rear.tLane = (front.lane > 0) ? Math.max(-ROAD + 32, front.lane - passGap) : Math.min(ROAD - 32, front.lane + passGap);
          }
        }
        if (Math.abs(dl) < 28 && Math.abs(dz) < 54) {
          var rCar = (dz >= 0) ? a : b, fCar = (dz >= 0) ? b : a;
          rCar.speed = Math.min(rCar.speed, fCar.speed * 0.85);
          rCar.z -= 6;
          if (rCar.invTimer <= 0) {
            rCar.bodyHp = Math.max(0, rCar.bodyHp - ((window.kidsModeActive === true) ? ds.dmg : Math.round(ds.dmg * 0.6)));
            rCar.invTimer = 0.5;
            if (rCar.bodyHp <= 0) {
              rCar.bodyHp = 0;
              rCar.retired = true;
              rCar.retireTimer = 0;
              for (var sk = 0; sk < 6; sk++) spawnRetireSmoke(rCar.z, roadX(rCar.z) + rCar.lane, sk % 2 === 0);
            }
          }
          if (dl >= 0) { b.lane = Math.min(ROAD - 28, b.lane + 4); a.lane = Math.max(-ROAD + 28, a.lane - 4); }
          else { b.lane = Math.max(-ROAD - 28, b.lane - 4); a.lane = Math.min(ROAD - 28, a.lane + 4); }
        }
      }
    }

    for (var i = 0; i < rivals.length; i++) {
      var r = rivals[i];
      if (r.retired || r.finished || r.pitMode !== "none" || r.pitExitInvTimer > 0 || player.pitExitInvTimer > 0) continue;
      var relZ = getTrackRelZ(r.z, player.z);
      var sy = player.y - relZ, sx = roadX(r.z) + r.lane;
      if (!player.finished && !player.retired && player.pitMode === "none" && Math.abs(sx - player.x) < 32 && Math.abs(sy - player.y) < 54) {
        if (relZ >= 0) {
          var rel = Math.max(0.45, Math.abs(player.speed - r.speed) / 12 + 0.6);
          player.speed *= ds.cLoss;
          if (!isInv && window.kidsModeActive !== true) player.tire = Math.max(0, player.tire - 2.5 * ds.wMul);
          player.x += (player.x < sx) ? -18 : 18;
          r.z += 16;
          if (invTimer <= 0) {
            var dmg = isInv ? 0 : ((window.kidsModeActive === true) ? ds.dmg : Math.round(ds.dmg * rel));
            if (!isInv) player.bodyHp = Math.max(0, player.bodyHp - dmg);
            invTimer = 0.45;
            bText = isInv ? "INVINCIBLE HIT!" : ((r.isLapped ? "LAPPED CRASH! -" : "CRASH! -") + dmg + "%");
            bSubText = "";
            bTimer = 0.8;
            playTone(135, 0.22, "sawtooth", 0.11, 55);
            if (!isInv && player.bodyHp <= 0) {
              player.bodyHp = 0;
              triggerPlayerRetire();
              break;
            }
          }
        } else {
          r.speed = Math.min(r.speed, player.speed * 0.60);
          r.z -= 18;
          if (r.invTimer <= 0) {
            r.bodyHp = Math.max(0, r.bodyHp - ((window.kidsModeActive === true) ? ds.dmg : Math.round(ds.dmg * 0.75)));
            r.invTimer = 0.45;
            playTone(260, 0.11, "square", 0.08, 160);
            if (r.bodyHp <= 0) {
              r.bodyHp = 0;
              r.retired = true;
              r.retireTimer = 0;
              for (var rsk = 0; rsk < 6; rsk++) spawnRetireSmoke(r.z, roadX(r.z) + r.lane, rsk % 2 === 0);
              bText = "BLOCK! " + r.name + " リタイア!";
              bSubText = "";
              bTimer = 0.9;
            } else if (bTimer <= 0) {
              bText = "BLOCK!";
              bSubText = "";
              bTimer = 0.45;
            }
          }
        }
      }
    }
  }
}
