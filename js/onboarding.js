(function (global) {
  'use strict';

  var ONBOARDING_KEY = 'gymtrack_onboarding_done_v1';
  var currentStep = 1;
  var callbacks = {
    onStatusChange: null,
    onToast: null
  };

  function toast(msg) {
    if (typeof callbacks.onToast === 'function') callbacks.onToast(msg);
  }

  function markCompleted() {
    try {
      global.localStorage.setItem(ONBOARDING_KEY, '1');
    } catch (e) {}
  }

  function isCompleted() {
    try {
      return global.localStorage.getItem(ONBOARDING_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function copyValue(inputId, label) {
    var el = document.getElementById(inputId);
    if (!el) return;
    var val = el.value || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(function () {
        toast(label + ' copiado al portapapeles.');
      }).catch(function () {
        el.select();
        toast('Selecciona y copia el texto manualmente.');
      });
    } else {
      el.select();
      try { document.execCommand('copy'); toast(label + ' copiado.'); } catch (e) {}
    }
  }

  function syncStep2View() {
    if (!global.GymStorageProvider) return;
    var cfg = global.GymStorageProvider.getConfig();
    var isDrive = cfg.mode === 'gdrive';

    document.getElementById('wizModeLocalBtn').classList.toggle('active', !isDrive);
    document.getElementById('wizModeDriveBtn').classList.toggle('active', isDrive);
    document.getElementById('wizDriveBox').hidden = !isDrive;

    var folderInput = document.getElementById('wizFolderNameInput');
    if (folderInput && folderInput.value !== cfg.folderName) {
      folderInput.value = cfg.folderName;
    }

    var cidInput = document.getElementById('wizClientIdInput');
    if (cidInput && !cidInput.value && cfg.gdrive.clientId) {
      cidInput.value = cfg.gdrive.clientId;
    }

    var originUrl = (global.location && global.location.origin && global.location.origin !== 'null')
      ? global.location.origin
      : 'https://<tu-usuario>.github.io';
    var fullRedirectUrl = originUrl + ((global.location && global.location.pathname) || '/');
    document.getElementById('wizOriginCopyInput').value = originUrl;
    document.getElementById('wizRedirectCopyInput').value = fullRedirectUrl;

    var hasCid = !!(cidInput && cidInput.value.trim()) || !!cfg.gdrive.clientId;
    document.getElementById('wizDriveSetupGuide').hidden = hasCid;

    var statusEl = document.getElementById('wizDriveStatusText');
    if (global.GymStorageProvider.hasDriveToken()) {
      statusEl.textContent = '✅ Carpeta "' + cfg.folderName + '" conectada y sincronizada en Google Drive.';
    } else if (hasCid) {
      statusEl.textContent = 'Listo para autorizar "' + cfg.folderName + '" en Google Drive en el siguiente toque.';
    } else {
      statusEl.textContent = 'Pega tu Client ID arriba (se hace 1 sola vez) y luego toca Autorizar.';
    }
  }

  function syncStep3View() {
    var diag = global.GymPWA ? global.GymPWA.getDiagnostics() : { platform: { id: 'desktop', label: 'Navegador' }, isStandalone: false, canPromptInstall: false };
    var pId = diag.platform.id;

    document.getElementById('wizInstallAlreadyBox').hidden = !diag.isStandalone;
    document.getElementById('wizInstallAndroidBox').hidden = diag.isStandalone || !diag.canPromptInstall;
    document.getElementById('wizInstallIosBox').hidden = diag.isStandalone || (pId !== 'ios');
    document.getElementById('wizInstallGenericBox').hidden = diag.isStandalone || diag.canPromptInstall || (pId === 'ios');
  }

  function goToStep(stepNum) {
    currentStep = stepNum;
    for (var i = 1; i <= 3; i++) {
      var panel = document.getElementById('wizStep' + i);
      var pill = document.querySelector('.wiz-step-pill[data-wiz-step="' + i + '"]');
      if (panel) panel.hidden = i !== stepNum;
      if (pill) {
        pill.classList.toggle('active', i === stepNum);
        pill.classList.toggle('done', i < stepNum);
      }
    }
    if (stepNum === 2) syncStep2View();
    if (stepNum === 3) syncStep3View();
  }

  function open(step) {
    var diag = global.GymPWA ? global.GymPWA.getDiagnostics() : { platform: { label: 'Navegador' } };
    var platBadge = document.getElementById('wizPlatformBadge');
    if (platBadge) platBadge.textContent = diag.platform.label;
    goToStep(step || 1);
    document.getElementById('setupWizardModal').hidden = false;
  }

  function close() {
    document.getElementById('setupWizardModal').hidden = true;
  }

  function bindEvents() {
    document.getElementById('wizQuickStartBtn').addEventListener('click', function () {
      goToStep(2);
    });

    document.getElementById('wizManualSkipBtn').addEventListener('click', function () {
      markCompleted();
      close();
      toast('Puedes abrir este asistente cuando quieras desde la pestaña Progreso.');
    });

    document.getElementById('wizCloseBtn').addEventListener('click', function () {
      markCompleted();
      close();
    });

    document.getElementById('wizModeLocalBtn').addEventListener('click', function () {
      global.GymStorageProvider.setMode('local');
      syncStep2View();
      if (typeof callbacks.onStatusChange === 'function') callbacks.onStatusChange();
    });

    document.getElementById('wizModeDriveBtn').addEventListener('click', function () {
      global.GymStorageProvider.setMode('gdrive');
      syncStep2View();
      if (typeof callbacks.onStatusChange === 'function') callbacks.onStatusChange();
    });

    document.getElementById('wizFolderNameInput').addEventListener('input', function () {
      global.GymStorageProvider.setFolderName(this.value);
    });

    document.getElementById('wizClientIdInput').addEventListener('input', function () {
      global.GymStorageProvider.setDriveClientId(this.value);
      syncStep2View();
    });

    document.getElementById('wizCopyOriginBtn').addEventListener('click', function () {
      copyValue('wizOriginCopyInput', 'Origen autorizado');
    });

    document.getElementById('wizCopyRedirectBtn').addEventListener('click', function () {
      copyValue('wizRedirectCopyInput', 'URI de redirección');
    });

    document.getElementById('wizAuthorizeDriveBtn').addEventListener('click', function () {
      var cid = document.getElementById('wizClientIdInput').value;
      // Save progress in case mobile OAuth redirects away and returns
      markCompleted();
      global.GymStorageProvider.connectGoogleDrive(cid)
        .then(function (res) {
          if (res && res.redirecting) return;
          syncStep2View();
          if (typeof callbacks.onStatusChange === 'function') callbacks.onStatusChange();
          toast('Carpeta "' + res.folderName + '" creada y sincronizada en Google Drive.');
          goToStep(3);
        })
        .catch(function (err) {
          document.getElementById('wizDriveSetupGuide').hidden = false;
          toast(err.message || 'Ingresa un Google OAuth Client ID válido para continuar.');
        });
    });

    document.getElementById('wizBackTo1Btn').addEventListener('click', function () {
      goToStep(1);
    });
    document.getElementById('wizNextTo3Btn').addEventListener('click', function () {
      goToStep(3);
    });
    document.getElementById('wizBackTo2Btn').addEventListener('click', function () {
      goToStep(2);
    });

    document.getElementById('wizNativeInstallBtn').addEventListener('click', function () {
      if (!global.GymPWA) return;
      global.GymPWA.triggerNativeInstall().then(function (choice) {
        if (choice && choice.outcome === 'accepted') {
          toast('¡GymTrack instalada en tu pantalla de inicio!');
          syncStep3View();
        }
      });
    });

    document.getElementById('wizShowIosPreviewBtn').addEventListener('click', function () {
      document.getElementById('wizInstallIosBox').hidden = false;
      document.getElementById('wizInstallGenericBox').hidden = true;
    });

    document.getElementById('wizFinishBtn').addEventListener('click', function () {
      markCompleted();
      close();
      if (typeof callbacks.onStatusChange === 'function') callbacks.onStatusChange();
      toast('¡Todo listo! Tu rutina de 4 días y tu base de datos están preparadas.');
    });
  }

  function init(opts) {
    if (opts) {
      callbacks.onStatusChange = opts.onStatusChange || null;
      callbacks.onToast = opts.onToast || null;
    }
    bindEvents();

    // If returning from mobile Google Drive OAuth redirect, jump straight to Install step
    if (opts && opts.returnedFromDriveOAuth) {
      markCompleted();
      open(3);
      return;
    }

    if (!isCompleted()) {
      open(1);
    }
  }

  global.GymOnboarding = {
    init: init,
    open: open,
    close: close
  };
})(window);
