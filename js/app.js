(function (global) {
  'use strict';

  var sessionSeconds = 0;
  var sessionTimerRunning = false;
  var sessionTimerInterval = null;
  var restSeconds = 0;
  var restTimerInterval = null;
  var pendingUploadFile = null;

  function showToast(msg) {
    var box = document.getElementById('toastContainer');
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function formatMmSs(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function formatTimeShort(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) { return ''; }
  }

  function formatDateShort(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return iso; }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateSaveIndicator(iso) {
    var el = document.getElementById('saveStatusText');
    if (el) {
      var t = formatTimeShort(iso);
      el.textContent = t ? 'Guardado automáticamente · ' + t : 'Guardado automáticamente';
    }
  }

  function updateNavCounts() {
    var st = global.GymStore.getState();
    var docs = global.GymKB.getAll();
    document.getElementById('kbCountBadge').textContent = String(docs.length);
    var kbMob = document.getElementById('kbCountMobileBadge');
    if (kbMob) kbMob.textContent = String(docs.length);

    var pendingProps = (st.coachProposals || []).filter(function (p) { return !p.applied; }).length;
    document.getElementById('coachCountBadge').textContent = String(pendingProps);
    var coachMob = document.getElementById('coachCountMobileBadge');
    if (coachMob) {
      coachMob.textContent = String(pendingProps);
      coachMob.style.display = pendingProps > 0 ? 'inline-block' : 'none';
    }
    document.getElementById('historyCountBadge').textContent = String((st.history || []).length);
  }

  function setActiveTab(tabId) {
    var st = global.GymStore.getState();
    st.activeTab = tabId;
    global.GymStore.saveImmediate();

    var tabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      var active = tabs[i].getAttribute('data-tab') === tabId;
      tabs[i].classList.toggle('active', active);
      tabs[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
    var mobTabs = document.querySelectorAll('.bottom-nav-btn');
    for (var m = 0; m < mobTabs.length; m++) {
      mobTabs[m].classList.toggle('active', mobTabs[m].getAttribute('data-tab') === tabId);
    }
    var panels = document.querySelectorAll('.tab-panel');
    for (var j = 0; j < panels.length; j++) {
      panels[j].classList.toggle('active', panels[j].id === 'tab-' + tabId);
    }

    if (tabId === 'kb') {
      renderDbLocationCard();
      renderKbList();
    }
    if (tabId === 'coach') renderCoachPanel();
    if (tabId === 'progress') renderProgressPanel();
  }

  function updateLiveSummary() {
    var st = global.GymStore.getState();
    var day = global.GymStore.getDayById(st.activeDayId);
    var draft = st.drafts[day.id];
    var doneSets = 0;
    var totalSets = 0;
    var volume = 0;

    day.exercises.forEach(function (ex) {
      var exDraft = draft.exercises[ex.id];
      if (!exDraft) return;
      exDraft.sets.forEach(function (s) {
        totalSets++;
        var w = global.GymStore.parseDecimal(s.weight);
        var r = global.GymStore.parseDecimal(s.reps);
        if (s.done || (w !== null && r !== null)) {
          doneSets++;
        }
        if (w !== null && r !== null) {
          volume += w * r;
        }
      });
    });

    var volText = global.GymStore.formatDecimal(Math.round(volume * 100) / 100) || '0';
    var el = document.getElementById('liveWorkoutSummary');
    if (el) {
      el.textContent = doneSets + ' / ' + totalSets + ' series registradas · ' + volText + ' kg de volumen';
    }
  }

  function renderWorkoutPanel() {
    var st = global.GymStore.getState();
    var activeDay = global.GymStore.getDayById(st.activeDayId);
    var draft = st.drafts[activeDay.id];

    // Day selector
    var daySel = document.getElementById('daySelector');
    daySel.innerHTML = '';
    st.routine.days.forEach(function (d) {
      var dDraft = st.drafts[d.id];
      var loggedCount = 0;
      d.exercises.forEach(function (ex) {
        var ed = dDraft && dDraft.exercises && dDraft.exercises[ex.id];
        if (ed) {
          ed.sets.forEach(function (s) {
            if (s.done || s.weight !== '' || s.reps !== '') loggedCount++;
          });
        }
      });
      var shortFocusMap = {
        day1: 'Torso A',
        day2: 'Pierna A',
        day3: 'Torso B',
        day4: 'Pierna B'
      };
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'day-pill' + (d.id === activeDay.id ? ' active' : '');
      btn.setAttribute('data-day', d.id);
      btn.setAttribute('data-short-focus', shortFocusMap[d.id] || d.shortLabel);
      btn.innerHTML =
        '<div class="day-pill-top"><span>' + escapeHtml(d.shortLabel) + '</span><span>' + (loggedCount > 0 ? loggedCount + ' series en borrador' : '~' + d.estimatedMinutes + ' min') + '</span></div>' +
        '<div class="day-pill-title">' + escapeHtml(d.title.split('—')[0].trim()) + '</div>';
      btn.addEventListener('click', function () {
        st.activeDayId = d.id;
        var nextDraft = st.drafts[d.id];
        sessionSeconds = (nextDraft && typeof nextDraft.elapsedSec === 'number') ? nextDraft.elapsedSec : 0;
        document.getElementById('sessionTimerDisplay').textContent = formatMmSs(sessionSeconds);
        global.GymStore.saveImmediate();
        renderWorkoutPanel();
      });
      daySel.appendChild(btn);
    });

    // Overview card
    var totalMainSets = activeDay.exercises.reduce(function (acc, ex) { return acc + ex.sets; }, 0);
    document.getElementById('dayOverviewCard').innerHTML =
      '<div>' +
        '<h2>' + escapeHtml(activeDay.shortLabel + ' · ' + activeDay.title) + '</h2>' +
        '<div class="muted small">' + escapeHtml(activeDay.focus) + '</div>' +
      '</div>' +
      '<div class="overview-stats">' +
        '<span class="stat-chip">⏱ ~' + activeDay.estimatedMinutes + ' min</span>' +
        '<span class="stat-chip">🔥 ' + activeDay.warmup.length + ' calentamientos</span>' +
        '<span class="stat-chip">🏋️ ' + activeDay.exercises.length + ' ejercicios (' + totalMainSets + ' series)</span>' +
      '</div>';

    // Warmup cards
    var warmupBox = document.getElementById('warmupList');
    warmupBox.innerHTML = '';
    var warmupDoneCount = 0;
    activeDay.warmup.forEach(function (wItem) {
      var isDone = !!(draft.warmupDone && draft.warmupDone[wItem.id]);
      if (isDone) warmupDoneCount++;
      var card = document.createElement('div');
      card.className = 'warmup-card' + (isDone ? ' done' : '');
      card.innerHTML =
        '<div class="warmup-top">' +
          '<div>' +
            '<div class="warmup-name">' + escapeHtml(wItem.name) + '</div>' +
            '<div class="warmup-meta">' + wItem.sets + ' × ' + escapeHtml(wItem.reps) + ' · ' + escapeHtml(wItem.muscleGroup) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="warmup-actions">' +
          '<label class="check-toggle">' +
            '<input type="checkbox" ' + (isDone ? 'checked' : '') + ' data-warmup-id="' + escapeHtml(wItem.id) + '" />' +
            '<span>Completado</span>' +
          '</label>' +
          '<button type="button" class="btn btn-sm btn-tech" data-anim-warmup="' + escapeHtml(wItem.id) + '">▶ Técnica</button>' +
        '</div>';

      card.querySelector('input[type="checkbox"]').addEventListener('change', function (e) {
        draft.warmupDone[wItem.id] = e.target.checked;
        card.classList.toggle('done', e.target.checked);
        var countNow = activeDay.warmup.filter(function (w) { return !!(draft.warmupDone && draft.warmupDone[w.id]); }).length;
        var pill = document.getElementById('warmupProgressPill');
        if (pill) pill.textContent = countNow + '/' + activeDay.warmup.length;
        global.GymStore.saveImmediate();
      });
      card.querySelector('[data-anim-warmup]').addEventListener('click', function () {
        global.GymAnimations.open(wItem, 'Calentamiento RAMP');
      });

      warmupBox.appendChild(card);
    });
    var wPill = document.getElementById('warmupProgressPill');
    if (wPill) wPill.textContent = warmupDoneCount + '/' + activeDay.warmup.length;

    // Main exercise cards
    var exList = document.getElementById('exerciseList');
    exList.innerHTML = '';
    activeDay.exercises.forEach(function (ex) {
      var exDraft = draft.exercises[ex.id];
      var lastPerf = global.GymStore.getLastPerformance(ex.id, ex.name);

      var card = document.createElement('article');
      card.className = 'exercise-card';
      card.setAttribute('data-exercise-id', ex.id);

      var badgesHtml = '<span class="tag-pill">' + escapeHtml(ex.muscleGroup) + '</span>';
      if (ex.aiModified) {
        badgesHtml += '<span class="tag-pill ai-badge">Ajustado por Coach IA</span>';
      }
      if (ex.suggestedWeight !== null && ex.suggestedWeight !== undefined) {
        badgesHtml += '<span class="tag-pill weight-badge">Sugerido IA: ' + global.GymStore.formatDecimal(ex.suggestedWeight) + ' kg</span>';
      }

      var aiBannerHtml = '';
      if (ex.aiWeightNote || ex.aiReason) {
        var noteMsg = ex.aiWeightNote || ex.aiReason;
        var srcTxt = (ex.aiSources && ex.aiSources.length) ? ' · Fuente: ' + ex.aiSources.join(', ') : '';
        aiBannerHtml =
          '<div class="ai-inline-banner">' +
            '<span>🤖 ' + escapeHtml(noteMsg + srcTxt) + '</span>' +
            (ex.suggestedWeight !== null && ex.suggestedWeight !== undefined
              ? '<button type="button" class="btn btn-sm btn-accent" data-apply-suggested-weight>Aplicar ' + global.GymStore.formatDecimal(ex.suggestedWeight) + ' kg</button>'
              : '') +
          '</div>';
      }

      var rowsHtml = '';
      for (var s = 0; s < exDraft.sets.length; s++) {
        var row = exDraft.sets[s];
        var prevText = '—';
        if (lastPerf && lastPerf.sets && lastPerf.sets[s]) {
          prevText = global.GymStore.formatDecimal(lastPerf.sets[s].weight) + ' kg × ' + lastPerf.sets[s].reps;
        }
        rowsHtml +=
          '<tr class="' + (row.done ? 'set-done' : '') + '">' +
            '<td class="set-num">S' + (s + 1) + '</td>' +
            '<td class="prev-cell">' + escapeHtml(prevText) + '</td>' +
            '<td>' +
              '<div class="weight-input-wrap">' +
                '<button type="button" class="micro-step-btn" data-step="-1.25" data-set="' + s + '" title="Restar 1.25 kg">-1.25</button>' +
                '<input type="text" inputmode="decimal" class="set-input weight-input" placeholder="' + (ex.suggestedWeight != null ? global.GymStore.formatDecimal(ex.suggestedWeight) : 'ej. 12.5') + '" value="' + escapeHtml(row.weight) + '" data-field="weight" data-set="' + s + '" aria-label="Peso serie ' + (s + 1) + ' en kg" />' +
                '<button type="button" class="micro-step-btn" data-step="1.25" data-set="' + s + '" title="Sumar 1.25 kg">+1.25</button>' +
              '</div>' +
            '</td>' +
            '<td><input type="text" inputmode="numeric" class="set-input reps-input" placeholder="' + escapeHtml(ex.repRange) + '" value="' + escapeHtml(row.reps) + '" data-field="reps" data-set="' + s + '" aria-label="Repeticiones serie ' + (s + 1) + '" /></td>' +
            '<td><input type="text" inputmode="decimal" class="set-input rpe-input" placeholder="' + escapeHtml(ex.targetRpe) + '" value="' + escapeHtml(row.rpe) + '" data-field="rpe" data-set="' + s + '" aria-label="RPE serie ' + (s + 1) + '" /></td>' +
            '<td>' +
              '<label class="check-toggle">' +
                '<input type="checkbox" ' + (row.done ? 'checked' : '') + ' data-field="done" data-set="' + s + '" aria-label="Marcar serie ' + (s + 1) + ' completada" />' +
              '</label>' +
            '</td>' +
          '</tr>';
      }

      var prevHintText = '';
      if (lastPerf && lastPerf.sets && lastPerf.sets.length) {
        prevHintText = 'Última sesión: ' + lastPerf.sets.map(function (ps) {
          return global.GymStore.formatDecimal(ps.weight) + '×' + ps.reps;
        }).slice(0, 3).join(' · ');
      }

      card.innerHTML =
        '<div class="exercise-header">' +
          '<div>' +
            '<div class="exercise-title-row">' +
              '<h3 class="exercise-name">' + escapeHtml(ex.name) + '</h3>' +
              badgesHtml +
            '</div>' +
            '<div class="exercise-meta-line">' +
              '<span>' + ex.sets + ' × ' + escapeHtml(ex.repRange) + '</span>' +
              '<span>Desc: ' + ex.restSec + 's</span>' +
              '<span>RPE ' + escapeHtml(ex.targetRpe) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="exercise-actions">' +
            '<button type="button" class="btn btn-sm btn-ghost hide-on-mobile" data-start-rest="' + ex.restSec + '">⏱ ' + ex.restSec + 's</button>' +
            '<button type="button" class="btn btn-sm btn-tech" data-open-anim>▶ Técnica</button>' +
          '</div>' +
        '</div>' +
        (prevHintText ? '<div class="exercise-prev-hint">' + escapeHtml(prevHintText) + '</div>' : '') +
        aiBannerHtml +
        '<table class="sets-table">' +
          '<thead><tr><th>Serie</th><th>Anterior</th><th>Peso (kg)</th><th>Reps</th><th>RPE</th><th>Hecho</th></tr></thead>' +
          '<tbody>' + rowsHtml + '</tbody>' +
        '</table>' +
        '<div class="exercise-extra-bar">' +
          '<button type="button" class="extra-toggle-btn" data-toggle-extra>＋ RPE / Nota</button>' +
        '</div>' +
        '<div class="extra-drawer">' +
          '<div class="mobile-rpe-row">' +
            '<span>RPE S1:</span>' +
            '<input type="text" inputmode="decimal" class="set-input rpe-input mobile-rpe-s1" placeholder="' + escapeHtml(ex.targetRpe) + '" value="' + escapeHtml((exDraft.sets[0] && exDraft.sets[0].rpe) || '') + '" />' +
            '<button type="button" class="btn btn-sm btn-ghost" data-mobile-rest="' + ex.restSec + '">⏱ Descanso ' + ex.restSec + 's</button>' +
          '</div>' +
          '<div class="exercise-notes-row">' +
            '<input type="text" class="exercise-notes-input" placeholder="Notas del ejercicio (sensaciones, agarre, ajuste...)" value="' + escapeHtml(exDraft.notes || '') + '" />' +
          '</div>' +
        '</div>';

      // Events
      card.querySelector('[data-open-anim]').addEventListener('click', function () {
        global.GymAnimations.open(ex, ex.muscleGroup);
      });
      var startRestBtn = card.querySelector('[data-start-rest]');
      if (startRestBtn) {
        startRestBtn.addEventListener('click', function () {
          startRestTimer(ex.restSec);
        });
      }
      var mobRestBtn = card.querySelector('[data-mobile-rest]');
      if (mobRestBtn) {
        mobRestBtn.addEventListener('click', function () {
          startRestTimer(ex.restSec);
        });
      }
      var extraToggleBtn = card.querySelector('[data-toggle-extra]');
      var extraDrawer = card.querySelector('.extra-drawer');
      if (extraToggleBtn && extraDrawer) {
        extraToggleBtn.addEventListener('click', function () {
          var isOpen = extraDrawer.classList.toggle('open');
          extraToggleBtn.textContent = isOpen ? '－ Ocultar RPE / Nota' : '＋ RPE / Nota';
        });
      }
      var mobRpeS1 = card.querySelector('.mobile-rpe-s1');
      if (mobRpeS1 && exDraft.sets[0]) {
        mobRpeS1.addEventListener('input', function () {
          var clean = global.GymStore.sanitizeDecimalInput(mobRpeS1.value);
          if (clean !== mobRpeS1.value) mobRpeS1.value = clean;
          exDraft.sets[0].rpe = clean;
          var tableRpe = card.querySelector('.rpe-input[data-set="0"]');
          if (tableRpe) tableRpe.value = clean;
          global.GymStore.saveImmediate();
        });
      }
      var applySuggBtn = card.querySelector('[data-apply-suggested-weight]');
      if (applySuggBtn) {
        applySuggBtn.addEventListener('click', function () {
          var wStr = global.GymStore.formatDecimal(ex.suggestedWeight);
          var inputs = card.querySelectorAll('.weight-input');
          for (var k = 0; k < exDraft.sets.length; k++) {
            exDraft.sets[k].weight = wStr;
            if (inputs[k]) inputs[k].value = wStr;
          }
          global.GymStore.saveImmediate();
          updateLiveSummary();
          showToast('Peso sugerido (' + wStr + ' kg) cargado en ' + ex.name);
        });
      }

      var weightInputs = card.querySelectorAll('.weight-input');
      for (var wi = 0; wi < weightInputs.length; wi++) {
        (function (inputEl) {
          var setIdx = Number(inputEl.getAttribute('data-set'));
          inputEl.addEventListener('input', function () {
            var clean = global.GymStore.sanitizeDecimalInput(inputEl.value);
            if (clean !== inputEl.value) inputEl.value = clean;
            exDraft.sets[setIdx].weight = clean;
            global.GymStore.saveImmediate();
            updateLiveSummary();
          });
          inputEl.addEventListener('blur', function () {
            var parsed = global.GymStore.parseDecimal(inputEl.value);
            if (parsed !== null) {
              var formatted = global.GymStore.formatDecimal(parsed);
              inputEl.value = formatted;
              exDraft.sets[setIdx].weight = formatted;
              global.GymStore.saveImmediate();
            }
          });
        })(weightInputs[wi]);
      }

      var stepBtns = card.querySelectorAll('.micro-step-btn');
      for (var sb = 0; sb < stepBtns.length; sb++) {
        (function (btnEl) {
          btnEl.addEventListener('click', function () {
            var setIdx = Number(btnEl.getAttribute('data-set'));
            var delta = Number(btnEl.getAttribute('data-step'));
            var current = global.GymStore.parseDecimal(exDraft.sets[setIdx].weight);
            var base = current !== null ? current : (ex.suggestedWeight || 0);
            var next = Math.max(0, Math.round((base + delta) * 100) / 100);
            var formatted = global.GymStore.formatDecimal(next);
            exDraft.sets[setIdx].weight = formatted;
            var targetInput = card.querySelector('.weight-input[data-set="' + setIdx + '"]');
            if (targetInput) targetInput.value = formatted;
            global.GymStore.saveImmediate();
            updateLiveSummary();
          });
        })(stepBtns[sb]);
      }

      var repsInputs = card.querySelectorAll('.reps-input');
      for (var ri = 0; ri < repsInputs.length; ri++) {
        (function (inputEl) {
          var setIdx = Number(inputEl.getAttribute('data-set'));
          inputEl.addEventListener('input', function () {
            var clean = inputEl.value.replace(/[^0-9]/g, '');
            if (clean !== inputEl.value) inputEl.value = clean;
            exDraft.sets[setIdx].reps = clean;
            global.GymStore.saveImmediate();
            updateLiveSummary();
          });
        })(repsInputs[ri]);
      }

      var rpeInputs = card.querySelectorAll('.rpe-input');
      for (var rpi = 0; rpi < rpeInputs.length; rpi++) {
        (function (inputEl) {
          var setIdx = Number(inputEl.getAttribute('data-set'));
          inputEl.addEventListener('input', function () {
            var clean = global.GymStore.sanitizeDecimalInput(inputEl.value);
            if (clean !== inputEl.value) inputEl.value = clean;
            exDraft.sets[setIdx].rpe = clean;
            global.GymStore.saveImmediate();
          });
        })(rpeInputs[rpi]);
      }

      var doneChecks = card.querySelectorAll('input[data-field="done"]');
      for (var dc = 0; dc < doneChecks.length; dc++) {
        (function (chkEl) {
          var setIdx = Number(chkEl.getAttribute('data-set'));
          chkEl.addEventListener('change', function () {
            exDraft.sets[setIdx].done = chkEl.checked;
            var tr = chkEl.closest('tr');
            if (tr) tr.classList.toggle('set-done', chkEl.checked);
            if (chkEl.checked && !sessionTimerRunning) {
              startSessionTimer();
            }
            global.GymStore.saveImmediate();
            updateLiveSummary();
          });
        })(doneChecks[dc]);
      }

      var noteInput = card.querySelector('.exercise-notes-input');
      noteInput.addEventListener('input', function () {
        exDraft.notes = noteInput.value;
        global.GymStore.saveImmediate();
      });

      exList.appendChild(card);
    });

    updateLiveSummary();
  }

  // DATABASE FOLDER UI (Real folder with JSON + PDFs in Device or Google Drive)
  function renderDbLocationCard() {
    if (!global.GymStorageProvider) return;
    var cfg = global.GymStorageProvider.getConfig();
    var isDrive = cfg.mode === 'gdrive';

    document.getElementById('selectLocalModeBtn').classList.toggle('active', !isDrive);
    document.getElementById('selectDriveModeBtn').classList.toggle('active', isDrive);
    document.getElementById('dbLocalPanel').hidden = isDrive;
    document.getElementById('dbDrivePanel').hidden = !isDrive;

    var nameInput = document.getElementById('dbNameInput');
    if (nameInput && nameInput.value !== cfg.folderName) {
      nameInput.value = cfg.folderName;
    }

    var cidInput = document.getElementById('gdriveClientIdInput');
    if (cidInput && !cidInput.value && cfg.gdrive.clientId) {
      cidInput.value = cfg.gdrive.clientId;
    }

    var folderSupported = global.GymStorageProvider.isFolderPickerSupported();
    var chooseBtn = document.getElementById('chooseDbFolderBtn');
    var syncLocalBtn = document.getElementById('syncLocalFolderBtn');
    if (chooseBtn) chooseBtn.hidden = !folderSupported;
    if (syncLocalBtn) syncLocalBtn.hidden = !folderSupported;

    var badge = document.getElementById('dbStatusBadge');
    if (isDrive) {
      if (global.GymStorageProvider.hasDriveToken()) {
        badge.textContent = 'Google Drive · Conectada';
      } else if (cfg.gdrive.connected) {
        badge.textContent = 'Google Drive · Reconectar sesión';
      } else {
        badge.textContent = 'Google Drive · Sin conectar';
      }
    } else {
      badge.textContent = global.GymStorageProvider.hasLinkedLocalFolder() ? 'Carpeta local · Activa' : 'Dispositivo · Offline';
    }

    var localStatusEl = document.getElementById('dbLocalStatusText');
    if (localStatusEl) {
      localStatusEl.textContent = cfg.local.folderLabel + (cfg.local.lastSyncAt ? ' · Sincronizado: ' + formatDateShort(cfg.local.lastSyncAt) : '');
    }

    var driveStatusEl = document.getElementById('dbDriveStatusText');
    if (driveStatusEl) {
      if (global.GymStorageProvider.hasDriveToken()) {
        driveStatusEl.textContent = 'Carpeta "' + cfg.folderName + '" conectada en Google Drive (JSON + PDFs).' + (cfg.gdrive.lastSyncAt ? ' Última sync: ' + formatDateShort(cfg.gdrive.lastSyncAt) : '');
      } else if (cfg.gdrive.connected) {
        driveStatusEl.textContent = 'Carpeta "' + cfg.folderName + '" configurada. Pulsa "Conectar / Crear carpeta en Drive" para autorizar esta sesión.';
      } else {
        driveStatusEl.textContent = 'Conecta tu cuenta para crear "' + cfg.folderName + '" en Google Drive y guardar allí el JSON y tus PDFs.';
      }
    }

    var docsCount = global.GymKB.getAll().length;
    var sessCount = (global.GymStore.getState().history || []).length;
    global.GymStorageProvider.estimateLocalStorageUsage().then(function (est) {
      var box = document.getElementById('dbUsageSummary');
      if (box) {
        box.textContent = docsCount + ' materiales · ' + sessCount + ' sesiones · ~' + est.usageKb + ' KB en caché local';
      }
    });
  }

  // PWA INSTALL MODAL
  function renderInstallDiagnostics(diag) {
    if (!global.GymPWA) return;
    var d = diag || global.GymPWA.getDiagnostics();
    document.getElementById('installPlatformBadge').textContent = d.platform.label;

    var directWrap = document.getElementById('installDirectWrap');
    if (directWrap) directWrap.hidden = !d.canPromptInstall;

    var items = [
      { label: 'Manifest PWA', ok: d.hasManifest, text: d.hasManifest ? 'Detectado' : 'Faltante' },
      { label: 'Modo Offline (SW)', ok: d.swRegistered, text: d.swRegistered ? 'Activo' : 'Requiere HTTP/HTTPS' },
      { label: 'Icono iPhone (180px)', ok: d.hasAppleIcon, text: d.hasAppleIcon ? 'Listo' : 'Faltante' },
      { label: 'Estado', ok: d.isStandalone || d.isSecureContext, text: d.isStandalone ? 'Instalada' : (d.isSecureContext ? 'Lista para instalar' : 'Requiere HTTPS') }
    ];

    var grid = document.getElementById('installDiagGrid');
    if (grid) {
      grid.innerHTML = items.map(function (it) {
        return '<div class="install-diag-item"><strong>' + escapeHtml(it.label) + ':</strong> ' + (it.ok ? '✓ ' : '⚠ ') + escapeHtml(it.text) + '</div>';
      }).join('');
    }
  }

  function selectInstallOsTab(os) {
    var tabs = document.querySelectorAll('.install-os-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-os') === os);
    }
    document.getElementById('installGuideAndroid').hidden = os !== 'android';
    document.getElementById('installGuideIos').hidden = os !== 'ios';
  }

  function openInstallModal() {
    var d = global.GymPWA ? global.GymPWA.getDiagnostics() : null;
    renderInstallDiagnostics(d);
    if (d && d.platform.id === 'ios') {
      selectInstallOsTab('ios');
    } else {
      selectInstallOsTab('android');
    }
    document.getElementById('installModal').hidden = false;
  }

  // KNOWLEDGE BASE UI
  function renderKbList() {
    var listEl = document.getElementById('kbList');
    var query = (document.getElementById('kbSearchInput').value || '').toLowerCase().trim();
    var cat = document.getElementById('kbFilterCategory').value;
    var docs = global.GymKB.getAll().filter(function (d) {
      if (cat !== 'all' && d.category !== cat) return false;
      if (query) {
        var hay = [d.title, d.author, d.extractedText, d.notes, d.fileName].join(' ').toLowerCase();
        if (hay.indexOf(query) === -1) return false;
      }
      return true;
    });

    listEl.innerHTML = '';
    if (!docs.length) {
      listEl.innerHTML = '<div class="muted small">No hay materiales que coincidan con el filtro.</div>';
      return;
    }

    docs.forEach(function (doc) {
      var el = document.createElement('div');
      el.className = 'kb-item';
      var sizeLabel = doc.fileSize ? Math.max(1, Math.round(doc.fileSize / 1024)) + ' KB' : 'Nota';
      el.innerHTML =
        '<div class="kb-item-top">' +
          '<div>' +
            '<div class="kb-item-title">' + escapeHtml(doc.title) + '</div>' +
            '<div class="kb-item-meta">' + escapeHtml(doc.author) + ' (' + escapeHtml(doc.year) + ') · ' + escapeHtml(doc.category) + ' · ' + escapeHtml(doc.fileName) + ' (' + sizeLabel + ')</div>' +
          '</div>' +
        '</div>' +
        '<div class="kb-item-snippet">' + escapeHtml(doc.extractedText || doc.notes || '') + '</div>' +
        '<div class="kb-item-actions">' +
          '<button type="button" class="btn btn-sm btn-ghost" data-kb-view="' + escapeHtml(doc.id) + '">Ver contenido</button>' +
          '<button type="button" class="btn btn-sm btn-ghost" data-kb-edit="' + escapeHtml(doc.id) + '">Actualizar / Editar</button>' +
          '<button type="button" class="btn btn-sm btn-danger" data-kb-del="' + escapeHtml(doc.id) + '">Eliminar</button>' +
        '</div>';

      el.querySelector('[data-kb-view]').addEventListener('click', function () {
        openKbPreview(doc);
      });
      el.querySelector('[data-kb-edit]').addEventListener('click', function () {
        loadKbDocIntoForm(doc);
      });
      el.querySelector('[data-kb-del]').addEventListener('click', function () {
        global.GymKB.removeDocument(doc.id).then(function () {
          updateNavCounts();
          renderDbLocationCard();
          renderKbList();
          if (global.GymStorageProvider) global.GymStorageProvider.autoMirrorJsonIfActive();
          showToast('Material eliminado de la base de datos.');
        });
      });

      listEl.appendChild(el);
    });
  }

  function loadKbDocIntoForm(doc) {
    document.getElementById('kbEditId').value = doc.id;
    document.getElementById('kbTitleInput').value = doc.title || '';
    document.getElementById('kbCategorySelect').value = doc.category || 'biomecanica';
    document.getElementById('kbAuthorInput').value = doc.author || '';
    document.getElementById('kbYearInput').value = doc.year || '';
    document.getElementById('kbExternalUrlInput').value = doc.externalUrl || '';
    document.getElementById('kbTextInput').value = doc.extractedText || '';
    document.getElementById('kbNotesInput').value = doc.notes || '';
    document.getElementById('kbSelectedFileLabel').textContent = 'Editando: ' + (doc.fileName || doc.title);
    document.getElementById('kbCancelEditBtn').style.display = 'inline-block';
    document.getElementById('kbSubmitBtn').textContent = 'Actualizar Material';
    pendingUploadFile = null;
  }

  function resetKbForm() {
    document.getElementById('kbForm').reset();
    document.getElementById('kbEditId').value = '';
    document.getElementById('kbSelectedFileLabel').textContent = 'Ningún archivo seleccionado';
    document.getElementById('kbCancelEditBtn').style.display = 'none';
    document.getElementById('kbSubmitBtn').textContent = 'Guardar en Base de Conocimiento';
    pendingUploadFile = null;
  }

  function openKbPreview(doc) {
    var modal = document.getElementById('kbPreviewModal');
    document.getElementById('kbPreviewTitle').textContent = doc.title;
    document.getElementById('kbPreviewMeta').textContent = doc.author + ' · ' + doc.year + ' · ' + doc.fileName;
    var body = document.getElementById('kbPreviewBody');
    body.innerHTML = '';

    var isVideo = (doc.mimeType || '').indexOf('video/') === 0 || /\.(mp4|webm|mov)$/i.test(doc.fileName || '');
    var isImg = (doc.mimeType || '').indexOf('image/') === 0 || /\.(png|jpg|jpeg|webp)$/i.test(doc.fileName || '');

    if (isVideo && (doc.binaryBlob || doc.storedPath)) {
      var video = document.createElement('video');
      video.controls = true;
      video.src = doc.binaryBlob ? URL.createObjectURL(doc.binaryBlob) : '/' + doc.storedPath;
      body.appendChild(video);
    } else if (isImg && (doc.binaryBlob || doc.storedPath)) {
      var img = document.createElement('img');
      img.src = doc.binaryBlob ? URL.createObjectURL(doc.binaryBlob) : '/' + doc.storedPath;
      img.alt = doc.title;
      body.appendChild(img);
    }

    if (doc.externalUrl) {
      var link = document.createElement('p');
      link.innerHTML = 'Recurso externo: <a href="' + escapeHtml(doc.externalUrl) + '" target="_blank" rel="noopener noreferrer" style="color: var(--accent);">' + escapeHtml(doc.externalUrl) + '</a>';
      body.appendChild(link);
    }

    var textDiv = document.createElement('div');
    textDiv.textContent = doc.extractedText || '(Sin contenido textual extraído)';
    body.appendChild(textDiv);

    if (doc.notes) {
      var noteP = document.createElement('p');
      noteP.style.marginTop = '12px';
      noteP.style.color = 'var(--accent)';
      noteP.textContent = 'Notas: ' + doc.notes;
      body.appendChild(noteP);
    }
    modal.hidden = false;
  }

  // COACH IA UI
  function runCoachAnalysis() {
    var st = global.GymStore.getState();
    var docs = global.GymKB.getAll();
    var proposals = global.GymCoach.analyze(st, docs);
    st.coachProposals = proposals;
    global.GymStore.saveImmediate();
    updateNavCounts();
    renderCoachPanel();
    if (proposals.length) {
      showToast('Coach IA detectó ' + proposals.length + ' adecuaciones basadas en tu base de datos.');
    } else {
      showToast('Análisis completado: la rutina actual ya está alineada con tu base de datos.');
    }
  }

  function renderCoachPanel() {
    var st = global.GymStore.getState();
    var listEl = document.getElementById('coachProposalsList');
    var applyAllBtn = document.getElementById('applyAllCoachBtn');
    var summaryLabel = document.getElementById('coachSummaryLabel');

    var proposals = st.coachProposals || [];
    var pendingCount = proposals.filter(function (p) { return !p.applied; }).length;
    applyAllBtn.disabled = pendingCount === 0;
    summaryLabel.textContent = proposals.length
      ? proposals.length + ' propuestas (' + pendingCount + ' pendientes)'
      : 'Pulsa "Analizar Base de Datos y Progreso" para generar recomendaciones.';

    listEl.innerHTML = '';
    if (!proposals.length) {
      listEl.innerHTML = '<div class="muted small">Sin propuestas pendientes. Sube nuevos estudios o registra más sesiones y vuelve a analizar.</div>';
    } else {
      proposals.forEach(function (prop) {
        var card = document.createElement('div');
        card.className = 'proposal-card' + (prop.applied ? ' applied' : '');
        card.innerHTML =
          '<div class="proposal-top">' +
            '<span class="tag-pill ' + (prop.type === 'animation_update' || prop.type === 'exercise_swap' ? 'ai-badge' : 'weight-badge') + '">' + escapeHtml(prop.badge) + '</span>' +
            '<span class="muted small">' + (prop.applied ? '✓ Aplicada' : 'Pendiente') + '</span>' +
          '</div>' +
          '<div class="proposal-title">' + escapeHtml(prop.title) + '</div>' +
          '<p class="proposal-desc">' + escapeHtml(prop.description) + '</p>' +
          '<div class="proposal-sources">Fuentes BD: ' + escapeHtml((prop.sources || []).join(' · ')) + '</div>' +
          '<div>' +
            (prop.applied
              ? '<span class="muted small">Ya aplicada a tu rutina.</span>'
              : '<button type="button" class="btn btn-sm btn-primary" data-apply-prop="' + escapeHtml(prop.id) + '">Aplicar esta adecuación</button>') +
          '</div>';

        var applyBtn = card.querySelector('[data-apply-prop]');
        if (applyBtn) {
          applyBtn.addEventListener('click', function () {
            global.GymStore.createSnapshot('Antes de: ' + prop.title);
            if (global.GymCoach.applyProposal(st, prop)) {
              global.GymStore.saveImmediate();
              updateNavCounts();
              renderCoachPanel();
              renderWorkoutPanel();
              showToast('Adecuación aplicada: ' + prop.title);
            }
          });
        }
        listEl.appendChild(card);
      });
    }

    // Chat history
    var chatBox = document.getElementById('coachChatHistory');
    chatBox.innerHTML = '';
    (st.coachChat || []).forEach(function (msg) {
      var div = document.createElement('div');
      div.className = 'chat-msg ' + (msg.role === 'user' ? 'user' : 'assistant');
      div.textContent = msg.text;
      if (msg.sources && msg.sources.length) {
        var sDiv = document.createElement('div');
        sDiv.className = 'chat-sources';
        sDiv.textContent = 'Sustento: ' + msg.sources.join(' · ');
        div.appendChild(sDiv);
      }
      chatBox.appendChild(div);
    });
    chatBox.scrollTop = chatBox.scrollHeight;

    // Snapshots
    var snapBox = document.getElementById('snapshotList');
    snapBox.innerHTML = '';
    (st.snapshots || []).forEach(function (snap, idx) {
      var item = document.createElement('div');
      item.className = 'snapshot-item';
      item.innerHTML =
        '<div>' +
          '<strong>' + escapeHtml(snap.reason) + '</strong>' +
          '<div class="muted small">' + escapeHtml(formatDateShort(snap.createdAt)) + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-restore-snap="' + escapeHtml(snap.id) + '">' + (idx === 0 ? 'Revertir a este punto' : 'Restaurar') + '</button>';

      item.querySelector('[data-restore-snap]').addEventListener('click', function () {
        var restored = global.GymStore.restoreSnapshot(snap.id);
        if (restored) {
          // Re-evaluate proposals against restored state
          st.coachProposals = global.GymCoach.analyze(st, global.GymKB.getAll());
          global.GymStore.saveImmediate();
          updateNavCounts();
          renderCoachPanel();
          renderWorkoutPanel();
          showToast('Rutina restaurada a: ' + restored.reason);
        }
      });
      snapBox.appendChild(item);
    });
  }

  // PROGRESS UI
  function renderProgressPanel() {
    var st = global.GymStore.getState();
    var plannedSets = {
      Pecho: 0, Espalda: 0, Hombros: 0, Cuádriceps: 0, Isquiotibiales: 0, Glúteos: 0, Bíceps: 0, Tríceps: 0, Gemelos: 0, Core: 0
    };
    var completedSets7d = {
      Pecho: 0, Espalda: 0, Hombros: 0, Cuádriceps: 0, Isquiotibiales: 0, Glúteos: 0, Bíceps: 0, Tríceps: 0, Gemelos: 0, Core: 0
    };

    st.routine.days.forEach(function (d) {
      d.exercises.forEach(function (ex) {
        if (Object.prototype.hasOwnProperty.call(plannedSets, ex.muscleGroup)) {
          plannedSets[ex.muscleGroup] += ex.sets;
        }
      });
    });

    var sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    (st.history || []).forEach(function (sess) {
      var ts = Date.parse(sess.date || '') || 0;
      if (ts >= sevenDaysAgo) {
        (sess.exercises || []).forEach(function (ex) {
          if (Object.prototype.hasOwnProperty.call(completedSets7d, ex.muscleGroup)) {
            completedSets7d[ex.muscleGroup] += (ex.sets ? ex.sets.length : 0);
          }
        });
      }
    });

    var barsEl = document.getElementById('muscleVolumeChart');
    barsEl.innerHTML = '';
    Object.keys(plannedSets).forEach(function (group) {
      var doneS = completedSets7d[group];
      var planS = plannedSets[group];
      var pctPlan = Math.min(100, Math.round((planS / 20) * 100));
      var pctDone = Math.min(100, Math.round((doneS / 20) * 100));
      var row = document.createElement('div');
      row.className = 'muscle-row';
      row.innerHTML =
        '<span>' + escapeHtml(group) + '</span>' +
        '<div class="bar-track" title="Completadas: ' + doneS + ' / Planificadas: ' + planS + '">' +
          '<div class="bar-fill-planned" style="width:' + pctPlan + '%"></div>' +
          '<div class="bar-fill" style="width:' + pctDone + '%"></div>' +
        '</div>' +
        '<span class="muted">' + doneS + ' / ' + planS + '</span>';
      barsEl.appendChild(row);
    });

    // Populate exercise selector
    var exNamesMap = {};
    st.routine.days.forEach(function (d) {
      d.exercises.forEach(function (ex) { exNamesMap[ex.name] = true; });
    });
    (st.history || []).forEach(function (sess) {
      (sess.exercises || []).forEach(function (ex) { exNamesMap[ex.name] = true; });
    });

    var sel = document.getElementById('progressExerciseSelect');
    var prevVal = sel.value;
    sel.innerHTML = '';
    Object.keys(exNamesMap).forEach(function (name) {
      var opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      sel.appendChild(opt);
    });
    if (prevVal && exNamesMap[prevVal]) sel.value = prevVal;

    renderExerciseChart(sel.value);

    // History list
    var histBox = document.getElementById('historyList');
    histBox.innerHTML = '';
    if (!st.history.length) {
      histBox.innerHTML = '<div class="muted small">Aún no hay sesiones finalizadas. Tus series en curso se guardan automáticamente como borrador.</div>';
      return;
    }

    st.history.slice().reverse().forEach(function (sess) {
      var item = document.createElement('div');
      item.className = 'history-item';
      var chips = (sess.exercises || []).map(function (ex) {
        var topW = 0;
        ex.sets.forEach(function (s) { if (s.weight > topW) topW = s.weight; });
        return '<div class="history-ex-chip"><strong>' + escapeHtml(ex.name) + '</strong><br>' + ex.sets.length + ' series · Máx ' + global.GymStore.formatDecimal(topW) + ' kg</div>';
      }).join('');

      item.innerHTML =
        '<div class="history-item-top">' +
          '<span>' + escapeHtml(sess.dayLabel) + '</span>' +
          '<span class="muted small">' + escapeHtml(formatDateShort(sess.date)) + ' · ' + sess.completedSets + ' series · ' + global.GymStore.formatDecimal(sess.totalVolume) + ' kg vol.</span>' +
        '</div>' +
        '<div class="history-exercises">' + chips + '</div>';
      histBox.appendChild(item);
    });
  }

  function renderExerciseChart(exerciseName) {
    var st = global.GymStore.getState();
    var box = document.getElementById('exerciseProgressChart');
    var points = [];
    (st.history || []).forEach(function (sess) {
      (sess.exercises || []).forEach(function (ex) {
        if (ex.name === exerciseName && ex.sets && ex.sets.length) {
          var maxW = 0;
          ex.sets.forEach(function (s) { if (s.weight > maxW) maxW = s.weight; });
          points.push({ date: sess.date, weight: maxW });
        }
      });
    });

    if (!points.length) {
      box.innerHTML = '<div class="muted small">Registra y finaliza al menos una sesión con "' + escapeHtml(exerciseName) + '" para ver la gráfica de carga.</div>';
      return;
    }

    var w = 420, h = 160, pad = 28;
    var minW = Math.min.apply(null, points.map(function (p) { return p.weight; }));
    var maxW = Math.max.apply(null, points.map(function (p) { return p.weight; }));
    if (minW === maxW) { minW = Math.max(0, minW - 5); maxW += 5; }

    var coords = points.map(function (pt, idx) {
      var x = points.length === 1 ? w / 2 : pad + (idx / (points.length - 1)) * (w - pad * 2);
      var y = h - pad - ((pt.weight - minW) / (maxW - minW)) * (h - pad * 2);
      return { x: x, y: y, weight: pt.weight };
    });

    var poly = coords.map(function (c) { return c.x.toFixed(1) + ',' + c.y.toFixed(1); }).join(' ');
    var dots = coords.map(function (c) {
      return '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="4.5" fill="#38bdf8" />' +
        '<text x="' + c.x.toFixed(1) + '" y="' + (c.y - 9).toFixed(1) + '" fill="#e2e8f0" font-size="10" text-anchor="middle">' + global.GymStore.formatDecimal(c.weight) + ' kg</text>';
    }).join('');

    box.innerHTML =
      '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;">' +
        '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" stroke="#334155" stroke-width="1" />' +
        (coords.length > 1 ? '<polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="' + poly + '" />' : '') +
        dots +
      '</svg>';
  }

  // TIMERS
  function startSessionTimer() {
    if (sessionTimerRunning) return;
    sessionTimerRunning = true;
    document.getElementById('toggleSessionTimerBtn').textContent = '⏸';
    sessionTimerInterval = setInterval(function () {
      sessionSeconds++;
      document.getElementById('sessionTimerDisplay').textContent = formatMmSs(sessionSeconds);
      var st = global.GymStore.getState();
      var draft = st.drafts[st.activeDayId];
      if (draft) {
        draft.elapsedSec = sessionSeconds;
        if (sessionSeconds % 5 === 0) global.GymStore.saveImmediate();
      }
    }, 1000);
  }

  function pauseSessionTimer() {
    sessionTimerRunning = false;
    document.getElementById('toggleSessionTimerBtn').textContent = '▶';
    if (sessionTimerInterval) clearInterval(sessionTimerInterval);
  }

  function startRestTimer(seconds) {
    if (restTimerInterval) clearInterval(restTimerInterval);
    restSeconds = seconds;
    document.getElementById('restTimerDisplay').textContent = formatMmSs(restSeconds);
    restTimerInterval = setInterval(function () {
      restSeconds--;
      if (restSeconds <= 0) {
        clearInterval(restTimerInterval);
        restTimerInterval = null;
        document.getElementById('restTimerDisplay').textContent = '00:00';
        showToast('Descanso completado. ¡Siguiente serie!');
      } else {
        document.getElementById('restTimerDisplay').textContent = formatMmSs(restSeconds);
      }
    }, 1000);
  }

  function bindGlobalEvents() {
    var navTabs = document.querySelectorAll('.nav-tab');
    for (var i = 0; i < navTabs.length; i++) {
      navTabs[i].addEventListener('click', function () {
        setActiveTab(this.getAttribute('data-tab'));
      });
    }
    var mobNavBtns = document.querySelectorAll('.bottom-nav-btn');
    for (var m = 0; m < mobNavBtns.length; m++) {
      mobNavBtns[m].addEventListener('click', function () {
        setActiveTab(this.getAttribute('data-tab'));
      });
    }

    // Install Modal events
    document.getElementById('openInstallModalBtn').addEventListener('click', openInstallModal);
    document.getElementById('openInstallFromProgressBtn').addEventListener('click', openInstallModal);
    var openWizBtn = document.getElementById('openWizardFromProgressBtn');
    if (openWizBtn) {
      openWizBtn.addEventListener('click', function () {
        if (global.GymOnboarding) global.GymOnboarding.open(1);
      });
    }
    document.getElementById('closeInstallModalBtn').addEventListener('click', function () {
      document.getElementById('installModal').hidden = true;
    });
    document.getElementById('installModal').addEventListener('click', function (e) {
      if (e.target.id === 'installModal') document.getElementById('installModal').hidden = true;
    });
    var osTabs = document.querySelectorAll('.install-os-tab');
    for (var ot = 0; ot < osTabs.length; ot++) {
      osTabs[ot].addEventListener('click', function () {
        selectInstallOsTab(this.getAttribute('data-os'));
      });
    }
    document.getElementById('triggerNativeInstallBtn').addEventListener('click', function () {
      if (!global.GymPWA) return;
      global.GymPWA.triggerNativeInstall().then(function (choice) {
        if (choice && choice.outcome === 'accepted') {
          showToast('¡GymTrack instalada en tu dispositivo!');
          document.getElementById('installModal').hidden = true;
        }
      });
    });

    // Database Folder events (Local Folder or Google Drive Folder with JSON + PDFs)
    document.getElementById('selectLocalModeBtn').addEventListener('click', function () {
      global.GymStorageProvider.setMode('local');
      renderDbLocationCard();
      showToast('Modo cambiado a Carpeta en Dispositivo.');
    });
    document.getElementById('selectDriveModeBtn').addEventListener('click', function () {
      global.GymStorageProvider.setMode('gdrive');
      renderDbLocationCard();
      showToast('Modo cambiado a Carpeta en Google Drive.');
    });
    document.getElementById('dbNameInput').addEventListener('input', function () {
      global.GymStorageProvider.setFolderName(this.value);
    });
    document.getElementById('gdriveClientIdInput').addEventListener('input', function () {
      global.GymStorageProvider.setDriveClientId(this.value);
    });
    document.getElementById('chooseDbFolderBtn').addEventListener('click', function () {
      global.GymStorageProvider.chooseLocalFolder()
        .then(function (res) {
          updateNavCounts();
          renderDbLocationCard();
          renderKbList();
          if (res.importedCount + res.updatedCount > 0) runCoachAnalysis();
          showToast('Carpeta "' + res.folderName + '" vinculada (JSON + PDFs).');
        })
        .catch(function (err) {
          showToast(err.message || 'No se seleccionó ninguna carpeta.');
        });
    });
    document.getElementById('syncLocalFolderBtn').addEventListener('click', function () {
      global.GymStorageProvider.syncLocalFolder()
        .then(function (res) {
          updateNavCounts();
          renderDbLocationCard();
          renderKbList();
          if (res.importedCount + res.updatedCount > 0) {
            runCoachAnalysis();
            showToast('Carpeta "' + res.folderName + '": ' + res.importedCount + ' nuevos, ' + res.updatedCount + ' actualizados.');
          } else {
            showToast('Carpeta "' + res.folderName + '" sincronizada.');
          }
        })
        .catch(function (err) {
          showToast(err.message || 'No se pudo sincronizar la carpeta local.');
        });
    });
    document.getElementById('connectDriveFolderBtn').addEventListener('click', function () {
      var cid = document.getElementById('gdriveClientIdInput').value;
      global.GymStorageProvider.connectGoogleDrive(cid)
        .then(function (res) {
          if (res && res.redirecting) return;
          updateNavCounts();
          renderDbLocationCard();
          renderKbList();
          if (res && res.importedCount > 0) runCoachAnalysis();
          showToast('Carpeta "' + res.folderName + '" conectada y sincronizada en Google Drive.');
        })
        .catch(function (err) {
          showToast(err.message || 'No se pudo conectar con Google Drive.');
          var det = document.getElementById('gdriveSetupDetails');
          if (det) det.open = true;
        });
    });
    document.getElementById('syncDriveFolderBtn').addEventListener('click', function () {
      global.GymStorageProvider.syncActiveFolder()
        .then(function (res) {
          if (res && res.redirecting) return;
          updateNavCounts();
          renderDbLocationCard();
          renderKbList();
          if (res && res.importedCount > 0) runCoachAnalysis();
          showToast('Carpeta Drive "' + res.folderName + '" sincronizada (' + res.importedCount + ' descargados, ' + res.uploadedCount + ' subidos).');
        })
        .catch(function (err) {
          showToast(err.message || 'Conecta tu carpeta de Google Drive primero.');
        });
    });
    function handleQuickSaveClick() {
      global.GymStorageProvider.saveOrShareDatabaseFile()
        .then(function (res) {
          renderDbLocationCard();
          if (res.mode === 'share') {
            showToast('Elige Google Drive o Archivos para guardar ' + res.fileName);
          } else {
            showToast('Copia guardada: ' + res.fileName + ' (' + res.sizeKb + ' KB)');
          }
        })
        .catch(function () {
          showToast('Guardado cancelado.');
        });
    }
    document.getElementById('saveDbFileBtn').addEventListener('click', handleQuickSaveClick);
    document.getElementById('shareQuickDriveBtn').addEventListener('click', handleQuickSaveClick);
    document.getElementById('importDbPackageInput').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      f.text().then(function (txt) {
        return global.GymStorageProvider.restoreFullPackage(JSON.parse(txt));
      }).then(function (stats) {
        updateNavCounts();
        renderDbLocationCard();
        renderKbList();
        renderWorkoutPanel();
        renderCoachPanel();
        renderProgressPanel();
        showToast('Base de datos cargada (' + stats.documentsCount + ' materiales, ' + stats.historyCount + ' sesiones).');
      }).catch(function (err) {
        showToast(err.message || 'Error al abrir el archivo de base de datos.');
      });
      this.value = '';
    });

    document.getElementById('toggleSessionTimerBtn').addEventListener('click', function () {
      if (sessionTimerRunning) pauseSessionTimer(); else startSessionTimer();
    });
    document.getElementById('resetSessionTimerBtn').addEventListener('click', function () {
      pauseSessionTimer();
      sessionSeconds = 0;
      document.getElementById('sessionTimerDisplay').textContent = '00:00';
    });

    var restBtns = document.querySelectorAll('[data-rest]');
    for (var r = 0; r < restBtns.length; r++) {
      restBtns[r].addEventListener('click', function () {
        startRestTimer(Number(this.getAttribute('data-rest')));
      });
    }

    document.getElementById('finishWorkoutBtn').addEventListener('click', function () {
      var st = global.GymStore.getState();
      var res = global.GymStore.finishWorkout(st.activeDayId, sessionSeconds);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      pauseSessionTimer();
      sessionSeconds = 0;
      document.getElementById('sessionTimerDisplay').textContent = '00:00';
      updateNavCounts();
      renderWorkoutPanel();
      if (global.GymStorageProvider) global.GymStorageProvider.autoMirrorJsonIfActive();
      var sWord = res.session.completedSets === 1 ? 'serie' : 'series';
      showToast('Sesión guardada en historial (' + res.session.completedSets + ' ' + sWord + ' · ' + global.GymStore.formatDecimal(res.session.totalVolume) + ' kg)');
    });

    document.getElementById('clearDraftBtn').addEventListener('click', function () {
      var st = global.GymStore.getState();
      global.GymStore.clearDayDraft(st.activeDayId);
      renderWorkoutPanel();
      showToast('Borrador del día reiniciado.');
    });

    // KB Dropzone & Form
    var fileInput = document.getElementById('kbFileInput');
    var dropzone = document.getElementById('kbDropzone');

    function detectAuthorAndYear(fileName, text) {
      var combined = (fileName + ' ' + (text || '').slice(0, 400));
      var authorMatch = combined.match(/\b(Maeo|Kubo|Schoenfeld|Helms|Zourdos|Jeffreys|McGowan)\b/i);
      var yearMatch = combined.match(/\b(20\d{2}|199\d)\b/);
      return {
        author: authorMatch ? authorMatch[1] + ' et al.' : '',
        year: yearMatch ? yearMatch[1] : ''
      };
    }

    function handleSelectedFile(file) {
      if (!file) return;
      pendingUploadFile = file;
      document.getElementById('kbSelectedFileLabel').textContent = 'Archivo listo: ' + file.name + ' (' + Math.max(1, Math.round(file.size / 1024)) + ' KB)';
      if (!document.getElementById('kbTitleInput').value.trim()) {
        document.getElementById('kbTitleInput').value = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      }
      global.GymKB.extractFileContent(file).then(function (info) {
        if (info && info.extractedText) {
          document.getElementById('kbTextInput').value = info.extractedText;
        }
        var meta = detectAuthorAndYear(file.name, info ? info.extractedText : '');
        if (meta.author && !document.getElementById('kbAuthorInput').value.trim()) {
          document.getElementById('kbAuthorInput').value = meta.author;
        }
        if (meta.year && !document.getElementById('kbYearInput').value.trim()) {
          document.getElementById('kbYearInput').value = meta.year;
        }
      });
    }

    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) {
        handleSelectedFile(fileInput.files[0]);
      }
    });

    dropzone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', function () {
      dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleSelectedFile(e.dataTransfer.files[0]);
      }
    });

    document.getElementById('kbCancelEditBtn').addEventListener('click', resetKbForm);

    document.getElementById('kbForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: document.getElementById('kbEditId').value || null,
        title: document.getElementById('kbTitleInput').value,
        category: document.getElementById('kbCategorySelect').value,
        author: document.getElementById('kbAuthorInput').value,
        year: document.getElementById('kbYearInput').value,
        externalUrl: document.getElementById('kbExternalUrlInput').value,
        extractedText: document.getElementById('kbTextInput').value,
        notes: document.getElementById('kbNotesInput').value
      };
      var fileToSync = pendingUploadFile;
      global.GymKB.saveDocument(payload, fileToSync).then(function (saved) {
        resetKbForm();
        updateNavCounts();
        renderDbLocationCard();
        renderKbList();
        if (global.GymStorageProvider) {
          global.GymStorageProvider.saveDocumentToActiveFolder(saved, fileToSync || saved.binaryBlob).then(function (syncRes) {
            renderDbLocationCard();
            if (syncRes && syncRes.savedIn === 'gdrive') {
              showToast('Guardado en app y subido a carpeta Drive "' + syncRes.folderName + '": ' + saved.fileName);
            } else if (syncRes && syncRes.savedIn === 'local-folder') {
              showToast('Guardado en app y en carpeta "' + syncRes.folderName + '": ' + saved.fileName);
            } else {
              showToast('Material guardado en Base de Conocimiento: ' + saved.title);
            }
          });
        } else {
          showToast('Material guardado en Base de Conocimiento: ' + saved.title);
        }
      });
    });

    document.getElementById('kbSearchInput').addEventListener('input', renderKbList);
    document.getElementById('kbFilterCategory').addEventListener('change', renderKbList);

    document.getElementById('closeKbPreviewBtn').addEventListener('click', function () {
      document.getElementById('kbPreviewModal').hidden = true;
    });

    // Coach IA buttons
    document.getElementById('runCoachAnalysisBtn').addEventListener('click', runCoachAnalysis);

    document.getElementById('applyAllCoachBtn').addEventListener('click', function () {
      var st = global.GymStore.getState();
      var pending = (st.coachProposals || []).filter(function (p) { return !p.applied; });
      if (!pending.length) return;
      global.GymStore.createSnapshot('Antes de aplicar ' + pending.length + ' adecuaciones IA');
      var count = 0;
      pending.forEach(function (prop) {
        if (global.GymCoach.applyProposal(st, prop)) count++;
      });
      global.GymStore.saveImmediate();
      updateNavCounts();
      renderCoachPanel();
      renderWorkoutPanel();
      showToast('Se aplicaron ' + count + ' adecuaciones de la Coach IA.');
    });

    document.getElementById('coachChatForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('coachChatInput');
      var q = input.value.trim();
      if (!q) return;
      var st = global.GymStore.getState();
      st.coachChat.push({ role: 'user', text: q });
      var ans = global.GymCoach.answerQuestion(q, st, global.GymKB.getAll());
      st.coachChat.push(ans);
      input.value = '';
      global.GymStore.saveImmediate();
      renderCoachPanel();
    });

    document.getElementById('progressExerciseSelect').addEventListener('change', function () {
      renderExerciseChart(this.value);
    });

    document.getElementById('exportDataBtn').addEventListener('click', function () {
      var st = global.GymStore.getState();
      var blob = new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'gymtrack-export.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('resetTrainingDataBtn').addEventListener('click', function () {
      global.GymStore.resetUserTrainingDataKeepKbReady();
      pauseSessionTimer();
      sessionSeconds = 0;
      document.getElementById('sessionTimerDisplay').textContent = '00:00';
      updateNavCounts();
      renderWorkoutPanel();
      renderProgressPanel();
      renderCoachPanel();
      showToast('Historial y borradores reiniciados. Base de Conocimiento intacta.');
    });
  }

  function applyResponsiveDefaults() {
    var isMobile = global.innerWidth <= 680;
    var idsToCollapseOnMobile = ['warmupDetails', 'kbExtraFieldsDetails', 'coachRollbackDetails'];
    idsToCollapseOnMobile.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        if (isMobile) el.removeAttribute('open');
        else el.setAttribute('open', '');
      }
    });
  }

  function bootstrap() {
    global.GymAnimations.initModalEvents();
    global.GymStore.onSave(updateSaveIndicator);
    applyResponsiveDefaults();
    bindGlobalEvents();

    if (global.GymPWA) {
      global.GymPWA.init(renderInstallDiagnostics);
    }

    global.GymStore.init().then(function () {
      return global.GymKB.init();
    }).then(function () {
      var oauthCheck = global.GymStorageProvider
        ? global.GymStorageProvider.handleOAuthRedirectOnLoad()
        : Promise.resolve(null);
      return oauthCheck.then(function (syncRes) {
        var st = global.GymStore.getState();
        var activeDraft = st.drafts[st.activeDayId];
        sessionSeconds = (activeDraft && typeof activeDraft.elapsedSec === 'number') ? activeDraft.elapsedSec : 0;
        document.getElementById('sessionTimerDisplay').textContent = formatMmSs(sessionSeconds);
        updateSaveIndicator(st.lastSavedAt);
        updateNavCounts();
        renderDbLocationCard();
        renderWorkoutPanel();
        setActiveTab(st.activeTab || 'workout');
        var returnedFromDrive = !!(syncRes && syncRes.mode === 'gdrive');
        if (returnedFromDrive) {
          if (syncRes.importedCount > 0) runCoachAnalysis();
          showToast('Carpeta Google Drive "' + syncRes.folderName + '" conectada y sincronizada.');
        }
        if (global.GymOnboarding) {
          global.GymOnboarding.init({
            returnedFromDriveOAuth: returnedFromDrive,
            onStatusChange: renderDbLocationCard,
            onToast: showToast
          });
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})(window);
