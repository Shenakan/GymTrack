(function (global) {
  'use strict';

  var STORAGE_KEY = 'gymtrack_state_v1';
  var serverAvailable = false;
  var serverSyncTimer = null;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function parseDecimal(val) {
    if (typeof val === 'number') {
      return isFinite(val) ? val : null;
    }
    if (val === null || val === undefined) return null;
    var str = String(val).trim();
    if (!str) return null;
    // Allow both comma and dot decimal separators (e.g. "12,5" or "12.5")
    str = str.replace(/\s+/g, '').replace(',', '.');
    // Reject multiple dots
    var parts = str.split('.');
    if (parts.length > 2) return null;
    var num = Number(str);
    return isFinite(num) && num >= 0 ? num : null;
  }

  function sanitizeDecimalInput(raw) {
    var s = String(raw == null ? '' : raw);
    // Keep digits, single dot or comma
    var out = '';
    var hasSep = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch >= '0' && ch <= '9') {
        out += ch;
      } else if ((ch === '.' || ch === ',') && !hasSep) {
        out += ch;
        hasSep = true;
      }
    }
    return out;
  }

  function formatDecimal(num) {
    if (num === null || num === undefined || !isFinite(num)) return '';
    var rounded = Math.round(num * 1000) / 1000;
    return String(rounded);
  }

  function createEmptyDraftForDay(day) {
    var warmupDone = {};
    for (var w = 0; w < day.warmup.length; w++) {
      warmupDone[day.warmup[w].id] = false;
    }
    var exercises = {};
    for (var i = 0; i < day.exercises.length; i++) {
      var ex = day.exercises[i];
      var setRows = [];
      for (var s = 0; s < ex.sets; s++) {
        setRows.push({
          weight: '',
          reps: '',
          rpe: '',
          done: false
        });
      }
      exercises[ex.id] = {
        sets: setRows,
        notes: ''
      };
    }
    return {
      warmupDone: warmupDone,
      exercises: exercises,
      elapsedSec: 0,
      startedAt: null,
      updatedAt: null
    };
  }

  function buildInitialState() {
    var routine = deepClone(global.GymData.INITIAL_ROUTINE);
    var drafts = {};
    for (var i = 0; i < routine.days.length; i++) {
      drafts[routine.days[i].id] = createEmptyDraftForDay(routine.days[i]);
    }
    return {
      schemaVersion: 1,
      activeDayId: 'day1',
      activeTab: 'workout',
      routine: routine,
      drafts: drafts,
      history: [],
      snapshots: [
        {
          id: 'snap_initial',
          createdAt: new Date().toISOString(),
          reason: 'Versión inicial base (Torso/Pierna 4 Días)',
          routine: deepClone(routine)
        }
      ],
      coachProposals: [],
      coachChat: [
        {
          role: 'assistant',
          text: 'Hola, soy tu Coach IA. Ya tengo cargada tu rutina Torso/Pierna de 4 días (~60 min) con calentamiento RAMP. A medida que entrenes y agregues libros, PDFs o videos a la Base de Conocimiento, analizaré tus cargas y actualizaré pesos, ejercicios o animaciones si hace falta.',
          sources: ['Manual Base — Programación Torso/Pierna 4 Días']
        }
      ],
      lastSavedAt: new Date().toISOString()
    };
  }

  function ensureDraftIntegrity(state) {
    if (!state.routine || !Array.isArray(state.routine.days)) {
      state.routine = deepClone(global.GymData.INITIAL_ROUTINE);
    }
    if (!state.drafts) state.drafts = {};
    if (!Array.isArray(state.history)) state.history = [];
    if (!Array.isArray(state.snapshots)) state.snapshots = [];
    if (!Array.isArray(state.coachProposals)) state.coachProposals = [];
    if (!Array.isArray(state.coachChat)) state.coachChat = [];

    for (var i = 0; i < state.routine.days.length; i++) {
      var day = state.routine.days[i];
      if (!state.drafts[day.id]) {
        state.drafts[day.id] = createEmptyDraftForDay(day);
        continue;
      }
      var draft = state.drafts[day.id];
      if (!draft.warmupDone) draft.warmupDone = {};
      if (!draft.exercises) draft.exercises = {};
      if (typeof draft.elapsedSec !== 'number' || !isFinite(draft.elapsedSec)) draft.elapsedSec = 0;
      for (var w = 0; w < day.warmup.length; w++) {
        var wid = day.warmup[w].id;
        if (typeof draft.warmupDone[wid] !== 'boolean') {
          draft.warmupDone[wid] = false;
        }
      }
      for (var e = 0; e < day.exercises.length; e++) {
        var ex = day.exercises[e];
        if (!draft.exercises[ex.id]) {
          draft.exercises[ex.id] = { sets: [], notes: '' };
        }
        var exDraft = draft.exercises[ex.id];
        if (!Array.isArray(exDraft.sets)) exDraft.sets = [];
        while (exDraft.sets.length < ex.sets) {
          exDraft.sets.push({ weight: '', reps: '', rpe: '', done: false });
        }
        if (exDraft.sets.length > ex.sets) {
          exDraft.sets = exDraft.sets.slice(0, ex.sets);
        }
      }
    }
    return state;
  }

  var state = null;
  var listeners = [];

  function notifySave(timestampIso) {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](timestampIso);
      } catch (e) {}
    }
  }

  function loadSyncFromLocal() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.routine) {
          return ensureDraftIntegrity(parsed);
        }
      }
    } catch (e) {}
    return buildInitialState();
  }

  function saveImmediate(skipServer) {
    if (!state) return;
    state.lastSavedAt = new Date().toISOString();
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
    notifySave(state.lastSavedAt);

    if (!skipServer && serverAvailable) {
      if (serverSyncTimer) clearTimeout(serverSyncTimer);
      serverSyncTimer = setTimeout(function () {
        pushToServer();
      }, 250);
    }
  }

  function pushToServer() {
    if (!serverAvailable || !state) return Promise.resolve(false);
    return fetch('/api/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    }).then(function (r) {
      return r.ok;
    }).catch(function () {
      return false;
    });
  }

  function flushWithBeacon() {
    if (!state) return;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
    if (serverAvailable && navigator.sendBeacon) {
      try {
        var blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
        navigator.sendBeacon('/api/state', blob);
      } catch (e) {}
    }
  }

  function init() {
    state = loadSyncFromLocal();
    saveImmediate(true);

    global.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        flushWithBeacon();
      }
    });
    global.addEventListener('beforeunload', function () {
      flushWithBeacon();
    });

    if (global.location && global.location.protocol && global.location.protocol.indexOf('http') === 0) {
      return fetch('/api/health', { cache: 'no-store' })
        .then(function (res) {
          if (!res.ok) throw new Error('no health');
          serverAvailable = true;
          return fetch('/api/state', { cache: 'no-store' });
        })
        .then(function (res) { return res.json(); })
        .then(function (serverState) {
          if (serverState && serverState.routine) {
            var localTs = state.lastSavedAt ? Date.parse(state.lastSavedAt) : 0;
            var serverTs = serverState.lastSavedAt ? Date.parse(serverState.lastSavedAt) : 0;
            if (serverTs > localTs) {
              state = ensureDraftIntegrity(serverState);
              global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            } else if (localTs > serverTs) {
              pushToServer();
            }
          } else {
            pushToServer();
          }
          return state;
        })
        .catch(function () {
          serverAvailable = false;
          return state;
        });
    }
    return Promise.resolve(state);
  }

  function getState() {
    if (!state) state = loadSyncFromLocal();
    return state;
  }

  function getDayById(dayId) {
    var st = getState();
    for (var i = 0; i < st.routine.days.length; i++) {
      if (st.routine.days[i].id === dayId) return st.routine.days[i];
    }
    return st.routine.days[0];
  }

  function getLastPerformance(exerciseId, exerciseName) {
    var st = getState();
    for (var i = st.history.length - 1; i >= 0; i--) {
      var session = st.history[i];
      if (!session.exercises) continue;
      for (var j = 0; j < session.exercises.length; j++) {
        var item = session.exercises[j];
        if (item.exerciseId === exerciseId || (exerciseName && item.name === exerciseName)) {
          return {
            date: session.date,
            sets: item.sets
          };
        }
      }
    }
    return null;
  }

  function finishWorkout(dayId, durationSec) {
    var st = getState();
    var day = getDayById(dayId);
    var draft = st.drafts[dayId];
    var recordedExercises = [];
    var totalVolume = 0;
    var completedSetsCount = 0;

    for (var i = 0; i < day.exercises.length; i++) {
      var ex = day.exercises[i];
      var exDraft = draft.exercises[ex.id] || { sets: [], notes: '' };
      var validSets = [];
      for (var s = 0; s < exDraft.sets.length; s++) {
        var row = exDraft.sets[s];
        var w = parseDecimal(row.weight);
        var r = parseDecimal(row.reps);
        var rpe = parseDecimal(row.rpe);
        var hasData = (w !== null || r !== null || row.done);
        if (hasData) {
          var weightVal = w !== null ? w : 0;
          var repsVal = r !== null ? r : 0;
          totalVolume += weightVal * repsVal;
          completedSetsCount += 1;
          validSets.push({
            setNumber: s + 1,
            weight: weightVal,
            reps: repsVal,
            rpe: rpe,
            done: !!row.done
          });
        }
      }
      if (validSets.length > 0) {
        recordedExercises.push({
          exerciseId: ex.id,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          sets: validSets,
          notes: exDraft.notes || ''
        });
      }
    }

    if (completedSetsCount === 0) {
      return { ok: false, error: 'Registra al menos una serie (peso, repeticiones o marcada como hecha) antes de finalizar.' };
    }

    var warmupCompleted = 0;
    for (var w = 0; w < day.warmup.length; w++) {
      if (draft.warmupDone[day.warmup[w].id]) warmupCompleted++;
    }

    var entry = {
      id: 'sess_' + Date.now(),
      date: new Date().toISOString(),
      dayId: day.id,
      dayLabel: day.shortLabel + ' · ' + day.title,
      durationSec: durationSec || 0,
      warmupCompleted: warmupCompleted,
      warmupTotal: day.warmup.length,
      completedSets: completedSetsCount,
      totalVolume: Math.round(totalVolume * 100) / 100,
      exercises: recordedExercises
    };

    st.history.push(entry);
    st.drafts[dayId] = createEmptyDraftForDay(day);
    saveImmediate();
    return { ok: true, session: entry };
  }

  function clearDayDraft(dayId) {
    var st = getState();
    var day = getDayById(dayId);
    st.drafts[dayId] = createEmptyDraftForDay(day);
    saveImmediate();
  }

  function createSnapshot(reason) {
    var st = getState();
    var snap = {
      id: 'snap_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      createdAt: new Date().toISOString(),
      reason: reason || 'Adecuación de rutina',
      routine: deepClone(st.routine)
    };
    st.snapshots.unshift(snap);
    if (st.snapshots.length > 20) st.snapshots = st.snapshots.slice(0, 20);
    saveImmediate();
    return snap;
  }

  function restoreSnapshot(snapshotId) {
    var st = getState();
    for (var i = 0; i < st.snapshots.length; i++) {
      if (st.snapshots[i].id === snapshotId) {
        st.routine = deepClone(st.snapshots[i].routine);
        ensureDraftIntegrity(st);
        saveImmediate();
        return st.snapshots[i];
      }
    }
    return null;
  }

  function resetUserTrainingDataKeepKbReady() {
    var fresh = buildInitialState();
    state = fresh;
    saveImmediate(false);
    pushToServer();
    return state;
  }

  function onSave(cb) {
    listeners.push(cb);
  }

  global.GymStore = {
    init: init,
    getState: getState,
    getDayById: getDayById,
    getLastPerformance: getLastPerformance,
    saveImmediate: saveImmediate,
    pushToServer: pushToServer,
    finishWorkout: finishWorkout,
    clearDayDraft: clearDayDraft,
    createSnapshot: createSnapshot,
    restoreSnapshot: restoreSnapshot,
    ensureDraftIntegrity: ensureDraftIntegrity,
    resetUserTrainingDataKeepKbReady: resetUserTrainingDataKeepKbReady,
    parseDecimal: parseDecimal,
    sanitizeDecimalInput: sanitizeDecimalInput,
    formatDecimal: formatDecimal,
    onSave: onSave,
    isServerAvailable: function () { return serverAvailable; }
  };
})(window);
