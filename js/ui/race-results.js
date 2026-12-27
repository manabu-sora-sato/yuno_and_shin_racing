// Kids Edition v0.08: ハードモードのライバル演出と優勝演出を追加。
var RACE_POINTS_TABLE = [20, 15, 12, 9, 6, 4, 2, 1];

var postRaceModeUiState = { selected: "standard", drawEnabled: true, isOpen: false };

function showPostRaceModeSelector() {
  var panel = document.getElementById("postRaceModeFloat");
  if (!panel || !postRaceModeSelectionPending) return;
  postRaceModeUiState.selected = "standard";
  postRaceModeUiState.drawEnabled = true;
  postRaceModeUiState.isOpen = true;
  var choices = panel.querySelectorAll("[data-post-race-mode]");
  for (var i = 0; i < choices.length; i++) {
    choices[i].classList.toggle("selected", choices[i].getAttribute("data-post-race-mode") === "standard");
  }
  panel.classList.remove("hidden");
}

function choosePostRaceMode(mode) {
  if (!POST_RACE_MODE_SETTINGS[mode]) return;
  postRaceModeUiState.selected = mode;
  var panel = document.getElementById("postRaceModeFloat");
  if (panel) {
    var choices = panel.querySelectorAll("[data-post-race-mode]");
    for (var i = 0; i < choices.length; i++) {
      choices[i].classList.toggle("selected", choices[i].getAttribute("data-post-race-mode") === mode);
    }
  }
}

function choosePostRaceDraw(enabled) {
  postRaceModeUiState.drawEnabled = !!enabled;
  postRaceDrawEnabled = !!enabled;
  var panel = document.getElementById("postRaceModeFloat");
  if (panel) {
    var choices = panel.querySelectorAll("[data-post-race-draw]");
    for (var i = 0; i < choices.length; i++) {
      choices[i].classList.toggle("selected", (choices[i].getAttribute("data-post-race-draw") === "on") === !!enabled);
    }
  }
}

function confirmPostRaceMode() {
  if (!postRaceModeUiState.isOpen || !postRaceModeSelectionPending) return;
  var panel = document.getElementById("postRaceModeFloat");
  if (panel) panel.classList.add("hidden");
  postRaceModeUiState.isOpen = false;
  postRaceDrawEnabled = postRaceModeUiState.drawEnabled;
  startPostRaceStandingsProcessing(postRaceModeUiState.selected);
}

var FASTEST_LAP_BONUS_POINTS = 1;

var raceResultState = {
  isOpen: false,
  step: 1,
  maxStep: 4,
  summary: null,
  standingsPreview: null,
  isCompleted: false
};

var seasonStandingsStore = {
  seasonId: "SEASON_01",
  appliedRaceKeys: {},
  drivers: {},
  constructors: {}
};

function getCurrentRaceEventKey() {
  var roundNum = (courses && courses[ck] && courses[ck].round) ? courses[ck].round : 1;
  return (careerSelectedTeam && careerSelectedTeam.teamId ? careerSelectedTeam.teamId : "GUEST")
    + "__" + ck + "__R" + roundNum + "__" + (isFinite(LAPS) ? LAPS : "inf") + "__" + TOTAL_CARS;
}

function resolveTeamMetaForEntrant(item) {
  if (Array.isArray(teamMasterData)) {
    if (item.teamId) {
      var byId = teamMasterData.find(function(t) { return t.teamId === item.teamId; });
      if (byId) return byId;
    }
    if (item.teamCode) {
      var byCode = teamMasterData.find(function(t) { return t.code === item.teamCode; });
      if (byCode) return byCode;
    }
    if (item.teamName) {
      var byName = teamMasterData.find(function(t) { return t.name === item.teamName; });
      if (byName) return byName;
    }
  }
  return {
    teamId: item.teamId || ("TM_" + (item.teamCode || "F1")),
    code: item.teamCode || "F1",
    name: item.teamName || item.name || "STANDARD",
    rank: "B"
  };
}

function getFinishedBestLapSec(entrant) {
  if (!entrant || entrant.retired || !entrant.finished) return null;
  if (typeof entrant.bestLapTime === "number" && isFinite(entrant.bestLapTime) && entrant.bestLapTime > 0) {
    return entrant.bestLapTime;
  }
  if (entrant.lapTimes && typeof entrant.lapTimes === "object") {
    var keys = Object.keys(entrant.lapTimes);
    var minLap = null;
    for (var i = 0; i < keys.length; i++) {
      var k = Number(keys[i]);
      var prev = Number(entrant.lapTimes[k - 1]);
      var cur = Number(entrant.lapTimes[k]);
      if (isFinite(cur) && cur > 0) {
        var lapDuration = (k > 1 && isFinite(prev) && cur > prev) ? (cur - prev) : cur;
        if (lapDuration > 0 && (minLap === null || lapDuration < minLap)) {
          minLap = lapDuration;
        }
      }
    }
    if (minLap !== null) return minLap;
  }
  if (typeof entrant.finishTime === "number" && isFinite(entrant.finishTime) && entrant.finishTime > 0 && isFinite(LAPS) && LAPS > 0) {
    return entrant.finishTime / LAPS;
  }
  return null;
}

function buildRaceResultSummary(sortedAll) {
  var list = Array.isArray(sortedAll) ? sortedAll : getCurrentRaceRankList();
  var fastestDriverKey = null;
  var fastestLapSec = null;

  for (var i = 0; i < list.length; i++) {
    var carItem = list[i];
    var bestLap = getFinishedBestLapSec(carItem);
    if (bestLap !== null && (fastestLapSec === null || bestLap < fastestLapSec)) {
      fastestLapSec = bestLap;
      fastestDriverKey = carItem.driverId || carItem.name;
    }
  }

  var entries = [];
  var playerEntry = null;

  for (var rIdx = 0; rIdx < list.length; rIdx++) {
    var item = list[rIdx];
    var rankNum = rIdx + 1;
    var basePts = (!item.retired && rankNum <= RACE_POINTS_TABLE.length) ? RACE_POINTS_TABLE[rankNum - 1] : 0;
    var entrantKey = item.driverId || item.name;
    var hasFl = (!item.retired && fastestDriverKey !== null && entrantKey === fastestDriverKey);
    var flPts = hasFl ? FASTEST_LAP_BONUS_POINTS : 0;
    var totalPts = basePts + flPts;
    var teamMeta = resolveTeamMetaForEntrant(item);

    var entry = {
      driverId: entrantKey,
      name: item.name,
      teamId: teamMeta.teamId,
      teamCode: teamMeta.code,
      teamName: teamMeta.name,
      teamRank: teamMeta.rank || "B",
      isPlayer: !!item.isPlayer,
      retired: !!item.retired,
      finished: !!item.finished,
      finishTime: item.finishTime,
      z: item.z,
      rank: rankNum,
      basePoints: basePts,
      fastestLapPoints: flPts,
      hasFastestLap: hasFl,
      bestLapSec: getFinishedBestLapSec(item),
      points: totalPts
    };
    entries.push(entry);
    if (entry.isPlayer) playerEntry = entry;
  }

  return {
    courseKey: ck,
    courseName: (courses && courses[ck] && courses[ck].name) ? courses[ck].name : ck,
    roundNumber: (courses && courses[ck] && courses[ck].round) ? courses[ck].round : 1,
    diffLabel: (diffs && diffs[dk] && diffs[dk].label) ? diffs[dk].label : dk,
    lapsLabel: formatLapsLabel(LAPS),
    fastestDriverKey: fastestDriverKey,
    fastestLapSec: fastestLapSec,
    entries: entries,
    playerEntry: playerEntry
  };
}

function applyRaceSummaryToSeasonStandings(summary, targetStore) {
  var store = targetStore || seasonStandingsStore;
  if (!summary || !Array.isArray(summary.entries)) return;
  var eventKey = getCurrentRaceEventKey();
  if (store.appliedRaceKeys[eventKey]) return;
  store.appliedRaceKeys[eventKey] = true;

  for (var i = 0; i < summary.entries.length; i++) {
    var e = summary.entries[i];
    if (!store.drivers[e.driverId]) {
      store.drivers[e.driverId] = {
        driverId: e.driverId,
        name: e.name,
        teamId: e.teamId,
        teamCode: e.teamCode,
        teamName: e.teamName,
        isPlayer: e.isPlayer,
        points: 0,
        lastRacePoints: 0,
        fastestLapCount: 0,
        racesPlayed: 0
      };
    }
    var drv = store.drivers[e.driverId];
    drv.name = e.name;
    drv.teamId = e.teamId;
    drv.teamCode = e.teamCode;
    drv.teamName = e.teamName;
    drv.isPlayer = drv.isPlayer || e.isPlayer;
    drv.lastRacePoints = e.points;
    drv.points += e.points;
    if (e.hasFastestLap) drv.fastestLapCount += 1;
    drv.racesPlayed += 1;

    if (!store.constructors[e.teamId]) {
      store.constructors[e.teamId] = {
        teamId: e.teamId,
        code: e.teamCode,
        name: e.teamName,
        rank: e.teamRank,
        isPlayerTeam: false,
        points: 0,
        lastRacePoints: 0,
        fastestLapCount: 0
      };
    }
    var con = store.constructors[e.teamId];
    con.name = e.teamName;
    con.code = e.teamCode;
    con.rank = e.teamRank || con.rank;
    if (e.isPlayer) con.isPlayerTeam = true;
    con.lastRacePoints = (con.lastRacePoints || 0) + e.points;
    con.points += e.points;
    if (e.hasFastestLap) con.fastestLapCount += 1;
  }
}

function cloneSeasonStandingsStore() {
  return JSON.parse(JSON.stringify(seasonStandingsStore));
}

function completeRaceResultFlow() {
  if (!raceResultState.isOpen || raceResultState.isCompleted) return;
  if (raceResultState.step !== raceResultState.maxStep) return;
  applyRaceSummaryToSeasonStandings(raceResultState.summary);
  raceResultState.isCompleted = true;
  closeRaceResultFlow();
  returnToSetupScreen();
}

function openRaceResultFlow(sortedAll) {
  var summary = buildRaceResultSummary(sortedAll);
  raceResultState.summary = summary;
  raceResultState.standingsPreview = cloneSeasonStandingsStore();
  applyRaceSummaryToSeasonStandings(summary, raceResultState.standingsPreview);
  raceResultState.step = 1;
  raceResultState.maxStep = (window.kidsModeActive === true) ? 1 : 4;
  raceResultState.isCompleted = false;
  raceResultState.isOpen = true;
  renderRaceResultStep();
  var el = document.getElementById("raceResultFloat");
  if (el) el.classList.remove("hidden");
}

function closeRaceResultFlow() {
  raceResultState.isOpen = false;
  var el = document.getElementById("raceResultFloat");
  if (el) el.classList.add("hidden");
}

function isRaceResultFlowOpen() {
  return !!raceResultState.isOpen;
}

function goNextRaceResultStep() {
  if (!raceResultState.isOpen) return;
  if (raceResultState.step < raceResultState.maxStep) {
    raceResultState.step += 1;
    renderRaceResultStep();
  } else {
    completeRaceResultFlow();
  }
}

function goPrevRaceResultStep() {
  if (!raceResultState.isOpen) return;
  if (raceResultState.step > 1) {
    raceResultState.step -= 1;
    renderRaceResultStep();
  }
}

function renderRaceResultStep() {
  var badgeEl = document.getElementById("resultStepBadge");
  var titleEl = document.getElementById("resultScreenTitle");
  var subEl = document.getElementById("resultScreenSub");
  var bodyEl = document.getElementById("resultScreenBody");
  var prevBtn = document.getElementById("resultPrevBtn");
  var nextBtn = document.getElementById("resultNextBtn");
  if (!badgeEl || !titleEl || !subEl || !bodyEl || !raceResultState.summary) return;

  var step = raceResultState.step;
  var sum = raceResultState.summary;

  if (window.kidsModeActive === true) {
    badgeEl.textContent = "";
    titleEl.textContent = "レースのけっか";
    subEl.textContent = "";
    var playerRetired = !!(sum.playerEntry && sum.playerEntry.retired);
    var playerRank = sum.playerEntry && sum.playerEntry.rank ? Number(sum.playerEntry.rank) : "-";
    var hardMode = window.kidsSelectedDifficulty === "hard" && window.kidsSelectedMode === "story";
    if (hardMode && !playerRetired && Number(playerRank) === 1) {
      bodyEl.innerHTML =
        '<div class="kids-result-scene">' +
          '<img class="kids-story-image" src="img/3viser.jpeg" alt="ヘルメットをかぶった3人のライバル">' +
          '<div class="kids-message-frame">すばらしい はしりだったね！<br>3にんが ヘルメットを とると……</div>' +
        '</div>';
    } else if (playerRetired && step === 2) {
      var hints = Array.isArray(window.kidsRetireHints) ? window.kidsRetireHints.filter(function(h) { return typeof h === "string" && h.trim(); }) : [];
      var hint = hints.length ? hints[Math.floor(Math.random() * hints.length)] : "";
      var safeHint = hint.replace(/[&<>"']/g, function(ch) {
        return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
      });
      bodyEl.innerHTML = '<div class="kids-result-message kids-retire-hint"><strong>ヒント</strong><br>' + safeHint + '</div>';
    } else if (hardMode && playerRetired) {
      bodyEl.innerHTML =
        '<div class="kids-result-scene">' +
          '<img class="kids-story-image" src="img/3viser.jpeg" alt="ヘルメットをかぶった3人のライバル">' +
          '<div class="kids-message-frame">ざんねん！<br>さいごまで はしれなかったね。</div>' +
        '</div>';
    } else if (hardMode) {
      bodyEl.innerHTML =
        '<div class="kids-result-scene">' +
          '<img class="kids-story-image" src="img/3viser.jpeg" alt="ヘルメットをかぶった3人のライバル">' +
          '<div class="kids-message-frame">まだまだ れんしゅうが たりないね。<br>つぎは がんばってね！</div>' +
        '</div>';
    } else if (playerRetired) {
      bodyEl.innerHTML = '<div class="kids-result-message">ざんねん！<br>さいごまで はしれなかったね。</div>';
    } else if (playerRank === 1) {
      bodyEl.innerHTML = '<div class="kids-result-message">1いで ゴール！ おめでとう！<br>つぎは「むずかしい」に チャレンジしてね。</div>';
    } else {
      bodyEl.innerHTML = '<div class="kids-result-message">こんかいは ' + playerRank + 'いでした！</div>';
    }
    if (prevBtn) prevBtn.style.display = "none";
    if (nextBtn) nextBtn.textContent = (playerRetired && raceResultState.maxStep > 1 && step === 1) ? "つぎへ" : "もどる";
    bodyEl.scrollTop = 0;
    return;
  }
  if (prevBtn) prevBtn.style.display = "";
  badgeEl.textContent = "STEP " + step + " / " + raceResultState.maxStep;
  if (prevBtn) prevBtn.disabled = (step <= 1);
  if (nextBtn) nextBtn.textContent = (step < raceResultState.maxStep) ? "次へ" : "完了";
  var finishBtn = document.getElementById("resultFinishBtn");
  if (finishBtn) finishBtn.style.display = "none";

  if (step === 1) {
    titleEl.textContent = "基本リザルト・ポイント";
    subEl.textContent = sum.courseName + "（" + sum.diffLabel + " / " + sum.lapsLabel + "）— 決勝順位＆獲得ポイント";
    bodyEl.innerHTML = buildStep1Html(sum);
  } else if (step === 2) {
    titleEl.textContent = "今回レース獲得金額（枠先行・金額空欄）";
    subEl.textContent = "自車獲得マネー表示枠（順位賞金・特別要素枠は先行配置・金額は空欄／仮表示）";
    bodyEl.innerHTML = buildStep2Html(sum);
  } else if (step === 3) {
    titleEl.textContent = "シーズン個人累計ポイント一覧";
    subEl.textContent = "今シーズンのドライバー別累計ポイントランキング（単発1レース分反映）";
    bodyEl.innerHTML = buildStep3Html(sum);
  } else {
    titleEl.textContent = "シーズンコンストラクターズ累計ポイント一覧";
    subEl.textContent = "今シーズンのチーム（コンストラクターズ）別累計ポイントランキング";
    bodyEl.innerHTML = buildStep4Html(sum);
  }
  bodyEl.scrollTop = 0;
}

function buildStep1Html(sum) {
  var flOwner = sum.entries.find(function(e) { return e.hasFastestLap; });
  var flText = flOwner
    ? ("FL（完走者最速 +1pt）：" + flOwner.name + "（" + flOwner.teamName + " / " + formatRaceTimeLabel(sum.fastestLapSec) + "）")
    : "FL（完走者最速 +1pt）：該当なし";

  var html = '<div class="resultFlBanner"><span>' + flText + '</span><span>入賞：1〜8位（20/15/12/9/6/4/2/1pt）</span></div>';
  html += '<div class="resultTableList">';
  html += '<div class="resultRow resultRowHead"><div style="text-align:center">順位</div><div>チーム</div><div>ドライバー</div><div style="text-align:right">タイム/状態</div><div style="text-align:right">PT</div></div>';

  for (var i = 0; i < sum.entries.length; i++) {
    var e = sum.entries[i];
    var statusTxt = e.retired
      ? "RETIRED"
      : (e.finished
          ? formatRaceTimeLabel(e.finishTime)
          : ("走行中 (" + (isFinite(GOAL) ? Math.max(0, Math.round(getDisplayDistanceMeters(GOAL - e.z))) + "m" : Math.round(getDisplayDistanceMeters(e.z)) + "m") + ")"));
    if (e.isPlayer && isNewBest) statusTxt += " ★NEW!";

    var ptBreakdown = e.points + "pt";
    if (e.hasFastestLap) ptBreakdown += " (FL)";

    html += '<div class="resultRow' + (e.isPlayer ? ' isPlayer' : '') + '">';
    html += '<div class="resultRank">' + e.rank + '位</div>';
    html += '<div class="resultTeam">' + e.teamName + '</div>';
    html += '<div class="resultDriver">' + e.name + (e.hasFastestLap ? '<span class="flBadge">FL +1</span>' : '') + '</div>';
    html += '<div class="resultTime" style="color:' + (e.retired ? '#f85149' : 'inherit') + '">' + statusTxt + '</div>';
    html += '<div class="resultPts">' + ptBreakdown + '</div>';
    html += '</div>';
  }
  html += '</div>';
  return html;
}

function buildStep2Html(sum) {
  var pe = sum.playerEntry || { rank: "-", teamName: "-", name: "YOU", points: 0, retired: false, hasFastestLap: false };
  var rows = [
    { label: "決勝順位賞金", meta: "自車決勝順位：" + (pe.retired ? "RETIRED" : (pe.rank + "位")), val: "— CR（仮）" },
    { label: "完走手当", meta: "全ドライバー一律枠（金額規定は後日反映）", val: "— CR（仮）" },
    { label: "ファステストラップ賞金", meta: pe.hasFastestLap ? "自車FL達成枠" : "特別賞金先行枠（金額空欄）", val: "— CR（仮）" },
    { label: "ジャイアントキリング / 特別要素枠", meta: "格上撃破・特別要素の発生回数／金額は先行枠のみ用意", val: "— 件 / — CR" }
  ];

  var html = '<div class="prizeBox">';
  html += '<div class="prizeRow"><div><div class="prizeRowLabel">対象マシン：' + pe.name + '（' + pe.teamName + '）</div><div class="prizeRowMeta">今回獲得ポイント：' + pe.points + ' pt</div></div><div class="prizeRowVal">枠先行表示</div></div>';
  for (var i = 0; i < rows.length; i++) {
    html += '<div class="prizeRow"><div><div class="prizeRowLabel">' + rows[i].label + '</div><div class="prizeRowMeta">' + rows[i].meta + '</div></div><div class="prizeRowVal">' + rows[i].val + '</div></div>';
  }
  html += '<div class="prizeTotalRow"><span>今回レース獲得金額 合計</span><span>— CR（仮表示）</span></div>';
  html += '</div>';
  return html;
}

function buildStep3Html() {
  var standings = raceResultState.standingsPreview || seasonStandingsStore;
  var list = Object.keys(standings.drivers).map(function(k) {
    return standings.drivers[k];
  }).sort(function(a, b) {
    if (b.points !== a.points) return b.points - a.points;
    if (b.lastRacePoints !== a.lastRacePoints) return b.lastRacePoints - a.lastRacePoints;
    return a.name.localeCompare(b.name, "ja");
  });

  var html = '<div class="resultTableList">';
  html += '<div class="resultRow resultRowHead"><div style="text-align:center">順位</div><div>チーム</div><div>ドライバー</div><div style="text-align:right">今回戦</div><div style="text-align:right">累計PT</div></div>';
  for (var i = 0; i < list.length; i++) {
    var d = list[i];
    html += '<div class="resultRow' + (d.isPlayer ? ' isPlayer' : '') + '">';
    html += '<div class="resultRank">' + (i + 1) + '位</div>';
    html += '<div class="resultTeam">' + d.teamName + '</div>';
    html += '<div class="resultDriver">' + d.name + '</div>';
    html += '<div class="resultTime">+' + d.lastRacePoints + ' pt</div>';
    html += '<div class="resultPts">' + d.points + ' pt</div>';
    html += '</div>';
  }
  html += '</div>';
  return html;
}

function buildStep4Html() {
  var standings = raceResultState.standingsPreview || seasonStandingsStore;
  var list = Object.keys(standings.constructors).map(function(k) {
    return standings.constructors[k];
  }).sort(function(a, b) {
    if (b.points !== a.points) return b.points - a.points;
    if ((b.lastRacePoints || 0) !== (a.lastRacePoints || 0)) return (b.lastRacePoints || 0) - (a.lastRacePoints || 0);
    return a.name.localeCompare(b.name, "ja");
  });

  var html = '<div class="resultTableList">';
  html += '<div class="resultRow resultRowHead"><div style="text-align:center">順位</div><div>ランク</div><div>コンストラクターズ</div><div style="text-align:right">今回戦</div><div style="text-align:right">累計PT</div></div>';
  for (var i = 0; i < list.length; i++) {
    var cTeam = list[i];
    html += '<div class="resultRow' + (cTeam.isPlayerTeam ? ' isPlayer' : '') + '">';
    html += '<div class="resultRank">' + (i + 1) + '位</div>';
    html += '<div class="resultTeam">' + (cTeam.rank || "-") + '</div>';
    html += '<div class="resultDriver">' + cTeam.name + '</div>';
    html += '<div class="resultTime">+' + (cTeam.lastRacePoints || 0) + ' pt</div>';
    html += '<div class="resultPts">' + cTeam.points + ' pt</div>';
    html += '</div>';
  }
  html += '</div>';
  return html;
}
