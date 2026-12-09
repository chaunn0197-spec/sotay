(function (WB) {
  'use strict';

  const U = WB.Utils;
  const S = WB.Storage;

  const state = {
    data: S.loadData(),
    tab: 'planner', // 'planner' | 'dashboard' | 'notes'
    view: 'day', // 'day' | 'week' | 'month' | 'year' | 'list'
    selectedDate: U.todayKey(),
    dashboardScope: 'month', // 'today' | 'week' | 'month' | 'year' | 'all'
    filters: {
      search: '',
      shiftId: 'all',
      status: 'all',
      priority: 'all',
      category: 'all',
    },
    noteFilters: {
      search: '',
      color: 'all',
      pinnedOnly: false,
    },
    templateSearch: '',
  };

  function persist() {
    S.saveData(state.data);
  }

  function getShiftById(shiftId) {
    return state.data.shifts.find((s) => s.id === shiftId) || state.data.shifts[0];
  }

  function hasActiveFilters() {
    const f = state.filters;
    return (
      f.search.trim() !== '' ||
      f.shiftId !== 'all' ||
      f.status !== 'all' ||
      f.priority !== 'all' ||
      f.category !== 'all'
    );
  }

  function resetFilters() {
    state.filters = {
      search: '',
      shiftId: 'all',
      status: 'all',
      priority: 'all',
      category: 'all',
    };
  }

  function matchesFilters(task) {
    const f = state.filters;
    if (f.shiftId !== 'all' && task.shiftId !== f.shiftId) return false;
    if (f.status !== 'all' && task.status !== f.status) return false;
    if (f.priority !== 'all' && task.priority !== f.priority) return false;
    if (f.category !== 'all' && task.category !== f.category) return false;
    const q = f.search.trim().toLowerCase();
    if (q) {
      const hay = [
        task.title,
        task.description,
        task.category,
        ...(Array.isArray(task.tags) ? task.tags : []),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function getFilteredTasks(predicate) {
    return state.data.tasks
      .filter((t) => matchesFilters(t) && (!predicate || predicate(t)))
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        const pOrder = { high: 0, medium: 1, low: 2 };
        const sOrder = { in_progress: 0, todo: 1, paused: 2, done: 3 };
        if (sOrder[a.status] !== sOrder[b.status]) return sOrder[a.status] - sOrder[b.status];
        if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
        return (a.createdAt || 0) - (b.createdAt || 0);
      });
  }

  // ---- Task CRUD ----
  function upsertTask(taskObj) {
    const idx = state.data.tasks.findIndex((t) => t.id === taskObj.id);
    if (idx >= 0) {
      state.data.tasks[idx] = { ...state.data.tasks[idx], ...taskObj, updatedAt: Date.now() };
    } else {
      state.data.tasks.push({
        id: U.uid('t'),
        createdAt: Date.now(),
        ...taskObj,
      });
    }
    persist();
  }

  function deleteTask(id) {
    state.data.tasks = state.data.tasks.filter((t) => t.id !== id);
    persist();
  }

  function addRecurringTasks(baseTask, dates, recurrenceLabel) {
    const groupId = U.uid('rec');
    const now = Date.now();
    const list = Array.isArray(dates) && dates.length > 0 ? dates : [baseTask.date];
    list.forEach((dKey, idx) => {
      state.data.tasks.push({
        ...baseTask,
        id: U.uid('t'),
        date: dKey,
        status: idx === 0 ? baseTask.status : 'todo',
        recurrenceGroupId: list.length > 1 ? groupId : '',
        recurrenceLabel: list.length > 1 ? recurrenceLabel : '',
        createdAt: now + idx,
      });
    });
    persist();
    return list.length;
  }

  function deleteRecurringSeries(groupId) {
    if (!groupId) return 0;
    const before = state.data.tasks.length;
    state.data.tasks = state.data.tasks.filter((t) => t.recurrenceGroupId !== groupId);
    persist();
    return before - state.data.tasks.length;
  }

  // ---- Task Templates CRUD ----
  function upsertTemplate(tplObj) {
    if (!Array.isArray(state.data.taskTemplates)) state.data.taskTemplates = [];
    const idx = state.data.taskTemplates.findIndex((t) => t.id === tplObj.id);
    if (idx >= 0) {
      state.data.taskTemplates[idx] = { ...state.data.taskTemplates[idx], ...tplObj, updatedAt: Date.now() };
    } else {
      state.data.taskTemplates.unshift({
        id: U.uid('tpl'),
        updatedAt: Date.now(),
        ...tplObj,
      });
    }
    persist();
  }

  function deleteTemplate(id) {
    if (!Array.isArray(state.data.taskTemplates)) return;
    state.data.taskTemplates = state.data.taskTemplates.filter((t) => t.id !== id);
    persist();
  }

  function getFilteredTemplates(query) {
    const list = Array.isArray(state.data.taskTemplates) ? state.data.taskTemplates : [];
    const q = String(query != null ? query : state.templateSearch || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter((t) => {
      const hay = [t.title, t.description, t.category, ...(t.tags || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function toggleTaskDone(id) {
    const task = state.data.tasks.find((t) => t.id === id);
    if (!task) return null;
    task.status = task.status === 'done' ? 'todo' : 'done';
    task.updatedAt = Date.now();
    persist();
    return task;
  }

  // ---- Shifts ----
  function updateShifts(newShifts) {
    if (Array.isArray(newShifts) && newShifts.length === 4) {
      state.data.shifts = newShifts;
      persist();
    }
  }

  // ---- Daily Quick Notes ----
  function getDailyNote(dateKey) {
    return state.data.dailyNotes[dateKey] || '';
  }

  function setDailyNote(dateKey, text) {
    if (!text || !text.trim()) {
      delete state.data.dailyNotes[dateKey];
    } else {
      state.data.dailyNotes[dateKey] = text;
    }
    persist();
  }

  // ---- Notes CRUD ----
  function upsertNote(noteObj) {
    const idx = state.data.notes.findIndex((n) => n.id === noteObj.id);
    if (idx >= 0) {
      state.data.notes[idx] = { ...state.data.notes[idx], ...noteObj, updatedAt: Date.now() };
    } else {
      state.data.notes.unshift({
        id: U.uid('n'),
        updatedAt: Date.now(),
        ...noteObj,
      });
    }
    persist();
  }

  function deleteNote(id) {
    state.data.notes = state.data.notes.filter((n) => n.id !== id);
    persist();
  }

  function toggleNotePin(id) {
    const note = state.data.notes.find((n) => n.id === id);
    if (!note) return;
    note.pinned = !note.pinned;
    note.updatedAt = Date.now();
    persist();
  }

  function toggleNoteChecklistLine(noteId, lineIndex) {
    const note = state.data.notes.find((n) => n.id === noteId);
    if (!note) return;
    const lines = String(note.content || '').split('\n');
    if (lineIndex < 0 || lineIndex >= lines.length) return;
    const line = lines[lineIndex];
    if (/^\s*-\s*\[\s*\]/.test(line)) {
      lines[lineIndex] = line.replace(/^(\s*-\s*)\[\s*\]/, '$1[x]');
    } else if (/^\s*-\s*\[[xX]\]/.test(line)) {
      lines[lineIndex] = line.replace(/^(\s*-\s*)\[[xX]\]/, '$1[ ]');
    }
    note.content = lines.join('\n');
    note.updatedAt = Date.now();
    persist();
  }

  function getFilteredNotes() {
    const nf = state.noteFilters;
    const q = nf.search.trim().toLowerCase();
    return state.data.notes
      .filter((n) => {
        if (nf.pinnedOnly && !n.pinned) return false;
        if (nf.color !== 'all' && n.color !== nf.color) return false;
        if (q) {
          const hay = [n.title, n.content, n.date, ...(n.tags || [])].join(' ').toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
  }

  // ---- Dashboard Analytics ----
  function getTasksInScope(scope) {
    const today = U.todayKey();
    const nowDate = U.parseDateKey(today);
    const weekSet = new Set(U.getWeekDates(today));
    const ymPrefix = `${nowDate.getFullYear()}-${U.pad(nowDate.getMonth() + 1)}`;
    const yPrefix = `${nowDate.getFullYear()}-`;

    return state.data.tasks.filter((t) => {
      if (scope === 'today') return t.date === today;
      if (scope === 'week') return weekSet.has(t.date);
      if (scope === 'month') return t.date.startsWith(ymPrefix);
      if (scope === 'year') return t.date.startsWith(yPrefix);
      return true;
    });
  }

  function calculateStreak() {
    const doneDates = new Set(
      state.data.tasks.filter((t) => t.status === 'done').map((t) => t.date)
    );
    let streak = 0;
    let cursor = U.todayKey();
    if (!doneDates.has(cursor)) {
      cursor = U.addDays(cursor, -1);
    }
    while (doneDates.has(cursor)) {
      streak++;
      cursor = U.addDays(cursor, -1);
    }
    return streak;
  }

  function getDashboardMetrics(scope) {
    const tasks = getTasksInScope(scope);
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const paused = tasks.filter((t) => t.status === 'paused').length;
    const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;

    const totalHours = tasks.reduce((acc, t) => acc + (Number(t.hours) || 0), 0);
    const doneHours = tasks
      .filter((t) => t.status === 'done')
      .reduce((acc, t) => acc + (Number(t.hours) || 0), 0);

    // Breakdown by 4 shifts
    const shiftStats = state.data.shifts.map((sh) => {
      const list = tasks.filter((t) => t.shiftId === sh.id);
      const sDone = list.filter((t) => t.status === 'done').length;
      const pct = list.length > 0 ? Math.round((sDone / list.length) * 100) : 0;
      const hours = list.reduce((a, t) => a + (Number(t.hours) || 0), 0);
      return { shift: sh, total: list.length, done: sDone, pct, hours };
    });

    const bestShift = shiftStats
      .filter((s) => s.total > 0)
      .sort((a, b) => b.pct - a.pct || b.done - a.done)[0] || null;

    // Breakdown by category
    const catMap = {};
    tasks.forEach((t) => {
      const c = t.category || 'Khác';
      if (!catMap[c]) catMap[c] = { name: c, total: 0, done: 0 };
      catMap[c].total++;
      if (t.status === 'done') catMap[c].done++;
    });
    const categoryStats = Object.values(catMap).sort((a, b) => b.total - a.total);

    // Time series buckets
    const today = U.todayKey();
    const nowDate = U.parseDateKey(today);
    let series = [];

    if (scope === 'today') {
      series = shiftStats.map((s, idx) => ({
        label: `Ca ${idx + 1}`,
        total: s.total,
        done: s.done,
      }));
    } else if (scope === 'week') {
      const weekDates = U.getWeekDates(today);
      series = weekDates.map((dKey, idx) => {
        const dayTasks = tasks.filter((t) => t.date === dKey);
        return {
          label: U.WEEKDAY_MON_FIRST[idx].replace('Thứ ', 'T').replace('Chủ nhật', 'CN'),
          total: dayTasks.length,
          done: dayTasks.filter((t) => t.status === 'done').length,
        };
      });
    } else if (scope === 'month') {
      const y = nowDate.getFullYear();
      const m = nowDate.getMonth();
      const lastDay = new Date(y, m + 1, 0).getDate();
      const buckets = [
        { label: 'Ngày 1-7', start: 1, end: 7 },
        { label: 'Ngày 8-14', start: 8, end: 14 },
        { label: 'Ngày 15-21', start: 15, end: 21 },
        { label: `Ngày 22-${lastDay}`, start: 22, end: lastDay },
      ];
      series = buckets.map((b) => {
        const list = tasks.filter((t) => {
          const dayNum = Number(t.date.slice(8, 10));
          return dayNum >= b.start && dayNum <= b.end;
        });
        return {
          label: b.label,
          total: list.length,
          done: list.filter((t) => t.status === 'done').length,
        };
      });
    } else {
      // year or all -> 12 months of current year
      const y = nowDate.getFullYear();
      for (let m = 0; m < 12; m++) {
        const prefix = `${y}-${U.pad(m + 1)}`;
        const list = tasks.filter((t) => t.date.startsWith(prefix));
        series.push({
          label: `T${m + 1}`,
          total: list.length,
          done: list.filter((t) => t.status === 'done').length,
        });
      }
    }

    // Priority pending tasks
    const urgentPending = tasks
      .filter((t) => t.status !== 'done' && t.priority === 'high')
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);

    // Smart insights
    const insights = [];
    if (total === 0) {
      insights.push('Chưa có công việc nào trong khoảng thời gian này. Hãy thêm công việc mới để bắt đầu theo dõi!');
    } else {
      if (bestShift) {
        insights.push(
          `${bestShift.shift.name} đạt hiệu suất cao nhất với ${bestShift.pct}% hoàn thành (${bestShift.done}/${bestShift.total} việc).`
        );
      }
      const busiestShift = [...shiftStats].sort((a, b) => b.total - a.total)[0];
      if (busiestShift && busiestShift.total > 0) {
        insights.push(
          `${busiestShift.shift.name} đang có khối lượng nhiều nhất (${busiestShift.total} việc, ${U.formatHours(busiestShift.hours)}).`
        );
      }
      if (urgentPending.length > 0) {
        insights.push(`Còn ${urgentPending.length} công việc ưu tiên cao chưa hoàn thành cần chú ý.`);
      } else if (completionRate >= 80) {
        insights.push(`Tỷ lệ hoàn thành đạt ${completionRate}% — nhịp độ làm việc rất ổn định!`);
      }
    }

    return {
      total,
      done,
      inProgress,
      todo,
      paused,
      completionRate,
      totalHours,
      doneHours,
      streak: calculateStreak(),
      bestShift,
      shiftStats,
      categoryStats,
      series,
      urgentPending,
      insights,
    };
  }

  WB.State = {
    state,
    persist,
    getShiftById,
    hasActiveFilters,
    resetFilters,
    matchesFilters,
    getFilteredTasks,
    upsertTask,
    deleteTask,
    addRecurringTasks,
    deleteRecurringSeries,
    toggleTaskDone,
    updateShifts,
    upsertTemplate,
    deleteTemplate,
    getFilteredTemplates,
    getDailyNote,
    setDailyNote,
    upsertNote,
    deleteNote,
    toggleNotePin,
    toggleNoteChecklistLine,
    getFilteredNotes,
    getDashboardMetrics,
  };
})(window.WorkBook = window.WorkBook || {});
