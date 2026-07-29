/* ---------------------------------------------------------------------
 * common.js — shared constants, SVG chart builders, tab machinery.
 * Loaded first; data/*.js files push into window.VARIANTS afterwards;
 * init.js runs last to wire up the DOM once all data is loaded.
 * ------------------------------------------------------------------- */
(function(){
  "use strict";

  window.JOB_COLOR = { J1: "var(--job-1)", J2: "var(--job-2)", J3: "var(--job-3)", J4: "var(--job-4)" };

  window.FAMILIES = [
    { id: "flow", label: "Họ Flow-Shop" },
    { id: "job",  label: "Họ Job-Shop" },
    { id: "constraint", label: "Ràng buộc (Constraints)" },
    { id: "obj",  label: "Mục tiêu tối ưu (Objectives)" },
    { id: "algo", label: "Thuật toán (Algorithms)" }
  ];

  var FAMILY_BADGE = { flow: "Flow-Shop", job: "Job-Shop", constraint: "Constraint", obj: "Objective", algo: "Algorithm" };

  // Populated by data/*.js files (each calls window.VARIANTS.push({...}))
  window.VARIANTS = [];

  window.reduceMotion = false;
  window.mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function isReduced(){ return window.reduceMotion || window.mqReduce.matches; }
  window.isReduced = isReduced;

  /* ---------------------------------------------------------------------
   * Gantt SVG builder (schedule-based variants + gantt-style objectives)
   * ------------------------------------------------------------------- */
  var ROW_H = 34, ROW_GAP = 4, SCALE = 38, PAD_L = 76, PAD_R = 24, PAD_T = 22, PAD_B = 26, GROUP_GAP = 14;

  function buildGantt(v){
    var hasGroups = v.machines.some(function(m){ return !!m.group; });
    var groups = [];
    if (hasGroups){
      var seen = {};
      v.machines.forEach(function(m){
        if (!seen[m.group]){ seen[m.group] = true; groups.push(m.group); }
      });
    }

    var maxEnd = 0;
    v.ops.forEach(function(o){ if (o.end > maxEnd) maxEnd = o.end; });
    (v.ghostOps||[]).forEach(function(o){ if (o.end > maxEnd) maxEnd = o.end; });
    (v.newOps||[]).forEach(function(o){ if (o.end > maxEnd) maxEnd = o.end; });
    (v.breakdowns||[]).forEach(function(o){ if (o.end > maxEnd) maxEnd = o.end; });
    (v.holdOverlays||[]).forEach(function(o){ if (o.end > maxEnd) maxEnd = o.end; });
    (v.markers||[]).forEach(function(m){ if (m.t > maxEnd) maxEnd = m.t; });
    (v.dueDates||[]).forEach(function(d){ if (d.t > maxEnd) maxEnd = d.t; });

    var rowY = {};
    var y = PAD_T;
    var groupBands = [];
    if (hasGroups){
      groups.forEach(function(g){
        var groupMachines = v.machines.filter(function(m){ return m.group === g; });
        var bandTop = y;
        groupMachines.forEach(function(m){ rowY[m.id] = y; y += ROW_H; });
        groupBands.push({ label: g, top: bandTop, bottom: y });
        y += GROUP_GAP;
      });
    } else {
      v.machines.forEach(function(m){ rowY[m.id] = y; y += ROW_H; });
    }

    var chartW = PAD_L + maxEnd * SCALE + PAD_R;
    var chartH = y + PAD_B;

    var svgParts = [];
    svgParts.push('<svg class="gantt" viewBox="0 0 ' + chartW + ' ' + chartH + '" role="img" aria-label="Gantt chart minh hoạ ' + v.title.replace(/"/g,'') + ', Cmax = ' + v.cmax + '">');
    svgParts.push('<defs><pattern id="hatch-' + v.id + '" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(248,113,113,.12)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--danger)" stroke-width="2"/></pattern></defs>');

    // group bands background
    if (hasGroups){
      groupBands.forEach(function(b){
        svgParts.push('<rect x="0" y="' + (b.top-2) + '" width="' + chartW + '" height="' + (b.bottom - b.top - GROUP_GAP + 4) + '" class="row-bg" />');
        svgParts.push('<text x="8" y="' + (b.top - 6) + '" class="group-label">' + b.label + '</text>');
      });
    }

    // vertical gridlines + time ticks
    for (var t = 0; t <= maxEnd; t++){
      var gx = PAD_L + t * SCALE;
      svgParts.push('<line x1="' + gx + '" y1="' + (PAD_T-10) + '" x2="' + gx + '" y2="' + (y-GROUP_GAP+4) + '" class="grid-line" />');
      if (t % 2 === 0 || maxEnd <= 8){
        svgParts.push('<text x="' + gx + '" y="' + (chartH - 8) + '" class="tick-label" text-anchor="middle">' + t + '</text>');
      }
    }

    // row labels
    v.machines.forEach(function(m){
      svgParts.push('<text x="8" y="' + (rowY[m.id] + ROW_H/2 + 4) + '" class="row-label">' + m.label + '</text>');
    });

    // breakdown overlays (rendered first, under ops)
    (v.breakdowns||[]).forEach(function(b, i){
      var ry = rowY[b.machine];
      var x = PAD_L + b.start * SCALE, w = (b.end - b.start) * SCALE;
      svgParts.push('<rect x="' + x + '" y="' + ry + '" width="' + w + '" height="' + (ROW_H-ROW_GAP) + '" class="breakdown-rect" fill="url(#hatch-' + v.id + ')" rx="5" />');
      svgParts.push('<text x="' + (x+6) + '" y="' + (ry-4) + '" class="breakdown-label">' + b.label + '</text>');
    });

    // normal ops
    v.ops.forEach(function(o, i){
      var ry = rowY[o.machine];
      var x = PAD_L + o.start * SCALE, w = (o.end - o.start) * SCALE;
      var dur = Math.max(0.35, (o.end - o.start) * 0.11);
      var delay = o.start * 0.09;
      svgParts.push('<g class="op-g" style="--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;--tx:' + x + 'px;--ty:' + ry + 'px">' +
        '<rect class="op-rect" x="0" y="0" width="' + w + '" height="' + (ROW_H-ROW_GAP) + '" fill="' + JOB_COLOR[o.job] + '" />' +
        '<text class="op-text" x="' + (w/2) + '" y="' + ((ROW_H-ROW_GAP)/2 + 4) + '" text-anchor="middle">' + o.job + '</text>' +
        '</g>');
    });

    // hold overlays (machine occupied without active processing: blocking, setup time, ...)
    (v.holdOverlays||[]).forEach(function(o){
      var ry = rowY[o.machine];
      var x = PAD_L + o.start * SCALE, w = (o.end - o.start) * SCALE;
      svgParts.push('<rect x="' + x + '" y="' + ry + '" width="' + w + '" height="' + (ROW_H-ROW_GAP) + '" class="hold-rect" style="fill:' + (o.colorVar||'var(--job-2)') + ';stroke:' + (o.colorVar||'var(--job-2)') + '" rx="5" />');
      if (o.label) svgParts.push('<text x="' + (x+6) + '" y="' + (ry-4) + '" class="hold-label" style="fill:' + (o.colorVar||'var(--job-2)') + '">' + o.label + '</text>');
    });

    // ghost (alternative-machine / invalid-placement) ops
    (v.ghostOps||[]).forEach(function(o){
      var ry = rowY[o.machine];
      var x = PAD_L + o.start * SCALE, w = (o.end - o.start) * SCALE;
      var dur = Math.max(0.35, (o.end - o.start) * 0.11);
      var delay = o.start * 0.09 + 0.15;
      svgParts.push('<g class="op-g ghost" style="--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;--tx:' + x + 'px;--ty:' + ry + 'px">' +
        '<rect class="op-rect" x="0" y="0" width="' + w + '" height="' + (ROW_H-ROW_GAP) + '" stroke="' + JOB_COLOR[o.job] + '" />' +
        '<text class="op-text" x="' + (w/2) + '" y="' + ((ROW_H-ROW_GAP)/2 + 4) + '" text-anchor="middle">' + (o.label||o.job) + '</text>' +
        '</g>');
    });

    // new (dynamically arriving) ops
    (v.newOps||[]).forEach(function(o){
      var ry = rowY[o.machine];
      var x = PAD_L + o.start * SCALE, w = (o.end - o.start) * SCALE;
      var dur = Math.max(0.35, (o.end - o.start) * 0.11);
      var delay = o.start * 0.09 + 0.25;
      svgParts.push('<g class="op-g newjob" style="--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;--tx:' + x + 'px;--ty:' + ry + 'px">' +
        '<rect class="op-rect" x="0" y="0" width="' + w + '" height="' + (ROW_H-ROW_GAP) + '" fill="' + JOB_COLOR[o.job] + '" />' +
        '<text class="op-text" x="' + (w/2) + '" y="' + ((ROW_H-ROW_GAP)/2 + 4) + '" text-anchor="middle">' + o.job + '</text>' +
        '</g>');
    });

    // due-date ticks (quality-based objectives: tardiness, Eq. 11)
    (v.dueDates||[]).forEach(function(d){
      var ry = rowY[d.machine];
      var x = PAD_L + d.t * SCALE;
      svgParts.push('<line x1="' + x + '" y1="' + (ry-7) + '" x2="' + x + '" y2="' + (ry+ROW_H-ROW_GAP) + '" class="due-line" />');
      svgParts.push('<text x="' + x + '" y="' + (ry-10) + '" class="due-label" text-anchor="middle">' + d.label + '</text>');
    });

    // tardiness overlay (portion of a job past its due date)
    (v.tardyOverlays||[]).forEach(function(o){
      var ry = rowY[o.machine];
      var x = PAD_L + o.start * SCALE, w = (o.end - o.start) * SCALE;
      svgParts.push('<rect x="' + x + '" y="' + ry + '" width="' + w + '" height="' + (ROW_H-ROW_GAP) + '" class="tardy-rect" fill="url(#hatch-' + v.id + ')" rx="5" />');
    });

    // completion-time / weighted-completion annotations
    (v.completionLabels||[]).forEach(function(c){
      var ry = rowY[c.machine];
      var x = PAD_L + c.t * SCALE;
      svgParts.push('<text x="' + x + '" y="' + (ry-4) + '" class="completion-label" text-anchor="middle">' + c.label + '</text>');
    });

    // generic markers (e.g. Cmax full-height line)
    (v.markers||[]).forEach(function(m){
      var x = PAD_L + m.t * SCALE;
      var y1 = m.row ? (rowY[m.row]-5) : (PAD_T-10);
      var y2 = m.row ? (rowY[m.row]+ROW_H-ROW_GAP+5) : (y-GROUP_GAP+4);
      svgParts.push('<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '" class="marker-line marker-' + (m.kind||'default') + '" />');
      svgParts.push('<text x="' + (x+5) + '" y="' + (y1+11) + '" class="marker-label marker-' + (m.kind||'default') + '">' + m.label + '</text>');
    });

    // playhead sweep
    var travel = maxEnd * SCALE;
    var totalDur = Math.max(0.8, maxEnd * 0.11 + 0.3);
    svgParts.push('<line class="playhead" style="--travel:' + travel + 'px;--total-dur:' + totalDur.toFixed(2) + 's" x1="' + PAD_L + '" y1="' + (PAD_T-10) + '" x2="' + PAD_L + '" y2="' + (y-GROUP_GAP+4) + '" />');

    svgParts.push('</svg>');
    return svgParts.join("");
  }
  window.buildGantt = buildGantt;

  function buildChips(chipsData){
    if (!chipsData) return "";
    var rows = chipsData.rows.map(function(r){
      var chips = r.order.map(function(j){
        return '<span class="chip" style="background:' + JOB_COLOR[j] + '">' + j + '</span>';
      }).join('<span class="chip-arrow" aria-hidden="true">→</span>');
      return '<div class="chip-row"><span class="m-label">' + r.m + ':</span>' + chips + '</div>';
    }).join("");
    return '<div class="chips-widget"><div class="routing-note">' + chipsData.caption + '</div>' + rows + '</div>';
  }
  window.buildChips = buildChips;

  /* ---------------------------------------------------------------------
   * Bar-chart SVG builder — used for resource-based objectives:
   * Energy (Eq. 9, horizontal stacked bars per machine) and
   * Worker-related objectives (Eq. 10, vertical bars per worker + avg line).
   * ------------------------------------------------------------------- */
  function buildBarChart(v){
    var cfg = v.bar;
    var chartH, chartW, svgParts = [];

    if (cfg.orientation === "h"){
      var BAR_H = 30, BAR_GAP = 12, BPAD_L = 90, BPAD_R = 70, BPAD_T = 18, BPAD_B = 26;
      var maxTotal = 0;
      cfg.groups.forEach(function(g){
        var total = g.segments.reduce(function(s,seg){ return s + seg.value; }, 0);
        if (total > maxTotal) maxTotal = total;
      });
      var bscale = (420 - BPAD_L - BPAD_R) / Math.max(1, maxTotal);
      chartW = BPAD_L + maxTotal * bscale + BPAD_R;
      chartH = BPAD_T + cfg.groups.length * (BAR_H + BAR_GAP);

      svgParts.push('<svg class="gantt" viewBox="0 0 ' + chartW + ' ' + chartH + '" role="img" aria-label="Biểu đồ năng lượng theo máy, ' + (v.title||'').replace(/"/g,'') + '">');
      svgParts.push('<defs><pattern id="hatch-' + v.id + '" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(248,113,113,.12)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--danger)" stroke-width="2"/></pattern></defs>');
      for (var gx = 0; gx <= Math.ceil(maxTotal); gx += Math.max(1, Math.ceil(maxTotal/8))){
        var xline = BPAD_L + gx * bscale;
        svgParts.push('<line x1="' + xline + '" y1="' + (BPAD_T-8) + '" x2="' + xline + '" y2="' + (chartH-BPAD_B+4) + '" class="grid-line" />');
        svgParts.push('<text x="' + xline + '" y="' + (chartH-8) + '" class="tick-label" text-anchor="middle">' + gx + '</text>');
      }
      cfg.groups.forEach(function(g, gi){
        var ry = BPAD_T + gi * (BAR_H + BAR_GAP);
        svgParts.push('<text x="8" y="' + (ry + BAR_H/2 + 4) + '" class="row-label">' + g.label + '</text>');
        var cursor = 0;
        g.segments.forEach(function(seg, si){
          var x = BPAD_L + cursor * bscale, w = seg.value * bscale;
          var dur = Math.max(0.35, seg.value * 0.09);
          var delay = gi * 0.12 + si * 0.1;
          svgParts.push('<g class="bar-h" style="--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;--tx:' + x + 'px;--ty:' + ry + 'px">' +
            '<rect class="bar-rect" x="0" y="0" width="' + w + '" height="' + BAR_H + '" fill="' + seg.colorVar + '" />' +
            '</g>');
          cursor += seg.value;
        });
        var totalVal = g.segments.reduce(function(s,seg){ return s + seg.value; }, 0);
        svgParts.push('<text x="' + (BPAD_L + totalVal*bscale + 8) + '" y="' + (ry + BAR_H/2 + 4) + '" class="bar-value-label">' + totalVal + ' ' + (cfg.unit||'') + '</text>');
      });
      svgParts.push('</svg>');
    } else {
      // vertical bars (worker workload) + average line
      var VBAR_W = 46, VBAR_GAP = 26, VPAD_L = 46, VPAD_R = 24, VPAD_T = 26, VPAD_B = 30, PLOT_H = 150;
      var maxVal = 0;
      cfg.groups.forEach(function(g){ if (g.value > maxVal) maxVal = g.value; });
      if (cfg.avgValue > maxVal) maxVal = cfg.avgValue;
      var axisMax = Math.ceil(maxVal * 1.25);
      chartW = VPAD_L + cfg.groups.length * (VBAR_W + VBAR_GAP) + VPAD_R;
      chartH = VPAD_T + PLOT_H + VPAD_B;
      var baseline = VPAD_T + PLOT_H;

      svgParts.push('<svg class="gantt" viewBox="0 0 ' + chartW + ' ' + chartH + '" role="img" aria-label="Biểu đồ workload từng worker, ' + (v.title||'').replace(/"/g,'') + '">');
      svgParts.push('<line x1="' + VPAD_L + '" y1="' + baseline + '" x2="' + (chartW-VPAD_R) + '" y2="' + baseline + '" class="axis-line" />');

      if (typeof cfg.avgValue === "number"){
        var avgY = baseline - (cfg.avgValue/axisMax) * PLOT_H;
        svgParts.push('<line x1="' + VPAD_L + '" y1="' + avgY + '" x2="' + (chartW-VPAD_R) + '" y2="' + avgY + '" class="avg-line" />');
        svgParts.push('<text x="' + (chartW-VPAD_R) + '" y="' + (avgY-6) + '" class="avg-label" text-anchor="end">' + (cfg.avgLabel||"L̄") + ' = ' + cfg.avgValue + '</text>');
      }

      cfg.groups.forEach(function(g, gi){
        var bx = VPAD_L + gi * (VBAR_W + VBAR_GAP);
        var bh = (g.value/axisMax) * PLOT_H;
        var by = baseline - bh;
        var dur = Math.max(0.35, bh * 0.012 + 0.3);
        var delay = gi * 0.14;
        svgParts.push('<g class="bar-v" style="--dur:' + dur.toFixed(2) + 's;--delay:' + delay.toFixed(2) + 's;--tx:' + bx + 'px;--ty:' + by + 'px">' +
          '<rect class="bar-rect" x="0" y="0" width="' + VBAR_W + '" height="' + bh + '" fill="' + (g.colorVar||"var(--accent)") + '" />' +
          '</g>');
        svgParts.push('<text x="' + (bx+VBAR_W/2) + '" y="' + (by-8) + '" class="bar-value-label" text-anchor="middle">' + g.value + '</text>');
        svgParts.push('<text x="' + (bx+VBAR_W/2) + '" y="' + (baseline+16) + '" class="row-label" text-anchor="middle">' + g.label + '</text>');
      });
      svgParts.push('</svg>');
    }
    return svgParts.join("");
  }
  window.buildBarChart = buildBarChart;

  /* ---------------------------------------------------------------------
   * Fuzzy triangular-membership-function builder — Eq. 12
   * C̃max = (lower, mode, upper); membership rises 0→1→0 linearly.
   * ------------------------------------------------------------------- */
  function buildFuzzyChart(v){
    var cfg = v.fuzzy;
    var W = 440, H = 190, PAD_LF = 40, PAD_RF = 30, PAD_TF = 20, PAD_BF = 34;
    var lo = cfg.lower, mode = cfg.mode, hi = cfg.upper;
    var xMin = lo - (mode-lo)*0.3, xMax = hi + (hi-mode)*0.3;
    var plotW = W - PAD_LF - PAD_RF, plotH = H - PAD_TF - PAD_BF;
    var baseline = PAD_TF + plotH;
    function xOf(val){ return PAD_LF + ((val - xMin) / (xMax - xMin)) * plotW; }
    function yOf(mu){ return baseline - mu * plotH; }

    var svgParts = [];
    svgParts.push('<svg class="gantt" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Hàm thuộc tam giác cho ' + (cfg.label||"C̃max") + '">');
    svgParts.push('<line x1="' + PAD_LF + '" y1="' + baseline + '" x2="' + (W-PAD_RF) + '" y2="' + baseline + '" class="axis-line" />');
    svgParts.push('<line x1="' + PAD_LF + '" y1="' + PAD_TF + '" x2="' + PAD_LF + '" y2="' + baseline + '" class="axis-line" />');
    svgParts.push('<text x="' + PAD_LF + '" y="' + (PAD_TF-6) + '" class="tick-label">μ=1</text>');
    svgParts.push('<text x="' + PAD_LF + '" y="' + (baseline+14) + '" class="tick-label">μ=0</text>');

    [ {val:lo, label:"c̲ = "+lo}, {val:mode, label:"c = "+mode}, {val:hi, label:"c̄ = "+hi} ].forEach(function(p){
      var px = xOf(p.val);
      svgParts.push('<line x1="' + px + '" y1="' + baseline + '" x2="' + px + '" y2="' + yOf(p.val===mode?1:0) + '" class="fuzzy-guide" />');
      svgParts.push('<text x="' + px + '" y="' + (baseline+16) + '" class="fuzzy-point-label" text-anchor="middle">' + p.label + '</text>');
    });

    var path = 'M ' + xOf(lo) + ' ' + baseline + ' L ' + xOf(mode) + ' ' + yOf(1) + ' L ' + xOf(hi) + ' ' + baseline + ' Z';
    svgParts.push('<g class="fuzzy-g" style="--dur:.7s;--delay:.1s;--tx:0px;--ty:0px"><path d="' + path + '" class="fuzzy-path" /></g>');

    svgParts.push('</svg>');
    return svgParts.join("");
  }
  window.buildFuzzyChart = buildFuzzyChart;

  /* ---------------------------------------------------------------------
   * Flow-diagram builder — used for the "algo" family (Algorithms tab):
   * renders the main iteration loop of a (meta)heuristic as a row of
   * boxes connected by arrows, with a curved dashed arrow looping back
   * to represent "next generation / next iteration".
   * ------------------------------------------------------------------- */
  function wrapFlowLabel(str, maxChars){
    var words = str.split(" ");
    var lines = [], cur = "";
    words.forEach(function(w){
      var test = cur ? cur + " " + w : w;
      if (test.length > maxChars && cur){ lines.push(cur); cur = w; } else { cur = test; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function buildFlowDiagram(v){
    var cfg = v.flow;
    var BOX_W = 168, BOX_H = 70, GAP = 44, PAD = 26, TOP_PAD = 30, ARC_H = 64;
    var n = cfg.steps.length;
    var chartW = PAD * 2 + n * BOX_W + (n - 1) * GAP;
    var chartH = TOP_PAD + BOX_H + ARC_H + 28;
    var svgParts = [];
    svgParts.push('<svg class="gantt flow-svg" viewBox="0 0 ' + chartW + ' ' + chartH + '" role="img" aria-label="Sơ đồ vòng lặp thuật toán ' + v.title.replace(/"/g,'') + '">');
    svgParts.push('<defs>' +
      '<marker id="arrow-' + v.id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent-2)"/></marker>' +
      '<marker id="looparrow-' + v.id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--job-4)"/></marker>' +
      '</defs>');

    var boxX = [];
    for (var i = 0; i < n; i++){
      var x = PAD + i * (BOX_W + GAP);
      boxX.push(x);
      var delay = i * 0.16;
      var lines = wrapFlowLabel(cfg.steps[i], 20);
      var lineH = 13;
      var startY = BOX_H/2 - (lines.length-1) * lineH/2 + 4;
      var tspans = lines.map(function(ln, li){
        return '<tspan x="' + (BOX_W/2) + '" dy="' + (li === 0 ? 0 : lineH) + '">' + ln + '</tspan>';
      }).join("");
      svgParts.push('<g class="flow-box" style="--dur:.45s;--delay:' + delay.toFixed(2) + 's;--tx:' + x + 'px;--ty:' + TOP_PAD + 'px">' +
        '<rect class="flow-rect" x="0" y="0" width="' + BOX_W + '" height="' + BOX_H + '" rx="10" />' +
        '<circle class="flow-step-num-bg" cx="15" cy="15" r="11" />' +
        '<text class="flow-step-num" x="15" y="19" text-anchor="middle">' + (i+1) + '</text>' +
        '<text class="flow-box-text" x="' + (BOX_W/2) + '" y="' + startY + '" text-anchor="middle">' + tspans + '</text>' +
        '</g>');
      if (i < n - 1){
        var ax1 = x + BOX_W, ay = TOP_PAD + BOX_H/2, ax2 = x + BOX_W + GAP;
        svgParts.push('<line class="flow-arrow" x1="' + ax1 + '" y1="' + ay + '" x2="' + ax2 + '" y2="' + ay + '" marker-end="url(#arrow-' + v.id + ')" style="--delay:' + (delay + 0.32).toFixed(2) + 's" />');
      }
    }

    var lastX = boxX[n-1] + BOX_W/2;
    var targetX = boxX[cfg.loopBackIndex] + BOX_W/2;
    var loopY = TOP_PAD + BOX_H + 24;
    var path = 'M ' + lastX + ' ' + (TOP_PAD + BOX_H) + ' C ' + lastX + ' ' + loopY + ', ' + targetX + ' ' + loopY + ', ' + targetX + ' ' + (TOP_PAD + BOX_H);
    svgParts.push('<path class="flow-loop" d="' + path + '" fill="none" marker-end="url(#looparrow-' + v.id + ')" style="--delay:' + (n * 0.16 + 0.35).toFixed(2) + 's" />');
    svgParts.push('<text class="flow-loop-label" x="' + ((lastX+targetX)/2) + '" y="' + (loopY + 14) + '" text-anchor="middle">' + (cfg.loopLabel || "Lặp lại đến khi hội tụ / đủ số thế hệ") + '</text>');

    svgParts.push('</svg>');
    return svgParts.join("");
  }
  window.buildFlowDiagram = buildFlowDiagram;

  /* ---------------------------------------------------------------------
   * Nested-loop diagram builder — used specifically for "Metaheuristic +
   * RL" hybrids: renders an outer RL control loop (observe state → choose
   * action → ... → update Q) with one dashed container box in the middle
   * that holds its OWN mini loop (the metaheuristic's own generation/
   * iteration loop, e.g. Selection→Crossover→Mutation). This makes the
   * "RL loop wraps the metaheuristic loop" relationship literal instead
   * of a single flat loop, which a plain buildFlowDiagram cannot express.
   * ------------------------------------------------------------------- */
  function buildNestedFlowDiagram(v){
    var cfg = v.nestedFlow;
    var BOX_W = 150, BOX_H = 64, GAP = 40, PAD = 26, TOP_PAD = 34;
    var MINI_W = 100, MINI_H = 38, MINI_GAP = 16, INNER_PAD_X = 18, INNER_PAD_TOP = 30, INNER_LOOP_H = 34, INNER_PAD_BOTTOM = 14;

    var innerSteps = cfg.inner.steps;
    var innerContentW = innerSteps.length * MINI_W + (innerSteps.length - 1) * MINI_GAP;
    var containerW = innerContentW + INNER_PAD_X * 2;
    var containerH = INNER_PAD_TOP + MINI_H + INNER_LOOP_H + INNER_PAD_BOTTOM;

    var labels = cfg.before.concat(["__inner__"]).concat(cfg.after);
    var widths = labels.map(function(l){ return l === "__inner__" ? containerW : BOX_W; });

    var chartW = PAD * 2 + widths.reduce(function(s,w){ return s+w; }, 0) + (widths.length - 1) * GAP;
    var outerLoopH = 60;
    var chartH = TOP_PAD + containerH + outerLoopH + 26;
    var centerY = TOP_PAD + containerH / 2;

    var svgParts = [];
    svgParts.push('<svg class="gantt flow-svg nested-flow-svg" viewBox="0 0 ' + chartW + ' ' + chartH + '" role="img" aria-label="Sơ đồ vòng lặp RL bọc ngoài vòng lặp metaheuristic — ' + v.title.replace(/"/g,'') + '">');
    svgParts.push('<defs>' +
      '<marker id="arrow-' + v.id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent-2)"/></marker>' +
      '<marker id="looparrow-' + v.id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--job-4)"/></marker>' +
      '<marker id="innerarrow-' + v.id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)"/></marker>' +
      '</defs>');

    var xCursor = PAD;
    var boxes = [];
    labels.forEach(function(label, i){
      var w = widths[i];
      var isContainer = (label === "__inner__");
      var h = isContainer ? containerH : BOX_H;
      var y = isContainer ? TOP_PAD : (centerY - BOX_H/2);
      boxes.push({ x: xCursor, w: w, h: h, y: y, isContainer: isContainer, label: label, index: i });
      xCursor += w + GAP;
    });

    boxes.forEach(function(bp, i){
      var delay = i * 0.18;
      if (bp.isContainer){
        svgParts.push('<g class="flow-box" style="--dur:.5s;--delay:' + delay.toFixed(2) + 's;--tx:' + bp.x + 'px;--ty:' + bp.y + 'px">');
        svgParts.push('<rect class="flow-outer-rect" x="0" y="0" width="' + bp.w + '" height="' + bp.h + '" rx="12" />');
        svgParts.push('<text class="flow-container-label" x="' + (bp.w/2) + '" y="18" text-anchor="middle">' + cfg.inner.title + '</text>');
        var mx = INNER_PAD_X, my = INNER_PAD_TOP;
        var miniX = [];
        innerSteps.forEach(function(step, si){
          miniX.push(mx);
          var miniDelay = delay + 0.15 + si * 0.12;
          svgParts.push('<g class="flow-box" style="--dur:.4s;--delay:' + miniDelay.toFixed(2) + 's;--tx:' + mx + 'px;--ty:' + my + 'px">' +
            '<rect class="flow-inner-rect" x="0" y="0" width="' + MINI_W + '" height="' + MINI_H + '" rx="8" />' +
            '<text class="flow-inner-text" x="' + (MINI_W/2) + '" y="' + (MINI_H/2 + 4) + '" text-anchor="middle">' + step + '</text>' +
            '</g>');
          if (si < innerSteps.length - 1){
            var iax1 = mx + MINI_W, iay = my + MINI_H/2, iax2 = mx + MINI_W + MINI_GAP;
            svgParts.push('<line class="flow-inner-arrow" x1="' + iax1 + '" y1="' + iay + '" x2="' + iax2 + '" y2="' + iay + '" marker-end="url(#innerarrow-' + v.id + ')" style="--delay:' + (miniDelay + 0.25).toFixed(2) + 's" />');
          }
          mx += MINI_W + MINI_GAP;
        });
        var lastMiniCx = miniX[miniX.length-1] + MINI_W/2;
        var firstMiniCx = miniX[0] + MINI_W/2;
        var innerLoopY = my + MINI_H + INNER_LOOP_H - 14;
        var innerPath = 'M ' + lastMiniCx + ' ' + (my+MINI_H) + ' C ' + lastMiniCx + ' ' + innerLoopY + ', ' + firstMiniCx + ' ' + innerLoopY + ', ' + firstMiniCx + ' ' + (my+MINI_H);
        svgParts.push('<path class="flow-inner-loop" d="' + innerPath + '" fill="none" marker-end="url(#innerarrow-' + v.id + ')" style="--delay:' + (delay + 0.15 + innerSteps.length*0.12 + 0.2).toFixed(2) + 's" />');
        svgParts.push('<text class="flow-inner-loop-label" x="' + ((lastMiniCx+firstMiniCx)/2) + '" y="' + (innerLoopY + 12) + '" text-anchor="middle">' + (cfg.inner.loopLabel || "Lặp nội bộ vài bước") + '</text>');
        svgParts.push('</g>');
      } else {
        var lines = wrapFlowLabel(bp.label, 20);
        var lineH = 13;
        var startY = bp.h/2 - (lines.length-1) * lineH/2 + 4;
        var tspans = lines.map(function(ln, li){
          return '<tspan x="' + (bp.w/2) + '" dy="' + (li === 0 ? 0 : lineH) + '">' + ln + '</tspan>';
        }).join("");
        svgParts.push('<g class="flow-box" style="--dur:.45s;--delay:' + delay.toFixed(2) + 's;--tx:' + bp.x + 'px;--ty:' + bp.y + 'px">' +
          '<rect class="flow-rect" x="0" y="0" width="' + bp.w + '" height="' + bp.h + '" rx="10" />' +
          '<circle class="flow-step-num-bg" cx="15" cy="15" r="11" />' +
          '<text class="flow-step-num" x="15" y="19" text-anchor="middle">' + (i+1) + '</text>' +
          '<text class="flow-box-text" x="' + (bp.w/2) + '" y="' + startY + '" text-anchor="middle">' + tspans + '</text>' +
          '</g>');
      }
    });

    for (var i = 0; i < boxes.length - 1; i++){
      var a = boxes[i], b = boxes[i+1];
      var delayArrow = i * 0.18 + 0.32;
      svgParts.push('<line class="flow-arrow" x1="' + (a.x + a.w) + '" y1="' + centerY + '" x2="' + b.x + '" y2="' + centerY + '" marker-end="url(#arrow-' + v.id + ')" style="--delay:' + delayArrow.toFixed(2) + 's" />');
    }

    var first = boxes[0], last = boxes[boxes.length-1];
    var lastCx = last.x + last.w/2, firstCx = first.x + first.w/2;
    var bottomEdge = TOP_PAD + containerH;
    var outerLoopY = bottomEdge + outerLoopH - 20;
    var outerPath = 'M ' + lastCx + ' ' + bottomEdge + ' C ' + lastCx + ' ' + outerLoopY + ', ' + firstCx + ' ' + outerLoopY + ', ' + firstCx + ' ' + bottomEdge;
    svgParts.push('<path class="flow-loop" d="' + outerPath + '" fill="none" marker-end="url(#looparrow-' + v.id + ')" style="--delay:' + (boxes.length * 0.18 + 0.4).toFixed(2) + 's" />');
    svgParts.push('<text class="flow-loop-label" x="' + ((lastCx+firstCx)/2) + '" y="' + (outerLoopY + 14) + '" text-anchor="middle">' + (cfg.outerLoopLabel || "Lặp lại vòng RL tiếp theo") + '</text>');

    svgParts.push('</svg>');
    return svgParts.join("");
  }
  window.buildNestedFlowDiagram = buildNestedFlowDiagram;

  /* ---------------------------------------------------------------------
   * Scatter/objective-space builder — used for the "algo" family to
   * illustrate selection mechanisms in objective space (f1 vs f2):
   * Pareto fronts (NSGA-II), reference-point lines (NSGA-III), weight
   * vectors (MOEA/D), specialist bias (VEGA), particle movement (PSO).
   * ------------------------------------------------------------------- */
  function buildScatterViz(v){
    var cfg = v.scatter;
    var W = 460, H = 260, PL = 54, PR = 26, PT = 20, PB = 40;
    var xMax = cfg.xMax || 10, yMax = cfg.yMax || 10;
    var plotW = W - PL - PR, plotH = H - PT - PB;
    var baseline = PT + plotH;
    function xOf(val){ return PL + (val / xMax) * plotW; }
    function yOf(val){ return baseline - (val / yMax) * plotH; }

    var svgParts = [];
    svgParts.push('<svg class="gantt scatter-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (cfg.ariaLabel || v.title).replace(/"/g,'') + '">');
    svgParts.push('<defs><marker id="varrow-' + v.id + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent-2)"/></marker></defs>');

    svgParts.push('<line x1="' + PL + '" y1="' + baseline + '" x2="' + (W-PR) + '" y2="' + baseline + '" class="axis-line" />');
    svgParts.push('<line x1="' + PL + '" y1="' + PT + '" x2="' + PL + '" y2="' + baseline + '" class="axis-line" />');
    svgParts.push('<text x="' + (W-PR) + '" y="' + (baseline+22) + '" class="tick-label" text-anchor="end">' + (cfg.xLabel || "f1") + '</text>');
    svgParts.push('<text x="' + (PL-8) + '" y="' + (PT-6) + '" class="tick-label" text-anchor="start">' + (cfg.yLabel || "f2") + '</text>');

    if (cfg.idealPoint){
      var ix = xOf(cfg.idealPoint.x), iy = yOf(cfg.idealPoint.y);
      svgParts.push('<circle cx="' + ix + '" cy="' + iy + '" r="4" class="ideal-point" />');
      svgParts.push('<text x="' + (ix+7) + '" y="' + (iy-6) + '" class="scatter-label">z* (ideal point)</text>');
    }

    (cfg.lines || []).forEach(function(ln, li){
      var x1 = xOf(ln.x1 !== undefined ? ln.x1 : (cfg.idealPoint ? cfg.idealPoint.x : 0));
      var y1 = yOf(ln.y1 !== undefined ? ln.y1 : (cfg.idealPoint ? cfg.idealPoint.y : 0));
      var x2 = xOf(ln.x2), y2 = yOf(ln.y2);
      var delay = li * 0.12;
      svgParts.push('<line class="scatter-guide" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" style="--delay:' + delay.toFixed(2) + 's" />');
      if (ln.label) svgParts.push('<text x="' + x2 + '" y="' + (y2-6) + '" class="scatter-guide-label" text-anchor="middle">' + ln.label + '</text>');
    });

    if (cfg.frontLine){
      var pts = cfg.frontLine.map(function(p){ return xOf(p.x) + ',' + yOf(p.y); }).join(' ');
      svgParts.push('<polyline class="scatter-front-line" points="' + pts + '" />');
    }

    (cfg.arrows || []).forEach(function(a, ai){
      var x1 = xOf(a.x1), y1 = yOf(a.y1), x2 = xOf(a.x2), y2 = yOf(a.y2);
      var delay = ai * 0.15 + 0.2;
      svgParts.push('<line class="scatter-arrow" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" marker-end="url(#varrow-' + v.id + ')" style="--delay:' + delay.toFixed(2) + 's" />');
    });

    (cfg.points || []).forEach(function(p, pi){
      var px = xOf(p.x), py = yOf(p.y);
      var delay = pi * 0.08;
      var cls = "scatter-point" + (p.dashed ? " dashed" : "");
      svgParts.push('<g class="' + cls + '" style="--dur:.4s;--delay:' + delay.toFixed(2) + 's;--tx:' + px + 'px;--ty:' + py + 'px">');
      if (p.star){
        svgParts.push('<path class="star-shape" d="M0,-9 L2.6,-2.8 L9,-2.8 L3.8,1.1 L5.6,7.9 L0,3.6 L-5.6,7.9 L-3.8,1.1 L-9,-2.8 L-2.6,-2.8 Z" fill="' + (p.colorVar || "var(--accent)") + '" />');
      } else if (p.dashed){
        svgParts.push('<circle r="' + (p.r || 7) + '" fill="' + (p.colorVar || "var(--text-faint)") + '" fill-opacity=".2" stroke="' + (p.colorVar || "var(--text-faint)") + '" stroke-width="1.5" stroke-dasharray="3 2" />');
      } else {
        svgParts.push('<circle r="' + (p.r || 7) + '" fill="' + (p.colorVar || "var(--accent)") + '" />');
      }
      if (p.label) svgParts.push('<text x="0" y="-12" text-anchor="middle" class="scatter-point-label">' + p.label + '</text>');
      svgParts.push('</g>');
    });

    svgParts.push('</svg>');
    return svgParts.join("");
  }
  window.buildScatterViz = buildScatterViz;

  /* ---------------------------------------------------------------------
   * Panel builder — dispatches to Gantt / bar-chart / fuzzy-chart / flow
   * diagram / scatter viz depending on which data the variant provides.
   * ------------------------------------------------------------------- */
  function buildPanel(v){
    var section = document.createElement("section");
    section.id = "panel-" + v.id;
    section.setAttribute("role", "tabpanel");
    section.setAttribute("aria-labelledby", "tab-" + v.id);
    section.hidden = true;

    var formulasHtml = v.formulas.map(function(f){
      return '<div class="formula-block"><div class="formula-label">' + f.label + '</div><div class="katex-target" data-tex="' + encodeURIComponent(f.tex) + '"></div></div>';
    }).join("");

    var vizHtml, legendHtml, readoutHtml, extraNoteHtml;

    if (v.flow){
      vizHtml = buildFlowDiagram(v);
      legendHtml = '<span class="legend-item"><span class="swatch" style="background:var(--accent-2)"></span>Bước xử lý tuần tự</span>' +
        '<span class="legend-item"><span class="swatch" style="background:var(--job-4)"></span>Vòng lặp (lần thế hệ/bước tiếp theo)</span>';
      readoutHtml = v.readout || "";
      extraNoteHtml = v.cmaxNote ? '<div class="routing-note" style="margin-top:10px">' + v.cmaxNote + '</div>' : "";
    } else if (v.nestedFlow){
      vizHtml = buildNestedFlowDiagram(v);
      legendHtml = '<span class="legend-item"><span class="swatch" style="background:var(--accent-2)"></span>Bước vòng ngoài (RL: state → action → reward → update Q)</span>' +
        '<span class="legend-item"><span class="swatch" style="background:var(--accent)"></span>Vòng trong (metaheuristic nền tự chạy độc lập)</span>' +
        '<span class="legend-item"><span class="swatch" style="background:var(--job-4)"></span>Vòng lặp ngoài (RL) — episode/bước tiếp theo</span>';
      readoutHtml = v.readout || "";
      extraNoteHtml = v.cmaxNote ? '<div class="routing-note" style="margin-top:10px">' + v.cmaxNote + '</div>' : "";
    } else if (v.scatter){
      vizHtml = buildScatterViz(v);
      legendHtml = (v.scatter.legend || []).map(function(item){
        return '<span class="legend-item"><span class="swatch" style="background:' + item.colorVar + '"></span>' + item.label + '</span>';
      }).join("");
      readoutHtml = v.readout || "";
      extraNoteHtml = v.cmaxNote ? '<div class="routing-note" style="margin-top:10px">' + v.cmaxNote + '</div>' : "";
    } else if (v.bar){
      vizHtml = buildBarChart(v);
      legendHtml = (v.bar.legend || []).map(function(item){
        return '<span class="legend-item"><span class="swatch" style="background:' + item.colorVar + '"></span>' + item.label + '</span>';
      }).join("");
      readoutHtml = v.readout || "";
      extraNoteHtml = v.cmaxNote ? '<div class="routing-note" style="margin-top:10px">' + v.cmaxNote + '</div>' : "";
    } else if (v.fuzzy){
      vizHtml = buildFuzzyChart(v);
      legendHtml = '<span class="legend-item"><span class="swatch" style="background:var(--accent)"></span>Hàm thuộc (membership) tam giác</span>';
      readoutHtml = v.readout || "";
      extraNoteHtml = v.cmaxNote ? '<div class="routing-note" style="margin-top:10px">' + v.cmaxNote + '</div>' : "";
    } else {
      vizHtml = buildGantt(v);
      var legendJobs = {};
      v.ops.forEach(function(o){ legendJobs[o.job] = true; });
      (v.newOps||[]).forEach(function(o){ legendJobs[o.job] = true; });
      legendHtml = Object.keys(legendJobs).map(function(j){
        return '<span class="legend-item"><span class="swatch" style="background:' + JOB_COLOR[j] + '"></span>' + j + '</span>';
      }).join("");
      if ((v.ghostOps||[]).length){
        legendHtml += '<span class="legend-item"><span class="swatch" style="border:1.5px dashed var(--text-muted); background:transparent"></span>' + (v.ghostLegend || "Lựa chọn máy thay thế") + '</span>';
      }
      if ((v.holdOverlays||[]).length){
        legendHtml += '<span class="legend-item"><span class="swatch" style="background:' + (v.holdColorVar||"var(--job-2)") + '; opacity:.4"></span>' + (v.holdLegend || "Giữ máy (không xử lý)") + '</span>';
      }
      if ((v.breakdowns||[]).length){
        legendHtml += '<span class="legend-item"><span class="swatch" style="background:rgba(248,113,113,.35); border:1.5px dashed var(--danger)"></span>Máy hỏng / bảo trì</span>';
      }
      if ((v.dueDates||[]).length){
        legendHtml += '<span class="legend-item"><span class="swatch" style="border:1.5px dashed var(--text-faint); background:transparent"></span>Due date</span>';
      }
      if ((v.tardyOverlays||[]).length){
        legendHtml += '<span class="legend-item"><span class="swatch" style="background:rgba(248,113,113,.35); border:1.5px dashed var(--danger)"></span>Phần trễ (tardy)</span>';
      }
      readoutHtml = v.readout || ('C<sub>max</sub> = <b>' + v.cmax + '</b> đơn vị thời gian');
      extraNoteHtml = v.cmaxNote ? '<div class="routing-note" style="margin-top:10px">' + v.cmaxNote + '</div>' : "";
    }

    section.innerHTML =
      '<div class="panel-grid">' +
        '<div class="card viz-card">' +
          '<div class="variant-title"><h3>' + v.title + '</h3><span class="badge">' + FAMILY_BADGE[v.family] + '</span></div>' +
          '<div class="gantt-controls">' +
            '<button type="button" class="btn play-btn">▶ Phát hoạt ảnh</button>' +
            '<button type="button" class="btn reset-btn">↺ Đặt lại</button>' +
            (readoutHtml ? '<span class="cmax-readout">' + readoutHtml + '</span>' : "") +
          '</div>' +
          '<div class="gantt-wrap">' + vizHtml + '</div>' +
          '<div class="legend">' + legendHtml + '</div>' +
          extraNoteHtml +
          buildChips(v.chips) +
        '</div>' +
        '<div class="card">' +
          '<p class="tagline">' + v.tagline + '</p>' +
          '<div class="callout"><b>Vì sao cần? </b>' + v.why + '</div>' +
          formulasHtml +
          (v.routingNote ? '<div class="routing-note">' + v.routingNote + '</div>' : "") +
        '</div>' +
      '</div>';

    return section;
  }
  window.buildPanel = buildPanel;

  /* ---------------------------------------------------------------------
   * Tab machinery (family + variant, two-level ARIA tablist)
   * ------------------------------------------------------------------- */
  var familyTabsEl, variantTabsEl, panelsEl;
  var activeFamily = "flow";
  var activeVariant = "fsp";

  function renderFamilyTabs(){
    familyTabsEl.innerHTML = "";
    FAMILIES.forEach(function(f){
      var btn = document.createElement("button");
      btn.type = "button"; btn.setAttribute("role","tab");
      btn.id = "famtab-" + f.id;
      btn.setAttribute("aria-selected", f.id === activeFamily ? "true" : "false");
      btn.tabIndex = f.id === activeFamily ? 0 : -1;
      btn.textContent = f.label;
      btn.addEventListener("click", function(){ selectFamily(f.id); });
      btn.addEventListener("keydown", function(e){ handleTabKeydown(e, familyTabsEl, function(id){ selectFamily(id.replace('famtab-','')); }); });
      familyTabsEl.appendChild(btn);
    });
  }

  function renderVariantTabs(){
    variantTabsEl.innerHTML = "";
    VARIANTS.filter(function(v){ return v.family === activeFamily; }).forEach(function(v){
      var btn = document.createElement("button");
      btn.type = "button"; btn.setAttribute("role","tab");
      btn.id = "tab-" + v.id;
      btn.setAttribute("aria-controls", "panel-" + v.id);
      btn.setAttribute("aria-selected", v.id === activeVariant ? "true" : "false");
      btn.tabIndex = v.id === activeVariant ? 0 : -1;
      btn.textContent = v.label;
      btn.addEventListener("click", function(){ selectVariant(v.id); });
      btn.addEventListener("keydown", function(e){ handleTabKeydown(e, variantTabsEl, function(id){ selectVariant(id.replace('tab-','')); }); });
      variantTabsEl.appendChild(btn);
    });
  }

  function handleTabKeydown(e, container, selectFn){
    var tabs = Array.prototype.slice.call(container.querySelectorAll('[role="tab"]'));
    var i = tabs.indexOf(document.activeElement);
    if (i === -1) return;
    var next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown"){ next = tabs[(i+1) % tabs.length]; }
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp"){ next = tabs[(i-1+tabs.length) % tabs.length]; }
    else if (e.key === "Home"){ next = tabs[0]; }
    else if (e.key === "End"){ next = tabs[tabs.length-1]; }
    if (next){
      e.preventDefault();
      tabs.forEach(function(t){ t.tabIndex = -1; });
      next.tabIndex = 0; next.focus();
      selectFn(next.id);
    }
  }

  function selectFamily(id){
    activeFamily = id;
    var firstOfFamily = VARIANTS.filter(function(v){ return v.family === id; })[0];
    activeVariant = firstOfFamily.id;
    renderFamilyTabs();
    renderVariantTabs();
    showActivePanel();
  }

  function selectVariant(id){
    activeVariant = id;
    renderVariantTabs();
    showActivePanel();
  }

  function showActivePanel(){
    Array.prototype.forEach.call(panelsEl.querySelectorAll("section"), function(sec){
      sec.hidden = (sec.id !== "panel-" + activeVariant);
    });
    var activeSection = document.getElementById("panel-" + activeVariant);
    if (activeSection) playPanel(activeSection);
  }

  function playPanel(section){
    var wrap = section.querySelector(".gantt-wrap");
    if (!wrap) return;
    wrap.classList.toggle("reduced-motion", isReduced());
    wrap.classList.remove("play");
    // force reflow so re-adding the class restarts the transition
    void wrap.offsetWidth;
    requestAnimationFrame(function(){ wrap.classList.add("play"); });
  }

  function resetPanel(section){
    var wrap = section.querySelector(".gantt-wrap");
    if (!wrap) return;
    wrap.classList.remove("play");
    void wrap.offsetWidth;
  }

  function renderAllFormulas(){
    var targets = document.querySelectorAll(".katex-target");
    targets.forEach(function(el){
      var tex = decodeURIComponent(el.getAttribute("data-tex"));
      try{
        window.katex.render(tex, el, { throwOnError: false, displayMode: true });
      }catch(err){
        el.textContent = tex;
      }
    });
  }

  window.initSchedulingApp = function(){
    familyTabsEl = document.getElementById("familyTabs");
    variantTabsEl = document.getElementById("variantTabs");
    panelsEl = document.getElementById("panels");

    // Build all panels up front
    VARIANTS.forEach(function(v){ panelsEl.appendChild(buildPanel(v)); });

    // Wire per-panel controls (event delegation)
    panelsEl.addEventListener("click", function(e){
      var section = e.target.closest("section[role='tabpanel']");
      if (!section) return;
      if (e.target.closest(".play-btn")) playPanel(section);
      if (e.target.closest(".reset-btn")) resetPanel(section);
    });

    // Reduced-motion toggle
    var reduceToggle = document.getElementById("reduceMotionToggle");
    reduceToggle.checked = mqReduce.matches;
    window.reduceMotion = reduceToggle.checked;
    reduceToggle.addEventListener("change", function(){
      window.reduceMotion = reduceToggle.checked;
      var activeSection = document.getElementById("panel-" + activeVariant);
      if (activeSection) playPanel(activeSection);
    });

    renderFamilyTabs();
    renderVariantTabs();
    showActivePanel();

    if (window.katex){
      renderAllFormulas();
    } else {
      window.addEventListener("load", renderAllFormulas);
    }
  };
})();
