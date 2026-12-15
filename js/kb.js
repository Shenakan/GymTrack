(function (global) {
  'use strict';

  var DB_NAME = 'GymTrackKnowledgeDB';
  var DB_VERSION = 1;
  var STORE_NAME = 'documents';
  var dbPromise = null;
  var cachedDocs = [];

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB no soportado'));
        return;
      }
      var req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = function (e) { resolve(e.target.result); };
      req.onerror = function (e) { reject(e.target.error); };
    });
    return dbPromise;
  }

  function idbGetAll() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readonly');
        var store = tx.objectStore(STORE_NAME);
        var req = store.getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    }).catch(function () {
      try {
        var raw = global.localStorage.getItem('gymtrack_kb_fallback');
        return raw ? JSON.parse(raw) : [];
      } catch (e) { return []; }
    });
  }

  function idbPut(doc) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        var req = store.put(doc);
        req.onsuccess = function () { resolve(doc); };
        req.onerror = function () { reject(req.error); };
      });
    }).catch(function () {
      try {
        var list = JSON.parse(global.localStorage.getItem('gymtrack_kb_fallback') || '[]');
        var slim = Object.assign({}, doc, { binaryBlob: null });
        var idx = list.findIndex(function (x) { return x.id === doc.id; });
        if (idx >= 0) list[idx] = slim; else list.push(slim);
        global.localStorage.setItem('gymtrack_kb_fallback', JSON.stringify(list));
      } catch (e) {}
      return doc;
    });
  }

  function idbDelete(id) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        var req = store.delete(id);
        req.onsuccess = function () { resolve(true); };
        req.onerror = function () { reject(req.error); };
      });
    }).catch(function () { return true; });
  }

  function decodePdfLiteralStrings(textChunk) {
    var out = [];
    // Extract text inside (...) before Tj or inside [...] TJ
    var btMatches = textChunk.match(/BT[\s\S]*?ET/g);
    var scopes = btMatches && btMatches.length ? btMatches : [textChunk];
    for (var s = 0; s < scopes.length; s++) {
      var scope = scopes[s];
      var re = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
      var m;
      while ((m = re.exec(scope)) !== null) {
        var cleaned = m[1]
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, ' ')
          .replace(/\\t/g, ' ')
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\\\/g, '\\');
        if (cleaned.trim()) out.push(cleaned);
      }
    }
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }

  function extractTextFromPdfBuffer(arrayBuffer) {
    var bytes = new Uint8Array(arrayBuffer);
    var latin1 = '';
    for (var i = 0; i < bytes.length; i++) {
      latin1 += String.fromCharCode(bytes[i]);
    }

    var directText = decodePdfLiteralStrings(latin1);
    if (directText.length > 40 || typeof DecompressionStream === 'undefined') {
      return Promise.resolve(directText);
    }

    // Attempt FlateDecode stream decompression when text streams are compressed
    var streamTasks = [];
    var idx = 0;
    while (true) {
      var sPos = latin1.indexOf('stream', idx);
      if (sPos === -1) break;
      var header = latin1.slice(Math.max(0, sPos - 180), sPos);
      var dataStart = sPos + 6;
      if (latin1[dataStart] === '\r' && latin1[dataStart + 1] === '\n') dataStart += 2;
      else if (latin1[dataStart] === '\n' || latin1[dataStart] === '\r') dataStart += 1;

      var ePos = latin1.indexOf('endstream', dataStart);
      if (ePos === -1) break;
      idx = ePos + 9;

      if (header.indexOf('FlateDecode') !== -1 && ePos > dataStart) {
        var slice = bytes.slice(dataStart, ePos);
        streamTasks.push(
          new Response(new Blob([slice]).stream().pipeThrough(new DecompressionStream('deflate')))
            .text()
            .then(function (txt) { return decodePdfLiteralStrings(txt); })
            .catch(function () { return ''; })
        );
      }
    }

    if (!streamTasks.length) return Promise.resolve(directText);
    return Promise.all(streamTasks).then(function (parts) {
      var joined = (directText + ' ' + parts.join(' ')).replace(/\s+/g, ' ').trim();
      return joined;
    });
  }

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsDataURL(file);
    });
  }

  function extractFileContent(file) {
    var nameLower = (file.name || '').toLowerCase();
    var mime = file.type || '';

    if (mime.indexOf('text/') === 0 || /\.(txt|md|json|csv|xml|html)$/.test(nameLower)) {
      return file.text().then(function (txt) {
        return { extractedText: txt, kind: 'text' };
      });
    }
    if (mime === 'application/pdf' || /\.pdf$/.test(nameLower)) {
      return file.arrayBuffer().then(function (buf) {
        return extractTextFromPdfBuffer(buf).then(function (txt) {
          return {
            extractedText: txt || 'PDF adjunto (' + file.name + '). Agrega notas o un resumen si el PDF es escaneado.',
            kind: 'pdf'
          };
        });
      });
    }
    if (mime.indexOf('video/') === 0 || /\.(mp4|webm|mov|mkv)$/.test(nameLower)) {
      return Promise.resolve({
        extractedText: 'Material audiovisual (' + file.name + '). Disponible para reproducción directa en la biblioteca.',
        kind: 'video'
      });
    }
    if (mime.indexOf('image/') === 0 || /\.(png|jpg|jpeg|webp)$/.test(nameLower)) {
      return Promise.resolve({
        extractedText: 'Imagen de referencia (' + file.name + ').',
        kind: 'image'
      });
    }
    return Promise.resolve({
      extractedText: 'Archivo adjunto (' + file.name + ').',
      kind: 'binary'
    });
  }

  function syncDocToServer(doc, file) {
    if (!global.GymStore || !global.GymStore.isServerAvailable()) {
      return Promise.resolve(null);
    }
    var b64Promise = file ? fileToBase64(file) : Promise.resolve(null);
    return b64Promise.then(function (b64) {
      return fetch('/api/kb/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: doc.id,
          title: doc.title,
          author: doc.author,
          year: doc.year,
          category: doc.category,
          fileName: doc.fileName,
          mimeType: doc.mimeType,
          fileSize: doc.fileSize,
          extractedText: doc.extractedText,
          notes: doc.notes,
          externalUrl: doc.externalUrl || '',
          base64Data: b64
        })
      }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    });
  }

  function seedBaseDocumentsIfEmpty() {
    return idbGetAll().then(function (existing) {
      if (existing && existing.length > 0) {
        cachedDocs = existing;
        return cachedDocs;
      }
      var seeds = global.GymData.BASE_KNOWLEDGE_DOCS;
      var tasks = seeds.map(function (doc) {
        return idbPut(Object.assign({}, doc)).then(function () {
          return syncDocToServer(doc, null);
        });
      });
      return Promise.all(tasks).then(function () {
        return idbGetAll();
      }).then(function (all) {
        cachedDocs = all;
        return cachedDocs;
      });
    });
  }

  function init() {
    return seedBaseDocumentsIfEmpty().then(function (docs) {
      // Also merge any server manifest docs that aren't in IDB yet
      if (global.GymStore && global.GymStore.isServerAvailable()) {
        return fetch('/api/kb', { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (serverDocs) {
            if (!Array.isArray(serverDocs)) return docs;
            var byId = {};
            docs.forEach(function (d) { byId[d.id] = d; });
            var adds = [];
            serverDocs.forEach(function (sd) {
              if (!byId[sd.id]) {
                adds.push(idbPut(sd));
              }
            });
            return Promise.all(adds).then(function () { return idbGetAll(); });
          })
          .then(function (merged) {
            cachedDocs = merged;
            return cachedDocs;
          })
          .catch(function () {
            cachedDocs = docs;
            return cachedDocs;
          });
      }
      cachedDocs = docs;
      return cachedDocs;
    });
  }

  function getAll() {
    return cachedDocs.slice().sort(function (a, b) {
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
  }

  function getById(id) {
    for (var i = 0; i < cachedDocs.length; i++) {
      if (cachedDocs[i].id === id) return cachedDocs[i];
    }
    return null;
  }

  function saveDocument(payload, file) {
    var existing = payload.id ? getById(payload.id) : null;
    var docId = payload.id || ('kb_' + Date.now() + '_' + Math.floor(Math.random() * 1000));

    var doc = {
      id: docId,
      title: (payload.title || (file ? file.name : 'Documento sin título')).trim(),
      author: (payload.author || 'No especificado').trim(),
      year: (payload.year || String(new Date().getFullYear())).trim(),
      category: payload.category || 'biomecanica',
      fileName: file ? file.name : (existing ? existing.fileName : 'nota_tecnica.txt'),
      mimeType: file ? (file.type || 'application/octet-stream') : (existing ? existing.mimeType : 'text/plain'),
      fileSize: file ? file.size : (existing ? existing.fileSize : (payload.extractedText || '').length),
      extractedText: (payload.extractedText || (existing ? existing.extractedText : '')).trim(),
      notes: (payload.notes || '').trim(),
      externalUrl: (payload.externalUrl || '').trim(),
      storedPath: existing ? existing.storedPath : null,
      driveFileId: payload.driveFileId || (existing ? existing.driveFileId : null),
      binaryBlob: file ? file : (existing ? existing.binaryBlob : null),
      updatedAt: new Date().toISOString()
    };

    return idbPut(doc).then(function () {
      return syncDocToServer(doc, file);
    }).then(function (serverEntry) {
      if (serverEntry && serverEntry.storedPath) {
        doc.storedPath = serverEntry.storedPath;
        return idbPut(doc);
      }
      return doc;
    }).then(function () {
      return idbGetAll();
    }).then(function (all) {
      cachedDocs = all;
      return doc;
    });
  }

  function removeDocument(id) {
    return idbDelete(id).then(function () {
      if (global.GymStore && global.GymStore.isServerAvailable()) {
        return fetch('/api/kb/' + encodeURIComponent(id), { method: 'DELETE' }).catch(function () {});
      }
    }).then(function () {
      return idbGetAll();
    }).then(function (all) {
      cachedDocs = all;
      return cachedDocs;
    });
  }

  function setDriveFileId(id, driveFileId) {
    var doc = getById(id);
    if (!doc) return Promise.resolve(null);
    doc.driveFileId = driveFileId;
    return idbPut(doc).then(function () {
      return idbGetAll();
    }).then(function (all) {
      cachedDocs = all;
      return doc;
    });
  }

  global.GymKB = {
    init: init,
    getAll: getAll,
    getById: getById,
    saveDocument: saveDocument,
    setDriveFileId: setDriveFileId,
    removeDocument: removeDocument,
    extractFileContent: extractFileContent
  };
})(window);
