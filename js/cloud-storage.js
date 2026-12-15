(function (global) {
  'use strict';

  // Opcional: si pegas aquí tu Google OAuth Client ID antes de subir a GitHub Pages,
  // todos tus dispositivos (PC, iPhone, Samsung) conectarán con Drive sin volver a escribirlo.
  var DEFAULT_GOOGLE_CLIENT_ID = '';

  var CONFIG_KEY = 'gymtrack_storage_config_v1';
  var DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
  var DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
  var DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
  var DB_JSON_NAME = 'gymtrack-database.json';

  var config = null;
  var localDirHandle = null;
  var driveAccessToken = null;
  var gisLoading = null;

  function defaultConfig() {
    return {
      mode: 'local', // 'local' | 'gdrive'
      folderName: 'GymTrack_DB',
      local: {
        folderLabel: 'Memoria interna del dispositivo (offline)',
        lastSyncAt: null
      },
      gdrive: {
        clientId: DEFAULT_GOOGLE_CLIENT_ID,
        folderId: '',
        connected: false,
        lastSyncAt: null
      }
    };
  }

  function loadConfig() {
    if (config) return config;
    try {
      var raw = global.localStorage.getItem(CONFIG_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        var d = defaultConfig();
        config = {
          mode: p.mode === 'gdrive' ? 'gdrive' : 'local',
          folderName: (p.folderName || p.dbName || d.folderName).trim(),
          local: Object.assign({}, d.local, p.local || {}),
          gdrive: Object.assign({}, d.gdrive, p.gdrive || {})
        };
        if (!config.gdrive.clientId && DEFAULT_GOOGLE_CLIENT_ID) {
          config.gdrive.clientId = DEFAULT_GOOGLE_CLIENT_ID;
        }
        return config;
      }
    } catch (e) {}
    config = defaultConfig();
    return config;
  }

  function saveConfig(next) {
    if (next) config = next;
    try {
      global.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch (e) {}
    return config;
  }

  function getConfig() {
    return loadConfig();
  }

  function setMode(mode) {
    var cfg = loadConfig();
    cfg.mode = mode === 'gdrive' ? 'gdrive' : 'local';
    return saveConfig(cfg);
  }

  function setFolderName(name) {
    var cfg = loadConfig();
    var clean = (name || '').trim();
    if (clean) {
      if (clean !== cfg.folderName) {
        cfg.gdrive.folderId = '';
      }
      cfg.folderName = clean;
    }
    return saveConfig(cfg);
  }

  function setDriveClientId(cid) {
    var cfg = loadConfig();
    cfg.gdrive.clientId = (cid || '').trim();
    return saveConfig(cfg);
  }

  function isFolderPickerSupported() {
    return typeof global.showDirectoryPicker === 'function';
  }

  function hasLinkedLocalFolder() {
    return !!localDirHandle;
  }

  function hasDriveToken() {
    return !!driveAccessToken;
  }

  function isImportableKbFile(name) {
    var lower = String(name || '').toLowerCase();
    if (!lower) return false;
    if (lower === DB_JSON_NAME || /\.gymtrack\.json$/i.test(lower)) return false;
    if (lower === 'manifest.json' || lower === 'gymtrack-state.json') return false;
    return /\.(pdf|txt|md|json|csv|mp4|webm|mov|png|jpg|jpeg|webp)$/.test(lower);
  }

  function sanitizeFileName(name) {
    return String(name || 'archivo.bin').replace(/[^a-zA-Z0-9._-]/g, '_');
  }

  function detectMetaFromNameAndText(fileName, text, folderLabel) {
    var combined = fileName + ' ' + String(text || '').slice(0, 400);
    var authorMatch = combined.match(/\b(Maeo|Kubo|Schoenfeld|Helms|Zourdos|Jeffreys|McGowan)\b/i);
    var yearMatch = combined.match(/\b(20\d{2}|199\d)\b/);
    var lower = combined.toLowerCase();
    var category = 'biomecanica';
    if (/\.(mp4|webm|mov)$/i.test(fileName)) category = 'video';
    else if (/hipertrof|volume|longitud|hypertrophy/.test(lower)) category = 'hipertrofia';
    else if (/rpe|rir|autoreg|progres/.test(lower)) category = 'autoregulacion';
    else if (/ramp|calent|warm|movil/.test(lower)) category = 'calentamiento';
    else if (/manual|libro|book/.test(lower)) category = 'manual';

    return {
      author: authorMatch ? (authorMatch[1] + ' et al.') : 'Importado de carpeta',
      year: yearMatch ? yearMatch[1] : String(new Date().getFullYear()),
      category: category,
      notes: 'Sincronizado desde ' + (folderLabel || 'carpeta')
    };
  }

  function buildFullPackage() {
    var cfg = loadConfig();
    var state = global.GymStore.getState();
    var docs = global.GymKB.getAll().map(function (d) {
      return {
        id: d.id,
        title: d.title,
        author: d.author,
        year: d.year,
        category: d.category,
        fileName: d.fileName,
        mimeType: d.mimeType,
        fileSize: d.fileSize,
        extractedText: d.extractedText,
        notes: d.notes,
        externalUrl: d.externalUrl || '',
        driveFileId: d.driveFileId || null,
        updatedAt: d.updatedAt
      };
    });
    return {
      format: 'gymtrack-db-package',
      version: 5,
      dbName: cfg.folderName,
      exportedAt: new Date().toISOString(),
      state: state,
      documents: docs
    };
  }

  function restoreFullPackage(pkg) {
    if (!pkg || pkg.format !== 'gymtrack-db-package' || !pkg.state || !Array.isArray(pkg.documents)) {
      return Promise.reject(new Error('El archivo no es un respaldo válido de GymTrack (.json).'));
    }
    var st = global.GymStore.getState();
    var restoredState = global.GymStore.ensureDraftIntegrity(pkg.state);
    for (var k in st) {
      if (Object.prototype.hasOwnProperty.call(st, k)) delete st[k];
    }
    for (var rk in restoredState) {
      if (Object.prototype.hasOwnProperty.call(restoredState, rk)) st[rk] = restoredState[rk];
    }
    global.GymStore.saveImmediate();

    var tasks = pkg.documents.map(function (doc) {
      return global.GymKB.saveDocument(doc, null);
    });
    return Promise.all(tasks).then(function () {
      var cfg = loadConfig();
      if (pkg.dbName) cfg.folderName = pkg.dbName;
      cfg.local.lastSyncAt = new Date().toISOString();
      saveConfig(cfg);
      return {
        documentsCount: pkg.documents.length,
        historyCount: (st.history || []).length
      };
    });
  }

  // =====================================================================
  // 1. CARPETA LOCAL EN DISPOSITIVO (PC / Drive de escritorio)
  // =====================================================================
  function writeJsonToLocalFolder(dirHandle) {
    var target = dirHandle || localDirHandle;
    if (!target) return Promise.resolve(null);
    var pkg = buildFullPackage();
    var jsonStr = JSON.stringify(pkg, null, 2);
    return target.getFileHandle(DB_JSON_NAME, { create: true }).then(function (fh) {
      return fh.createWritable();
    }).then(function (w) {
      return w.write(jsonStr).then(function () { return w.close(); });
    }).then(function () {
      var cfg = loadConfig();
      cfg.local.lastSyncAt = new Date().toISOString();
      saveConfig(cfg);
      return { folderName: target.name, jsonName: DB_JSON_NAME, sizeKb: Math.max(1, Math.round(jsonStr.length / 1024)) };
    });
  }

  function writeBinaryToLocalFolder(dirHandle, file) {
    if (!dirHandle || !file) return Promise.resolve(null);
    return dirHandle.getDirectoryHandle('materiales', { create: true }).then(function (subDir) {
      var safe = sanitizeFileName(file.name);
      return subDir.getFileHandle(safe, { create: true }).then(function (fh) {
        return fh.createWritable();
      }).then(function (w) {
        return file.arrayBuffer().then(function (buf) {
          return w.write(buf);
        }).then(function () {
          return w.close();
        });
      });
    });
  }

  function chooseLocalFolder() {
    if (!isFolderPickerSupported()) {
      return Promise.reject(new Error('Tu navegador móvil no permite fijar carpetas locales continuas. Usa "Carpeta en Google Drive" o "Guardar copia".'));
    }
    return global.showDirectoryPicker({ mode: 'readwrite' }).then(function (dirHandle) {
      localDirHandle = dirHandle;
      var cfg = loadConfig();
      cfg.mode = 'local';
      cfg.local.folderLabel = 'Carpeta: ' + dirHandle.name + ' (JSON + subcarpeta materiales/)';
      saveConfig(cfg);
      return syncLocalFolder();
    });
  }

  function collectFilesInDir(dirHandle) {
    var iter = dirHandle.values();
    var found = [];
    function nextStep() {
      return iter.next().then(function (res) {
        if (res.done) return found;
        var entry = res.value;
        if (entry && entry.kind === 'file' && isImportableKbFile(entry.name)) {
          return entry.getFile().then(function (f) {
            found.push(f);
            return nextStep();
          });
        }
        return nextStep();
      });
    }
    return nextStep();
  }

  function syncLocalFolder() {
    var ensure = localDirHandle ? Promise.resolve(localDirHandle) : chooseLocalFolder();
    return ensure.then(function (dirHandle) {
      var subPromise = dirHandle.getDirectoryHandle('materiales', { create: true })
        .then(function (sub) { return collectFilesInDir(sub); })
        .catch(function () { return []; });

      return Promise.all([collectFilesInDir(dirHandle), subPromise]).then(function (results) {
        var allFiles = results[0].concat(results[1]);
        var existingDocs = global.GymKB.getAll();
        var byName = {};
        existingDocs.forEach(function (d) {
          if (d.fileName) byName[d.fileName.toLowerCase()] = d;
        });

        var importedCount = 0;
        var updatedCount = 0;
        var chain = Promise.resolve();

        allFiles.forEach(function (file) {
          chain = chain.then(function () {
            var ex = byName[file.name.toLowerCase()];
            if (ex && Number(ex.fileSize) === Number(file.size)) return;
            return global.GymKB.extractFileContent(file).then(function (info) {
              var text = (info && info.extractedText) ? info.extractedText : '';
              var meta = detectMetaFromNameAndText(file.name, text, dirHandle.name);
              var payload = {
                id: ex ? ex.id : null,
                title: ex ? ex.title : file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
                author: ex ? ex.author : meta.author,
                year: ex ? ex.year : meta.year,
                category: ex ? ex.category : meta.category,
                extractedText: text,
                notes: ex ? ex.notes : meta.notes
              };
              return global.GymKB.saveDocument(payload, file).then(function () {
                if (ex) updatedCount++;
                else importedCount++;
              });
            });
          });
        });

        // Also mirror any local binary blobs from IndexedDB that aren't in materiales/ yet
        return chain.then(function () {
          var folderNames = {};
          allFiles.forEach(function (f) { folderNames[sanitizeFileName(f.name).toLowerCase()] = true; });
          var mirrorChain = Promise.resolve();
          global.GymKB.getAll().forEach(function (d) {
            if (d.binaryBlob && !folderNames[sanitizeFileName(d.fileName).toLowerCase()]) {
              mirrorChain = mirrorChain.then(function () {
                return writeBinaryToLocalFolder(dirHandle, d.binaryBlob);
              });
            }
          });
          return mirrorChain;
        }).then(function () {
          return writeJsonToLocalFolder(dirHandle);
        }).then(function () {
          return {
            mode: 'local',
            folderName: dirHandle.name,
            importedCount: importedCount,
            updatedCount: updatedCount
          };
        });
      });
    });
  }

  // =====================================================================
  // 2. CARPETA REAL EN GOOGLE DRIVE (JSON + PDFs/Videos en una carpeta)
  // =====================================================================
  function driveFetch(url, options) {
    if (!driveAccessToken) {
      return Promise.reject(new Error('Conecta primero tu cuenta de Google Drive.'));
    }
    var headers = Object.assign({ 'Authorization': 'Bearer ' + driveAccessToken }, (options && options.headers) || {});
    return fetch(url, Object.assign({}, options, { headers: headers })).then(function (res) {
      if (!res.ok) {
        if (res.status === 401) driveAccessToken = null;
        return res.text().then(function (t) {
          throw new Error('Google Drive (' + res.status + '): ' + t.slice(0, 160));
        });
      }
      var ct = res.headers.get('content-type') || '';
      return ct.indexOf('application/json') !== -1 ? res.json() : res;
    });
  }

  function ensureDriveFolder() {
    var cfg = loadConfig();
    var folderName = cfg.folderName || 'GymTrack_DB';
    if (cfg.gdrive.folderId) {
      return Promise.resolve(cfg.gdrive.folderId);
    }
    var q = encodeURIComponent("name='" + folderName.replace(/'/g, "\\'") + "' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    return driveFetch(DRIVE_API_BASE + '/files?q=' + q + '&fields=files(id,name)', { method: 'GET' })
      .then(function (data) {
        if (data.files && data.files.length > 0) {
          cfg.gdrive.folderId = data.files[0].id;
          cfg.gdrive.connected = true;
          saveConfig(cfg);
          return data.files[0].id;
        }
        return driveFetch(DRIVE_API_BASE + '/files', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: folderName,
            mimeType: 'application/vnd.google-apps.folder'
          })
        }).then(function (created) {
          cfg.gdrive.folderId = created.id;
          cfg.gdrive.connected = true;
          saveConfig(cfg);
          return created.id;
        });
      });
  }

  function uploadBlobMultipartToDrive(folderId, fileName, mimeType, blobOrBuffer, existingFileId) {
    var boundary = 'gymtrack_boundary_' + Date.now();
    var meta = existingFileId
      ? { name: fileName, mimeType: mimeType || 'application/octet-stream' }
      : { name: fileName, parents: [folderId], mimeType: mimeType || 'application/octet-stream' };

    var headerPart =
      '--' + boundary + '\r\n' +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(meta) + '\r\n' +
      '--' + boundary + '\r\n' +
      'Content-Type: ' + (mimeType || 'application/octet-stream') + '\r\n\r\n';
    var footerPart = '\r\n--' + boundary + '--';

    var bodyBlob = new Blob([headerPart, blobOrBuffer, footerPart]);
    var url = existingFileId
      ? (DRIVE_UPLOAD_BASE + '/files/' + existingFileId + '?uploadType=multipart')
      : (DRIVE_UPLOAD_BASE + '/files?uploadType=multipart');

    return driveFetch(url, {
      method: existingFileId ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'multipart/related; boundary="' + boundary + '"' },
      body: bodyBlob
    });
  }

  function writeJsonToDriveFolder(folderId, existingJsonId) {
    var pkg = buildFullPackage();
    var jsonStr = JSON.stringify(pkg, null, 2);
    return uploadBlobMultipartToDrive(folderId, DB_JSON_NAME, 'application/json', jsonStr, existingJsonId || null)
      .then(function (res) {
        var cfg = loadConfig();
        cfg.gdrive.connected = true;
        cfg.gdrive.lastSyncAt = new Date().toISOString();
        saveConfig(cfg);
        return res;
      });
  }

  function syncDriveFolder() {
    var cfg = loadConfig();
    return ensureDriveFolder().then(function (folderId) {
      var q = encodeURIComponent("'" + folderId + "' in parents and trashed=false");
      return driveFetch(DRIVE_API_BASE + '/files?q=' + q + '&pageSize=100&fields=files(id,name,mimeType,size,modifiedTime)', { method: 'GET' })
        .then(function (listData) {
          var driveFiles = listData.files || [];
          var jsonFileEntry = null;
          var driveByName = {};

          driveFiles.forEach(function (df) {
            if (df.name === DB_JSON_NAME) jsonFileEntry = df;
            driveByName[df.name.toLowerCase()] = df;
          });

          // 1) If Drive has gymtrack-database.json and local history is empty, restore state first
          var localState = global.GymStore.getState();
          var preRestore = Promise.resolve();
          if (jsonFileEntry && (!localState.history || localState.history.length === 0)) {
            preRestore = driveFetch(DRIVE_API_BASE + '/files/' + jsonFileEntry.id + '?alt=media', { method: 'GET' })
              .then(function (resOrJson) {
                return (typeof resOrJson.json === 'function') ? resOrJson.json() : resOrJson;
              })
              .then(function (pkg) {
                if (pkg && pkg.format === 'gymtrack-db-package') {
                  return restoreFullPackage(pkg);
                }
              })
              .catch(function () {});
          }

          return preRestore.then(function () {
            var existingDocs = global.GymKB.getAll();
            var localByName = {};
            existingDocs.forEach(function (d) {
              if (d.fileName) localByName[d.fileName.toLowerCase()] = d;
            });

            var importedCount = 0;
            var uploadedCount = 0;
            var chain = Promise.resolve();

            // 2) Download any PDF / TXT / MD / Video added manually inside the Drive folder
            driveFiles.forEach(function (df) {
              if (!isImportableKbFile(df.name)) return;
              var localMatch = localByName[df.name.toLowerCase()];
              if (localMatch && Number(localMatch.fileSize) === Number(df.size || localMatch.fileSize)) {
                if (!localMatch.driveFileId) {
                  chain = chain.then(function () {
                    return global.GymKB.setDriveFileId(localMatch.id, df.id);
                  });
                }
                return;
              }
              chain = chain.then(function () {
                return driveFetch(DRIVE_API_BASE + '/files/' + df.id + '?alt=media', { method: 'GET' })
                  .then(function (resp) {
                    return typeof resp.blob === 'function' ? resp.blob() : new Blob([JSON.stringify(resp)]);
                  })
                  .then(function (blob) {
                    var file = new File([blob], df.name, { type: df.mimeType || blob.type || 'application/octet-stream' });
                    return global.GymKB.extractFileContent(file).then(function (info) {
                      var text = (info && info.extractedText) ? info.extractedText : '';
                      var meta = detectMetaFromNameAndText(df.name, text, cfg.folderName);
                      var payload = {
                        id: localMatch ? localMatch.id : null,
                        title: localMatch ? localMatch.title : df.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
                        author: localMatch ? localMatch.author : meta.author,
                        year: localMatch ? localMatch.year : meta.year,
                        category: localMatch ? localMatch.category : meta.category,
                        extractedText: text,
                        notes: localMatch ? localMatch.notes : meta.notes,
                        driveFileId: df.id
                      };
                      return global.GymKB.saveDocument(payload, file).then(function () {
                        importedCount++;
                      });
                    });
                  });
              });
            });

            // 3) Upload any local PDF / material with binaryBlob that isn't in Drive yet
            existingDocs.forEach(function (doc) {
              if (!doc.binaryBlob || doc.driveFileId) return;
              if (driveByName[(doc.fileName || '').toLowerCase()]) return;
              chain = chain.then(function () {
                return uploadBlobMultipartToDrive(folderId, doc.fileName, doc.mimeType, doc.binaryBlob, null)
                  .then(function (uploaded) {
                    uploadedCount++;
                    return global.GymKB.setDriveFileId(doc.id, uploaded.id);
                  });
              });
            });

            // 4) Always write updated gymtrack-database.json into the same Drive folder
            return chain.then(function () {
              return writeJsonToDriveFolder(folderId, jsonFileEntry ? jsonFileEntry.id : null);
            }).then(function () {
              return {
                mode: 'gdrive',
                folderName: cfg.folderName,
                importedCount: importedCount,
                uploadedCount: uploadedCount
              };
            });
          });
        });
    });
  }

  function loadGisScript() {
    if (global.google && global.google.accounts && global.google.accounts.oauth2) {
      return Promise.resolve();
    }
    if (gisLoading) return gisLoading;
    gisLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('No se pudo cargar Google Identity Services.')); };
      document.head.appendChild(s);
    });
    return gisLoading;
  }

  function startOAuthRedirect(clientId) {
    var redirectUri = global.location.origin + global.location.pathname;
    var stateFlag = 'gymtrack_drive_' + Date.now();
    try { global.sessionStorage.setItem('gymtrack_oauth_pending', stateFlag); } catch (e) {}
    var authUrl = 'https://accounts.google.com/o/oauth2/v2/auth' +
      '?client_id=' + encodeURIComponent(clientId) +
      '&redirect_uri=' + encodeURIComponent(redirectUri) +
      '&response_type=token' +
      '&scope=' + encodeURIComponent(DRIVE_SCOPE) +
      '&include_granted_scopes=true' +
      '&state=' + encodeURIComponent(stateFlag);
    global.location.assign(authUrl);
  }

  function connectGoogleDrive(clientIdInput) {
    var cfg = loadConfig();
    var cid = (clientIdInput || cfg.gdrive.clientId || DEFAULT_GOOGLE_CLIENT_ID || '').trim();
    if (!cid) {
      return Promise.reject(new Error('Para conectar tu carpeta directa de Google Drive ingresa primero tu Google OAuth Client ID (una sola vez), o usa "Guardar copia rápida" sin configurar nada.'));
    }
    if (global.location.protocol === 'file:') {
      return Promise.reject(new Error('Google Drive requiere abrir GymTrack desde GitHub Pages (HTTPS) o localhost.'));
    }
    setDriveClientId(cid);
    cfg.mode = 'gdrive';
    saveConfig(cfg);

    // On mobile / standalone PWA, redirect OAuth works reliably without blocked popups
    var isMobileOrStandalone = global.innerWidth <= 820 || (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) || !!navigator.standalone;
    if (isMobileOrStandalone) {
      startOAuthRedirect(cid);
      return Promise.resolve({ redirecting: true });
    }

    return loadGisScript().then(function () {
      return new Promise(function (resolve, reject) {
        try {
          var tc = global.google.accounts.oauth2.initTokenClient({
            client_id: cid,
            scope: DRIVE_SCOPE,
            callback: function (resp) {
              if (resp && resp.access_token) {
                driveAccessToken = resp.access_token;
                resolve();
              } else {
                reject(new Error('Autorización cancelada.'));
              }
            }
          });
          tc.requestAccessToken({ prompt: 'consent' });
        } catch (err) {
          reject(err);
        }
      });
    }).then(function () {
      return syncDriveFolder();
    });
  }

  function handleOAuthRedirectOnLoad() {
    var hash = global.location.hash || '';
    if (hash.indexOf('access_token=') === -1) {
      return Promise.resolve(null);
    }
    var params = new URLSearchParams(hash.replace(/^#/, ''));
    var token = params.get('access_token');
    if (!token) return Promise.resolve(null);

    driveAccessToken = token;
    var cfg = loadConfig();
    cfg.mode = 'gdrive';
    saveConfig(cfg);

    try {
      global.history.replaceState(null, '', global.location.pathname + global.location.search);
    } catch (e) {}

    return syncDriveFolder().catch(function () {
      return null;
    });
  }

  // =====================================================================
  // 3. FACHADA UNIFICADA: GUARDAR MATERIAL + JSON EN CARPETA ACTIVA
  // =====================================================================
  function saveDocumentToActiveFolder(doc, file) {
    var cfg = loadConfig();
    if (cfg.mode === 'gdrive' && driveAccessToken) {
      return ensureDriveFolder().then(function (folderId) {
        var uploadBin = file
          ? uploadBlobMultipartToDrive(folderId, doc.fileName, doc.mimeType, file, doc.driveFileId || null)
              .then(function (up) { return global.GymKB.setDriveFileId(doc.id, up.id); })
          : Promise.resolve();
        return uploadBin.then(function () {
          var q = encodeURIComponent("name='" + DB_JSON_NAME + "' and '" + folderId + "' in parents and trashed=false");
          return driveFetch(DRIVE_API_BASE + '/files?q=' + q + '&fields=files(id)', { method: 'GET' })
            .then(function (list) {
              var jId = (list.files && list.files.length) ? list.files[0].id : null;
              return writeJsonToDriveFolder(folderId, jId);
            });
        });
      }).then(function () {
        return { savedIn: 'gdrive', folderName: cfg.folderName };
      }).catch(function () {
        return { savedIn: 'indexeddb-only' };
      });
    }

    if (localDirHandle) {
      var binTask = file ? writeBinaryToLocalFolder(localDirHandle, file) : Promise.resolve();
      return binTask.then(function () {
        return writeJsonToLocalFolder(localDirHandle);
      }).then(function () {
        return { savedIn: 'local-folder', folderName: localDirHandle.name };
      }).catch(function () {
        return { savedIn: 'indexeddb-only' };
      });
    }

    return Promise.resolve({ savedIn: 'indexeddb-only' });
  }

  function autoMirrorJsonIfActive() {
    var cfg = loadConfig();
    if (cfg.mode === 'gdrive' && driveAccessToken) {
      return ensureDriveFolder().then(function (folderId) {
        var q = encodeURIComponent("name='" + DB_JSON_NAME + "' and '" + folderId + "' in parents and trashed=false");
        return driveFetch(DRIVE_API_BASE + '/files?q=' + q + '&fields=files(id)', { method: 'GET' })
          .then(function (list) {
            var jId = (list.files && list.files.length) ? list.files[0].id : null;
            return writeJsonToDriveFolder(folderId, jId);
          });
      }).catch(function () { return null; });
    }
    if (localDirHandle) {
      return writeJsonToLocalFolder(localDirHandle).catch(function () { return null; });
    }
    return Promise.resolve(null);
  }

  function syncActiveFolder() {
    var cfg = loadConfig();
    if (cfg.mode === 'gdrive') {
      if (!driveAccessToken) {
        return connectGoogleDrive(cfg.gdrive.clientId);
      }
      return syncDriveFolder();
    }
    return syncLocalFolder();
  }

  function saveOrShareDatabaseFile() {
    var pkg = buildFullPackage();
    var fileName = (pkg.dbName || 'GymTrack_DB').replace(/[^a-zA-Z0-9._-]/g, '_') + '.gymtrack.json';
    var jsonStr = JSON.stringify(pkg, null, 2);
    var sizeKb = Math.max(1, Math.round(jsonStr.length / 1024));

    if (typeof File === 'function' && navigator.share && navigator.canShare) {
      try {
        var file = new File([jsonStr], fileName, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          return navigator.share({
            title: 'Base de Datos ' + pkg.dbName,
            text: 'Guarda tu respaldo de GymTrack en Google Drive o Archivos.',
            files: [file]
          }).then(function () {
            var cfg = loadConfig();
            cfg.local.lastSyncAt = new Date().toISOString();
            saveConfig(cfg);
            return { mode: 'share', fileName: fileName, sizeKb: sizeKb };
          });
        }
      } catch (e) {}
    }

    var blob = new Blob([jsonStr], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);

    var cfg = loadConfig();
    cfg.local.lastSyncAt = new Date().toISOString();
    saveConfig(cfg);
    return Promise.resolve({ mode: 'download', fileName: fileName, sizeKb: sizeKb });
  }

  function estimateLocalStorageUsage() {
    if (navigator.storage && navigator.storage.estimate) {
      return navigator.storage.estimate().then(function (est) {
        return {
          usageKb: Math.round((est.usage || 0) / 1024),
          quotaMb: Math.round((est.quota || 0) / (1024 * 1024))
        };
      }).catch(function () { return { usageKb: 0, quotaMb: 0 }; });
    }
    return Promise.resolve({ usageKb: 0, quotaMb: 0 });
  }

  global.GymStorageProvider = {
    getConfig: getConfig,
    setMode: setMode,
    setFolderName: setFolderName,
    setDriveClientId: setDriveClientId,
    isFolderPickerSupported: isFolderPickerSupported,
    hasLinkedLocalFolder: hasLinkedLocalFolder,
    hasDriveToken: hasDriveToken,
    chooseLocalFolder: chooseLocalFolder,
    syncLocalFolder: syncLocalFolder,
    connectGoogleDrive: connectGoogleDrive,
    syncDriveFolder: syncDriveFolder,
    handleOAuthRedirectOnLoad: handleOAuthRedirectOnLoad,
    saveDocumentToActiveFolder: saveDocumentToActiveFolder,
    autoMirrorJsonIfActive: autoMirrorJsonIfActive,
    syncActiveFolder: syncActiveFolder,
    saveOrShareDatabaseFile: saveOrShareDatabaseFile,
    restoreFullPackage: restoreFullPackage,
    estimateLocalStorageUsage: estimateLocalStorageUsage
  };
})(window);
