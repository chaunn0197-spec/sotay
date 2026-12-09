(function (WB) {
  'use strict';

  const U = WB.Utils;
  const S = WB.Storage;
  const ST = WB.State;
  const V = WB.Views;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  let dailyNoteTimer = null;

  // ---- Toast ----
  function showToast(message) {
    const container = $('#toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  // ---- Theme ----
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    ST.state.data.theme = theme;
    ST.persist();
  }

  // ---- Live Shift Clock ----
  function updateLiveShiftCard() {
    const now = new Date();
    const hhmm = `${U.pad(now.getHours())}:${U.pad(now.getMinutes())}`;
    const active = U.getActiveShift(ST.state.data.shifts, now);
    const card = $('#liveShiftCard');
    $('#liveClock').textContent = hhmm;

    if (active) {
      $('#liveShiftName').textContent = active.name;
      $('#liveShiftRange').textContent = `${active.start} – ${active.end} (${U.calcShiftDuration(active.start, active.end)})`;
      card.style.borderLeftColor = active.color;
    } else {
      $('#liveShiftName').textContent = 'Ngoài khung giờ 4 ca';
      $('#liveShiftRange').textContent = 'Thời gian nghỉ ngơi';
      card.style.borderLeftColor = 'var(--text-muted)';
    }
  }

  // ---- Sidebar & Shift Dropdowns Sync ----
  function renderSidebarShifts() {
    const shifts = ST.state.data.shifts;
    $('#sidebarShiftsList').innerHTML = shifts
      .map(
        (sh) => `
          <div class="sidebar-shift-row">
            <div class="sidebar-shift-left">
              <span class="shift-dot" style="background:${U.escapeHTML(sh.color)}"></span>
              <span class="sidebar-shift-name">${U.escapeHTML(sh.name)}</span>
            </div>
            <span class="sidebar-shift-time">${sh.start}–${sh.end}</span>
          </div>
        `
      )
      .join('');

    // Populate Filter Shift select
    const filterShift = $('#filterShift');
    const prevFilter = ST.state.filters.shiftId;
    filterShift.innerHTML =
      '<option value="all">Tất cả 4 ca</option>' +
      shifts
        .map((sh) => `<option value="${U.escapeHTML(sh.id)}">${U.escapeHTML(sh.name)} (${sh.start}–${sh.end})</option>`)
        .join('');
    filterShift.value = prevFilter;

    // Populate Task Modal shift select
    $('#taskShift').innerHTML = shifts
      .map((sh) => `<option value="${U.escapeHTML(sh.id)}">${U.escapeHTML(sh.name)} (${sh.start}–${sh.end})</option>`)
      .join('');

    // Populate Note Modal shift select
    $('#noteShift').innerHTML =
      '<option value="">Cả ngày / Chung</option>' +
      shifts
        .map((sh) => `<option value="${U.escapeHTML(sh.id)}">${U.escapeHTML(sh.name)} (${sh.start}–${sh.end})</option>`)
        .join('');

    // Populate Template Modal shift select
    $('#templateShift').innerHTML = shifts
      .map((sh) => `<option value="${U.escapeHTML(sh.id)}">${U.escapeHTML(sh.name)} (${sh.start}–${sh.end})</option>`)
      .join('');
  }

  function updateNavBadges() {
    const today = U.todayKey();
    const todayTasks = ST.state.data.tasks.filter((t) => t.date === today);
    const todayPending = todayTasks.filter((t) => t.status !== 'done').length;
    $('#navTodayCount').textContent = todayPending > 0 ? `${todayPending}/${todayTasks.length}` : todayTasks.length;
    $('#navNotesCount').textContent = ST.state.data.notes.length;
    $('#navTemplatesCount').textContent = (ST.state.data.taskTemplates || []).length;
  }

  // ---- Period Header ----
  function updateHeader() {
    const { tab, view, selectedDate } = ST.state;
    const isPlanner = tab === 'planner';

    $('#periodControls').classList.toggle('hidden', !isPlanner || view === 'list');
    $('#sectionHeading').classList.toggle('hidden', isPlanner && view !== 'list');
    $('#viewSwitcher').classList.toggle('hidden', !isPlanner);
    $('#filterBar').classList.toggle('hidden', !isPlanner);
    $('#newTaskBtn').classList.toggle('hidden', tab === 'notes' || tab === 'templates');
    $('#newNoteBtn').classList.toggle('hidden', tab !== 'notes');
    $('#newTemplateBtn').classList.toggle('hidden', tab !== 'templates');

    if (tab === 'dashboard') {
      $('#sectionTitle').textContent = 'Dashboard Thống kê';
    } else if (tab === 'notes') {
      $('#sectionTitle').textContent = 'Sổ Ghi Chú';
    } else if (tab === 'templates') {
      $('#sectionTitle').textContent = 'Kho Việc Mẫu (Chọn nhanh)';
    } else if (view === 'list') {
      $('#sectionTitle').textContent = 'Danh sách toàn bộ công việc';
    } else {
      const sel = U.parseDateKey(selectedDate);
      if (view === 'day') {
        const prefix = selectedDate === U.todayKey() ? 'Hôm nay • ' : '';
        $('#periodTitle').textContent = prefix + U.formatDayFullVN(selectedDate);
      } else if (view === 'week') {
        const wDates = U.getWeekDates(selectedDate);
        const wNum = U.getISOWeekNumber(selectedDate);
        $('#periodTitle').textContent = `Tuần ${wNum} (${U.formatShortDateVN(wDates[0])} – ${U.formatDateVN(wDates[6])})`;
      } else if (view === 'month') {
        $('#periodTitle').textContent = `Tháng ${sel.getMonth() + 1} / ${sel.getFullYear()}`;
      } else if (view === 'year') {
        $('#periodTitle').textContent = `Năm ${sel.getFullYear()}`;
      }
      $('#jumpDateInput').value = selectedDate;
    }

    // Active nav states
    $$('.nav-item').forEach((btn) => {
      const bTab = btn.dataset.tab;
      const bView = btn.dataset.view;
      const active = bTab === tab && (tab !== 'planner' || bView === view);
      btn.classList.toggle('active', active);
    });

    $$('#viewSwitcher .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });

    // Clear filter button visibility & filter meta
    const hasFilters = ST.hasActiveFilters();
    $('#clearFiltersBtn').classList.toggle('hidden', !hasFilters);
    if (isPlanner) {
      const matched = ST.getFilteredTasks().length;
      const total = ST.state.data.tasks.length;
      $('#filterMeta').textContent = hasFilters ? `Đang lọc: ${matched}/${total} việc` : `Tổng: ${total} việc`;
    }
  }

  // ---- Main Render ----
  function render() {
    renderSidebarShifts();
    updateLiveShiftCard();
    updateNavBadges();
    updateHeader();

    const container = $('#workspaceContent');
    const { tab, view } = ST.state;

    if (tab === 'dashboard') {
      container.innerHTML = V.renderDashboardView();
    } else if (tab === 'notes') {
      container.innerHTML = V.renderNotesView();
      bindNoteToolbarEvents();
    } else if (tab === 'templates') {
      container.innerHTML = V.renderTemplatesView();
      bindTemplateToolbarEvents();
    } else {
      if (view === 'day') container.innerHTML = V.renderDayView();
      else if (view === 'week') container.innerHTML = V.renderWeekView();
      else if (view === 'month') container.innerHTML = V.renderMonthView();
      else if (view === 'year') container.innerHTML = V.renderYearView();
      else container.innerHTML = V.renderListView();
    }
  }

  // ---- Modals Helpers ----
  function openModal(id) {
    $(`#${id}`).classList.remove('hidden');
  }

  function closeModal(id) {
    $(`#${id}`).classList.add('hidden');
  }

  function closeAllModals() {
    $$('.modal-overlay').forEach((m) => m.classList.add('hidden'));
  }

  // ---- Quick-Pick Templates & Recurrence Helpers inside Task Modal ----
  function renderQuickTemplateChips(query) {
    const chipsEl = $('#quickTemplateChips');
    if (!chipsEl) return;
    const list = ST.getFilteredTemplates(query || '');
    if (list.length === 0) {
      chipsEl.innerHTML = '<span class="quick-template-empty">Không có việc mẫu phù hợp. Bấm "Quản lý mẫu" để tạo mới.</span>';
      return;
    }
    chipsEl.innerHTML = list
      .map((tpl) => {
        const sh = ST.getShiftById(tpl.shiftId);
        return `
          <button type="button" class="quick-template-chip" data-pick-template="${U.escapeHTML(tpl.id)}" title="${U.escapeHTML(tpl.title)} (${U.escapeHTML(sh.name)})">
            <span class="shift-dot" style="width:7px;height:7px;background:${U.escapeHTML(sh.color)}"></span>
            <span class="tpl-chip-text">${U.escapeHTML(tpl.title)}</span>
          </button>
        `;
      })
      .join('');
  }

  function applyTemplateToTaskForm(tpl) {
    if (!tpl) return;
    $('#taskTitle').value = tpl.title || '';
    if (tpl.shiftId) $('#taskShift').value = tpl.shiftId;
    $('#taskPriority').value = tpl.priority || 'medium';
    $('#taskHours').value = tpl.hours || 1;
    $('#taskCategory').value = tpl.category || 'Công việc chính';
    $('#taskTags').value = (tpl.tags || []).join(', ');
    $('#taskDescription').value = tpl.description || '';
    if (tpl.defaultRepeat && tpl.defaultRepeat !== 'none') {
      $('#taskRepeat').value = tpl.defaultRepeat;
      setDefaultRepeatCount(tpl.defaultRepeat);
    } else {
      $('#taskRepeat').value = 'none';
    }
    updateRepeatUI();
    showToast(`Đã điền nhanh từ mẫu: "${tpl.title}"`);
  }

  function setDefaultRepeatCount(type) {
    const startDate = $('#taskDate').value || ST.state.selectedDate;
    if (type === 'daily') {
      $('#repeatCount').value = 7;
      $('#repeatUntil').value = U.addDays(startDate, 13);
    } else if (type === 'weekly') {
      $('#repeatCount').value = 4;
      $('#repeatUntil').value = U.addDays(startDate, 28);
    } else if (type === 'monthly') {
      $('#repeatCount').value = 6;
      $('#repeatUntil').value = U.addMonths(startDate, 5);
    } else if (type === 'custom') {
      $('#repeatCount').value = 6;
      $('#repeatUntil').value = U.addDays(startDate, 30);
    }
  }

  function getRepeatConfigFromForm() {
    const type = $('#taskRepeat').value;
    const weekdays = $$('#repeatWeekdays input[type="checkbox"]:checked').map((cb) => Number(cb.value));
    return {
      type,
      interval: Math.max(1, parseInt($('#repeatInterval').value, 10) || 1),
      customUnit: $('#repeatCustomUnit').value,
      weekdays,
      endType: $('#repeatEndType').value,
      count: Math.max(2, Math.min(60, parseInt($('#repeatCount').value, 10) || 5)),
      until: $('#repeatUntil').value,
    };
  }

  function updateRepeatUI() {
    const type = $('#taskRepeat').value;
    const isRepeat = type !== 'none';
    const isCustom = type === 'custom';
    const customUnit = $('#repeatCustomUnit').value;
    const endType = $('#repeatEndType').value;

    $('#repeatOptionsBox').classList.toggle('hidden', !isRepeat);
    $('#repeatCustomSection').classList.toggle('hidden', !isCustom);
    $('#repeatWeekdaysGroup').classList.toggle('hidden', !isCustom || customUnit !== 'week');
    $('#repeatCountGroup').classList.toggle('hidden', endType !== 'count');
    $('#repeatUntilGroup').classList.toggle('hidden', endType !== 'until');

    const submitBtn = $('#saveTaskSubmitBtn');
    const editingId = $('#taskId').value.trim();

    if (!isRepeat) {
      $('#repeatPreviewText').textContent = '';
      submitBtn.textContent = editingId ? 'Lưu thay đổi' : 'Lưu công việc';
      return;
    }

    // Ensure at least 1 weekday checked when custom weekly
    if (isCustom && customUnit === 'week') {
      const checked = $$('#repeatWeekdays input[type="checkbox"]:checked');
      if (checked.length === 0) {
        const wd = U.parseDateKey($('#taskDate').value || ST.state.selectedDate).getDay();
        const box = $(`#repeatWeekdays input[value="${wd}"]`);
        if (box) box.checked = true;
      }
    }

    const startDate = $('#taskDate').value || ST.state.selectedDate;
    const cfg = getRepeatConfigFromForm();
    const dates = U.generateRecurringDates(startDate, cfg);
    const label = U.formatRecurrenceLabel(cfg);
    const sample = dates.slice(0, 4).map((d) => U.formatShortDateVN(d)).join(', ');
    const tail = dates.length > 4 ? ` ... đến ${U.formatDateVN(dates[dates.length - 1])}` : '';

    $('#repeatPreviewText').innerHTML =
      `<strong>↻ ${U.escapeHTML(label)}</strong> — Sẽ tạo <strong>${dates.length} công việc</strong>: ${U.escapeHTML(sample)}${U.escapeHTML(tail)}`;

    submitBtn.textContent = editingId
      ? `Cập nhật & tạo thêm ${Math.max(0, dates.length - 1)} lần lặp`
      : `Lưu ${dates.length} công việc lặp`;
  }

  // ---- Task Modal ----
  function openTaskModal(opts) {
    const options = opts || {};
    const task = options.taskId ? ST.state.data.tasks.find((t) => t.id === options.taskId) : null;
    const tpl = options.templateId
      ? (ST.state.data.taskTemplates || []).find((t) => t.id === options.templateId)
      : null;

    $('#quickTemplateSearch').value = '';
    renderQuickTemplateChips('');
    $('#saveAsTemplateCheck').checked = false;
    $('#taskRepeat').value = 'none';
    $('#repeatInterval').value = 1;
    $('#repeatCustomUnit').value = 'week';
    $('#repeatEndType').value = 'count';
    $$('#repeatWeekdays input[type="checkbox"]').forEach((cb) => {
      cb.checked = false;
    });

    if (task) {
      $('#taskModalTitle').textContent = 'Chỉnh sửa công việc';
      $('#taskId').value = task.id;
      $('#taskRecurrenceGroupId').value = task.recurrenceGroupId || '';
      $('#taskTitle').value = task.title || '';
      $('#taskDate').value = task.date || ST.state.selectedDate;
      $('#taskShift').value = task.shiftId || ST.state.data.shifts[0].id;
      $('#taskStatus').value = task.status || 'todo';
      $('#taskPriority').value = task.priority || 'medium';
      $('#taskHours').value = task.hours || 1;
      $('#taskCategory').value = task.category || 'Công việc chính';
      $('#taskTags').value = (task.tags || []).join(', ');
      $('#taskDescription').value = task.description || '';
      $('#quickTemplateBox').classList.add('hidden');
      $('#deleteTaskInModalBtn').classList.remove('hidden');
      $('#deleteSeriesInModalBtn').classList.toggle('hidden', !task.recurrenceGroupId);
    } else {
      $('#taskModalTitle').textContent = 'Thêm công việc mới';
      $('#taskId').value = '';
      $('#taskRecurrenceGroupId').value = '';
      $('#taskTitle').value = '';
      $('#taskDate').value = options.date || ST.state.selectedDate;
      const defaultShift = options.shiftId || (U.getActiveShift(ST.state.data.shifts) || ST.state.data.shifts[0]).id;
      $('#taskShift').value = defaultShift;
      $('#taskStatus').value = 'todo';
      $('#taskPriority').value = 'medium';
      $('#taskHours').value = 1;
      $('#taskCategory').value = 'Công việc chính';
      $('#taskTags').value = '';
      $('#taskDescription').value = '';
      $('#quickTemplateBox').classList.remove('hidden');
      $('#deleteTaskInModalBtn').classList.add('hidden');
      $('#deleteSeriesInModalBtn').classList.add('hidden');
      if (tpl) applyTemplateToTaskForm(tpl);
    }

    const wd = U.parseDateKey($('#taskDate').value).getDay();
    const wdBox = $(`#repeatWeekdays input[value="${wd}"]`);
    if (wdBox) wdBox.checked = true;
    $('#repeatUntil').value = U.addDays($('#taskDate').value, 30);

    updateRepeatUI();
    openModal('taskModal');
    setTimeout(() => $('#taskTitle').focus(), 40);
  }

  // ---- Template Modal ----
  function openTemplateModal(opts) {
    const options = opts || {};
    const tpl = options.templateId
      ? (ST.state.data.taskTemplates || []).find((t) => t.id === options.templateId)
      : null;

    if (tpl) {
      $('#templateModalTitle').textContent = 'Chỉnh sửa việc mẫu';
      $('#templateId').value = tpl.id;
      $('#templateTitle').value = tpl.title || '';
      $('#templateShift').value = tpl.shiftId || ST.state.data.shifts[0].id;
      $('#templatePriority').value = tpl.priority || 'medium';
      $('#templateHours').value = tpl.hours || 1;
      $('#templateCategory').value = tpl.category || 'Công việc chính';
      $('#templateDefaultRepeat').value = tpl.defaultRepeat || 'none';
      $('#templateTags').value = (tpl.tags || []).join(', ');
      $('#templateDescription').value = tpl.description || '';
      $('#deleteTemplateInModalBtn').classList.remove('hidden');
    } else {
      $('#templateModalTitle').textContent = 'Thêm việc mẫu chọn nhanh';
      $('#templateId').value = '';
      $('#templateTitle').value = '';
      $('#templateShift').value = ST.state.data.shifts[0].id;
      $('#templatePriority').value = 'medium';
      $('#templateHours').value = 1;
      $('#templateCategory').value = 'Công việc chính';
      $('#templateDefaultRepeat').value = 'none';
      $('#templateTags').value = '';
      $('#templateDescription').value = '';
      $('#deleteTemplateInModalBtn').classList.add('hidden');
    }

    openModal('templateModal');
    setTimeout(() => $('#templateTitle').focus(), 40);
  }

  function bindTemplateToolbarEvents() {
    const searchEl = $('#templateSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        ST.state.templateSearch = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const nextInput = $('#templateSearchInput');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }
  }

  // ---- Note Modal ----
  function openNoteModal(opts) {
    const options = opts || {};
    const note = options.noteId ? ST.state.data.notes.find((n) => n.id === options.noteId) : null;

    if (note) {
      $('#noteModalTitle').textContent = 'Chỉnh sửa ghi chú';
      $('#noteId').value = note.id;
      $('#noteTitle').value = note.title || '';
      $('#noteDate').value = note.date || '';
      $('#noteShift').value = note.shiftId || '';
      $('#noteColor').value = note.color || 'paper';
      $('#noteContent').value = note.content || '';
      $('#noteTags').value = (note.tags || []).join(', ');
      $('#notePinned').checked = Boolean(note.pinned);
      $('#deleteNoteInModalBtn').classList.remove('hidden');
    } else {
      $('#noteModalTitle').textContent = 'Ghi chú mới';
      $('#noteId').value = '';
      $('#noteTitle').value = '';
      $('#noteDate').value = options.date !== undefined ? options.date : ST.state.selectedDate;
      $('#noteShift').value = options.shiftId || '';
      $('#noteColor').value = 'amber';
      $('#noteContent').value = '';
      $('#noteTags').value = '';
      $('#notePinned').checked = false;
      $('#deleteNoteInModalBtn').classList.add('hidden');
    }

    openModal('noteModal');
    setTimeout(() => $('#noteTitle').focus(), 40);
  }

  // ---- Shift Settings Modal ----
  function openShiftSettingsModal() {
    const shifts = ST.state.data.shifts;
    const listEl = $('#shiftConfigList');
    listEl.innerHTML = shifts
      .map(
        (sh, i) => `
          <div class="shift-config-row" data-shift-index="${i}">
            <div class="form-group">
              <label>Màu</label>
              <input type="color" class="shift-color-input" data-field="color" value="${U.escapeHTML(sh.color)}" />
            </div>
            <div class="form-group">
              <label>Tên ca ${i + 1}</label>
              <input type="text" data-field="name" required value="${U.escapeHTML(sh.name)}" />
            </div>
            <div class="form-group">
              <label>Bắt đầu</label>
              <input type="time" data-field="start" required value="${U.escapeHTML(sh.start)}" />
            </div>
            <div class="form-group">
              <label>Kết thúc</label>
              <input type="time" data-field="end" required value="${U.escapeHTML(sh.end)}" />
            </div>
            <div class="shift-duration-badge" data-dur-preview>${U.calcShiftDuration(sh.start, sh.end)}</div>
          </div>
        `
      )
      .join('');

    // Live duration preview when editing times
    listEl.querySelectorAll('input[type="time"]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const row = inp.closest('.shift-config-row');
        const st = row.querySelector('[data-field="start"]').value;
        const en = row.querySelector('[data-field="end"]').value;
        row.querySelector('[data-dur-preview]').textContent = U.calcShiftDuration(st, en);
      });
    });

    openModal('shiftSettingsModal');
  }

  // ---- Note Toolbar dynamic events (re-bound when notes view renders) ----
  function bindNoteToolbarEvents() {
    const searchEl = $('#noteSearchInput');
    const colorEl = $('#noteColorFilter');
    const pinBtn = $('#notePinnedToggle');

    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        ST.state.noteFilters.search = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const nextInput = $('#noteSearchInput');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      });
    }
    if (colorEl) {
      colorEl.addEventListener('change', (e) => {
        ST.state.noteFilters.color = e.target.value;
        render();
      });
    }
    if (pinBtn) {
      pinBtn.addEventListener('click', () => {
        ST.state.noteFilters.pinnedOnly = !ST.state.noteFilters.pinnedOnly;
        render();
      });
    }
  }

  // ---- Mobile Sidebar Helpers ----
  function closeSidebarMobile() {
    $('#sidebar').classList.remove('open');
    $('#sidebarBackdrop').classList.remove('open');
  }

  // ---- Global Event Bindings ----
  function bindEvents() {
    // Sidebar navigation
    $$('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        ST.state.tab = btn.dataset.tab;
        if (btn.dataset.view) ST.state.view = btn.dataset.view;
        closeSidebarMobile();
        render();
      });
    });

    // Topbar view switcher
    $$('#viewSwitcher .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        ST.state.tab = 'planner';
        ST.state.view = btn.dataset.view;
        render();
      });
    });

    // Mobile sidebar open/close
    $('#openSidebarBtn').addEventListener('click', () => {
      $('#sidebar').classList.add('open');
      $('#sidebarBackdrop').classList.add('open');
    });
    $('#closeSidebarBtn').addEventListener('click', closeSidebarMobile);
    $('#sidebarBackdrop').addEventListener('click', closeSidebarMobile);

    // Period navigation
    $('#prevPeriodBtn').addEventListener('click', () => {
      const v = ST.state.view;
      if (v === 'day') ST.state.selectedDate = U.addDays(ST.state.selectedDate, -1);
      else if (v === 'week') ST.state.selectedDate = U.addDays(ST.state.selectedDate, -7);
      else if (v === 'month') ST.state.selectedDate = U.addMonths(ST.state.selectedDate, -1);
      else if (v === 'year') ST.state.selectedDate = U.addYears(ST.state.selectedDate, -1);
      render();
    });

    $('#nextPeriodBtn').addEventListener('click', () => {
      const v = ST.state.view;
      if (v === 'day') ST.state.selectedDate = U.addDays(ST.state.selectedDate, 1);
      else if (v === 'week') ST.state.selectedDate = U.addDays(ST.state.selectedDate, 7);
      else if (v === 'month') ST.state.selectedDate = U.addMonths(ST.state.selectedDate, 1);
      else if (v === 'year') ST.state.selectedDate = U.addYears(ST.state.selectedDate, 1);
      render();
    });

    $('#todayBtn').addEventListener('click', () => {
      ST.state.selectedDate = U.todayKey();
      render();
    });

    $('#jumpDateInput').addEventListener('change', (e) => {
      if (e.target.value) {
        ST.state.selectedDate = e.target.value;
        render();
      }
    });

    // Filter bar events
    $('#filterSearch').addEventListener('input', (e) => {
      ST.state.filters.search = e.target.value;
      render();
    });
    $('#filterShift').addEventListener('change', (e) => {
      ST.state.filters.shiftId = e.target.value;
      render();
    });
    $('#filterStatus').addEventListener('change', (e) => {
      ST.state.filters.status = e.target.value;
      render();
    });
    $('#filterPriority').addEventListener('change', (e) => {
      ST.state.filters.priority = e.target.value;
      render();
    });
    $('#filterCategory').addEventListener('change', (e) => {
      ST.state.filters.category = e.target.value;
      render();
    });
    $('#clearFiltersBtn').addEventListener('click', () => {
      ST.resetFilters();
      $('#filterSearch').value = '';
      $('#filterShift').value = 'all';
      $('#filterStatus').value = 'all';
      $('#filterPriority').value = 'all';
      $('#filterCategory').value = 'all';
      render();
      showToast('Đã xóa bộ lọc');
    });

    // Primary buttons
    $('#newTaskBtn').addEventListener('click', () => openTaskModal());
    $('#newNoteBtn').addEventListener('click', () => openNoteModal());
    $('#newTemplateBtn').addEventListener('click', () => openTemplateModal());
    $('#openShiftSettingsBtn').addEventListener('click', openShiftSettingsModal);
    $('#openDataSettingsBtn').addEventListener('click', () => openModal('dataSettingsModal'));

    // Quick-pick template controls inside Task Modal
    $('#quickTemplateSearch').addEventListener('input', (e) => {
      renderQuickTemplateChips(e.target.value);
    });
    $('#quickTemplateChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-pick-template]');
      if (!chip) return;
      const tpl = (ST.state.data.taskTemplates || []).find((t) => t.id === chip.dataset.pickTemplate);
      applyTemplateToTaskForm(tpl);
    });
    $('#manageTemplatesFromModalBtn').addEventListener('click', () => {
      closeModal('taskModal');
      ST.state.tab = 'templates';
      render();
    });

    // Recurrence live controls inside Task Modal
    $('#taskRepeat').addEventListener('change', (e) => {
      setDefaultRepeatCount(e.target.value);
      updateRepeatUI();
    });
    $('#taskDate').addEventListener('change', () => {
      updateRepeatUI();
    });
    ['#repeatInterval', '#repeatCustomUnit', '#repeatEndType', '#repeatCount', '#repeatUntil'].forEach((sel) => {
      $(sel).addEventListener('input', updateRepeatUI);
      $(sel).addEventListener('change', updateRepeatUI);
    });
    $('#repeatWeekdays').addEventListener('change', updateRepeatUI);

    // Theme toggle
    $('#themeToggleBtn').addEventListener('click', () => {
      const next = ST.state.data.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      showToast(next === 'dark' ? 'Đã bật giao diện tối' : 'Đã bật giao diện sáng');
    });

    // Close modals via buttons or backdrop
    $$('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    $$('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.add('hidden');
      });
    });

    // Task Form submit
    $('#taskForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#taskId').value.trim();
      const tagsRaw = $('#taskTags').value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const basePayload = {
        title: $('#taskTitle').value.trim(),
        date: $('#taskDate').value,
        shiftId: $('#taskShift').value,
        status: $('#taskStatus').value,
        priority: $('#taskPriority').value,
        hours: Math.max(0.25, parseFloat($('#taskHours').value) || 1),
        category: $('#taskCategory').value,
        tags: tagsRaw,
        description: $('#taskDescription').value.trim(),
      };

      const repeatCfg = getRepeatConfigFromForm();
      const isRepeat = repeatCfg.type !== 'none';
      let toastMsg = id ? 'Đã cập nhật công việc' : 'Đã thêm công việc mới';

      if (id) {
        if (isRepeat) {
          const dates = U.generateRecurringDates(basePayload.date, repeatCfg);
          const label = U.formatRecurrenceLabel(repeatCfg);
          const groupId = $('#taskRecurrenceGroupId').value || U.uid('rec');
          ST.upsertTask({
            ...basePayload,
            id,
            recurrenceGroupId: dates.length > 1 ? groupId : '',
            recurrenceLabel: dates.length > 1 ? label : '',
          });
          if (dates.length > 1) {
            dates.slice(1).forEach((dKey, idx) => {
              ST.upsertTask({
                ...basePayload,
                id: undefined,
                date: dKey,
                status: 'todo',
                recurrenceGroupId: groupId,
                recurrenceLabel: label,
                createdAt: Date.now() + idx + 1,
              });
            });
            toastMsg = `Đã cập nhật và tạo thêm ${dates.length - 1} lần lặp (${label})`;
          }
        } else {
          ST.upsertTask({ ...basePayload, id });
        }
      } else {
        if (isRepeat) {
          const dates = U.generateRecurringDates(basePayload.date, repeatCfg);
          const label = U.formatRecurrenceLabel(repeatCfg);
          const created = ST.addRecurringTasks(basePayload, dates, label);
          toastMsg = `Đã tạo ${created} công việc lặp (${label})`;
        } else {
          ST.upsertTask(basePayload);
        }
      }

      if ($('#saveAsTemplateCheck').checked) {
        const exists = (ST.state.data.taskTemplates || []).some(
          (t) => t.title.toLowerCase() === basePayload.title.toLowerCase()
        );
        if (!exists) {
          ST.upsertTemplate({
            title: basePayload.title,
            shiftId: basePayload.shiftId,
            priority: basePayload.priority,
            hours: basePayload.hours,
            category: basePayload.category,
            defaultRepeat: repeatCfg.type === 'custom' ? 'none' : repeatCfg.type,
            tags: basePayload.tags,
            description: basePayload.description,
          });
          toastMsg += ' & đã lưu vào Kho Việc Mẫu';
        }
      }

      closeModal('taskModal');
      render();
      showToast(toastMsg);
    });

    $('#deleteTaskInModalBtn').addEventListener('click', () => {
      const id = $('#taskId').value;
      if (!id) return;
      if (confirm('Bạn có chắc muốn xóa công việc này?')) {
        ST.deleteTask(id);
        closeModal('taskModal');
        render();
        showToast('Đã xóa công việc');
      }
    });

    $('#deleteSeriesInModalBtn').addEventListener('click', () => {
      const groupId = $('#taskRecurrenceGroupId').value;
      if (!groupId) return;
      if (confirm('Xóa toàn bộ các ngày thuộc chuỗi công việc lặp này?')) {
        const count = ST.deleteRecurringSeries(groupId);
        closeModal('taskModal');
        render();
        showToast(`Đã xóa cả chuỗi lặp (${count} công việc)`);
      }
    });

    // Template Form submit & delete
    $('#templateForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#templateId').value.trim();
      const tagsRaw = $('#templateTags').value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      ST.upsertTemplate({
        id: id || undefined,
        title: $('#templateTitle').value.trim(),
        shiftId: $('#templateShift').value,
        priority: $('#templatePriority').value,
        hours: Math.max(0.25, parseFloat($('#templateHours').value) || 1),
        category: $('#templateCategory').value,
        defaultRepeat: $('#templateDefaultRepeat').value,
        tags: tagsRaw,
        description: $('#templateDescription').value.trim(),
      });

      closeModal('templateModal');
      render();
      showToast(id ? 'Đã cập nhật việc mẫu' : 'Đã thêm vào Kho Việc Mẫu');
    });

    $('#deleteTemplateInModalBtn').addEventListener('click', () => {
      const id = $('#templateId').value;
      if (!id) return;
      if (confirm('Xóa việc mẫu này khỏi danh sách chọn nhanh?')) {
        ST.deleteTemplate(id);
        closeModal('templateModal');
        render();
        showToast('Đã xóa việc mẫu');
      }
    });

    // Note Form submit & quick editor inserts
    $('#noteForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('#noteId').value.trim();
      const tagsRaw = $('#noteTags').value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      ST.upsertNote({
        id: id || undefined,
        title: $('#noteTitle').value.trim(),
        date: $('#noteDate').value,
        shiftId: $('#noteShift').value,
        color: $('#noteColor').value,
        content: $('#noteContent').value,
        tags: tagsRaw,
        pinned: $('#notePinned').checked,
      });

      closeModal('noteModal');
      render();
      showToast(id ? 'Đã cập nhật ghi chú' : 'Đã lưu ghi chú mới');
    });

    $('#deleteNoteInModalBtn').addEventListener('click', () => {
      const id = $('#noteId').value;
      if (!id) return;
      if (confirm('Xóa ghi chú này?')) {
        ST.deleteNote(id);
        closeModal('noteModal');
        render();
        showToast('Đã xóa ghi chú');
      }
    });

    $$('[data-insert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ta = $('#noteContent');
        const snippet = btn.dataset.insert;
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        const prefix = start > 0 && ta.value[start - 1] !== '\n' ? '\n' : '';
        ta.value = ta.value.slice(0, start) + prefix + snippet + ta.value.slice(end);
        ta.focus();
        const pos = start + prefix.length + snippet.length;
        ta.setSelectionRange(pos, pos);
      });
    });

    $('#insertTimestampBtn').addEventListener('click', () => {
      const ta = $('#noteContent');
      const now = new Date();
      const stamp = `[${U.pad(now.getHours())}:${U.pad(now.getMinutes())} ${U.formatShortDateVN(U.todayKey())}] `;
      const start = ta.selectionStart;
      ta.value = ta.value.slice(0, start) + stamp + ta.value.slice(ta.selectionEnd);
      ta.focus();
      ta.setSelectionRange(start + stamp.length, start + stamp.length);
    });

    // Shift Settings Form submit
    $('#shiftSettingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const rows = $$('#shiftConfigList .shift-config-row');
      const updated = rows.map((row, idx) => ({
        id: ST.state.data.shifts[idx].id,
        name: row.querySelector('[data-field="name"]').value.trim() || `Ca ${idx + 1}`,
        start: row.querySelector('[data-field="start"]').value || '08:00',
        end: row.querySelector('[data-field="end"]').value || '12:00',
        color: row.querySelector('[data-field="color"]').value || '#2c5f4b',
      }));
      ST.updateShifts(updated);
      closeModal('shiftSettingsModal');
      render();
      showToast('Đã lưu cấu hình 4 ca làm việc');
    });

    $('#resetDefaultShiftsBtn').addEventListener('click', () => {
      ST.updateShifts(S.cloneDefaultShifts());
      openShiftSettingsModal();
      render();
      showToast('Đã khôi phục 4 ca mặc định');
    });

    // Data Export / Import / Reset
    $('#exportJsonBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(ST.state.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `so-tay-cong-viec-${U.todayKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã xuất file sao lưu JSON');
    });

    $('#importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.shifts)) {
            throw new Error('Cấu trúc file không hợp lệ');
          }
          ST.state.data = {
            version: 1,
            theme: parsed.theme === 'dark' ? 'dark' : 'light',
            shifts: parsed.shifts.length === 4 ? parsed.shifts : S.cloneDefaultShifts(),
            tasks: parsed.tasks,
            notes: Array.isArray(parsed.notes) ? parsed.notes : [],
            dailyNotes: parsed.dailyNotes && typeof parsed.dailyNotes === 'object' ? parsed.dailyNotes : {},
            taskTemplates: Array.isArray(parsed.taskTemplates) ? parsed.taskTemplates : S.cloneDefaultTemplates(),
          };
          ST.persist();
          applyTheme(ST.state.data.theme);
          closeModal('dataSettingsModal');
          render();
          showToast(`Đã nhập thành công ${parsed.tasks.length} công việc`);
        } catch (err) {
          alert('Không thể đọc file JSON: ' + err.message);
        }
        e.target.value = '';
      };
      reader.readAsText(file);
    });

    $('#loadSampleDataBtn').addEventListener('click', () => {
      if (confirm('Thay thế dữ liệu hiện tại bằng bộ dữ liệu mẫu?')) {
        const theme = ST.state.data.theme;
        ST.state.data = S.createSeedData();
        ST.state.data.theme = theme;
        ST.persist();
        closeModal('dataSettingsModal');
        render();
        showToast('Đã nạp lại dữ liệu mẫu');
      }
    });

    $('#clearAllDataBtn').addEventListener('click', () => {
      if (confirm('Xóa sạch toàn bộ công việc và ghi chú (giữ lại cấu hình 4 ca và Kho Việc Mẫu)? Hành động này không thể hoàn tác.')) {
        ST.state.data = S.createEmptyData(ST.state.data.shifts, ST.state.data.theme, ST.state.data.taskTemplates);
        ST.persist();
        closeModal('dataSettingsModal');
        render();
        showToast('Đã làm trống sổ tay');
      }
    });

    // ---- Workspace Content Event Delegation ----
    $('#workspaceContent').addEventListener('click', (e) => {
      // Heatmap day cell click
      const heatRect = e.target.closest('[data-jump-day]');
      if (heatRect) {
        ST.state.tab = 'planner';
        ST.state.view = 'day';
        ST.state.selectedDate = heatRect.getAttribute('data-jump-day');
        render();
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;

      const action = actionEl.dataset.action;

      if (action === 'toggle-task') {
        e.stopPropagation();
        const updated = ST.toggleTaskDone(actionEl.dataset.id);
        render();
        if (updated) {
          showToast(updated.status === 'done' ? 'Đã đánh dấu hoàn thành ✓' : 'Đã chuyển lại chưa làm');
        }
        return;
      }

      if (action === 'edit-task') {
        e.stopPropagation();
        openTaskModal({ taskId: actionEl.dataset.id });
        return;
      }

      if (action === 'delete-task') {
        e.stopPropagation();
        if (confirm('Xóa công việc này?')) {
          ST.deleteTask(actionEl.dataset.id);
          render();
          showToast('Đã xóa công việc');
        }
        return;
      }

      if (action === 'quick-add-task') {
        e.stopPropagation();
        openTaskModal({ date: actionEl.dataset.date, shiftId: actionEl.dataset.shift });
        return;
      }

      if (action === 'quick-add-note') {
        e.stopPropagation();
        openNoteModal({ date: actionEl.dataset.date });
        return;
      }

      if (action === 'jump-day') {
        ST.state.tab = 'planner';
        ST.state.view = 'day';
        ST.state.selectedDate = actionEl.dataset.date;
        render();
        return;
      }

      if (action === 'jump-month') {
        const y = Number(actionEl.dataset.year);
        const m = Number(actionEl.dataset.month);
        ST.state.tab = 'planner';
        ST.state.view = 'month';
        ST.state.selectedDate = `${y}-${U.pad(m + 1)}-01`;
        render();
        return;
      }

      if (action === 'set-dashboard-scope') {
        ST.state.dashboardScope = actionEl.dataset.scope;
        render();
        return;
      }

      if (action === 'edit-note') {
        e.stopPropagation();
        openNoteModal({ noteId: actionEl.dataset.id });
        return;
      }

      if (action === 'delete-note') {
        e.stopPropagation();
        if (confirm('Xóa ghi chú này?')) {
          ST.deleteNote(actionEl.dataset.id);
          render();
          showToast('Đã xóa ghi chú');
        }
        return;
      }

      if (action === 'pin-note') {
        e.stopPropagation();
        ST.toggleNotePin(actionEl.dataset.id);
        render();
        return;
      }

      if (action === 'toggle-note-check') {
        e.preventDefault();
        e.stopPropagation();
        ST.toggleNoteChecklistLine(actionEl.dataset.noteId, Number(actionEl.dataset.line));
        render();
        return;
      }

      if (action === 'use-template') {
        e.stopPropagation();
        openTaskModal({ templateId: actionEl.dataset.id });
        return;
      }

      if (action === 'edit-template') {
        e.stopPropagation();
        openTemplateModal({ templateId: actionEl.dataset.id });
        return;
      }

      if (action === 'delete-template') {
        e.stopPropagation();
        if (confirm('Xóa việc mẫu này khỏi Kho Việc Mẫu?')) {
          ST.deleteTemplate(actionEl.dataset.id);
          render();
          showToast('Đã xóa việc mẫu');
        }
        return;
      }
    });

    // Daily Quick Note auto-save on input
    $('#workspaceContent').addEventListener('input', (e) => {
      if (e.target && e.target.id === 'dailyNoteInput') {
        const dKey = e.target.dataset.date;
        const val = e.target.value;
        const statusEl = $('#dailyNoteSaveStatus');
        const countEl = $('#dailyNoteCharCount');
        if (statusEl) statusEl.textContent = 'Đang lưu...';
        if (countEl) countEl.textContent = `${val.length} ký tự`;
        clearTimeout(dailyNoteTimer);
        dailyNoteTimer = setTimeout(() => {
          ST.setDailyNote(dKey, val);
          const s = $('#dailyNoteSaveStatus');
          if (s) s.textContent = 'Đã lưu tự động ✓';
        }, 350);
      }
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllModals();
        closeSidebarMobile();
        return;
      }

      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        if (ST.state.tab === 'notes') {
          const ns = $('#noteSearchInput');
          if (ns) ns.focus();
        } else if (ST.state.tab === 'templates') {
          const ts = $('#templateSearchInput');
          if (ts) ts.focus();
        } else {
          ST.state.tab = 'planner';
          render();
          $('#filterSearch').focus();
        }
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (ST.state.tab === 'notes') openNoteModal();
        else if (ST.state.tab === 'templates') openTemplateModal();
        else openTaskModal();
      } else if (e.key === '1') {
        ST.state.tab = 'planner';
        ST.state.view = 'day';
        render();
      } else if (e.key === '2') {
        ST.state.tab = 'planner';
        ST.state.view = 'week';
        render();
      } else if (e.key === '3') {
        ST.state.tab = 'planner';
        ST.state.view = 'month';
        render();
      } else if (e.key === '4') {
        ST.state.tab = 'planner';
        ST.state.view = 'year';
        render();
      } else if (e.key.toLowerCase() === 'd') {
        ST.state.tab = 'dashboard';
        render();
      } else if (e.key.toLowerCase() === 'g') {
        ST.state.tab = 'notes';
        render();
      }
    });
  }

  // ---- Init ----
  function init() {
    applyTheme(ST.state.data.theme || 'light');
    bindEvents();
    render();
    setInterval(updateLiveShiftCard, 30000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window.WorkBook = window.WorkBook || {});
