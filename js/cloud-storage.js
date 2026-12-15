(function (global) {
  'use strict';

  var CONFIG_KEY = 'gymtrack_storage_config_v1';
  var config = null;
  var localDirHandle = null;

  function defaultConfig() {
    return {
      dbName: 'GymTrack_DB',
      locationLabel: 'Memoria interna del dispositivo (automática offline)',
      lastBackupAt: null
    };
  }

  function loadConfig() {
    if (config) return config;
    try {
      var raw = global.localStorage.getItem(CONFIG_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        var def = defaultConfig();
        config = {
          dbName: (parsed.dbName || def.dbName).trim(),
          locationLabel: parsed.locationLabel || def.locationLabel,
          lastBackupAt: parsed.lastBackupAt || parsed.local && parsed.local.lastExportAt || null
        };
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

  function setDbName(name) {
    var cfg = loadConfig();
    var trimmed = (name || '').trim();
    if (trimmed) cfg.dbName = trimmed;
    return saveConfig(cfg);
  }

  function isFolderPickerSupported() {
    return typeof global.showDirectoryPicker === 'function';
  }

  function hasLinkedFolder() {
    return !!localDirHandle;
  }

  function getPackageFileName(dbName) {
    var safe = (dbName || 'GymTrack_DB').replace(/[^a-zA-Z0-9._-]/g, '_');
    return safe + '.gymtrack.json';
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
        updatedAt: d.updatedAt
      };
    });
    return {
      format: 'gymtrack-db-package',
      version: 4,
      dbName: cfg.dbName,
      exportedAt: new Date().toISOString(),
      state: state,
      documents: docs
    };
  }

  function writePackageToLinkedFolder() {
    if (!localDirHandle) return Promise.resolve(null);
    var pkg = buildFullPackage();
    var fileName = getPackageFileName(pkg.dbName);
    var jsonStr = JSON.stringify(pkg, null, 2);
    return localDirHandle.getFileHandle(fileName, { create: true }).then(function (fileHandle) {
      return fileHandle.createWritable();
    }).then(function (writable) {
      return writable.write(jsonStr).then(function () {
        return writable.close();
      });
    }).then(function () {
      var cfg = loadConfig();
      cfg.lastBackupAt = new Date().toISOString();
      saveConfig(cfg);
      return {
        mode: 'folder',
        fileName: fileName,
        folderName: localDirHandle.name,
        sizeKb: Math.max(1, Math.round(jsonStr.length / 1024))
      };
    });
  }

  function chooseFolderAndSave() {
    if (!isFolderPickerSupported()) {
      return Promise.reject(new Error('Tu navegador móvil no permite fijar carpetas continuas; usa "Guardar copia en Drive / Archivos" para elegir Google Drive, iCloud o tu teléfono.'));
    }
    return global.showDirectoryPicker({ mode: 'readwrite' }).then(function (dirHandle) {
      localDirHandle = dirHandle;
      var cfg = loadConfig();
      cfg.locationLabel = 'Carpeta vinculada: ' + dirHandle.name;
      saveConfig(cfg);
      return writePackageToLinkedFolder();
    });
  }

  function isImportableKbFile(name) {
    var lower = String(name || '').toLowerCase();
    if (!lower) return false;
    if (/\.gymtrack\.json$/i.test(lower)) return false;
    if (lower === 'manifest.json' || lower === 'gymtrack-state.json') return false;
    return /\.(pdf|txt|md|json|csv|mp4|webm|mov|png|jpg|jpeg|webp)$/.test(lower);
  }

  function detectMetaFromNameAndText(fileName, text) {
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
      category: category
    };
  }

  function collectFolderFiles(dirHandle) {
    var iter = dirHandle.values();
    var files = [];
    function step() {
      return iter.next().then(function (res) {
        if (res.done) return files;
        var entry = res.value;
        if (entry && entry.kind === 'file' && isImportableKbFile(entry.name)) {
          return entry.getFile().then(function (file) {
            files.push(file);
            return step();
          });
        }
        return step();
      });
    }
    return step();
  }

  function importNewFilesFromLinkedFolder() {
    var ensureDir = localDirHandle
      ? Promise.resolve(localDirHandle)
      : (isFolderPickerSupported()
          ? global.showDirectoryPicker({ mode: 'readwrite' }).then(function (dh) {
              localDirHandle = dh;
              var cfg = loadConfig();
              cfg.locationLabel = 'Carpeta vinculada: ' + dh.name;
              saveConfig(cfg);
              return dh;
            })
          : Promise.reject(new Error('Tu navegador móvil no soporta lectura directa de carpetas; usa "Seleccionar o arrastrar archivo" abajo.')));

    return ensureDir.then(function (dirHandle) {
      return collectFolderFiles(dirHandle).then(function (files) {
        var existingDocs = global.GymKB.getAll();
        var byFileName = {};
        existingDocs.forEach(function (d) {
          if (d.fileName) byFileName[d.fileName.toLowerCase()] = d;
        });

        var importedCount = 0;
        var updatedCount = 0;
        var skippedCount = 0;

        var chain = Promise.resolve();
        files.forEach(function (file) {
          chain = chain.then(function () {
            var existing = byFileName[file.name.toLowerCase()];
            if (existing && Number(existing.fileSize) === Number(file.size)) {
              skippedCount++;
              return;
            }
            return global.GymKB.extractFileContent(file).then(function (info) {
              var text = (info && info.extractedText) ? info.extractedText : '';
              var meta = detectMetaFromNameAndText(file.name, text);
              var payload = {
                id: existing ? existing.id : null,
                title: existing ? existing.title : file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
                author: existing ? existing.author : meta.author,
                year: existing ? existing.year : meta.year,
                category: existing ? existing.category : meta.category,
                extractedText: text,
                notes: existing ? existing.notes : ('Importado desde carpeta: ' + dirHandle.name)
              };
              return global.GymKB.saveDocument(payload, file).then(function () {
                if (existing) updatedCount++;
                else importedCount++;
              });
            });
          });
        });

        return chain.then(function () {
          var finishMirror = (importedCount + updatedCount > 0)
            ? autoMirrorToLinkedFolder()
            : Promise.resolve(null);
          return finishMirror.then(function () {
            return {
              folderName: dirHandle.name,
              importedCount: importedCount,
              updatedCount: updatedCount,
              skippedCount: skippedCount
            };
          });
        });
      });
    });
  }

  function autoMirrorToLinkedFolder() {
    if (!localDirHandle) return Promise.resolve(null);
    return writePackageToLinkedFolder().catch(function () {
      return null;
    });
  }

  function downloadPackageFile() {
    var pkg = buildFullPackage();
    var fileName = getPackageFileName(pkg.dbName);
    var jsonStr = JSON.stringify(pkg, null, 2);
    var blob = new Blob([jsonStr], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);

    var cfg = loadConfig();
    cfg.lastBackupAt = new Date().toISOString();
    saveConfig(cfg);
    return {
      mode: 'download',
      fileName: fileName,
      sizeKb: Math.max(1, Math.round(jsonStr.length / 1024))
    };
  }

  function saveOrShareDatabaseFile() {
    if (localDirHandle) {
      return writePackageToLinkedFolder();
    }
    var pkg = buildFullPackage();
    var fileName = getPackageFileName(pkg.dbName);
    var jsonStr = JSON.stringify(pkg, null, 2);
    var sizeKb = Math.max(1, Math.round(jsonStr.length / 1024));

    if (typeof File === 'function' && navigator.share && navigator.canShare) {
      try {
        var file = new File([jsonStr], fileName, { type: 'application/json' });
        if (navigator.canShare({ files: [file] })) {
          return navigator.share({
            title: 'Base de Datos ' + pkg.dbName,
            text: 'Elige Google Drive, iCloud Drive o En mi dispositivo para guardar tu base de datos.',
            files: [file]
          }).then(function () {
            var cfg = loadConfig();
            cfg.lastBackupAt = new Date().toISOString();
            cfg.locationLabel = 'Guardado en Drive / Archivos (' + fileName + ')';
            saveConfig(cfg);
            return { mode: 'share', fileName: fileName, sizeKb: sizeKb };
          });
        }
      } catch (e) {}
    }
    return Promise.resolve(downloadPackageFile());
  }

  function restoreFullPackage(pkg) {
    if (!pkg || pkg.format !== 'gymtrack-db-package' || !pkg.state || !Array.isArray(pkg.documents)) {
      return Promise.reject(new Error('El archivo no es una base de datos válida de GymTrack (.gymtrack.json).'));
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
      if (pkg.dbName) cfg.dbName = pkg.dbName;
      cfg.lastBackupAt = new Date().toISOString();
      saveConfig(cfg);
      return {
        documentsCount: pkg.documents.length,
        historyCount: (st.history || []).length
      };
    });
  }

  function estimateLocalStorageUsage() {
    if (navigator.storage && navigator.storage.estimate) {
      return navigator.storage.estimate().then(function (est) {
        return {
          usageKb: Math.round((est.usage || 0) / 1024),
          quotaMb: Math.round((est.quota || 0) / (1024 * 1024))
        };
      }).catch(function () {
        return { usageKb: 0, quotaMb: 0 };
      });
    }
    return Promise.resolve({ usageKb: 0, quotaMb: 0 });
  }

  global.GymStorageProvider = {
    getConfig: getConfig,
    setDbName: setDbName,
    isFolderPickerSupported: isFolderPickerSupported,
    hasLinkedFolder: hasLinkedFolder,
    buildFullPackage: buildFullPackage,
    chooseFolderAndSave: chooseFolderAndSave,
    importNewFilesFromLinkedFolder: importNewFilesFromLinkedFolder,
    autoMirrorToLinkedFolder: autoMirrorToLinkedFolder,
    saveOrShareDatabaseFile: saveOrShareDatabaseFile,
    restoreFullPackage: restoreFullPackage,
    estimateLocalStorageUsage: estimateLocalStorageUsage
  };
})(window);
