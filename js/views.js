(function (WB) {
  'use strict';

  const U = WB.Utils;
  const ST = WB.State;
  const CH = WB.Charts;

  function renderSummaryStrip(tasks, extraLabel) {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProg = tasks.filter((t) => t.status === 'in_progress').length;
    const totalHours = tasks.reduce((a, t) => a + (Number(t.hours) || 0), 0);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    return `
      <div class="summary-strip">
        <div class="summary-metrics">
          <div class="summary-metric">
            <span class="summary-metric-val">${total}</span>
            <span class="summary-metric-lbl">${U.escapeHTML(extraLabel || 'Tổng công việc')}</span>
          </div>
          <div class="summary-metric">
            <span class="summary-metric-val" style="color:var(--success)">${done}</span>
            <span class="summary-metric-lbl">Hoàn thành</span>
          </div>
          <div class="summary-metric">
            <span class="summary-metric-val" style="color:var(--info)">${inProg}</span>
            <span class="summary-metric-lbl">Đang làm</span>
          </div>
          <div class="summary-metric">
            <span class="summary-metric-val">${U.formatHours(totalHours)}</span>
            <span class="summary-metric-lbl">Tổng thời lượng</span>
          </div>
        </div>
        <div class="progress-inline">
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <span class="progress-pct">${pct}%</span>
        </div>
      </div>
    `;
  }

  function renderTaskCard(task) {
    const isDone = task.status === 'done';
    const tagsHTML = (task.tags || [])
      .slice(0, 3)
      .map((tg) => `<span class="pill pill-cat">#${U.escapeHTML(tg)}</span>`)
      .join('');

    return `
      <article class="task-card status-${U.escapeHTML(task.status)}" data-task-id="${U.escapeHTML(task.id)}">
        <button class="task-check ${isDone ? 'checked' : ''}" data-action="toggle-task" data-id="${U.escapeHTML(task.id)}" title="${isDone ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}" aria-label="Chuyển trạng thái hoàn thành">
          ${isDone ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>' : ''}
        </button>
        <div class="task-body">
          <div class="task-title" data-action="edit-task" data-id="${U.escapeHTML(task.id)}">${U.escapeHTML(task.title)}</div>
          ${task.description ? `<div class="task-desc">${U.escapeHTML(task.description)}</div>` : ''}
          <div class="task-badges">
            <span class="pill pill-priority-${U.escapeHTML(task.priority)}">${U.PRIORITY_LABELS[task.priority] || 'Trung bình'}</span>
            ${task.status !== 'done' && task.status !== 'todo' ? `<span class="pill pill-status-${U.escapeHTML(task.status)}">${U.STATUS_LABELS[task.status]}</span>` : ''}
            ${task.recurrenceLabel ? `<span class="pill pill-repeat" title="Công việc lặp lại">↻ ${U.escapeHTML(task.recurrenceLabel)}</span>` : ''}
            <span class="pill pill-cat">${U.escapeHTML(task.category || 'Khác')}</span>
            ${tagsHTML}
            <span class="pill-hours">${U.formatHours(task.hours)}</span>
          </div>
        </div>
        <div class="task-actions">
          <button class="mini-icon-btn" data-action="edit-task" data-id="${U.escapeHTML(task.id)}" title="Sửa công việc">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
          </button>
          <button class="mini-icon-btn danger" data-action="delete-task" data-id="${U.escapeHTML(task.id)}" title="Xóa công việc">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </article>
    `;
  }

  /* ========================================================================
     1. DAY VIEW (4 Shifts + Daily Note)
     ======================================================================== */
  function renderDayView() {
    const dateKey = ST.state.selectedDate;
    const shifts = ST.state.data.shifts;
    const dayTasks = ST.getFilteredTasks((t) => t.date === dateKey);
    const isToday = dateKey === U.todayKey();
    const activeShift = isToday ? U.getActiveShift(shifts) : null;

    const shiftsHTML = shifts
      .map((sh) => {
        const list = dayTasks.filter((t) => t.shiftId === sh.id);
        const done = list.filter((t) => t.status === 'done').length;
        const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
        const isCurrent = activeShift && activeShift.id === sh.id;
        const dur = U.calcShiftDuration(sh.start, sh.end);

        return `
          <section class="shift-card ${isCurrent ? 'is-current-shift' : ''}" style="--shift-color:${U.escapeHTML(sh.color)}">
            <header class="shift-card-header">
              <div class="shift-card-top">
                <div>
                  <div class="shift-title-row">
                    <h2 class="shift-name">${U.escapeHTML(sh.name)}</h2>
                    ${isCurrent ? '<span class="live-badge">Đang diễn ra</span>' : ''}
                  </div>
                  <div class="shift-time-meta">${U.escapeHTML(sh.start)} – ${U.escapeHTML(sh.end)} • ${dur}</div>
                </div>
                <button class="shift-add-btn" data-action="quick-add-task" data-date="${dateKey}" data-shift="${U.escapeHTML(sh.id)}">+ Thêm</button>
              </div>
              <div class="shift-progress-row">
                <div class="progress-track">
                  <div class="progress-fill" style="width:${pct}%;background:${U.escapeHTML(sh.color)}"></div>
                </div>
                <span class="shift-progress-text">${done}/${list.length} xong</span>
              </div>
            </header>
            <div class="shift-task-list">
              ${
                list.length > 0
                  ? list.map(renderTaskCard).join('')
                  : '<div class="shift-empty">Chưa có công việc nào trong ca này.<br/>Nhấn <strong>+ Thêm</strong> để ghi việc mới.</div>'
              }
            </div>
          </section>
        `;
      })
      .join('');

    const dailyNoteText = ST.getDailyNote(dateKey);
    const linkedNotes = ST.state.data.notes.filter((n) => n.date === dateKey);

    const linkedNotesHTML =
      linkedNotes.length > 0
        ? `
          <div class="linked-notes-mini">
            <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">Ghi chú chi tiết gắn ngày này (${linkedNotes.length})</div>
            ${linkedNotes
              .map((n) => {
                const sh = n.shiftId ? ST.getShiftById(n.shiftId) : null;
                return `
                  <div class="linked-note-chip" data-action="edit-note" data-id="${U.escapeHTML(n.id)}">
                    <div class="linked-note-chip-title">${U.escapeHTML(n.title)}</div>
                    <div class="linked-note-chip-sub">${sh ? U.escapeHTML(sh.name) : 'Cả ngày'}</div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : '';

    return `
      ${renderSummaryStrip(dayTasks, 'Công việc trong ngày')}
      <div class="day-layout">
        <div class="shifts-grid">${shiftsHTML}</div>
        <aside class="daily-note-panel">
          <div class="daily-note-header">
            <h3>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
              Ghi chú nhanh ngày ${U.formatShortDateVN(dateKey)}
            </h3>
            <button class="text-link" data-action="quick-add-note" data-date="${dateKey}">+ Ghi chú dài</button>
          </div>
          <textarea
            id="dailyNoteInput"
            class="daily-note-textarea"
            data-date="${dateKey}"
            placeholder="Ghi nhanh mục tiêu trong ngày, lưu ý bàn giao ca hoặc tổng kết cuối ngày..."
          >${U.escapeHTML(dailyNoteText)}</textarea>
          <div class="daily-note-footer">
            <span id="dailyNoteSaveStatus">Tự động lưu khi nhập</span>
            <span id="dailyNoteCharCount">${dailyNoteText.length} ký tự</span>
          </div>
          ${linkedNotesHTML}
        </aside>
      </div>
    `;
  }

  /* ========================================================================
     2. WEEK VIEW (7 Days x 4 Shifts Matrix)
     ======================================================================== */
  function renderWeekView() {
    const weekDates = U.getWeekDates(ST.state.selectedDate);
    const weekSet = new Set(weekDates);
    const weekTasks = ST.getFilteredTasks((t) => weekSet.has(t.date));
    const shifts = ST.state.data.shifts;
    const today = U.todayKey();

    const headerCells = weekDates
      .map((dKey, idx) => {
        const dTasks = weekTasks.filter((t) => t.date === dKey);
        const dDone = dTasks.filter((t) => t.status === 'done').length;
        const isToday = dKey === today;
        return `
          <th class="week-day-th ${isToday ? 'is-today' : ''}" data-action="jump-day" data-date="${dKey}" title="Nhấn để mở chi tiết ngày ${U.formatDateVN(dKey)}">
            <div class="week-day-name">${U.WEEKDAY_MON_FIRST[idx]}</div>
            <div class="week-day-num">${U.formatShortDateVN(dKey)}</div>
            <div class="week-day-stat">${dDone}/${dTasks.length} việc</div>
          </th>
        `;
      })
      .join('');

    const rowsHTML = shifts
      .map((sh) => {
        const cells = weekDates
          .map((dKey) => {
            const list = weekTasks.filter((t) => t.date === dKey && t.shiftId === sh.id);
            const isToday = dKey === today;
            const pills = list
              .map((t) => {
                const priColor =
                  t.priority === 'high'
                    ? 'var(--danger)'
                    : t.priority === 'medium'
                    ? 'var(--warning)'
                    : 'var(--text-muted)';
                return `
                  <div class="week-task-pill ${t.status === 'done' ? 'done' : ''}" data-action="edit-task" data-id="${U.escapeHTML(t.id)}" title="${U.escapeHTML(t.title)} (${U.STATUS_LABELS[t.status]})">
                    <span class="week-task-dot" style="background:${t.status === 'done' ? 'var(--success)' : priColor}"></span>
                    <span class="week-task-text">${U.escapeHTML(t.title)}</span>
                  </div>
                `;
              })
              .join('');

            return `
              <td class="week-cell ${isToday ? 'is-today-col' : ''}">
                <div class="week-cell-tasks">${pills}</div>
                <button class="week-cell-add" data-action="quick-add-task" data-date="${dKey}" data-shift="${U.escapeHTML(sh.id)}">+ Thêm</button>
              </td>
            `;
          })
          .join('');

        return `
          <tr>
            <td class="week-shift-label" style="--shift-color:${U.escapeHTML(sh.color)}">
              <strong>${U.escapeHTML(sh.name)}</strong>
              <span>${U.escapeHTML(sh.start)} – ${U.escapeHTML(sh.end)}</span>
            </td>
            ${cells}
          </tr>
        `;
      })
      .join('');

    return `
      ${renderSummaryStrip(weekTasks, 'Công việc trong tuần')}
      <div class="week-matrix-wrap">
        <table class="week-matrix">
          <thead>
            <tr>
              <th class="week-corner-col">4 Ca / 7 Ngày</th>
              ${headerCells}
            </tr>
          </thead>
          <tbody>
            ${rowsHTML}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ========================================================================
     3. MONTH VIEW (Calendar Grid)
     ======================================================================== */
  function renderMonthView() {
    const sel = U.parseDateKey(ST.state.selectedDate);
    const year = sel.getFullYear();
    const monthIndex = sel.getMonth();
    const ymPrefix = `${year}-${U.pad(monthIndex + 1)}`;
    const monthTasks = ST.getFilteredTasks((t) => t.date.startsWith(ymPrefix));
    const allFiltered = ST.getFilteredTasks();
    const shifts = ST.state.data.shifts;
    const today = U.todayKey();
    const cells = U.getMonthMatrix(year, monthIndex);
    const rowsCount = Math.max(5, Math.ceil(cells.length / 7));

    const shortWeekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const weekdaysHTML = U.WEEKDAY_MON_FIRST.map(
      (wd, idx) =>
        `<div class="month-weekday"><span class="wd-full">${wd}</span><span class="wd-short">${shortWeekdays[idx]}</span></div>`
    ).join('');

    const daysHTML = cells
      .map((cell) => {
        const list = allFiltered.filter((t) => t.date === cell.dateKey);
        const doneCount = list.filter((t) => t.status === 'done').length;
        const isToday = cell.dateKey === today;
        const hasNote =
          Boolean(ST.getDailyNote(cell.dateKey).trim()) ||
          ST.state.data.notes.some((n) => n.date === cell.dateKey);

        const shiftBars = shifts
          .map((sh) => {
            const sList = list.filter((t) => t.shiftId === sh.id);
            const active = sList.length > 0;
            const allDone = active && sList.every((t) => t.status === 'done');
            const bg = active ? sh.color : 'var(--border-subtle)';
            const op = active ? (allDone ? '1' : '0.55') : '0.45';
            return `<span class="month-shift-bar" style="background:${U.escapeHTML(bg)};opacity:${op}" title="${U.escapeHTML(sh.name)}: ${sList.length} việc"></span>`;
          })
          .join('');

        const maxPreview = 2;
        const previewHTML = list
          .slice(0, maxPreview)
          .map((t) => {
            const sh = ST.getShiftById(t.shiftId);
            return `
              <div class="month-task-preview ${t.status === 'done' ? 'done' : ''}" style="--shift-color:${U.escapeHTML(sh.color)}" data-action="edit-task" data-id="${U.escapeHTML(t.id)}" title="${U.escapeHTML(t.title)}">
                ${U.escapeHTML(t.title)}
              </div>
            `;
          })
          .join('');

        const moreHTML =
          list.length > maxPreview ? `<div class="month-more-label">+${list.length - maxPreview} việc khác</div>` : '';

        return `
          <div class="month-day-cell ${cell.inMonth ? '' : 'other-month'} ${isToday ? 'is-today' : ''}" data-action="jump-day" data-date="${cell.dateKey}">
            <div class="month-day-head">
              <span class="month-day-num">${cell.day}</span>
              <span class="month-day-head-right">
                ${list.length > 0 ? `<span class="month-day-count" title="Hoàn thành ${doneCount}/${list.length} việc">${doneCount}/${list.length}</span>` : ''}
                ${hasNote ? '<span class="month-note-indicator" title="Ngày này có ghi chú"></span>' : ''}
              </span>
            </div>
            <div class="month-shift-bars">${shiftBars}</div>
            ${previewHTML}
            ${moreHTML}
          </div>
        `;
      })
      .join('');

    return `
      ${renderSummaryStrip(monthTasks, `Công việc Tháng ${monthIndex + 1}/${year}`)}
      <div class="month-grid-wrap" style="--month-rows:${rowsCount}">
        <div class="month-weekdays">${weekdaysHTML}</div>
        <div class="month-days">${daysHTML}</div>
      </div>
    `;
  }

  /* ========================================================================
     4. YEAR VIEW (Heatmap + 12 Months Grid)
     ======================================================================== */
  function renderYearView() {
    const sel = U.parseDateKey(ST.state.selectedDate);
    const year = sel.getFullYear();
    const yPrefix = `${year}-`;
    const yearTasks = ST.getFilteredTasks((t) => t.date.startsWith(yPrefix));
    const shifts = ST.state.data.shifts;
    const now = new Date();

    const monthsHTML = Array.from({ length: 12 }, (_, mIdx) => {
      const mPrefix = `${year}-${U.pad(mIdx + 1)}`;
      const list = yearTasks.filter((t) => t.date.startsWith(mPrefix));
      const done = list.filter((t) => t.status === 'done').length;
      const pct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
      const hours = list.reduce((a, t) => a + (Number(t.hours) || 0), 0);
      const isCurrentMonth = year === now.getFullYear() && mIdx === now.getMonth();

      const shiftMinis = shifts
        .map((sh, i) => {
          const cnt = list.filter((t) => t.shiftId === sh.id).length;
          return `
            <span class="year-shift-mini" title="${U.escapeHTML(sh.name)}: ${cnt} việc">
              <span class="shift-dot" style="width:7px;height:7px;background:${U.escapeHTML(sh.color)}"></span>
              C${i + 1}: ${cnt}
            </span>
          `;
        })
        .join('');

      return `
        <article class="year-month-card ${isCurrentMonth ? 'is-current-month' : ''}" data-action="jump-month" data-year="${year}" data-month="${mIdx}">
          <div class="year-month-head">
            <span class="year-month-name">Tháng ${mIdx + 1}</span>
            <span class="year-month-pct">${pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="year-month-stats">
            <span><strong>${done}/${list.length}</strong> hoàn thành</span>
            <span>${U.formatHours(hours)}</span>
          </div>
          <div class="year-shift-minis">${shiftMinis}</div>
        </article>
      `;
    }).join('');

    return `
      ${renderSummaryStrip(yearTasks, `Công việc cả năm ${year}`)}
      <section class="heatmap-card">
        <div class="card-title-row">
          <div>
            <h2>Bản đồ năng suất năm ${year}</h2>
            <div class="chart-subtitle">Nhấn vào bất kỳ ô ngày nào để mở nhanh sổ công việc của ngày đó.</div>
          </div>
          <div class="heatmap-legend">
            <span>Ít</span>
            <span class="heatmap-swatch" style="background:var(--bg-surface-hover)"></span>
            <span class="heatmap-swatch" style="background:rgba(44, 95, 75, 0.28)"></span>
            <span class="heatmap-swatch" style="background:rgba(44, 95, 75, 0.52)"></span>
            <span class="heatmap-swatch" style="background:rgba(44, 95, 75, 0.78)"></span>
            <span class="heatmap-swatch" style="background:var(--accent)"></span>
            <span>Nhiều</span>
          </div>
        </div>
        ${CH.renderYearHeatmap(year, yearTasks)}
      </section>
      <div class="year-months-grid">${monthsHTML}</div>
    `;
  }

  /* ========================================================================
     5. LIST VIEW (All Filtered Tasks Table)
     ======================================================================== */
  function renderListView() {
    const tasks = ST.getFilteredTasks().slice().reverse();

    if (tasks.length === 0) {
      return `
        ${renderSummaryStrip(tasks, 'Kết quả lọc')}
        <div class="empty-state">
          <h3>Không tìm thấy công việc nào</h3>
          <p>Thử điều chỉnh bộ lọc phía trên hoặc nhấn "Thêm việc" để tạo mới.</p>
        </div>
      `;
    }

    const rows = tasks
      .map((t) => {
        const sh = ST.getShiftById(t.shiftId);
        const isDone = t.status === 'done';
        return `
          <tr>
            <td style="width:36px;">
              <button class="task-check ${isDone ? 'checked' : ''}" data-action="toggle-task" data-id="${U.escapeHTML(t.id)}" aria-label="Hoàn thành">
                ${isDone ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>' : ''}
              </button>
            </td>
            <td style="white-space:nowrap;font-variant-numeric:tabular-nums;">
              <button class="text-link" data-action="jump-day" data-date="${t.date}" style="font-size:13px;">${U.formatDateVN(t.date)}</button>
            </td>
            <td style="white-space:nowrap;">
              <span class="pill" style="background:${U.escapeHTML(sh.color)}1a;color:${U.escapeHTML(sh.color)};">
                <span class="shift-dot" style="width:7px;height:7px;background:${U.escapeHTML(sh.color)}"></span>
                ${U.escapeHTML(sh.name)}
              </span>
            </td>
            <td>
              <div class="task-title" style="${isDone ? 'text-decoration:line-through;color:var(--text-muted);' : ''}" data-action="edit-task" data-id="${U.escapeHTML(t.id)}">${U.escapeHTML(t.title)}</div>
              ${t.description ? `<div class="task-desc">${U.escapeHTML(t.description)}</div>` : ''}
            </td>
            <td><span class="pill pill-cat">${U.escapeHTML(t.category || 'Khác')}</span></td>
            <td><span class="pill pill-priority-${U.escapeHTML(t.priority)}">${U.PRIORITY_LABELS[t.priority]}</span></td>
            <td><span class="pill pill-status-${U.escapeHTML(t.status)}">${U.STATUS_LABELS[t.status]}</span></td>
            <td style="font-variant-numeric:tabular-nums;">${U.formatHours(t.hours)}</td>
            <td style="white-space:nowrap;">
              <button class="mini-icon-btn" style="display:inline-grid;" data-action="edit-task" data-id="${U.escapeHTML(t.id)}" title="Sửa">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              </button>
              <button class="mini-icon-btn danger" style="display:inline-grid;" data-action="delete-task" data-id="${U.escapeHTML(t.id)}" title="Xóa">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    return `
      ${renderSummaryStrip(tasks, 'Tổng công việc hiển thị')}
      <div class="list-table-wrap">
        <table class="task-table">
          <thead>
            <tr>
              <th></th>
              <th>Ngày</th>
              <th>Ca làm việc</th>
              <th>Công việc</th>
              <th>Danh mục</th>
              <th>Ưu tiên</th>
              <th>Trạng thái</th>
              <th>Giờ</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  /* ========================================================================
     6. DASHBOARD VIEW
     ======================================================================== */
  function renderDashboardView() {
    const scope = ST.state.dashboardScope;
    const m = ST.getDashboardMetrics(scope);
    const scopeButtons = [
      { id: 'today', label: 'Hôm nay' },
      { id: 'week', label: 'Tuần này' },
      { id: 'month', label: 'Tháng này' },
      { id: 'year', label: 'Năm nay' },
      { id: 'all', label: 'Toàn bộ' },
    ];

    const categoryHTML =
      m.categoryStats.length > 0
        ? `
          <div class="cat-bar-list">
            ${m.categoryStats
              .map((c) => {
                const pct = c.total > 0 ? Math.round((c.done / c.total) * 100) : 0;
                return `
                  <div class="cat-bar-row">
                    <div class="cat-bar-top">
                      <span>${U.escapeHTML(c.name)}</span>
                      <span style="font-variant-numeric:tabular-nums;">${c.done}/${c.total} xong (${pct}%)</span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${pct}%"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : '<div class="shift-empty">Chưa có dữ liệu danh mục.</div>';

    const urgentHTML =
      m.urgentPending.length > 0
        ? `
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
            ${m.urgentPending
              .map((t) => {
                const sh = ST.getShiftById(t.shiftId);
                return `
                  <div class="task-card" style="padding:9px 11px;">
                    <div class="task-body">
                      <div class="task-title" data-action="edit-task" data-id="${U.escapeHTML(t.id)}">${U.escapeHTML(t.title)}</div>
                      <div class="task-badges">
                        <span class="pill pill-cat">${U.formatDateVN(t.date)}</span>
                        <span class="pill" style="background:${U.escapeHTML(sh.color)}1a;color:${U.escapeHTML(sh.color)};">${U.escapeHTML(sh.name)}</span>
                        <span class="pill pill-status-${U.escapeHTML(t.status)}">${U.STATUS_LABELS[t.status]}</span>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : '<div class="shift-empty">Tuyệt vời! Không còn việc ưu tiên cao nào đang tồn đọng.</div>';

    return `
      <div class="dashboard-toolbar">
        <div>
          <div style="font-size:13px;color:var(--text-secondary);">Phân tích hiệu suất làm việc theo 4 ca, trạng thái và tiến độ thực hiện</div>
        </div>
        <div class="segmented-control">
          ${scopeButtons
            .map(
              (b) =>
                `<button class="seg-btn ${scope === b.id ? 'active' : ''}" data-action="set-dashboard-scope" data-scope="${b.id}">${b.label}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Tổng số công việc</div>
          <div class="kpi-value">${m.total}</div>
          <div class="kpi-sub">${m.done} xong • ${m.inProgress} đang làm • ${m.todo} chưa làm</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tỷ lệ hoàn thành</div>
          <div class="kpi-value" style="color:var(--accent)">${m.completionRate}%</div>
          <div class="kpi-sub">${m.paused} việc đang tạm hoãn</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Thời lượng thực hiện</div>
          <div class="kpi-value">${U.formatHours(m.doneHours)}</div>
          <div class="kpi-sub">Trên tổng ${U.formatHours(m.totalHours)} đã lên lịch</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Chuỗi ngày hoàn thành</div>
          <div class="kpi-value">${m.streak} ngày</div>
          <div class="kpi-sub">${m.bestShift ? `Ca tốt nhất: ${U.escapeHTML(m.bestShift.shift.name)}` : 'Chưa có dữ liệu ca'}</div>
        </div>
      </div>

      <div class="charts-grid">
        <section class="chart-card">
          <div class="card-title-row">
            <div>
              <h3>Tiến độ hoàn thành theo thời gian</h3>
              <div class="chart-subtitle">Cột đậm: đã hoàn thành • Cột mờ: tổng công việc lên lịch</div>
            </div>
          </div>
          <div class="chart-container">${CH.renderProgressBarChart(m.series)}</div>
        </section>

        <section class="chart-card">
          <div class="card-title-row">
            <div>
              <h3>Phân bố trạng thái</h3>
              <div class="chart-subtitle">Tỷ lệ từng trạng thái công việc</div>
            </div>
          </div>
          ${CH.renderStatusDonut(m)}
        </section>
      </div>

      <div class="charts-grid equal">
        <section class="chart-card">
          <div class="card-title-row">
            <div>
              <h3>Hiệu suất theo 4 Ca Làm Việc</h3>
              <div class="chart-subtitle">So sánh tỷ lệ hoàn thành & thời lượng giữa các ca</div>
            </div>
          </div>
          ${CH.renderShiftPerformanceBars(m.shiftStats)}
        </section>

        <section class="chart-card">
          <div class="card-title-row">
            <div>
              <h3>Phân bổ theo Danh mục</h3>
              <div class="chart-subtitle">Tiến độ theo từng nhóm công việc</div>
            </div>
          </div>
          ${categoryHTML}
        </section>
      </div>

      <div class="charts-grid equal">
        <section class="chart-card">
          <div class="card-title-row">
            <h3>Nhận xét nhanh</h3>
          </div>
          <div class="insights-list">
            ${m.insights
              .map(
                (text) =>
                  `<div class="insight-item"><span style="color:var(--accent);font-weight:700;">✦</span><span>${U.escapeHTML(text)}</span></div>`
              )
              .join('')}
          </div>
        </section>

        <section class="chart-card">
          <div class="card-title-row">
            <h3>Việc ưu tiên cao chưa hoàn thành</h3>
          </div>
          ${urgentHTML}
        </section>
      </div>
    `;
  }

  /* ========================================================================
     7. NOTES VIEW
     ======================================================================== */
  function renderNoteBody(note) {
    const lines = String(note.content || '').split('\n');
    return lines
      .map((line, idx) => {
        const unchecked = /^\s*-\s*\[\s*\]\s*(.*)$/.exec(line);
        if (unchecked) {
          return `
            <label class="note-checklist-line" data-action="toggle-note-check" data-note-id="${U.escapeHTML(note.id)}" data-line="${idx}">
              <input type="checkbox" />
              <span>${U.escapeHTML(unchecked[1])}</span>
            </label>
          `;
        }
        const checked = /^\s*-\s*\[[xX]\]\s*(.*)$/.exec(line);
        if (checked) {
          return `
            <label class="note-checklist-line checked" data-action="toggle-note-check" data-note-id="${U.escapeHTML(note.id)}" data-line="${idx}">
              <input type="checkbox" checked />
              <span>${U.escapeHTML(checked[1])}</span>
            </label>
          `;
        }
        return `<div>${line ? U.escapeHTML(line) : '&nbsp;'}</div>`;
      })
      .join('');
  }

  function renderNotesView() {
    const nf = ST.state.noteFilters;
    const notes = ST.getFilteredNotes();

    const cardsHTML =
      notes.length > 0
        ? `
          <div class="notes-grid">
            ${notes
              .map((n) => {
                const sh = n.shiftId ? ST.getShiftById(n.shiftId) : null;
                const tagsHTML = (n.tags || [])
                  .map((tg) => `<span class="pill pill-cat">#${U.escapeHTML(tg)}</span>`)
                  .join('');
                return `
                  <article class="note-card note-color-${U.escapeHTML(n.color || 'paper')}">
                    <div class="note-card-head">
                      <h3 class="note-card-title" data-action="edit-note" data-id="${U.escapeHTML(n.id)}">${U.escapeHTML(n.title)}</h3>
                      <div style="display:flex;gap:2px;">
                        <button class="mini-icon-btn pin-btn ${n.pinned ? 'pinned' : ''}" data-action="pin-note" data-id="${U.escapeHTML(n.id)}" title="${n.pinned ? 'Bỏ ghim' : 'Ghim lên đầu'}">
                          <svg viewBox="0 0 24 24" fill="${n.pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>
                        </button>
                        <button class="mini-icon-btn" data-action="edit-note" data-id="${U.escapeHTML(n.id)}" title="Sửa ghi chú">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                        </button>
                        <button class="mini-icon-btn danger" data-action="delete-note" data-id="${U.escapeHTML(n.id)}" title="Xóa ghi chú">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>
                    </div>
                    <div class="note-card-body">${renderNoteBody(n)}</div>
                    <div class="note-card-footer">
                      <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                        ${n.date ? `<button class="pill pill-cat" style="cursor:pointer;" data-action="jump-day" data-date="${n.date}">${U.formatDateVN(n.date)}</button>` : ''}
                        ${sh ? `<span class="pill" style="background:${U.escapeHTML(sh.color)}1a;color:${U.escapeHTML(sh.color)};">${U.escapeHTML(sh.name)}</span>` : ''}
                        ${tagsHTML}
                      </div>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
        : `
          <div class="empty-state">
            <h3>Chưa có ghi chú nào phù hợp</h3>
            <p>Nhấn nút <strong>Ghi chú mới</strong> ở góc trên để lưu biên bản họp, checklist hoặc ý tưởng công việc.</p>
          </div>
        `;

    return `
      <div class="notes-toolbar">
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input type="text" id="noteSearchInput" placeholder="Tìm trong ghi chú..." value="${U.escapeHTML(nf.search)}" />
        </div>
        <div class="filter-selects">
          <select id="noteColorFilter" aria-label="Lọc theo màu ghi chú">
            <option value="all" ${nf.color === 'all' ? 'selected' : ''}>Tất cả màu giấy</option>
            <option value="paper" ${nf.color === 'paper' ? 'selected' : ''}>Trắng giấy</option>
            <option value="amber" ${nf.color === 'amber' ? 'selected' : ''}>Vàng ấm</option>
            <option value="sage" ${nf.color === 'sage' ? 'selected' : ''}>Xanh lá dịu</option>
            <option value="sky" ${nf.color === 'sky' ? 'selected' : ''}>Xanh lam nhạt</option>
            <option value="rose" ${nf.color === 'rose' ? 'selected' : ''}>Hồng phấn</option>
          </select>
          <button class="btn btn-sm ${nf.pinnedOnly ? 'btn-primary' : 'btn-ghost'}" id="notePinnedToggle">
            ${nf.pinnedOnly ? 'Đang lọc: Đã ghim' : 'Chỉ xem đã ghim'}
          </button>
        </div>
        <div class="filter-meta">${notes.length} ghi chú</div>
      </div>
      ${cardsHTML}
    `;
  }

  /* ========================================================================
     8. TEMPLATES MANAGER VIEW (Kho Việc Mẫu)
     ======================================================================== */
  function renderTemplatesView() {
    const q = ST.state.templateSearch || '';
    const templates = ST.getFilteredTemplates(q);
    const repeatLabels = {
      none: '',
      daily: 'Gợi ý: Hàng ngày',
      weekly: 'Gợi ý: Hàng tuần',
      monthly: 'Gợi ý: Hàng tháng',
    };

    const gridHTML =
      templates.length > 0
        ? `
          <div class="templates-grid">
            ${templates
              .map((tpl) => {
                const sh = ST.getShiftById(tpl.shiftId);
                const repLabel = repeatLabels[tpl.defaultRepeat] || '';
                const tagsHTML = (tpl.tags || [])
                  .slice(0, 3)
                  .map((tg) => `<span class="pill pill-cat">#${U.escapeHTML(tg)}</span>`)
                  .join('');

                return `
                  <article class="template-card">
                    <div class="template-card-head">
                      <h3 class="template-card-title" data-action="edit-template" data-id="${U.escapeHTML(tpl.id)}">${U.escapeHTML(tpl.title)}</h3>
                      <div style="display:flex;gap:2px;flex-shrink:0;">
                        <button class="mini-icon-btn" data-action="edit-template" data-id="${U.escapeHTML(tpl.id)}" title="Sửa mẫu">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                        </button>
                        <button class="mini-icon-btn danger" data-action="delete-template" data-id="${U.escapeHTML(tpl.id)}" title="Xóa mẫu">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>
                    </div>
                    ${tpl.description ? `<div class="template-card-desc">${U.escapeHTML(tpl.description)}</div>` : ''}
                    <div class="task-badges">
                      <span class="pill" style="background:${U.escapeHTML(sh.color)}1a;color:${U.escapeHTML(sh.color)};">
                        <span class="shift-dot" style="width:7px;height:7px;background:${U.escapeHTML(sh.color)}"></span>
                        ${U.escapeHTML(sh.name)}
                      </span>
                      <span class="pill pill-priority-${U.escapeHTML(tpl.priority)}">${U.PRIORITY_LABELS[tpl.priority] || 'Trung bình'}</span>
                      <span class="pill pill-cat">${U.escapeHTML(tpl.category || 'Khác')}</span>
                      ${repLabel ? `<span class="pill pill-repeat">↻ ${repLabel}</span>` : ''}
                      ${tagsHTML}
                      <span class="pill-hours">${U.formatHours(tpl.hours)}</span>
                    </div>
                    <div class="template-card-footer">
                      <span style="font-size:11.5px;color:var(--text-muted);">Hiển thị sẵn khi Thêm việc</span>
                      <button class="btn btn-secondary btn-sm" data-action="use-template" data-id="${U.escapeHTML(tpl.id)}">+ Dùng ngay</button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        `
        : `
          <div class="empty-state">
            <h3>Chưa có việc mẫu nào phù hợp</h3>
            <p>Nhấn <strong>Thêm việc mẫu</strong> để tạo danh sách các công việc thường làm giúp chọn nhanh khi lập lịch.</p>
          </div>
        `;

    return `
      <div class="notes-toolbar">
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input type="text" id="templateSearchInput" placeholder="Tìm trong Kho Việc Mẫu..." value="${U.escapeHTML(q)}" />
        </div>
        <div class="filter-meta">${templates.length} việc mẫu • Chọn nhanh trong hộp thoại Thêm việc</div>
      </div>
      ${gridHTML}
    `;
  }

  WB.Views = {
    renderDayView,
    renderWeekView,
    renderMonthView,
    renderYearView,
    renderListView,
    renderDashboardView,
    renderNotesView,
    renderTemplatesView,
  };
})(window.WorkBook = window.WorkBook || {});
