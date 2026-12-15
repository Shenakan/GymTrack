(function (global) {
  'use strict';

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function docSearchText(doc) {
    return normalizeText([doc.title, doc.author, doc.category, doc.extractedText, doc.notes, doc.fileName].join(' '));
  }

  function findDocsMatching(docs, keywords) {
    var matched = [];
    for (var i = 0; i < docs.length; i++) {
      var hay = docSearchText(docs[i]);
      var titleNorm = normalizeText(docs[i].title + ' ' + docs[i].author);
      var hits = 0;
      for (var k = 0; k < keywords.length; k++) {
        var kw = normalizeText(keywords[k]);
        if (hay.indexOf(kw) !== -1) {
          hits += (kw.indexOf(' ') !== -1 ? 3 : 1);
        }
        if (titleNorm.indexOf(kw) !== -1) {
          hits += 2;
        }
      }
      if (hits > 0) {
        matched.push({ doc: docs[i], score: hits });
      }
    }
    matched.sort(function (a, b) { return b.score - a.score; });
    return matched.map(function (m) { return m.doc; });
  }

  function parseRepRange(repRange) {
    var m = String(repRange || '8-12').match(/(\d+)\s*-\s*(\d+)/);
    if (!m) return { min: 8, max: 12 };
    return { min: Number(m[1]), max: Number(m[2]) };
  }

  function collectLatestExercisePerformance(state, ex) {
    // Check history first, then fall back to current draft if it has completed sets
    var records = [];
    for (var i = state.history.length - 1; i >= 0; i--) {
      var sess = state.history[i];
      for (var j = 0; j < (sess.exercises || []).length; j++) {
        var item = sess.exercises[j];
        var matchByName = item.name === ex.name;
        var matchByIdIfNotSwapped = !ex.previousName && item.exerciseId === ex.id;
        if (matchByName || matchByIdIfNotSwapped) {
          records.push({ source: 'history', date: sess.date, sets: item.sets });
          break;
        }
      }
      if (records.length >= 2) break;
    }

    if (records.length === 0) {
      for (var d = 0; d < state.routine.days.length; d++) {
        var day = state.routine.days[d];
        var draft = state.drafts[day.id];
        if (draft && draft.exercises && draft.exercises[ex.id]) {
          var valid = [];
          draft.exercises[ex.id].sets.forEach(function (s, idx) {
            var w = global.GymStore.parseDecimal(s.weight);
            var r = global.GymStore.parseDecimal(s.reps);
            var rpe = global.GymStore.parseDecimal(s.rpe);
            if (w !== null && r !== null) {
              valid.push({ setNumber: idx + 1, weight: w, reps: r, rpe: rpe });
            }
          });
          if (valid.length > 0) {
            records.push({ source: 'draft', date: new Date().toISOString(), sets: valid });
          }
        }
      }
    }
    return records;
  }

  function roundToStep(num, step) {
    return Math.round(num / step) * step;
  }

  function buildPose(basePose, patch) {
    var copy = JSON.parse(JSON.stringify(basePose));
    for (var k in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, k)) {
        copy[k] = patch[k];
      }
    }
    return copy;
  }

  function analyze(state, docs) {
    var proposals = [];

    // 1. Detect scientific exercise swaps first so we don't emit conflicting load-increase proposals on replaced exercises
    var pendingSwapIds = {};
    var maeoHamDocs = findDocsMatching(docs, ['maeo', 'sentado', 'seated', 'longitud larga', 'isquio', 'hamstring']);
    if (maeoHamDocs.length > 0) {
      for (var d2 = 0; d2 < state.routine.days.length; d2++) {
        var day2 = state.routine.days[d2];
        for (var e2 = 0; e2 < day2.exercises.length; e2++) {
          if (day2.exercises[e2].id === 'd2_legcurl' && day2.exercises[e2].animKey === 'lying_leg_curl') {
            pendingSwapIds['d2_legcurl'] = true;
            proposals.push({
              id: 'prop_swap_seated_curl',
              type: 'exercise_swap',
              badge: 'Cambio de ejercicio',
              dayId: day2.id,
              dayLabel: day2.shortLabel,
              exerciseId: 'd2_legcurl',
              exerciseName: day2.exercises[e2].name,
              title: 'Sustituir Curl Femoral Acostado por Curl Femoral Sentado',
              description: 'La evidencia (Maeo et al.) muestra ~1.5x mayor hipertrofia de isquiotibiales al entrenar con la cadera flexionada a ~90° (mayor longitud muscular). Actualiza también la animación a máquina sentada.',
              sources: [maeoHamDocs[0].title],
              payload: { targetAltKey: 'seated_leg_curl', loadFactor: 1.0 },
              applied: false
            });
          }
        }
      }
    }

    var maeoTriDocs = findDocsMatching(docs, ['maeo', 'overhead', 'sobre la cabeza', 'triceps', 'cabeza larga']);
    if (maeoTriDocs.length > 0) {
      for (var d3 = 0; d3 < state.routine.days.length; d3++) {
        var day3 = state.routine.days[d3];
        for (var e3 = 0; e3 < day3.exercises.length; e3++) {
          if (day3.exercises[e3].id === 'd3_triceps' && day3.exercises[e3].animKey === 'triceps_pushdown') {
            pendingSwapIds['d3_triceps'] = true;
            proposals.push({
              id: 'prop_swap_overhead_tri',
              type: 'exercise_swap',
              badge: 'Cambio de ejercicio',
              dayId: day3.id,
              dayLabel: day3.shortLabel,
              exerciseId: 'd3_triceps',
              exerciseName: day3.exercises[e3].name,
              title: 'Sustituir Extensión de Tríceps en Polea por Extensión Sobre la Cabeza',
              description: 'Según Maeo et al. (2023), posicionar el brazo sobre la cabeza estira la cabeza larga del tríceps y genera ~40-50% más crecimiento muscular incluso reduciendo ligeramente la carga (~10%) para cuidar la técnica.',
              sources: [maeoTriDocs[0].title],
              payload: { targetAltKey: 'triceps_overhead', loadFactor: 0.9 },
              applied: false
            });
          }
        }
      }
    }

    // 2. Load progression / reduction based on user training logs + autoregulation docs
    var autoDocs = findDocsMatching(docs, ['rpe', 'rir', 'doble progresion', 'microcargas', 'helms', 'zourdos']);
    var autoSources = autoDocs.length ? autoDocs.slice(0, 2).map(function (d) { return d.title; }) : ['Guía de Registro de Microcargas Decimales'];

    for (var d = 0; d < state.routine.days.length; d++) {
      var day = state.routine.days[d];
      for (var e = 0; e < day.exercises.length; e++) {
        var ex = day.exercises[e];
        if (pendingSwapIds[ex.id]) continue;
        var perfList = collectLatestExercisePerformance(state, ex);
        if (!perfList.length) continue;

        var latest = perfList[0];
        var range = parseRepRange(ex.repRange);
        var weights = latest.sets.map(function (s) { return s.weight; }).filter(function (w) { return w > 0; });
        var reps = latest.sets.map(function (s) { return s.reps; }).filter(function (r) { return r > 0; });
        var rpes = latest.sets.map(function (s) { return s.rpe; }).filter(function (x) { return x !== null && isFinite(x); });

        if (!weights.length || !reps.length) continue;
        var avgWeight = weights.reduce(function (a, b) { return a + b; }, 0) / weights.length;
        var minReps = Math.min.apply(null, reps);
        var avgReps = reps.reduce(function (a, b) { return a + b; }, 0) / reps.length;
        var avgRpe = rpes.length ? (rpes.reduce(function (a, b) { return a + b; }, 0) / rpes.length) : 8;

        // Increase condition: hit top of rep range with RPE <= 8.5
        if (minReps >= range.max && avgRpe <= 8.5) {
          var step = avgWeight >= 35 ? 2.5 : 1.25;
          var nextW = roundToStep(avgWeight + step, 0.25);
          if (ex.suggestedWeight !== nextW) {
            proposals.push({
              id: 'prop_inc_' + day.id + '_' + ex.id,
              type: 'weight_increase',
              badge: 'Subir peso (' + day.shortLabel + ')',
              dayId: day.id,
              dayLabel: day.shortLabel,
              exerciseId: ex.id,
              exerciseName: ex.name,
              title: 'Aumentar carga a ' + nextW + ' kg en ' + ex.name,
              description: 'Completaste ' + latest.sets.length + ' series al techo de ' + range.max + ' reps con ' + roundToStep(avgWeight, 0.25) + ' kg (RPE medio ' + avgRpe.toFixed(1) + '). Doble progresión autorregulada indica subir +' + step + ' kg.',
              sources: autoSources,
              payload: { newWeight: nextW, delta: step },
              applied: false
            });
          }
        }
        // Decrease condition: reps dropped below min OR RPE >= 9.2
        else if (avgReps < range.min || avgRpe >= 9.2) {
          var reducedW = Math.max(2.5, roundToStep(avgWeight * 0.9, 0.5));
          if (reducedW >= avgWeight) reducedW = Math.max(1, roundToStep(avgWeight - 1.25, 0.25));
          if (ex.suggestedWeight !== reducedW) {
            proposals.push({
              id: 'prop_dec_' + day.id + '_' + ex.id,
              type: 'weight_decrease',
              badge: 'Reducir carga (' + day.shortLabel + ')',
              dayId: day.id,
              dayLabel: day.shortLabel,
              exerciseId: ex.id,
              exerciseName: ex.name,
              title: 'Reducir carga a ' + reducedW + ' kg en ' + ex.name,
              description: 'Se detectó esfuerzo excesivo o caída de rendimiento (reps medias ' + avgReps.toFixed(1) + ' frente a objetivo ' + ex.repRange + ', RPE ' + avgRpe.toFixed(1) + '). Bajar ~10% protege la técnica y el sistema nervioso.',
              sources: autoSources,
              payload: { newWeight: reducedW, prevWeight: roundToStep(avgWeight, 0.25) },
              applied: false
            });
          }
        }
      }
    }

    // 3. Animation & Cue Modifications from Knowledge Base
    var benchDocs = findDocsMatching(docs, ['45 grados', '45°', 'codos', 'press de banca', 'bench press', 'hombro']);
    if (benchDocs.length > 0) {
      var benchEx = findExerciseInRoutine(state, 'd1_bench');
      if (benchEx && benchEx.ex.aiTag !== 'bench_45_applied') {
        proposals.push({
          id: 'prop_anim_bench45',
          type: 'animation_update',
          badge: 'Dibujo y sugerencias IA',
          dayId: benchEx.day.id,
          dayLabel: benchEx.day.shortLabel,
          exerciseId: benchEx.ex.id,
          exerciseName: benchEx.ex.name,
          title: 'Actualizar animación y técnica de Press de Banca (codos a ~45°)',
          description: 'Ajusta el dibujo de trayectoria en J, añade guía visual de codos a ~45°, refuerza el halo de cuidado en hombro anterior y ajusta tempo excéntrico a 2.5s.',
          sources: [benchDocs[0].title],
          payload: {
            aiTag: 'bench_45_applied',
            aiReason: 'Trayectoria diagonal controlada y codos a ~45° para reducir torque de pinzamiento en hombro manteniendo máximo estímulo pectoral.',
            tempo: { ecc: 2.5, pause: 0.5, con: 1.0 },
            endPatch: { elbow: [142, 166], wrist: [138, 134], elbowL: [142, 166], wristL: [138, 134] },
            angleGuides: [
              { type: 'line', from: [124, 78], to: [138, 134], text: 'Trayectoria en J · Codos ~45°' },
              { type: 'arc', anchor: 'shoulder', text: 'Escápulas retraídas' }
            ],
            cautionZones: [
              { joint: 'shoulder', label: 'Codos a 45° (no 90°)' },
              { joint: 'wrist', label: 'Antebrazo vertical' }
            ],
            howTo: [
              'Retrae y deprime escápulas creando un arco torácico estable sin despegar glúteos.',
              'Baja la barra en diagonal suave hacia el pecho bajo manteniendo los codos a ~45° del torso.',
              'Pausa 0.5s tocando el pecho sin rebotar y empuja hacia arriba y atrás sobre los hombros.'
            ],
            cautions: [
              'Evita abrir los codos a 90° en T: la literatura biomecánica muestra mayor estrés en la cápsula anterior del hombro.',
              'Controla la bajada durante 2.5 segundos para maximizar tensión mecánica segura.'
            ]
          },
          applied: false
        });
      }
    }

    var squatDocs = findDocsMatching(docs, ['kubo', 'sentadilla profunda', 'full squat', 'profundidad', 'gluteo', 'vastos']);
    if (squatDocs.length > 0) {
      var squatEx = findExerciseInRoutine(state, 'd2_squat');
      if (squatEx && squatEx.ex.aiTag !== 'squat_deep_applied') {
        proposals.push({
          id: 'prop_anim_squat_deep',
          type: 'animation_update',
          badge: 'Dibujo y sugerencias IA',
          dayId: squatEx.day.id,
          dayLabel: squatEx.day.shortLabel,
          exerciseId: squatEx.ex.id,
          exerciseName: squatEx.ex.name,
          title: 'Actualizar animación de Sentadilla a Rango Profundo (Kubo 2019)',
          description: 'Modifica el recorrido inferior del dibujo para reflejar flexión profunda (<90°), aumenta tempo excéntrico a 3.0s y añade guía de profundidad.',
          sources: [squatDocs[0].title],
          payload: {
            aiTag: 'squat_deep_applied',
            aiReason: 'Kubo et al. (2019) demostraron mayor hipertrofia de glúteo mayor, aductores y vastos en sentadilla profunda frente a media sentadilla.',
            tempo: { ecc: 3.0, pause: 0.5, con: 1.1 },
            endPatch: { head: [172, 100], neck: [164, 112], shoulder: [154, 122], hip: [126, 168], elbow: [148, 140], wrist: [154, 118], elbowL: [142, 140], wristL: [148, 118], knee: [188, 158], kneeL: [180, 158] },
            angleGuides: [
              { type: 'line', from: [98, 168], to: [212, 168], text: 'Rompe el paralelo (<90°)' },
              { type: 'arc', anchor: 'knee', text: 'Máxima flexión controlada' }
            ],
            cautionZones: [
              { joint: 'hip', label: 'Lumbar neutro en el fondo' },
              { joint: 'knee', label: 'Rodillas siguen punteras' }
            ],
            howTo: [
              'Desciende en 3 segundos controlados rompiendo el paralelo hasta donde tu movilidad conserve la espalda neutra.',
              'Mantén presión intraabdominal 360° y sube empujando el suelo con todo el pie.'
            ],
            cautions: [
              'Si aparece "butt wink" (retroversión lumbar excesiva) al fondo, mejora dorsiflexión de tobillo o usa leve elevación de talón.'
            ]
          },
          applied: false
        });
      }
    }

    var rdlDocs = findDocsMatching(docs, ['rdl', 'peso muerto rumano', 'bisagra', 'lumbar neutra', 'cizalla']);
    if (rdlDocs.length > 0) {
      var rdlEx = findExerciseInRoutine(state, 'd4_rdl');
      if (rdlEx && rdlEx.ex.aiTag !== 'rdl_neutral_applied') {
        proposals.push({
          id: 'prop_anim_rdl_neutral',
          type: 'animation_update',
          badge: 'Dibujo y sugerencias IA',
          dayId: rdlEx.day.id,
          dayLabel: rdlEx.day.shortLabel,
          exerciseId: rdlEx.ex.id,
          exerciseName: rdlEx.ex.name,
          title: 'Reforzar animación RDL: traslación posterior de cadera y lumbar neutro',
          description: 'Ajusta el dibujo de bisagra de cadera atrasando la pelvis con rodilla fija ~18°, añade línea guía de barra pegada al fémur y alerta lumbar.',
          sources: [rdlDocs[0].title],
          payload: {
            aiTag: 'rdl_neutral_applied',
            aiReason: 'Limitar la flexión lumbar protege los discos intervertebrales frente a fuerzas de cizalla y concentra la tensión en isquiotibiales y glúteos.',
            tempo: { ecc: 3.0, pause: 0.5, con: 1.1 },
            endPatch: { head: [210, 82], neck: [196, 88], shoulder: [182, 94], hip: [122, 124], elbow: [178, 128], wrist: [176, 160], elbowL: [172, 128], wristL: [170, 160], knee: [156, 166], kneeL: [148, 166] },
            angleGuides: [
              { type: 'line', from: [122, 124], to: [196, 88], text: 'Columna neutra fija' },
              { type: 'line', from: [168, 128], to: [176, 160], text: 'Barra pegada a piernas' }
            ],
            cautionZones: [
              { joint: 'hip', label: 'Cadera atrás · 0 flexión lumbar' },
              { joint: 'knee', label: 'Rodilla fija ~15-20°' }
            ],
            howTo: [
              'Desbloquea rodillas (~15-20°) y congélalas ahí; empuja la cadera hacia la pared trasera.',
              'Detente justo debajo de la rodilla cuando la cadera deje de retroceder y sube contrayendo glúteos.'
            ],
            cautions: [
              'Bajar más allá de tu flexibilidad de isquiotibiales flexiona el lumbar y eleva la cizalla discal.'
            ]
          },
          applied: false
        });
      }
    }

    var curlDocs = findDocsMatching(docs, ['curl de biceps', 'estabilidad del codo', 'momento', 'supinacion', 'balanceo']);
    if (curlDocs.length > 0) {
      var curlEx = findExerciseInRoutine(state, 'd1_biceps');
      if (curlEx && curlEx.ex.aiTag !== 'curl_strict_applied') {
        proposals.push({
          id: 'prop_anim_curl_strict',
          type: 'animation_update',
          badge: 'Dibujo y sugerencias IA',
          dayId: curlEx.day.id,
          dayLabel: curlEx.day.shortLabel,
          exerciseId: curlEx.ex.id,
          exerciseName: curlEx.ex.name,
          title: 'Optimizar animación de Curl de Bíceps: codo anclado sin balanceo',
          description: 'Bloquea el desplazamiento del codo en el dibujo, agrega guía de húmero vertical y refuerza la fase excéntrica de 3.0s.',
          sources: [curlDocs[0].title],
          payload: {
            aiTag: 'curl_strict_applied',
            aiReason: 'Evitar que el hombro adelante el codo mantiene el brazo de momento pico a ~90° sobre el bíceps braquial sin estrés en el tendón bicipital.',
            tempo: { ecc: 3.0, pause: 0.4, con: 1.0 },
            endPatch: { elbow: [164, 104], wrist: [184, 72], elbowL: [154, 104], wristL: [174, 72] },
            angleGuides: [
              { type: 'line', from: [158, 72], to: [164, 104], text: 'Húmero vertical fijo' },
              { type: 'arc', anchor: 'elbow', text: 'Pico de torque a ~90°' }
            ],
            cautionZones: [
              { joint: 'elbow', label: 'Sin adelantar el codo' },
              { joint: 'shoulder', label: 'Sin balanceo de torso' }
            ],
            howTo: [
              'Ancla ambos codos a los costados manteniendo el húmero vertical durante todo el recorrido.',
              'Supina la palma al subir y controla una bajada lenta de 3 segundos hasta extensión completa.'
            ],
            cautions: [
              'Si necesitas balancear la espalda para subir las mancuernas, reduce 1-2 kg y prioriza técnica estricta.'
            ]
          },
          applied: false
        });
      }
    }

    // 4. Generic dynamic rule for newly uploaded/edited documents mentioning pauses/eccentric tempo on any exercise
    for (var i = 0; i < docs.length; i++) {
      var doc = docs[i];
      if (doc.id.indexOf('base_') === 0) continue;
      var text = docSearchText(doc);
      var hasSlowEcc = text.indexOf('excentric') !== -1 || text.indexOf('lento') !== -1 || text.indexOf('pausa') !== -1 || text.indexOf('tempo') !== -1;
      if (hasSlowEcc) {
        // Check if hip thrust or lateral raise is mentioned specifically
        if (text.indexOf('hip thrust') !== -1) {
          var htEx = findExerciseInRoutine(state, 'd4_hipthrust');
          if (htEx && htEx.ex.aiTag !== 'ht_pause_applied') {
            proposals.push({
              id: 'prop_anim_ht_custom_' + doc.id,
              type: 'animation_update',
              badge: 'Dibujo y sugerencias IA',
              dayId: htEx.day.id,
              dayLabel: htEx.day.shortLabel,
              exerciseId: htEx.ex.id,
              exerciseName: htEx.ex.name,
              title: 'Actualizar Hip Thrust: pausa isométrica arriba de 1.0s',
              description: 'Detectada recomendación de pausa/control en "' + doc.title + '". Ajusta la animación con pausa marcada arriba y guía de retroversión pélvica.',
              sources: [doc.title],
              payload: {
                aiTag: 'ht_pause_applied',
                aiReason: 'Pausa isométrica en extensión máxima incrementa activación de glúteo mayor sin hiperextender la zona lumbar.',
                tempo: { ecc: 2.2, pause: 1.0, con: 1.0 },
                angleGuides: [{ type: 'line', from: [120, 152], to: [198, 158], text: 'Pausa 1s en bloqueo neutro' }],
                cautionZones: [{ joint: 'hip', label: 'Costillas abajo · glúteo activo' }],
                howTo: ['Sube hasta alinear torso y muslos, sostén 1 segundo completo contrayendo glúteos y baja en 2.2s.'],
                cautions: ['Evita hiperextender la zona lumbar en la pausa superior.']
              },
              applied: false
            });
          }
        }
      }
    }

    return proposals;
  }

  function findExerciseInRoutine(state, exId) {
    for (var d = 0; d < state.routine.days.length; d++) {
      var day = state.routine.days[d];
      for (var e = 0; e < day.exercises.length; e++) {
        if (day.exercises[e].id === exId) {
          return { day: day, ex: day.exercises[e], index: e };
        }
      }
    }
    return null;
  }

  function applyProposal(state, proposal) {
    if (!proposal || proposal.applied) return false;
    var found = findExerciseInRoutine(state, proposal.exerciseId);
    if (!found) return false;

    var ex = found.ex;
    if (proposal.type === 'weight_increase' || proposal.type === 'weight_decrease') {
      ex.suggestedWeight = proposal.payload.newWeight;
      ex.aiWeightNote = proposal.description;
      ex.aiSources = proposal.sources.slice();
    } else if (proposal.type === 'exercise_swap') {
      var alt = global.GymData.ALTERNATIVE_EXERCISES[proposal.payload.targetAltKey];
      if (!alt) return false;
      var prevPerf = collectLatestExercisePerformance(state, ex);
      ex.previousName = ex.name;
      ex.previousAnimSpec = JSON.parse(JSON.stringify(ex.animSpec));
      ex.name = alt.name;
      ex.muscleGroup = alt.muscleGroup;
      ex.sets = alt.sets;
      ex.repRange = alt.repRange;
      ex.restSec = alt.restSec;
      ex.animKey = alt.animKey;
      ex.animSpec = JSON.parse(JSON.stringify(alt.animSpec));
      ex.aiModified = true;
      ex.aiReason = proposal.description;
      ex.aiSources = proposal.sources.slice();

      // Clear stale load suggestion from previous exercise and compute safe starting load if factor < 1
      ex.suggestedWeight = null;
      ex.aiWeightNote = null;
      if (proposal.payload.loadFactor && proposal.payload.loadFactor < 1 && prevPerf.length && prevPerf[0].sets.length) {
        var avgOldW = prevPerf[0].sets.reduce(function (a, s) { return a + s.weight; }, 0) / prevPerf[0].sets.length;
        if (avgOldW > 0) {
          ex.suggestedWeight = Math.max(2.5, roundToStep(avgOldW * proposal.payload.loadFactor, 0.5));
          ex.aiWeightNote = 'Carga inicial adaptada (~-10%) por mayor estiramiento en longitud larga.';
        }
      }
    } else if (proposal.type === 'animation_update') {
      if (!ex.previousAnimSpec) {
        ex.previousAnimSpec = JSON.parse(JSON.stringify(ex.animSpec));
      }
      var p = proposal.payload;
      if (p.tempo) ex.animSpec.tempo = Object.assign({}, p.tempo);
      if (p.endPatch) ex.animSpec.keyframes.end = buildPose(ex.animSpec.keyframes.end, p.endPatch);
      if (p.startPatch) ex.animSpec.keyframes.start = buildPose(ex.animSpec.keyframes.start, p.startPatch);
      if (p.angleGuides) ex.animSpec.angleGuides = JSON.parse(JSON.stringify(p.angleGuides));
      if (p.cautionZones) ex.animSpec.cautionZones = JSON.parse(JSON.stringify(p.cautionZones));
      if (p.howTo) ex.animSpec.howTo = p.howTo.slice();
      if (p.cautions) ex.animSpec.cautions = p.cautions.slice();
      ex.aiModified = true;
      ex.aiTag = p.aiTag;
      ex.aiReason = p.aiReason;
      ex.aiSources = proposal.sources.slice();
    }

    proposal.applied = true;
    return true;
  }

  function answerQuestion(question, state, docs) {
    var q = normalizeText(question);
    var stopWords = { 'para': 1, 'como': 1, 'porque': 1, 'conviene': 1, 'sobre': 1, 'esta': 1, 'este': 1, 'cual': 1, 'donde': 1 };
    var words = q.replace(/[¿?¡!.,;:]/g, ' ').split(/\s+/).filter(function (w) {
      return w.length >= 3 && !stopWords[w];
    });
    var phrases = [];
    for (var wi = 0; wi < words.length - 1; wi++) {
      phrases.push(words[wi] + ' ' + words[wi + 1]);
    }
    var searchTerms = phrases.concat(words);
    var rankedDocs = findDocsMatching(docs, searchTerms.length ? searchTerms : ['hipertrofia']);

    var parts = [];
    if (q.indexOf('peso') !== -1 || q.indexOf('subir') !== -1 || q.indexOf('bajar') !== -1 || q.indexOf('carga') !== -1 || q.indexOf('remo') !== -1) {
      parts.push('Para ajustar pesos usamos doble progresión autorregulada: si alcanzas el techo de repeticiones en todas tus series con RPE ≤ 8.5, sube +1.25 kg (aislados/mancuernas) o +2.5 kg (compuestos). Si el RPE sube a ≥ 9.2 o caes debajo del rango mínimo, reduce ~10% para proteger la técnica.');
    }
    if (q.indexOf('femoral') !== -1 || q.indexOf('isquio') !== -1 || q.indexOf('triceps') !== -1 || q.indexOf('sentadilla') !== -1 || q.indexOf('banca') !== -1 || q.indexOf('rdl') !== -1) {
      parts.push('Según la evidencia cargada en tu Base de Conocimiento: entrenar en longitud muscular larga (Curl Femoral Sentado y Tríceps Sobre la Cabeza) y rango profundo controlado (Sentadilla profunda, RDL con columna neutra, Press Banca con codos a ~45°) maximiza el estímulo mecánico reduciendo estrés articular.');
    }
    if (parts.length === 0) {
      parts.push('He revisado tu Base de Conocimiento (' + docs.length + ' materiales) y tu rutina actual de 4 días (~60 min). Usa "Analizar Base de Datos y Progreso" para generar o aplicar ajustes concretos en pesos, ejercicios y animaciones.');
    }

    if (rankedDocs.length > 0) {
      var top = rankedDocs[0];
      var snippet = (top.extractedText || '').slice(0, 220);
      parts.push('Extracto relevante de "' + top.title + '": "' + snippet + (top.extractedText && top.extractedText.length > 220 ? '...' : '') + '"');
    }

    return {
      role: 'assistant',
      text: parts.join('\n\n'),
      sources: rankedDocs.slice(0, 3).map(function (d) { return d.title; })
    };
  }

  global.GymCoach = {
    analyze: analyze,
    applyProposal: applyProposal,
    answerQuestion: answerQuestion
  };
})(window);
