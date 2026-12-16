(function () {
  'use strict';

  var PALETTE = ['#2563EB', '#0D9488', '#F59E0B', '#EC4899', '#8B5CF6', '#10B981', '#EF4444', '#6366F1'];

  var PRESETS = lessonExamples.PRESETS();

  var state = {
    presetKey: 'hobby',
    groupA: 'ชาย',
    groupB: 'หญิง',
    rows: [],
    tableView: 'oneway',
    chartType: 'bar',
    multiMode: 'grouped',
    misleading: false,
    fontScaleStep: 0,
    dark: false,
    penActive: false,
    penColor: '#2563EB',
    quizTopic: 'all',
    quizCurrent: null,
    quizSelected: null,
    quizRevealed: false
  };

  var fontScales = [1, 1.12, 1.24];
  var hitRegions = [];

  function showToast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.classList.remove('show');
    }, 2200);
  }

  function renderMathIn(el) {
    if (typeof window.renderMathInElement === 'function' && el) {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false }
          ],
          throwOnError: false
        });
      } catch (e) { /* ignore KaTeX render errors */ }
    }
  }

  function loadPreset(key) {
    var p = PRESETS[key] || PRESETS.hobby;
    state.presetKey = key;
    state.groupA = p.groupA;
    state.groupB = p.groupB;
    state.rows = p.rows.map(function (r) {
      return { id: r.id, label: r.label, a: r.a, b: r.b };
    });
    renderExplore();
  }

  function computeStats() {
    var totalA = 0;
    var totalB = 0;
    var n = 0;
    var items = state.rows.map(function (r, idx) {
      var f = Math.max(0, (Number(r.a) || 0) + (Number(r.b) || 0));
      totalA += Math.max(0, Number(r.a) || 0);
      totalB += Math.max(0, Number(r.b) || 0);
      n += f;
      return {
        id: r.id,
        label: r.label,
        a: Math.max(0, Number(r.a) || 0),
        b: Math.max(0, Number(r.b) || 0),
        f: f,
        color: PALETTE[idx % PALETTE.length]
      };
    });

    var maxF = 0;
    var minF = items.length ? items[0].f : 0;
    items.forEach(function (it) {
      if (it.f > maxF) maxF = it.f;
      if (it.f < minF) minF = it.f;
      it.prop = n > 0 ? it.f / n : 0;
      it.pct = n > 0 ? (it.f / n) * 100 : 0;
      it.deg = n > 0 ? (it.f / n) * 360 : 0;
    });

    var modes = items.filter(function (it) { return it.f === maxF && maxF > 0; });
    var allEqual = items.length > 1 && maxF === minF;
    var modeText = 'ไม่มีข้อมูล';
    var modeSub = 'กรุณาเพิ่มข้อมูล';
    if (n > 0) {
      if (allEqual) {
        modeText = 'ไม่มีฐานนิยม';
        modeSub = 'ทุกประเภทมีความถี่เท่ากัน (' + maxF + ')';
      } else {
        modeText = modes.map(function (m) { return m.label; }).join(', ');
        modeSub = modes.length > 1
          ? 'มีหลายฐานนิยม (ความถี่ ' + maxF + ')'
          : 'ความถี่สูงสุด ' + maxF + ' จาก ' + n;
      }
    }

    return {
      items: items,
      n: n,
      totalA: totalA,
      totalB: totalB,
      maxF: maxF,
      minF: minF,
      modes: modes,
      allEqual: allEqual,
      modeText: modeText,
      modeSub: modeSub
    };
  }

  function renderExplore() {
    var stats = computeStats();
    document.getElementById('kpi-n').textContent = stats.n.toLocaleString('th-TH');
    document.getElementById('kpi-groups').textContent = state.groupA + ' ' + stats.totalA + ' • ' + state.groupB + ' ' + stats.totalB;
    document.getElementById('kpi-k').textContent = stats.items.length;
    document.getElementById('kpi-mode').textContent = stats.modeText;
    document.getElementById('kpi-mode-sub').textContent = stats.modeSub;

    var maxPct = stats.n > 0 ? (stats.maxF / stats.n) * 100 : 0;
    var maxDeg = stats.n > 0 ? (stats.maxF / stats.n) * 360 : 0;
    document.getElementById('kpi-max-pct').textContent = maxPct.toFixed(1) + '%';
    document.getElementById('kpi-max-deg').textContent = maxDeg.toFixed(1) + '° บนวงกลม';

    document.getElementById('th-grp-a').textContent = state.groupA;
    document.getElementById('th-grp-b').textContent = state.groupB;

    renderTables(stats);
    renderChart(stats);
  }

  function renderTables(stats) {
    var tbody1 = document.getElementById('tbody-oneway');
    var tfoot1 = document.getElementById('tfoot-oneway');
    var tbody2 = document.getElementById('tbody-twoway');
    var tfoot2 = document.getElementById('tfoot-twoway');

    tbody1.innerHTML = '';
    tbody2.innerHTML = '';

    stats.items.forEach(function (it, idx) {
      var isMode = !stats.allEqual && stats.maxF > 0 && it.f === stats.maxF;
      var tr1 = document.createElement('tr');
      tr1.innerHTML =
        '<td><div class="cat-cell"><span class="cat-dot" style="background:' + it.color + '"></span><span>' + escapeHtml(it.label) + '</span>' +
        (isMode ? '<span class="mode-pill">ฐานนิยม</span>' : '') + '</div></td>' +
        '<td><div class="freq-ctrl">' +
        '<button type="button" class="freq-btn" data-act="dec" data-idx="' + idx + '" aria-label="ลด">-</button>' +
        '<input type="number" class="freq-num" min="0" value="' + it.f + '" data-act="set" data-idx="' + idx + '" aria-label="ความถี่" />' +
        '<button type="button" class="freq-btn" data-act="inc" data-idx="' + idx + '" aria-label="เพิ่ม">+</button>' +
        '</div></td>' +
        '<td>' + it.prop.toFixed(3) + '</td>' +
        '<td>' + it.pct.toFixed(1) + '%</td>' +
        '<td>' + it.deg.toFixed(1) + '°</td>' +
        '<td><button type="button" class="del-btn" data-act="del" data-idx="' + idx + '" title="ลบรายการ">✕</button></td>';
      tbody1.appendChild(tr1);

      var tr2 = document.createElement('tr');
      tr2.innerHTML =
        '<td><div class="cat-cell"><span class="cat-dot" style="background:' + it.color + '"></span><span>' + escapeHtml(it.label) + '</span></div></td>' +
        '<td><input type="number" class="freq-num" min="0" value="' + it.a + '" data-act="setA" data-idx="' + idx + '" aria-label="กลุ่ม 1" /></td>' +
        '<td><input type="number" class="freq-num" min="0" value="' + it.b + '" data-act="setB" data-idx="' + idx + '" aria-label="กลุ่ม 2" /></td>' +
        '<td><strong>' + it.f + '</strong></td>' +
        '<td>' + it.pct.toFixed(1) + '%</td>';
      tbody2.appendChild(tr2);
    });

    tfoot1.innerHTML =
      '<tr>' +
      '<td>รวมทั้งหมด ($n$)</td>' +
      '<td style="text-align:center;">' + stats.n + '</td>' +
      '<td>' + (stats.n > 0 ? '1.000' : '0.000') + '</td>' +
      '<td>' + (stats.n > 0 ? '100.0%' : '0.0%') + '</td>' +
      '<td>' + (stats.n > 0 ? '360.0°' : '0.0°') + '</td>' +
      '<td></td>' +
      '</tr>';

    tfoot2.innerHTML =
      '<tr>' +
      '<td>รวมคอลัมน์</td>' +
      '<td>' + stats.totalA + '</td>' +
      '<td>' + stats.totalB + '</td>' +
      '<td>' + stats.n + '</td>' +
      '<td>' + (stats.n > 0 ? '100.0%' : '0.0%') + '</td>' +
      '</tr>';

    renderMathIn(document.getElementById('table-oneway-wrap'));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getThemeColors() {
    var cs = getComputedStyle(document.documentElement);
    return {
      text: cs.getPropertyValue('--text').trim() || '#0F172A',
      muted: cs.getPropertyValue('--text-muted').trim() || '#475569',
      border: cs.getPropertyValue('--border').trim() || '#E2E8F0',
      surface: cs.getPropertyValue('--surface').trim() || '#FFFFFF',
      primary: cs.getPropertyValue('--primary').trim() || '#2563EB',
      danger: cs.getPropertyValue('--danger').trim() || '#DC2626',
      accent: cs.getPropertyValue('--accent').trim() || '#0D9488'
    };
  }

  function renderChart(stats) {
    var canvas = document.getElementById('explore-chart');
    var box = canvas.parentElement;
    var w = box.clientWidth || 500;
    var h = box.clientHeight || 360;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    hitRegions = [];

    var c = getThemeColors();
    var banner = document.getElementById('misleading-banner');

    if (stats.items.length === 0 || stats.n === 0) {
      ctx.fillStyle = c.muted;
      ctx.font = '600 15px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ไม่มีข้อมูลสำหรับแสดงแผนภูมิ', w / 2, h / 2);
      banner.classList.remove('show');
      return;
    }

    if (state.misleading) {
      banner.classList.add('show');
      if (state.chartType === 'pie') {
        banner.innerHTML = '<strong>⚠️ กับดักกราฟวงกลม (Misleading):</strong> การเอียงมุมมองเป็นภาพ 3 มิติ (Perspective) ทำให้ชิ้นด้านหน้าดูใหญ่เกินจริง และเมื่อไม่แสดงตัวเลขกำกับ ผู้ดูจะเปรียบเทียบสัดส่วนผิดพลาดได้ง่าย';
      } else {
        banner.innerHTML = '<strong>⚠️ กับดักแกน Y ไม่เริ่มที่ 0 (Truncated Y-Axis):</strong> สังเกตจุดเริ่มต้นของแกนตั้งที่ไม่ใช่ 0 ทำให้แท่งข้อมูลดูแตกต่างกันมากเกินจริง ทั้งที่สัดส่วนต่างกันน้อยกว่าที่ตาเห็น';
      }
    } else {
      banner.classList.remove('show');
    }

    if (state.chartType === 'bar') {
      drawBarChart(ctx, w, h, stats, c);
    } else if (state.chartType === 'multi') {
      drawMultiBarChart(ctx, w, h, stats, c);
    } else if (state.chartType === 'pie') {
      drawPieChart(ctx, w, h, stats, c);
    } else if (state.chartType === 'pareto') {
      drawParetoChart(ctx, w, h, stats, c);
    }
  }

  function drawAxesAndGrid(ctx, pad, plotW, plotH, yMin, yMax, c, misleading) {
    var steps = 5;
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 1;
    ctx.font = '500 12px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (var i = 0; i <= steps; i++) {
      var val = yMin + ((yMax - yMin) * i) / steps;
      var y = pad.t + plotH - (plotH * i) / steps;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + plotW, y);
      ctx.stroke();

      ctx.fillStyle = (misleading && i === 0) ? c.danger : c.muted;
      ctx.fillText(Math.round(val).toString(), pad.l - 8, y);
    }

    ctx.strokeStyle = misleading ? c.danger : c.muted;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, pad.t + plotH);
    ctx.lineTo(pad.l + plotW, pad.t + plotH);
    ctx.stroke();
  }

  function drawBarChart(ctx, w, h, stats, c) {
    var pad = { l: 48, r: 20, t: 28, b: 64 };
    var plotW = w - pad.l - pad.r;
    var plotH = h - pad.t - pad.b;

    var yMin = 0;
    if (state.misleading && stats.minF > 2) {
      yMin = Math.max(0, Math.floor(stats.minF * 0.85));
    }
    var yMax = Math.max(yMin + 5, Math.ceil(stats.maxF * 1.15));

    drawAxesAndGrid(ctx, pad, plotW, plotH, yMin, yMax, c, state.misleading && yMin > 0);

    var count = stats.items.length;
    var slot = plotW / count;
    var barW = Math.min(54, slot * 0.62);

    stats.items.forEach(function (it, i) {
      var x = pad.l + slot * i + (slot - barW) / 2;
      var ratio = Math.max(0, (it.f - yMin) / (yMax - yMin));
      var barH = ratio * plotH;
      var y = pad.t + plotH - barH;

      ctx.fillStyle = it.color;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]) : ctx.rect(x, y, barW, barH);
      ctx.fill();

      ctx.fillStyle = c.text;
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(it.f + ' (' + it.pct.toFixed(0) + '%)', x + barW / 2, y - 4);

      ctx.fillStyle = c.muted;
      ctx.font = '600 12px "Noto Sans Thai", sans-serif';
      ctx.textBaseline = 'top';
      var shortLabel = it.label.length > 10 ? it.label.slice(0, 9) + '…' : it.label;
      ctx.fillText(shortLabel, x + barW / 2, pad.t + plotH + 10);

      hitRegions.push({
        type: 'rect', x: x, y: y, w: barW, h: barH,
        tip: it.label + ': ' + it.f + ' คน (' + it.pct.toFixed(1) + '%, ' + it.deg.toFixed(1) + '°)'
      });
    });
  }

  function drawMultiBarChart(ctx, w, h, stats, c) {
    var pad = { l: 48, r: 20, t: 36, b: 64 };
    var plotW = w - pad.l - pad.r;
    var plotH = h - pad.t - pad.b;

    var maxVal = 0;
    var minVal = Infinity;
    stats.items.forEach(function (it) {
      if (state.multiMode === 'stacked') {
        if (it.f > maxVal) maxVal = it.f;
        if (it.f < minVal) minVal = it.f;
      } else {
        maxVal = Math.max(maxVal, it.a, it.b);
        minVal = Math.min(minVal, it.a, it.b);
      }
    });

    var yMin = 0;
    if (state.misleading && minVal > 2) {
      yMin = Math.max(0, Math.floor(minVal * 0.8));
    }
    var yMax = Math.max(yMin + 5, Math.ceil(maxVal * 1.15));
    drawAxesAndGrid(ctx, pad, plotW, plotH, yMin, yMax, c, state.misleading && yMin > 0);

    // Legend
    var colA = '#2563EB';
    var colB = '#F59E0B';
    ctx.font = '600 12px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colA;
    ctx.fillRect(pad.l, 10, 12, 12);
    ctx.fillStyle = c.text;
    ctx.fillText(state.groupA, pad.l + 18, 16);

    ctx.fillStyle = colB;
    ctx.fillRect(pad.l + 95, 10, 12, 12);
    ctx.fillStyle = c.text;
    ctx.fillText(state.groupB, pad.l + 113, 16);

    var count = stats.items.length;
    var slot = plotW / count;

    stats.items.forEach(function (it, i) {
      var cx = pad.l + slot * i + slot / 2;
      if (state.multiMode === 'grouped') {
        var bw = Math.min(26, slot * 0.34);
        var hA = Math.max(0, (it.a - yMin) / (yMax - yMin)) * plotH;
        var hB = Math.max(0, (it.b - yMin) / (yMax - yMin)) * plotH;
        var xA = cx - bw - 2;
        var xB = cx + 2;
        var yA = pad.t + plotH - hA;
        var yB = pad.t + plotH - hB;

        ctx.fillStyle = colA;
        ctx.fillRect(xA, yA, bw, hA);
        ctx.fillStyle = colB;
        ctx.fillRect(xB, yB, bw, hB);

        ctx.fillStyle = c.text;
        ctx.font = '700 11px "Noto Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(it.a, xA + bw / 2, yA - 2);
        ctx.fillText(it.b, xB + bw / 2, yB - 2);

        hitRegions.push({ type: 'rect', x: xA, y: yA, w: bw, h: hA, tip: it.label + ' (' + state.groupA + '): ' + it.a });
        hitRegions.push({ type: 'rect', x: xB, y: yB, w: bw, h: hB, tip: it.label + ' (' + state.groupB + '): ' + it.b });
      } else {
        var sw = Math.min(48, slot * 0.56);
        var hTot = Math.max(0, (it.f - yMin) / (yMax - yMin)) * plotH;
        var partA = it.f > 0 ? (it.a / it.f) * hTot : 0;
        var partB = hTot - partA;
        var sx = cx - sw / 2;
        var yTop = pad.t + plotH - hTot;

        ctx.fillStyle = colA;
        ctx.fillRect(sx, pad.t + plotH - partA, sw, partA);
        ctx.fillStyle = colB;
        ctx.fillRect(sx, yTop, sw, partB);

        ctx.fillStyle = c.text;
        ctx.font = '700 11px "Noto Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('รวม ' + it.f, cx, yTop - 3);

        hitRegions.push({
          type: 'rect', x: sx, y: yTop, w: sw, h: hTot,
          tip: it.label + ': ' + state.groupA + ' ' + it.a + ' + ' + state.groupB + ' ' + it.b + ' = ' + it.f
        });
      }

      ctx.fillStyle = c.muted;
      ctx.font = '600 12px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      var shortLabel = it.label.length > 10 ? it.label.slice(0, 9) + '…' : it.label;
      ctx.fillText(shortLabel, cx, pad.t + plotH + 10);
    });
  }

  function drawPieChart(ctx, w, h, stats, c) {
    var cx = w * 0.38;
    var cy = h * 0.52;
    var radius = Math.min(w * 0.28, h * 0.36);

    ctx.save();
    if (state.misleading) {
      // 3D perspective squash effect to demonstrate visual distortion
      ctx.translate(cx, cy);
      ctx.scale(1, 0.58);
      ctx.translate(-cx, -cy);
    }

    var startAngle = -Math.PI / 2;
    stats.items.forEach(function (it) {
      var slice = stats.n > 0 ? (it.f / stats.n) * Math.PI * 2 : 0;
      var endAngle = startAngle + slice;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = it.color;
      ctx.fill();
      ctx.strokeStyle = c.surface;
      ctx.lineWidth = 2;
      ctx.stroke();

      if (!state.misleading && it.pct >= 6) {
        var mid = startAngle + slice / 2;
        var lx = cx + Math.cos(mid) * (radius * 0.65);
        var ly = cy + Math.sin(mid) * (radius * 0.65);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 12px "Noto Sans Thai", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.pct.toFixed(0) + '%', lx, ly);
      }

      hitRegions.push({
        type: 'pie', cx: cx, cy: cy, r: radius, start: startAngle, end: endAngle,
        tip: it.label + ': ' + it.pct.toFixed(1) + '% (' + it.deg.toFixed(1) + '°)'
      });

      startAngle = endAngle;
    });
    ctx.restore();

    // Legend on the right
    var lxStart = w * 0.7;
    var lyStart = 42;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    stats.items.forEach(function (it, idx) {
      var y = lyStart + idx * 30;
      if (y > h - 20) return;
      ctx.fillStyle = it.color;
      ctx.fillRect(lxStart, y - 6, 12, 12);
      ctx.fillStyle = c.text;
      ctx.font = '600 12px "Noto Sans Thai", sans-serif';
      var txt = state.misleading
        ? it.label
        : it.label + ' (' + it.pct.toFixed(1) + '% / ' + it.deg.toFixed(0) + '°)';
      ctx.fillText(txt, lxStart + 18, y);
    });
  }

  function drawParetoChart(ctx, w, h, stats, c) {
    var pad = { l: 48, r: 50, t: 28, b: 64 };
    var plotW = w - pad.l - pad.r;
    var plotH = h - pad.t - pad.b;

    var sorted = stats.items.slice().sort(function (a, b) { return b.f - a.f; });
    var yMin = 0;
    if (state.misleading && stats.minF > 2) {
      yMin = Math.max(0, Math.floor(stats.minF * 0.8));
    }
    var yMax = Math.max(yMin + 5, Math.ceil(stats.maxF * 1.15));

    drawAxesAndGrid(ctx, pad, plotW, plotH, yMin, yMax, c, state.misleading && yMin > 0);

    // Right Y-axis for Cumulative %
    ctx.fillStyle = c.accent;
    ctx.font = '600 11px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    [0, 20, 40, 60, 80, 100].forEach(function (p) {
      var py = pad.t + plotH - (plotH * p) / 100;
      ctx.fillText(p + '%', pad.l + plotW + 8, py);
    });

    // 80% dashed line
    var y80 = pad.t + plotH - plotH * 0.8;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.l, y80);
    ctx.lineTo(pad.l + plotW, y80);
    ctx.stroke();
    ctx.restore();

    var count = sorted.length;
    var slot = plotW / count;
    var barW = Math.min(50, slot * 0.58);
    var cumF = 0;
    var pts = [];

    sorted.forEach(function (it, i) {
      cumF += it.f;
      var cumPct = stats.n > 0 ? (cumF / stats.n) * 100 : 0;
      var cx = pad.l + slot * i + slot / 2;
      var x = cx - barW / 2;
      var ratio = Math.max(0, (it.f - yMin) / (yMax - yMin));
      var barH = ratio * plotH;
      var y = pad.t + plotH - barH;

      ctx.fillStyle = it.color;
      ctx.fillRect(x, y, barW, barH);

      ctx.fillStyle = c.muted;
      ctx.font = '600 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      var shortLabel = it.label.length > 9 ? it.label.slice(0, 8) + '…' : it.label;
      ctx.fillText(shortLabel, cx, pad.t + plotH + 10);

      var py = pad.t + plotH - (cumPct / 100) * plotH;
      pts.push({ x: cx, y: py, cumPct: cumPct, label: it.label, f: it.f });

      hitRegions.push({
        type: 'rect', x: x, y: y, w: barW, h: barH,
        tip: it.label + ': ' + it.f + ' (สะสม ' + cumPct.toFixed(1) + '%)'
      });
    });

    // Draw cumulative line
    ctx.strokeStyle = c.danger;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach(function (pt, idx) {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    pts.forEach(function (pt) {
      ctx.fillStyle = c.danger;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.text;
      ctx.font = '700 11px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(pt.cumPct.toFixed(0) + '%', pt.x, pt.y - 6);
    });
  }

  // ==================== MODE 2: QUIZ GENERATOR ====================
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function buildPieQuestion() {
    var nList = [40, 50, 60, 80, 90, 120, 180, 200];
    var n = nList[randInt(0, nList.length - 1)];
    var f = randInt(Math.max(4, Math.floor(n * 0.1)), Math.floor(n * 0.45));
    var deg = (f / n) * 360;
    var pct = (f / n) * 100;
    var askDeg = Math.random() < 0.6;

    if (askDeg) {
      var ans = Number.isInteger(deg) ? deg + '°' : deg.toFixed(1) + '°';
      var distractors = [
        (pct).toFixed(0) + '°',
        (deg + 18).toFixed(0) + '°',
        Math.max(5, deg - 24).toFixed(0) + '°'
      ];
      var opts = shuffle([ans].concat(distractors));
      return {
        tag: 'ร้อยละและมุมวงกลม',
        prompt: 'จากการสำรวจนักเรียนจำนวน $n = ' + n + '$ คน พบว่ามีนักเรียนชอบวิชาคณิตศาสตร์ $f = ' + f + '$ คน หากนำเสนอด้วยแผนภูมิรูปวงกลม จะต้องแบ่งมุมที่จุดศูนย์กลางกี่องศา?',
        visualHtml: '',
        options: opts,
        correctIndex: opts.indexOf(ans),
        solution: '<strong>วิธีทำ:</strong><br>' +
          'จากสูตรมุมที่จุดศูนย์กลางวงกลม $\\theta = \\frac{f}{n} \\times 360^\\circ$<br>' +
          'แทนค่าจะได้ $\\theta = \\frac{' + f + '}{' + n + '} \\times 360^\\circ = ' + ans + '$<br>' +
          '<strong>คำตอบ:</strong> ' + ans
      };
    } else {
      var degNice = [36, 54, 72, 90, 108, 144][randInt(0, 5)];
      var nNice = [40, 60, 80, 100, 120][randInt(0, 4)];
      var fAns = (degNice / 360) * nNice;
      var ansF = fAns + ' คน';
      var optsF = shuffle([
        ansF,
        Math.round(fAns * 1.5) + ' คน',
        Math.max(2, Math.round(fAns * 0.5)) + ' คน',
        degNice + ' คน'
      ]);
      return {
        tag: 'ร้อยละและมุมวงกลม',
        prompt: 'แผนภูมิรูปวงกลมแสดงข้อมูลนักเรียน $n = ' + nNice + '$ คน โดยกลุ่มที่เดินทางโดยรถรับส่งมีมุมที่จุดศูนย์กลาง $' + degNice + '^\\circ$ กลุ่มนี้มีนักเรียนกี่คน?',
        visualHtml: '',
        options: optsF,
        correctIndex: optsF.indexOf(ansF),
        solution: '<strong>วิธีทำ:</strong><br>' +
          'จากสูตร $f = \\frac{\\theta}{360^\\circ} \\times n$<br>' +
          'แทนค่าจะได้ $f = \\frac{' + degNice + '^\\circ}{360^\\circ} \\times ' + nNice + ' = ' + fAns + '$ คน<br>' +
          '<strong>คำตอบ:</strong> ' + ansF
      };
    }
  }

  function buildTwoWayQuestion() {
    var a1 = randInt(8, 22), b1 = randInt(8, 22);
    var a2 = randInt(6, 18), b2 = randInt(6, 18);
    var r1 = a1 + b1, r2 = a2 + b2;
    var c1 = a1 + a2, c2 = b1 + b2;
    var n = r1 + r2;
    var pct = ((a1 / n) * 100).toFixed(1) + '%';
    var pctRow = ((a1 / r1) * 100).toFixed(1) + '%';
    var pctCol = ((a1 / c1) * 100).toFixed(1) + '%';
    var wrong2 = (((a1 + b2) / n) * 100).toFixed(1) + '%';

    var opts = shuffle([pct, pctRow, pctCol, wrong2]);
    // ensure unique options fallback
    if (new Set(opts).size < 4) {
      opts = [pct, (Number(pct.replace('%', '')) + 5.0).toFixed(1) + '%', (Number(pct.replace('%', '')) + 10.0).toFixed(1) + '%', Math.max(1, Number(pct.replace('%', '')) - 4.0).toFixed(1) + '%'];
      opts = shuffle(opts);
    }

    var tableHtml =
      '<div class="table-wrap"><table class="data-table">' +
      '<thead><tr><th>ความชอบ / เพศ</th><th>ชาย</th><th>หญิง</th><th>รวม</th></tr></thead>' +
      '<tbody>' +
      '<tr><td>เล่นกีฬา</td><td>' + a1 + '</td><td>' + b1 + '</td><td>' + r1 + '</td></tr>' +
      '<tr><td>อ่านหนังสือ</td><td>' + a2 + '</td><td>' + b2 + '</td><td>' + r2 + '</td></tr>' +
      '</tbody>' +
      '<tfoot><tr><td>รวม</td><td>' + c1 + '</td><td>' + c2 + '</td><td>' + n + '</td></tr></tfoot>' +
      '</table></div>';

    return {
      tag: 'ตารางความถี่สองทาง',
      prompt: 'จากตารางความถี่สองทาง นักเรียน<strong>ชายที่ชอบเล่นกีฬา</strong>คิดเป็นร้อยละเท่าใดของนักเรียนทั้งหมด?',
      visualHtml: tableHtml,
      options: opts,
      correctIndex: opts.indexOf(pct),
      solution: '<strong>วิธีทำ:</strong><br>' +
        'จำนวนนักเรียนชายที่ชอบเล่นกีฬา $f = ' + a1 + '$ คน และจำนวนนักเรียนทั้งหมด $n = ' + n + '$ คน<br>' +
        'ร้อยละ $= \\frac{' + a1 + '}{' + n + '} \\times 100\\% \\approx ' + pct + '$<br>' +
        '<strong>คำตอบ:</strong> ' + pct
    };
  }

  function buildModeQuestion() {
    var scenario = randInt(0, 2);
    if (scenario === 0) {
      var opts = shuffle(['สีฟ้า', 'สีแดง', 'สีเขียว', 'ไม่มีฐานนิยม']);
      return {
        tag: 'ฐานนิยมข้อมูลเชิงคุณภาพ',
        prompt: 'ผลสำรวจสีที่ชอบของนักเรียน 30 คน พบว่า สีแดง 7 คน, สีฟ้า 12 คน, สีเขียว 6 คน, สีเหลือง 5 คน ฐานนิยมของข้อมูลชุดนี้คือข้อใด?',
        visualHtml: '',
        options: opts,
        correctIndex: opts.indexOf('สีฟ้า'),
        solution: '<strong>วิธีทำ:</strong><br>ข้อมูลเชิงคุณภาพใช้ค่ากลางคือฐานนิยม (ประเภทที่มีความถี่สูงสุด) ซึ่งสีฟ้ามีความถี่สูงสุดคือ $12$ คน<br><strong>คำตอบ:</strong> สีฟ้า'
      };
    } else if (scenario === 1) {
      var opts2 = shuffle(['ไม่มีฐานนิยม', 'ชาไทย', 'มัทฉะ', 'ทุกเมนูเป็นฐานนิยม']);
      return {
        tag: 'ฐานนิยมข้อมูลเชิงคุณภาพ',
        prompt: 'ผลสำรวจเครื่องดื่มยอดนิยมของนักเรียน 20 คน พบว่า ชาไทย 5 คน, มัทฉะ 5 คน, โกโก้ 5 คน, นมสด 5 คน ข้อใดกล่าวถูกต้องเกี่ยวกับฐานนิยม?',
        visualHtml: '',
        options: opts2,
        correctIndex: opts2.indexOf('ไม่มีฐานนิยม'),
        solution: '<strong>วิธีทำ:</strong><br>เมื่อข้อมูลทุกประเภทมีความถี่เท่ากันหมด ($5$ คนเท่ากันทุกเมนู) จะถือว่าข้อมูลชุดนี้<strong>ไม่มีฐานนิยม</strong><br><strong>คำตอบ:</strong> ไม่มีฐานนิยม'
      };
    } else {
      var opts3 = shuffle(['ฟุตบอล และ บาสเกตบอล', 'ฟุตบอล เท่านั้น', 'ไม่มีฐานนิยม', 'วอลเลย์บอล']);
      return {
        tag: 'ฐานนิยมข้อมูลเชิงคุณภาพ',
        prompt: 'ผลสำรวจกีฬาที่ชอบ: ฟุตบอล 14 คน, บาสเกตบอล 14 คน, วอลเลย์บอล 8 คน, แบดมินตัน 4 คน ฐานนิยมของข้อมูลชุดนี้คือข้อใด?',
        visualHtml: '',
        options: opts3,
        correctIndex: opts3.indexOf('ฟุตบอล และ บาสเกตบอล'),
        solution: '<strong>วิธีทำ:</strong><br>มีกีฬา 2 ประเภทที่มีความถี่สูงสุดเท่ากันคือ $14$ คน (และไม่เท่ากันทั้งหมด) จึงมีฐานนิยม 2 ค่า<br><strong>คำตอบ:</strong> ฟุตบอล และ บาสเกตบอล'
      };
    }
  }

  function buildChartQuestion() {
    var scenario = randInt(0, 1);
    if (scenario === 0) {
      var ans = 'แกนตั้ง (แกน Y) ไม่ได้เริ่มที่ 0';
      var opts = shuffle([
        ans,
        'ไม่ได้เรียงลำดับจากมากไปน้อย',
        'ไม่ได้ใช้สีเดียวกันทุกแท่ง',
        'ไม่ได้แสดงมุมที่จุดศูนย์กลาง'
      ]);
      return {
        tag: 'วิเคราะห์แผนภูมิและจับผิดกราฟ',
        prompt: 'ข้อใดเป็นสาเหตุหลักที่ทำให้แผนภูมิแท่งบางแผนภูมิ<strong>ชวนให้เข้าใจผิด (Misleading)</strong> โดยทำให้ความต่างของแท่งดูเกินจริง?',
        visualHtml: '',
        options: opts,
        correctIndex: opts.indexOf(ans),
        solution: '<strong>วิธีทำ:</strong><br>การตัดแกนตั้ง (Truncated Y-axis) ให้ไม่เริ่มที่ $0$ จะขยายความแตกต่างเชิงภาพให้ดูมากกว่าสัดส่วนจริงอย่างมาก<br><strong>คำตอบ:</strong> ' + ans
      };
    } else {
      var ans2 = 'แผนภูมิพาเรโต (Pareto Chart)';
      var opts2 = shuffle([
        ans2,
        'แผนภูมิรูปวงกลม (Pie Chart)',
        'แผนภูมิแท่งพหุคูณ',
        'ฮิสโทแกรม (Histogram)'
      ]);
      return {
        tag: 'วิเคราะห์แผนภูมิและจับผิดกราฟ',
        prompt: 'หากฝ่ายกิจการนักเรียนต้องการจัดลำดับสาเหตุการมาสายจาก<strong>มากไปน้อย</strong> พร้อมดู<strong>ร้อยละสะสม</strong>เพื่อแก้ปัญหาหลัก 80% ควรเลือกใช้แผนภูมิใด?',
        visualHtml: '',
        options: opts2,
        correctIndex: opts2.indexOf(ans2),
        solution: '<strong>วิธีทำ:</strong><br>แผนภูมิพาเรโตเรียงแท่งความถี่จากมากไปน้อยร่วมกับเส้นกราฟร้อยละสะสม จึงเหมาะกับหลักการ 80/20 ที่สุด<br><strong>คำตอบ:</strong> ' + ans2
      };
    }
  }

  function generateQuiz() {
    var topic = state.quizTopic;
    if (topic === 'all') {
      var pool = ['pie', 'twoway', 'mode', 'chart'];
      topic = pool[randInt(0, pool.length - 1)];
    }
    var q;
    if (topic === 'pie') q = buildPieQuestion();
    else if (topic === 'twoway') q = buildTwoWayQuestion();
    else if (topic === 'mode') q = buildModeQuestion();
    else q = buildChartQuestion();

    state.quizCurrent = q;
    state.quizSelected = null;
    state.quizRevealed = false;
    renderQuiz();
  }

  function renderQuiz() {
    var q = state.quizCurrent;
    if (!q) return;
    document.getElementById('quiz-tag').textContent = 'หมวด: ' + q.tag;
    document.getElementById('quiz-prompt').innerHTML = q.prompt;
    document.getElementById('quiz-visual').innerHTML = q.visualHtml || '';

    var optWrap = document.getElementById('quiz-options');
    optWrap.innerHTML = '';
    var letters = ['ก.', 'ข.', 'ค.', 'ง.'];

    q.options.forEach(function (optText, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-opt';
      if (state.quizSelected === idx) btn.classList.add('selected');
      if (state.quizRevealed) {
        if (idx === q.correctIndex) btn.classList.add('correct');
        else if (state.quizSelected === idx) btn.classList.add('wrong');
      }
      btn.innerHTML = '<strong>' + letters[idx] + '</strong> ' + escapeHtml(optText);
      btn.addEventListener('click', function () {
        state.quizSelected = idx;
        state.quizRevealed = true;
        renderQuiz();
      });
      optWrap.appendChild(btn);
    });

    var sol = document.getElementById('quiz-solution');
    sol.innerHTML = q.solution;
    if (state.quizRevealed) {
      sol.classList.add('show');
      document.getElementById('btn-quiz-toggle').textContent = '🙈 ซ่อนเฉลย';
    } else {
      sol.classList.remove('show');
      document.getElementById('btn-quiz-toggle').textContent = '👁️ เฉลยคำตอบ';
    }

    renderMathIn(document.getElementById('panel-quiz'));
  }

  // ==================== DRAWING OVERLAY ====================
  var drawCanvas = document.getElementById('draw-canvas');
  var drawCtx = drawCanvas.getContext('2d');
  var isDrawing = false;

  function resizeDrawCanvas() {
    var dpr = window.devicePixelRatio || 1;
    drawCanvas.width = Math.floor(window.innerWidth * dpr);
    drawCanvas.height = Math.floor(window.innerHeight * dpr);
    drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.lineWidth = 3.5;
  }

  function togglePen(force) {
    state.penActive = typeof force === 'boolean' ? force : !state.penActive;
    drawCanvas.classList.toggle('drawing-active', state.penActive);
    document.getElementById('pen-bar').classList.toggle('show', state.penActive);
    document.getElementById('btn-pen').classList.toggle('active', state.penActive);
  }

  drawCanvas.addEventListener('pointerdown', function (e) {
    if (!state.penActive) return;
    isDrawing = true;
    drawCtx.strokeStyle = state.penColor;
    drawCtx.beginPath();
    drawCtx.moveTo(e.clientX, e.clientY);
  });

  drawCanvas.addEventListener('pointermove', function (e) {
    if (!isDrawing || !state.penActive) return;
    drawCtx.lineTo(e.clientX, e.clientY);
    drawCtx.stroke();
  });

  window.addEventListener('pointerup', function () {
    isDrawing = false;
  });

  // ==================== EVENT WIRING ====================
  // Tabs
  document.querySelectorAll('.step-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var target = tab.dataset.tab;
      document.querySelectorAll('.step-tab').forEach(function (t) {
        t.classList.toggle('active', t === tab);
      });
      document.querySelectorAll('.mode-panel').forEach(function (p) {
        p.classList.toggle('active', p.id === 'panel-' + target);
      });
      if (target === 'explore') {
        renderExplore();
      } else if (target === 'quiz' && !state.quizCurrent) {
        generateQuiz();
      } else if (target === 'summary') {
        renderMathIn(document.getElementById('panel-summary'));
      }
    });
  });

  // Topbar tools
  document.getElementById('btn-font').addEventListener('click', function () {
    state.fontScaleStep = (state.fontScaleStep + 1) % fontScales.length;
    var scale = fontScales[state.fontScaleStep];
    document.documentElement.style.setProperty('--font-scale', String(scale));
    showToast('ขนาดตัวอักษร: ' + Math.round(scale * 100) + '%');
    renderChart(computeStats());
  });

  document.getElementById('btn-theme').addEventListener('click', function () {
    state.dark = !state.dark;
    document.documentElement.classList.toggle('dark', state.dark);
    document.getElementById('btn-theme').textContent = state.dark ? '☀️ สว่าง' : '🌙 มืด';
    try {
      localStorage.setItem('kru-do-math:theme', state.dark ? 'dark' : 'light');
    } catch (e) { /* ignore storage restrictions */ }
    renderChart(computeStats());
  });

  document.getElementById('btn-fullscreen').addEventListener('click', function () {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(function () {
          showToast('เบราว์เซอร์ไม่รองรับโหมดเต็มจอในกรอบนี้');
        });
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  });

  document.getElementById('btn-pen').addEventListener('click', function () {
    togglePen();
  });

  document.getElementById('btn-pen-close').addEventListener('click', function () {
    togglePen(false);
  });

  document.getElementById('btn-pen-clear').addEventListener('click', function () {
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    showToast('ล้างเส้นปากกาแล้ว');
  });

  document.querySelectorAll('.pen-color-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.penColor = btn.dataset.color;
      document.querySelectorAll('.pen-color-btn').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  // Explore controls
  document.getElementById('dataset-select').addEventListener('change', function (e) {
    loadPreset(e.target.value);
  });

  document.getElementById('btn-reset-data').addEventListener('click', function () {
    loadPreset(state.presetKey);
    showToast('รีเซ็ตข้อมูลเรียบร้อย');
  });

  document.getElementById('btn-misleading').addEventListener('click', function () {
    state.misleading = !state.misleading;
    var btn = document.getElementById('btn-misleading');
    btn.classList.toggle('danger-active', state.misleading);
    renderChart(computeStats());
  });

  document.querySelectorAll('[data-table-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.tableView = btn.dataset.tableView;
      document.querySelectorAll('[data-table-view]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.getElementById('table-oneway-wrap').style.display = state.tableView === 'oneway' ? 'block' : 'none';
      document.getElementById('table-twoway-wrap').style.display = state.tableView === 'twoway' ? 'block' : 'none';
    });
  });

  document.querySelectorAll('[data-chart]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.chartType = btn.dataset.chart;
      document.querySelectorAll('[data-chart]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.getElementById('multi-subbar').style.display = state.chartType === 'multi' ? 'flex' : 'none';
      renderChart(computeStats());
    });
  });

  document.querySelectorAll('[data-multi-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.multiMode = btn.dataset.multiMode;
      document.querySelectorAll('[data-multi-mode]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      renderChart(computeStats());
    });
  });

  // Table delegation for +/-/input/delete
  document.getElementById('tbody-oneway').addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var idx = Number(btn.dataset.idx);
    var act = btn.dataset.act;
    if (!state.rows[idx]) return;
    if (act === 'inc') {
      state.rows[idx].a += 1;
      renderExplore();
    } else if (act === 'dec') {
      if (state.rows[idx].a > 0) state.rows[idx].a -= 1;
      else if (state.rows[idx].b > 0) state.rows[idx].b -= 1;
      renderExplore();
    } else if (act === 'del') {
      if (state.rows.length <= 2) {
        showToast('ควรมีข้อมูลอย่างน้อย 2 ประเภท');
        return;
      }
      state.rows.splice(idx, 1);
      renderExplore();
    }
  });

  document.getElementById('tbody-oneway').addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp.classList.contains('freq-num')) return;
    var idx = Number(inp.dataset.idx);
    var val = Math.max(0, Math.round(Number(inp.value) || 0));
    if (!state.rows[idx]) return;
    var curB = state.rows[idx].b;
    if (val >= curB) {
      state.rows[idx].a = val - curB;
    } else {
      state.rows[idx].a = val;
      state.rows[idx].b = 0;
    }
    renderExplore();
  });

  document.getElementById('tbody-twoway').addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp.classList.contains('freq-num')) return;
    var idx = Number(inp.dataset.idx);
    var act = inp.dataset.act;
    var val = Math.max(0, Math.round(Number(inp.value) || 0));
    if (!state.rows[idx]) return;
    if (act === 'setA') state.rows[idx].a = val;
    if (act === 'setB') state.rows[idx].b = val;
    renderExplore();
  });

  document.getElementById('btn-add-cat').addEventListener('click', function () {
    var nameInp = document.getElementById('new-cat-name');
    var aInp = document.getElementById('new-cat-a');
    var bInp = document.getElementById('new-cat-b');
    var label = nameInp.value.trim();
    if (!label) {
      showToast('กรุณาระบุชื่อประเภทข้อมูล');
      return;
    }
    state.rows.push({
      id: 'custom-' + Date.now(),
      label: label,
      a: Math.max(0, Math.round(Number(aInp.value) || 0)),
      b: Math.max(0, Math.round(Number(bInp.value) || 0))
    });
    nameInp.value = '';
    renderExplore();
  });

  // Chart hover tooltip
  var exploreCanvas = document.getElementById('explore-chart');
  var tooltipEl = document.getElementById('chart-tooltip');
  exploreCanvas.addEventListener('mousemove', function (e) {
    var rect = exploreCanvas.getBoundingClientRect();
    var mx = e.clientX - rect.left;
    var my = e.clientY - rect.top;
    var found = null;
    for (var i = hitRegions.length - 1; i >= 0; i--) {
      var r = hitRegions[i];
      if (r.type === 'rect') {
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
          found = r;
          break;
        }
      } else if (r.type === 'pie') {
        var dx = mx - r.cx;
        var dy = my - r.cy;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= r.r) {
          var ang = Math.atan2(dy, dx);
          if (ang < -Math.PI / 2) ang += Math.PI * 2;
          if (ang >= r.start && ang <= r.end) {
            found = r;
            break;
          }
        }
      }
    }
    if (found) {
      tooltipEl.textContent = found.tip;
      tooltipEl.style.left = Math.min(rect.width - 180, Math.max(8, mx + 12)) + 'px';
      tooltipEl.style.top = Math.max(8, my - 32) + 'px';
      tooltipEl.style.opacity = '1';
    } else {
      tooltipEl.style.opacity = '0';
    }
  });

  exploreCanvas.addEventListener('mouseleave', function () {
    tooltipEl.style.opacity = '0';
  });

  // Quiz controls & shortcuts
  document.getElementById('quiz-topic').addEventListener('change', function (e) {
    state.quizTopic = e.target.value;
    generateQuiz();
  });

  document.getElementById('btn-quiz-toggle').addEventListener('click', function () {
    state.quizRevealed = !state.quizRevealed;
    renderQuiz();
  });

  document.getElementById('btn-quiz-next').addEventListener('click', function () {
    generateQuiz();
  });

  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var quizActive = document.getElementById('panel-quiz').classList.contains('active');
    if (!quizActive) return;

    if (e.code === 'Space') {
      e.preventDefault();
      state.quizRevealed = !state.quizRevealed;
      renderQuiz();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      generateQuiz();
    }
  });

  window.addEventListener('resize', function () {
    resizeDrawCanvas();
    if (document.getElementById('panel-explore').classList.contains('active')) {
      renderChart(computeStats());
    }
  });

  // Init
  window.addEventListener('DOMContentLoaded', function () {
    try {
      var savedTheme = localStorage.getItem('kru-do-math:theme');
      if (savedTheme === 'dark') {
        state.dark = true;
        document.documentElement.classList.add('dark');
        document.getElementById('btn-theme').textContent = '☀️ สว่าง';
      }
    } catch (e) { /* ignore */ }

    resizeDrawCanvas();
    loadPreset('hobby');
    generateQuiz();
    renderMathIn(document.body);
  });
})();

window.KruLessonLoaded = true;
