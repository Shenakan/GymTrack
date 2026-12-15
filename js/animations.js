(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var rafId = null;
  var currentExercise = null;
  var showingOriginal = false;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutSine(t) {
    return -(Math.cos(Math.PI * t) - 1) / 2;
  }

  function interpolatePose(startPose, endPose, t) {
    var result = {};
    for (var key in startPose) {
      if (Object.prototype.hasOwnProperty.call(startPose, key)) {
        var p0 = startPose[key];
        var p1 = endPose[key] || p0;
        result[key] = [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)];
      }
    }
    return result;
  }

  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, attrs[k]);
      }
    }
    if (parent) parent.appendChild(el);
    return el;
  }

  function drawApparatus(svg, apparatus, pose, t) {
    // Ground line
    svgEl('line', { x1: 24, y1: 210, x2: 296, y2: 210, stroke: '#334155', 'stroke-width': 2, 'stroke-linecap': 'round' }, svg);

    if (apparatus === 'bench_barbell' || apparatus === 'bench_dumbbell') {
      svgEl('rect', { x: 102, y: 158, width: 92, height: 8, rx: 4, fill: '#334155' }, svg);
      svgEl('line', { x1: 116, y1: 166, x2: 116, y2: 208, stroke: '#475569', 'stroke-width': 4 }, svg);
      svgEl('line', { x1: 180, y1: 166, x2: 180, y2: 208, stroke: '#475569', 'stroke-width': 4 }, svg);
      if (apparatus === 'bench_barbell') {
        var wx = pose.wrist[0];
        var wy = pose.wrist[1];
        svgEl('line', { x1: wx - 28, y1: wy, x2: wx + 28, y2: wy, stroke: '#94a3b8', 'stroke-width': 3 }, svg);
        svgEl('rect', { x: wx - 32, y: wy - 14, width: 7, height: 28, rx: 2, fill: '#38bdf8' }, svg);
        svgEl('rect', { x: wx + 25, y: wy - 14, width: 7, height: 28, rx: 2, fill: '#38bdf8' }, svg);
      } else {
        svgEl('rect', { x: pose.wrist[0] - 8, y: pose.wrist[1] - 5, width: 16, height: 10, rx: 3, fill: '#38bdf8' }, svg);
      }
    } else if (apparatus === 'incline_bench_db') {
      svgEl('line', { x1: 104, y1: 108, x2: 166, y2: 168, stroke: '#334155', 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
      svgEl('line', { x1: 166, y1: 168, x2: 196, y2: 168, stroke: '#334155', 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
      svgEl('line', { x1: 120, y1: 130, x2: 120, y2: 208, stroke: '#475569', 'stroke-width': 4 }, svg);
      svgEl('line', { x1: 182, y1: 168, x2: 182, y2: 208, stroke: '#475569', 'stroke-width': 4 }, svg);
      svgEl('rect', { x: pose.wrist[0] - 8, y: pose.wrist[1] - 5, width: 16, height: 10, rx: 3, fill: '#38bdf8' }, svg);
    } else if (apparatus === 'barbell_squat') {
      svgEl('circle', { cx: pose.shoulder[0] - 6, cy: pose.shoulder[1] - 2, r: 11, fill: 'none', stroke: '#38bdf8', 'stroke-width': 3 }, svg);
      svgEl('circle', { cx: pose.shoulder[0] - 6, cy: pose.shoulder[1] - 2, r: 4, fill: '#94a3b8' }, svg);
    } else if (apparatus === 'barbell_rdl') {
      var bx = pose.wrist[0];
      var by = pose.wrist[1];
      svgEl('circle', { cx: bx, cy: by, r: 12, fill: 'none', stroke: '#38bdf8', 'stroke-width': 3 }, svg);
      svgEl('circle', { cx: bx, cy: by, r: 4, fill: '#94a3b8' }, svg);
    } else if (apparatus === 'dumbbell_curl' || apparatus === 'dumbbells_standing') {
      svgEl('rect', { x: pose.wrist[0] - 7, y: pose.wrist[1] - 4, width: 14, height: 8, rx: 3, fill: '#38bdf8' }, svg);
      svgEl('rect', { x: pose.wristL[0] - 7, y: pose.wristL[1] - 4, width: 14, height: 8, rx: 3, fill: '#38bdf8' }, svg);
    } else if (apparatus === 'seated_bench_db') {
      svgEl('rect', { x: 142, y: 80, width: 8, height: 76, rx: 4, fill: '#334155' }, svg);
      svgEl('rect', { x: 142, y: 150, width: 42, height: 8, rx: 4, fill: '#334155' }, svg);
      svgEl('line', { x1: 158, y1: 158, x2: 158, y2: 208, stroke: '#475569', 'stroke-width': 4 }, svg);
      svgEl('rect', { x: pose.wrist[0] - 7, y: pose.wrist[1] - 4, width: 14, height: 8, rx: 3, fill: '#38bdf8' }, svg);
      svgEl('rect', { x: pose.wristL[0] - 7, y: pose.wristL[1] - 4, width: 14, height: 8, rx: 3, fill: '#38bdf8' }, svg);
    } else if (apparatus === 'pulldown_machine') {
      svgEl('rect', { x: 142, y: 164, width: 44, height: 8, rx: 4, fill: '#334155' }, svg);
      svgEl('line', { x1: 160, y1: 18, x2: pose.wrist[0] - 24, y2: pose.wrist[1], stroke: '#64748b', 'stroke-width': 2, 'stroke-dasharray': '3 3' }, svg);
      svgEl('line', { x1: pose.wristL[0] - 10, y1: pose.wristL[1], x2: pose.wrist[0] + 10, y2: pose.wrist[1], stroke: '#38bdf8', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
    } else if (apparatus === 'cable_high' || apparatus === 'cable_overhead') {
      var anchorX = apparatus === 'cable_overhead' ? 76 : 248;
      var anchorY = apparatus === 'cable_overhead' ? 144 : 42;
      svgEl('line', { x1: anchorX, y1: 24, x2: anchorX, y2: 208, stroke: '#334155', 'stroke-width': 5 }, svg);
      svgEl('circle', { cx: anchorX, cy: anchorY, r: 5, fill: '#38bdf8' }, svg);
      svgEl('line', { x1: anchorX, y1: anchorY, x2: pose.wrist[0], y2: pose.wrist[1], stroke: '#94a3b8', 'stroke-width': 2 }, svg);
    } else if (apparatus === 'cable_row') {
      svgEl('rect', { x: 112, y: 170, width: 68, height: 8, rx: 4, fill: '#334155' }, svg);
      svgEl('line', { x1: 248, y1: 136, x2: pose.wrist[0], y2: pose.wrist[1], stroke: '#94a3b8', 'stroke-width': 2 }, svg);
      svgEl('rect', { x: 244, y: 60, width: 8, height: 148, fill: '#334155' }, svg);
    } else if (apparatus === 'cable_fly_station') {
      svgEl('line', { x1: 52, y1: 30, x2: 52, y2: 208, stroke: '#334155', 'stroke-width': 4 }, svg);
      svgEl('line', { x1: 268, y1: 30, x2: 268, y2: 208, stroke: '#334155', 'stroke-width': 4 }, svg);
      svgEl('line', { x1: 52, y1: 86, x2: pose.wristL[0], y2: pose.wristL[1], stroke: '#94a3b8', 'stroke-width': 1.8 }, svg);
      svgEl('line', { x1: 268, y1: 86, x2: pose.wrist[0], y2: pose.wrist[1], stroke: '#94a3b8', 'stroke-width': 1.8 }, svg);
    } else if (apparatus === 'leg_press_machine') {
      svgEl('line', { x1: 96, y1: 128, x2: 134, y2: 192, stroke: '#334155', 'stroke-width': 8, 'stroke-linecap': 'round' }, svg);
      svgEl('line', { x1: pose.ankle[0] - 8, y1: pose.ankle[1] - 18, x2: pose.ankle[0] + 18, y2: pose.ankle[1] + 14, stroke: '#38bdf8', 'stroke-width': 6, 'stroke-linecap': 'round' }, svg);
    } else if (apparatus === 'lying_curl_machine') {
      svgEl('rect', { x: 102, y: 158, width: 104, height: 8, rx: 4, fill: '#334155' }, svg);
      svgEl('circle', { cx: pose.ankle[0], cy: pose.ankle[1] - 6, r: 7, fill: '#38bdf8' }, svg);
    } else if (apparatus === 'seated_curl_machine' || apparatus === 'leg_ext_machine') {
      svgEl('rect', { x: 108, y: 84, width: 8, height: 80, rx: 4, fill: '#334155' }, svg);
      svgEl('rect', { x: 112, y: 160, width: 64, height: 8, rx: 4, fill: '#334155' }, svg);
      svgEl('circle', { cx: pose.ankle[0], cy: pose.ankle[1], r: 7, fill: '#38bdf8' }, svg);
    } else if (apparatus === 'bench_hip_thrust' || apparatus === 'bulgarian_bench') {
      svgEl('rect', { x: 84, y: 162, width: 42, height: 46, rx: 4, fill: '#334155' }, svg);
      if (apparatus === 'bench_hip_thrust') {
        svgEl('circle', { cx: pose.hip[0], cy: pose.hip[1] - 4, r: 10, fill: 'none', stroke: '#38bdf8', 'stroke-width': 3 }, svg);
      }
    } else if (apparatus === 'calf_step' || apparatus === 'seated_calf_machine') {
      svgEl('rect', { x: 140, y: 198, width: 44, height: 12, rx: 2, fill: '#334155' }, svg);
      if (apparatus === 'seated_calf_machine') {
        svgEl('rect', { x: 114, y: 84, width: 8, height: 78, rx: 4, fill: '#334155' }, svg);
        svgEl('rect', { x: 116, y: 158, width: 48, height: 8, rx: 4, fill: '#334155' }, svg);
      }
    } else if (apparatus === 'band_overhead' || apparatus === 'band_horizontal') {
      svgEl('line', { x1: pose.wristL[0], y1: pose.wristL[1], x2: pose.wrist[0], y2: pose.wrist[1], stroke: '#38bdf8', 'stroke-width': 3 }, svg);
    } else if (apparatus === 'dowel') {
      svgEl('line', { x1: pose.hip[0] - 8, y1: pose.hip[1], x2: pose.head[0] - 8, y2: pose.head[1], stroke: '#38bdf8', 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
    } else if (apparatus === 'mat') {
      svgEl('rect', { x: 64, y: 204, width: 190, height: 5, rx: 2, fill: '#334155' }, svg);
    }
    void t;
  }

  function drawLimb(svg, a, b, color, width) {
    svgEl('line', {
      x1: a[0], y1: a[1], x2: b[0], y2: b[1],
      stroke: color, 'stroke-width': width, 'stroke-linecap': 'round'
    }, svg);
  }

  function drawFigure(svg, p) {
    // Back limbs (muted)
    drawLimb(svg, p.hip, p.kneeL, '#475569', 6);
    drawLimb(svg, p.kneeL, p.ankleL, '#475569', 5);
    drawLimb(svg, p.shoulder, p.elbowL, '#475569', 5);
    drawLimb(svg, p.elbowL, p.wristL, '#475569', 4);

    // Torso & Spine
    drawLimb(svg, p.hip, p.shoulder, '#e2e8f0', 7);
    drawLimb(svg, p.shoulder, p.neck, '#cbd5e1', 5);

    // Front limbs (primary)
    drawLimb(svg, p.hip, p.knee, '#cbd5e1', 6.5);
    drawLimb(svg, p.knee, p.ankle, '#cbd5e1', 5.5);
    drawLimb(svg, p.shoulder, p.elbow, '#f8fafc', 5.5);
    drawLimb(svg, p.elbow, p.wrist, '#f8fafc', 5);

    // Head
    svgEl('circle', { cx: p.head[0], cy: p.head[1], r: 10.5, fill: '#0f172a', stroke: '#f8fafc', 'stroke-width': 2.5 }, svg);

    // Key joints
    var joints = [p.shoulder, p.elbow, p.wrist, p.hip, p.knee, p.ankle];
    for (var i = 0; i < joints.length; i++) {
      svgEl('circle', { cx: joints[i][0], cy: joints[i][1], r: 3.3, fill: '#38bdf8' }, svg);
    }
  }

  function drawPillLabel(svg, x, y, text, color, bgColor, borderColor, align) {
    var fontSize = 9.2;
    var estW = Math.min(200, Math.max(46, text.length * 5.2 + 12));
    var boxX = x - estW / 2;
    if (align === 'left') boxX = x;
    else if (align === 'right') boxX = x - estW;
    boxX = Math.max(6, Math.min(314 - estW, boxX));
    var boxY = Math.max(4, Math.min(220, y - 11));

    svgEl('rect', {
      x: boxX.toFixed(1),
      y: boxY.toFixed(1),
      width: estW.toFixed(1),
      height: 15,
      rx: 4,
      fill: bgColor || 'rgba(8, 12, 20, 0.88)',
      stroke: borderColor || 'rgba(51, 65, 85, 0.8)',
      'stroke-width': 1
    }, svg);

    var txt = svgEl('text', {
      x: (boxX + estW / 2).toFixed(1),
      y: (boxY + 10.5).toFixed(1),
      fill: color,
      'font-size': String(fontSize),
      'font-weight': '600',
      'text-anchor': 'middle'
    }, svg);
    txt.textContent = text;
    return { cx: boxX + estW / 2, cy: boxY + 7.5, top: boxY, bottom: boxY + 15 };
  }

  function drawGuidesAndCautions(svg, spec, p, pulsePhase) {
    // Dedicated top rail for angle guides (prevents overlapping limbs/weights)
    var topSlotY = 16;
    if (Array.isArray(spec.angleGuides)) {
      for (var i = 0; i < spec.angleGuides.length; i++) {
        var g = spec.angleGuides[i];
        if (g.type === 'line' && g.from && g.to) {
          svgEl('line', {
            x1: g.from[0], y1: g.from[1], x2: g.to[0], y2: g.to[1],
            stroke: '#22d3ee', 'stroke-width': 1.6, 'stroke-dasharray': '4 4', opacity: '0.85'
          }, svg);
          if (g.text) {
            var align = i % 2 === 0 ? 'left' : 'right';
            var anchorX = align === 'left' ? 10 : 310;
            drawPillLabel(svg, anchorX, topSlotY, g.text, '#67e8f9', 'rgba(8, 22, 34, 0.92)', 'rgba(34, 211, 238, 0.4)', align);
            if (i % 2 === 1) topSlotY += 19;
          }
        } else if (g.type === 'arc' && g.anchor && p[g.anchor]) {
          var pt = p[g.anchor];
          svgEl('circle', {
            cx: pt[0], cy: pt[1], r: 15,
            fill: 'none', stroke: '#22d3ee', 'stroke-width': 1.4, 'stroke-dasharray': '3 3', opacity: '0.8'
          }, svg);
          if (g.text) {
            var alignArc = i % 2 === 0 ? 'left' : 'right';
            var anchorArcX = alignArc === 'left' ? 10 : 310;
            var pill = drawPillLabel(svg, anchorArcX, topSlotY, g.text, '#67e8f9', 'rgba(8, 22, 34, 0.92)', 'rgba(34, 211, 238, 0.4)', alignArc);
            svgEl('line', {
              x1: pill.cx, y1: pill.bottom, x2: pt[0], y2: pt[1],
              stroke: 'rgba(34, 211, 238, 0.35)', 'stroke-width': 1, 'stroke-dasharray': '2 2'
            }, svg);
            if (i % 2 === 1) topSlotY += 19;
          }
        }
      }
    }

    // Dedicated bottom rail + joint pulse halo for caution zones (zero overlap)
    if (Array.isArray(spec.cautionZones)) {
      var rPulse = 10 + 5 * (0.5 + 0.5 * Math.sin(pulsePhase));
      var opPulse = 0.25 + 0.35 * (0.5 + 0.5 * Math.cos(pulsePhase));
      for (var c = 0; c < spec.cautionZones.length; c++) {
        var cz = spec.cautionZones[c];
        var jPt = p[cz.joint] || p.hip;
        svgEl('circle', {
          cx: jPt[0], cy: jPt[1], r: rPulse,
          fill: 'rgba(251, 191, 36, 0.14)', stroke: '#fbbf24', 'stroke-width': 1.5, opacity: opPulse.toFixed(2)
        }, svg);
        if (cz.label) {
          var cAlign = c % 2 === 0 ? 'left' : 'right';
          var cX = cAlign === 'left' ? 10 : 310;
          var cY = 228 - Math.floor(c / 2) * 18;
          var cPill = drawPillLabel(svg, cX, cY, '⚠ ' + cz.label, '#fde68a', 'rgba(28, 20, 6, 0.92)', 'rgba(251, 191, 36, 0.45)', cAlign);
          svgEl('line', {
            x1: cPill.cx, y1: cPill.top, x2: jPt[0], y2: jPt[1],
            stroke: 'rgba(251, 191, 36, 0.35)', 'stroke-width': 1, 'stroke-dasharray': '2 2'
          }, svg);
        }
      }
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function renderGuidanceLists(spec, exercise) {
    var howToList = document.getElementById('animHowToList');
    var cautionList = document.getElementById('animCautionList');
    var aiBadge = document.getElementById('animModalAiBadge');
    var aiBox = document.getElementById('animAiSourceBox');
    var aiText = document.getElementById('animAiReasonText');
    var tempoLabel = document.getElementById('animTempoLabel');

    howToList.innerHTML = '';
    (spec.howTo || []).forEach(function (item) {
      var li = document.createElement('li');
      li.textContent = item;
      howToList.appendChild(li);
    });

    cautionList.innerHTML = '';
    (spec.cautions || []).forEach(function (item) {
      var li = document.createElement('li');
      li.textContent = item;
      cautionList.appendChild(li);
    });

    var t = spec.tempo || { ecc: 2, pause: 0.3, con: 1 };
    tempoLabel.textContent = 'Tempo: ' + t.ecc + 's - ' + t.pause + 's - ' + t.con + 's';

    var hasAi = !!(exercise.aiModified && exercise.previousAnimSpec);
    aiBadge.hidden = !hasAi;
    aiBox.hidden = !(exercise.aiModified && !showingOriginal);
    if (exercise.aiReason) {
      aiText.textContent = exercise.aiReason + (exercise.aiSources && exercise.aiSources.length ? ' (Fuente: ' + exercise.aiSources.join(', ') + ')' : '');
    }
  }

  function startLoop() {
    stopLoop();
    var svg = document.getElementById('exerciseAnimSvg');
    var phaseLabel = document.getElementById('animPhaseLabel');
    var startTime = performance.now();

    function tick(now) {
      if (!currentExercise) return;
      var spec = (showingOriginal && currentExercise.previousAnimSpec)
        ? currentExercise.previousAnimSpec
        : currentExercise.animSpec;

      var tempo = spec.tempo || { ecc: 2.0, pause: 0.4, con: 1.2 };
      var total = tempo.ecc + tempo.pause + tempo.con + 0.3;
      var elapsed = ((now - startTime) / 1000) % total;

      var progress = 0;
      var phaseName = 'Excéntrica';
      if (elapsed < tempo.ecc) {
        progress = easeInOutSine(elapsed / tempo.ecc);
        phaseName = 'Excéntrica (' + tempo.ecc + 's)';
      } else if (elapsed < tempo.ecc + tempo.pause) {
        progress = 1;
        phaseName = 'Pausa / Control';
      } else if (elapsed < tempo.ecc + tempo.pause + tempo.con) {
        var conT = (elapsed - tempo.ecc - tempo.pause) / tempo.con;
        progress = 1 - easeInOutSine(conT);
        phaseName = 'Concéntrica (' + tempo.con + 's)';
      } else {
        progress = 0;
        phaseName = 'Inicio';
      }

      phaseLabel.textContent = phaseName;

      var pose = interpolatePose(spec.keyframes.start, spec.keyframes.end, progress);
      svg.innerHTML = '';
      drawApparatus(svg, spec.apparatus, pose, progress);
      drawFigure(svg, pose);
      drawGuidesAndCautions(svg, spec, pose, (now - startTime) / 280);

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  function open(exercise, categoryLabel) {
    currentExercise = exercise;
    showingOriginal = false;

    var modal = document.getElementById('animationModal');
    var titleEl = document.getElementById('animModalTitle');
    var catEl = document.getElementById('animModalCategory');
    var compareBtn = document.getElementById('animCompareBtn');

    titleEl.textContent = exercise.name;
    catEl.textContent = categoryLabel || exercise.muscleGroup || 'Técnica';

    if (exercise.previousAnimSpec) {
      compareBtn.hidden = false;
      compareBtn.textContent = 'Ver versión original';
    } else {
      compareBtn.hidden = true;
    }

    renderGuidanceLists(exercise.animSpec, exercise);
    modal.hidden = false;
    startLoop();
  }

  function close() {
    stopLoop();
    currentExercise = null;
    var modal = document.getElementById('animationModal');
    modal.hidden = true;
  }

  function initModalEvents() {
    var modal = document.getElementById('animationModal');
    var closeBtn = document.getElementById('closeAnimModalBtn');
    var compareBtn = document.getElementById('animCompareBtn');

    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) close();
    });
    compareBtn.addEventListener('click', function () {
      if (!currentExercise || !currentExercise.previousAnimSpec) return;
      showingOriginal = !showingOriginal;
      compareBtn.textContent = showingOriginal ? 'Ver versión Coach IA' : 'Ver versión original';
      var spec = showingOriginal ? currentExercise.previousAnimSpec : currentExercise.animSpec;
      renderGuidanceLists(spec, currentExercise);
    });
  }

  global.GymAnimations = {
    open: open,
    close: close,
    initModalEvents: initModalEvents
  };
})(window);
