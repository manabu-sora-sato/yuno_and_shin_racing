/*
 * FormulaStyle Machine Settings State Manager (v1.7.00.8)
 * Includes responseEnabled (OFF = legacy behavior, ON = 1-5 rise speed test).
 */
(function(global) {
  "use strict";

  var STORAGE_KEY_BY_COURSE = "formulastyle_course_last_settings_v1";
  var STORAGE_KEY_PREV_RACE = "formulastyle_prev_race_settings_v1";

  var DEFAULT_MACHINE_SETTINGS = Object.freeze({
    engine: "balance",
    tire: "all",
    suspension: "normal",
    frontWing: "20",
    rearWing: "20",
    gear: "3",
    brake: "mid",
    ers: "mid",
    chassis: "standard",
    steeringLock: "3",
    response: "3",
    responseEnabled: "off"
  });

  function cloneDefaults() {
    return Object.assign({}, DEFAULT_MACHINE_SETTINGS);
  }

  function normalizeSettings(raw) {
    var base = cloneDefaults();
    if (!raw || typeof raw !== "object") return base;
    Object.keys(base).forEach(function(key) {
      if (typeof raw[key] === "string" && raw[key].length > 0) {
        base[key] = raw[key];
      }
    });
    if (base.responseEnabled !== "on" && base.responseEnabled !== "off") {
      base.responseEnabled = "off";
    }
    return base;
  }

  function safeReadJson(storageKey) {
    try {
      var text = global.localStorage.getItem(storageKey);
      if (!text) return null;
      return JSON.parse(text);
    } catch (err) {
      return null;
    }
  }

  function safeWriteJson(storageKey, payload) {
    try {
      global.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch (err) {
      // Ignore storage quota or restricted context errors
    }
  }

  var state = {
    activeCourseKey: "mix",
    current: cloneDefaults(),
    qualifyingCarryover: null,
    previousRace: null,
    courseMap: {}
  };

  function initStorageCache() {
    var courseMap = safeReadJson(STORAGE_KEY_BY_COURSE);
    if (courseMap && typeof courseMap === "object") {
      Object.keys(courseMap).forEach(function(cKey) {
        state.courseMap[cKey] = normalizeSettings(courseMap[cKey]);
      });
    }
    var prevRace = safeReadJson(STORAGE_KEY_PREV_RACE);
    if (prevRace && typeof prevRace === "object") {
      state.previousRace = normalizeSettings(prevRace);
    }
  }

  initStorageCache();

  function loadForCourse(courseKey, options) {
    var opts = options || {};
    var key = courseKey || state.activeCourseKey || "mix";
    state.activeCourseKey = key;

    if (opts.carryFromQualifying && state.qualifyingCarryover) {
      state.current = normalizeSettings(state.qualifyingCarryover);
      return getCurrent();
    }

    if (state.courseMap[key]) {
      state.current = normalizeSettings(state.courseMap[key]);
    } else {
      state.current = cloneDefaults();
    }
    return getCurrent();
  }

  function setOption(settingId, value) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_MACHINE_SETTINGS, settingId)) {
      return getCurrent();
    }
    state.current[settingId] = String(value);
    return getCurrent();
  }

  function toggleResponseEnabled() {
    state.current.responseEnabled = (state.current.responseEnabled === "on") ? "off" : "on";
    return getCurrent();
  }

  function resetCurrentToDefault() {
    state.current = cloneDefaults();
    return getCurrent();
  }

  function applyPreviousRaceSettings() {
    if (!state.previousRace) return null;
    state.current = normalizeSettings(state.previousRace);
    return getCurrent();
  }

  function hasPreviousRaceSettings() {
    return !!state.previousRace;
  }

  function saveCourseLastSetting(courseKey, settingsObj) {
    var key = courseKey || state.activeCourseKey || "mix";
    var normalized = normalizeSettings(settingsObj || state.current);
    state.courseMap[key] = normalized;
    safeWriteJson(STORAGE_KEY_BY_COURSE, state.courseMap);
    return normalizeSettings(normalized);
  }

  function storeQualifyingCarryover(settingsObj) {
    state.qualifyingCarryover = normalizeSettings(settingsObj || state.current);
    return normalizeSettings(state.qualifyingCarryover);
  }

  function clearQualifyingCarryover() {
    state.qualifyingCarryover = null;
  }

  function commitForSession(sessionType, courseKey) {
    var key = courseKey || state.activeCourseKey || "mix";
    var snapshot = normalizeSettings(state.current);
    state.current = snapshot;
    saveCourseLastSetting(key, snapshot);

    if (sessionType === "qualifying") {
      storeQualifyingCarryover(snapshot);
    } else if (sessionType === "main_race") {
      state.previousRace = normalizeSettings(snapshot);
      safeWriteJson(STORAGE_KEY_PREV_RACE, state.previousRace);
      clearQualifyingCarryover();
    }
    return normalizeSettings(snapshot);
  }

  function getCurrent() {
    return normalizeSettings(state.current);
  }

  global.MachineSettingsState = {
    DEFAULT_SETTINGS: cloneDefaults(),
    getCurrent: getCurrent,
    loadForCourse: loadForCourse,
    setOption: setOption,
    toggleResponseEnabled: toggleResponseEnabled,
    resetCurrentToDefault: resetCurrentToDefault,
    applyPreviousRaceSettings: applyPreviousRaceSettings,
    hasPreviousRaceSettings: hasPreviousRaceSettings,
    saveCourseLastSetting: saveCourseLastSetting,
    storeQualifyingCarryover: storeQualifyingCarryover,
    clearQualifyingCarryover: clearQualifyingCarryover,
    commitForSession: commitForSession
  };
})(window);
