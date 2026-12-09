(function (WB) {
  'use strict';

  const U = WB.Utils;

  function renderProgressBarChart(series) {
    if (!series || series.length === 0) {
      return '<div class="shift-empty">Chưa có dữ liệu biểu đồ.</div>';
    }
    const maxVal = Math.max(4, ...series.map((s) => s.total));
    const width = Math.max(460, series.length * 46 + 50);
    const height = 220;
    const padL = 34;
    const padR = 14;
    const padT = 18;
    const padB = 34;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const slotW = chartW / series.length;
    const barW = Math.min(28, Math.max(12, slotW * 0.56));

    // Grid lines
    let gridSVG = '';
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const val = Math.round((maxVal * i) / steps);
      const y = padT + chartH - (chartH * i) / steps;
      gridSVG += `
        <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--text-muted)">${val}</text>
      `;
    }

    let barsSVG = '';
    series.forEach((item, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const x = cx - barW / 2;
      const totalH = (item.total / maxVal) * chartH;
      const doneH = (item.done / maxVal) * chartH;
      const yTotal = padT + chartH - totalH;
      const yDone = padT + chartH - doneH;

      barsSVG += `
        <g class="chart-bar-group">
          <title>${U.escapeHTML(item.label)}: Hoàn thành ${item.done}/${item.total} việc</title>
          <rect x="${x}" y="${yTotal}" width="${barW}" height="${Math.max(0, totalH)}" rx="5" fill="var(--border-strong)" opacity="0.45" />
          <rect x="${x}" y="${yDone}" width="${barW}" height="${Math.max(0, doneH)}" rx="5" fill="var(--accent)" />
          ${item.total > 0 ? `<text x="${cx}" y="${Math.max(12, yTotal - 5)}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--text-secondary)">${item.done}/${item.total}</text>` : ''}
          <text x="${cx}" y="${height - 10}" text-anchor="middle" font-size="11.5" fill="var(--text-secondary)">${U.escapeHTML(item.label)}</text>
        </g>
      `;
    });

    return `
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;min-width:${Math.min(width, 420)}px;display:block;" role="img" aria-label="Biểu đồ hoàn thành công việc theo thời gian">
        ${gridSVG}
        ${barsSVG}
      </svg>
    `;
  }

  function renderShiftPerformanceBars(shiftStats) {
    return `
      <div class="cat-bar-list">
        ${shiftStats
          .map((item) => {
            const sh = item.shift;
            return `
              <div class="cat-bar-row">
                <div class="cat-bar-top">
                  <span style="display:flex;align-items:center;gap:7px;">
                    <span class="shift-dot" style="background:${U.escapeHTML(sh.color)}"></span>
                    <span>${U.escapeHTML(sh.name)}</span>
                    <span style="font-size:11.5px;color:var(--text-muted);font-weight:400;">(${sh.start}–${sh.end})</span>
                  </span>
                  <span style="font-variant-numeric:tabular-nums;">
                    <strong>${item.done}/${item.total}</strong> việc • ${item.pct}% • ${U.formatHours(item.hours)}
                  </span>
                </div>
                <div class="progress-track" style="height:10px;">
                  <div class="progress-fill" style="width:${item.pct}%;background:${U.escapeHTML(sh.color)};"></div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function renderStatusDonut(metrics) {
    const items = [
      { key: 'done', label: 'Hoàn thành', value: metrics.done, color: 'var(--success)' },
      { key: 'in_progress', label: 'Đang làm', value: metrics.inProgress, color: 'var(--info)' },
      { key: 'todo', label: 'Chưa làm', value: metrics.todo, color: 'var(--border-strong)' },
      { key: 'paused', label: 'Tạm hoãn', value: metrics.paused, color: 'var(--warning)' },
    ];

    const total = metrics.total;
    const size = 164;
    const cx = size / 2;
    const cy = size / 2;
    const r = 60;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    let arcs = '';
    if (total === 0) {
      arcs = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border-subtle)" stroke-width="18" />`;
    } else {
      items.forEach((seg) => {
        if (seg.value <= 0) return;
        const frac = seg.value / total;
        const len = frac * circ;
        arcs += `
          <circle
            cx="${cx}" cy="${cy}" r="${r}"
            fill="none"
            stroke="${seg.color}"
            stroke-width="18"
            stroke-dasharray="${len} ${circ - len}"
            stroke-dashoffset="${-offset}"
            transform="rotate(-90 ${cx} ${cy})"
          >
            <title>${seg.label}: ${seg.value} việc (${Math.round(frac * 100)}%)</title>
          </circle>
        `;
        offset += len;
      });
    }

    const legendHTML = items
      .map((seg) => {
        const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
        return `
          <div class="legend-row">
            <span class="legend-left">
              <span class="legend-swatch" style="background:${seg.color}"></span>
              <span>${seg.label}</span>
            </span>
            <strong style="font-variant-numeric:tabular-nums;">${seg.value} (${pct}%)</strong>
          </div>
        `;
      })
      .join('');

    return `
      <div class="donut-layout">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Biểu đồ phân bố trạng thái công việc">
          ${arcs}
          <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="22" font-weight="700" fill="var(--text-primary)">${metrics.completionRate}%</text>
          <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-size="11" fill="var(--text-muted)">Hoàn thành</text>
        </svg>
        <div class="donut-legend">${legendHTML}</div>
      </div>
    `;
  }

  function renderYearHeatmap(year, tasks) {
    // Map dateKey -> { total, done }
    const dayStats = {};
    tasks.forEach((t) => {
      if (!t.date.startsWith(`${year}-`)) return;
      if (!dayStats[t.date]) dayStats[t.date] = { total: 0, done: 0 };
      dayStats[t.date].total++;
      if (t.status === 'done') dayStats[t.date].done++;
    });

    const jan1 = new Date(year, 0, 1);
    const dec31 = new Date(year, 11, 31);
    const startOffset = jan1.getDay() === 0 ? 6 : jan1.getDay() - 1; // Monday=0
    const startDate = new Date(year, 0, 1 - startOffset);

    const cell = 13;
    const gap = 3;
    const step = cell + gap;
    const padL = 28;
    const padT = 20;

    const totalDays = Math.ceil((dec31 - startDate) / 86400000) + 1;
    const numWeeks = Math.ceil(totalDays / 7);
    const svgW = padL + numWeeks * step + 8;
    const svgH = padT + 7 * step + 6;

    const levelColors = [
      'var(--bg-surface-hover)',
      'rgba(44, 95, 75, 0.28)',
      'rgba(44, 95, 75, 0.52)',
      'rgba(44, 95, 75, 0.78)',
      'var(--accent)',
    ];

    let rects = '';
    let monthLabels = '';
    let lastMonthLabeled = -1;

    for (let w = 0; w < numWeeks; w++) {
      for (let d = 0; d < 7; d++) {
        const cur = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + w * 7 + d);
        if (cur.getFullYear() !== year) continue;
        const dKey = U.toDateKey(cur);
        const st = dayStats[dKey];
        const count = st ? st.done : 0;
        const total = st ? st.total : 0;
        let lvl = 0;
        if (total > 0 && count === 0) lvl = 1;
        else if (count === 1) lvl = 1;
        else if (count === 2) lvl = 2;
        else if (count === 3) lvl = 3;
        else if (count >= 4) lvl = 4;

        const x = padL + w * step;
        const y = padT + d * step;

        if (cur.getDate() <= 7 && cur.getMonth() !== lastMonthLabeled && d === 0) {
          lastMonthLabeled = cur.getMonth();
          monthLabels += `<text x="${x}" y="12" font-size="10.5" fill="var(--text-muted)">T${cur.getMonth() + 1}</text>`;
        }

        rects += `
          <rect
            x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3"
            fill="${levelColors[lvl]}"
            data-jump-day="${dKey}"
            style="cursor:pointer;"
          >
            <title>${U.formatDateVN(dKey)}: Hoàn thành ${count}/${total} việc</title>
          </rect>
        `;
      }
    }

    const dayLabels = [
      { idx: 0, text: 'T2' },
      { idx: 2, text: 'T4' },
      { idx: 4, text: 'T6' },
      { idx: 6, text: 'CN' },
    ]
      .map(
        (dl) =>
          `<text x="0" y="${padT + dl.idx * step + 10}" font-size="10" fill="var(--text-muted)">${dl.text}</text>`
      )
      .join('');

    return `
      <div class="heatmap-scroll">
        <svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Bản đồ năng suất năm ${year}">
          ${monthLabels}
          ${dayLabels}
          ${rects}
        </svg>
      </div>
    `;
  }

  WB.Charts = {
    renderProgressBarChart,
    renderShiftPerformanceBars,
    renderStatusDonut,
    renderYearHeatmap,
  };
})(window.WorkBook = window.WorkBook || {});
