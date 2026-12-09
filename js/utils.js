(function (WB) {
  'use strict';

  const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const WEEKDAY_FULL = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const WEEKDAY_MON_FIRST = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

  const STATUS_LABELS = {
    todo: 'Chưa làm',
    in_progress: 'Đang làm',
    done: 'Hoàn thành',
    paused: 'Tạm hoãn',
  };

  const PRIORITY_LABELS = {
    high: 'Cao',
    medium: 'Trung bình',
    low: 'Thấp',
  };

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(date) {
    const d = date instanceof Date ? date : parseDateKey(date);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function parseDateKey(str) {
    if (str instanceof Date) return new Date(str.getFullYear(), str.getMonth(), str.getDate());
    const parts = String(str || '').split('-').map(Number);
    if (parts.length === 3 && !parts.some(isNaN)) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function todayKey() {
    return toDateKey(new Date());
  }

  function addDays(dateKey, delta) {
    const d = parseDateKey(dateKey);
    d.setDate(d.getDate() + delta);
    return toDateKey(d);
  }

  function addMonths(dateKey, delta) {
    const d = parseDateKey(dateKey);
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + delta);
    const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, maxDay));
    return toDateKey(d);
  }

  function addYears(dateKey, delta) {
    return addMonths(dateKey, delta * 12);
  }

  /** Returns Monday of the week containing dateKey */
  function getWeekStart(dateKey) {
    const d = parseDateKey(dateKey);
    const day = d.getDay(); // 0=Sun, 1=Mon...
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return toDateKey(d);
  }

  function getWeekDates(dateKey) {
    const start = getWeekStart(dateKey);
    const arr = [];
    for (let i = 0; i < 7; i++) {
      arr.push(addDays(start, i));
    }
    return arr;
  }

  /** Returns 35 or 42 dateKeys covering the month calendar (Monday first) */
  function getMonthMatrix(year, monthIndex) {
    const firstDay = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0);
    const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    const totalCells = Math.ceil((startOffset + lastDay.getDate()) / 7) * 7;
    const cells = [];
    const startDate = new Date(year, monthIndex, 1 - startOffset);
    for (let i = 0; i < totalCells; i++) {
      const cur = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      cells.push({
        dateKey: toDateKey(cur),
        day: cur.getDate(),
        inMonth: cur.getMonth() === monthIndex,
      });
    }
    return cells;
  }

  function formatDateVN(dateKey) {
    const d = parseDateKey(dateKey);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function formatDayFullVN(dateKey) {
    const d = parseDateKey(dateKey);
    const wd = WEEKDAY_FULL[d.getDay()];
    return `${wd}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function formatShortDateVN(dateKey) {
    const d = parseDateKey(dateKey);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  }

  function getISOWeekNumber(dateKey) {
    const d = parseDateKey(dateKey);
    const temp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = temp.getUTCDay() || 7;
    temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
    return Math.ceil((((temp - yearStart) / 86400000) + 1) / 7);
  }

  function timeToMinutes(hhmm) {
    const parts = String(hhmm || '00:00').split(':').map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }

  function calcShiftDuration(start, end) {
    const s = timeToMinutes(start);
    let e = timeToMinutes(end);
    if (e <= s) e += 24 * 60; // overnight shift
    const mins = e - s;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}g ${m}p` : `${h} giờ`;
  }

  function getActiveShift(shifts, nowDate) {
    const now = nowDate || new Date();
    const curMin = now.getHours() * 60 + now.getMinutes();
    for (let i = 0; i < shifts.length; i++) {
      const sh = shifts[i];
      const s = timeToMinutes(sh.start);
      const e = timeToMinutes(sh.end);
      if (e > s) {
        if (curMin >= s && curMin < e) return sh;
      } else {
        // Overnight shift (e.g. 22:00 - 06:00)
        if (curMin >= s || curMin < e) return sh;
      }
    }
    return null;
  }

  function uid(prefix) {
    return `${prefix || 'id'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatHours(num) {
    const v = Number(num) || 0;
    return Number.isInteger(v) ? `${v}g` : `${v.toFixed(1)}g`;
  }

  /**
   * Generate array of YYYY-MM-DD date keys for a recurring task.
   * config: { type: 'none'|'daily'|'weekly'|'monthly'|'custom', interval, customUnit, weekdays, endType, count, until }
   */
  function generateRecurringDates(startDateKey, config) {
    const startKey = toDateKey(parseDateKey(startDateKey));
    if (!config || !config.type || config.type === 'none') return [startKey];

    const type = config.type;
    const interval = Math.max(1, Math.min(30, parseInt(config.interval, 10) || 1));
    const endType = config.endType === 'until' ? 'until' : 'count';
    const maxCount = endType === 'count' ? Math.max(1, Math.min(60, parseInt(config.count, 10) || 5)) : 90;
    const untilKey = endType === 'until' && config.until ? config.until : addDays(startKey, 365);

    const results = [];
    const seen = new Set();
    const pushDate = (dk) => {
      if (endType === 'until' && dk > untilKey) return false;
      if (results.length >= maxCount) return false;
      if (!seen.has(dk)) {
        seen.add(dk);
        results.push(dk);
      }
      return results.length < maxCount;
    };

    const unit =
      type === 'daily'
        ? 'day'
        : type === 'weekly'
        ? 'week'
        : type === 'monthly'
        ? 'month'
        : config.customUnit || 'week';

    const step = type === 'custom' ? interval : 1;

    if (unit === 'day') {
      let cur = startKey;
      for (let i = 0; i < 400; i++) {
        if (!pushDate(cur)) break;
        cur = addDays(cur, step);
      }
    } else if (unit === 'month') {
      const startObj = parseDateKey(startKey);
      const anchorDay = startObj.getDate();
      for (let i = 0; i < 120; i++) {
        const target = new Date(startObj.getFullYear(), startObj.getMonth() + i * step, 1);
        const maxD = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
        target.setDate(Math.min(anchorDay, maxD));
        const dk = toDateKey(target);
        if (!pushDate(dk)) break;
      }
    } else {
      // unit === 'week'
      const startObj = parseDateKey(startKey);
      let weekdays =
        type === 'custom' && Array.isArray(config.weekdays) && config.weekdays.length > 0
          ? config.weekdays.map(Number)
          : [startObj.getDay()];

      // Sort Monday(1)..Saturday(6), Sunday(0)
      const order = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 0: 6 };
      weekdays = Array.from(new Set(weekdays)).sort((a, b) => (order[a] ?? 7) - (order[b] ?? 7));

      const weekStart0 = getWeekStart(startKey);
      for (let w = 0; w < 120; w++) {
        const wMonday = addDays(weekStart0, w * step * 7);
        let exceededUntil = false;
        for (let j = 0; j < weekdays.length; j++) {
          const offset = order[weekdays[j]];
          const dk = addDays(wMonday, offset);
          if (dk < startKey) continue;
          if (endType === 'until' && dk > untilKey) {
            exceededUntil = true;
            break;
          }
          if (!pushDate(dk)) {
            exceededUntil = true;
            break;
          }
        }
        if (exceededUntil || results.length >= maxCount) break;
      }
    }

    return results.length > 0 ? results : [startKey];
  }

  function formatRecurrenceLabel(config) {
    if (!config || !config.type || config.type === 'none') return '';
    if (config.type === 'daily') return 'Hàng ngày';
    if (config.type === 'weekly') return 'Hàng tuần';
    if (config.type === 'monthly') return 'Hàng tháng';

    const interval = Math.max(1, parseInt(config.interval, 10) || 1);
    const unit = config.customUnit || 'week';
    if (unit === 'day') return interval === 1 ? 'Hàng ngày' : `Mỗi ${interval} ngày`;
    if (unit === 'month') return interval === 1 ? 'Hàng tháng' : `Mỗi ${interval} tháng`;

    const order = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 0: 6 };
    const days = Array.isArray(config.weekdays) && config.weekdays.length > 0
      ? Array.from(new Set(config.weekdays.map(Number)))
          .sort((a, b) => (order[a] ?? 7) - (order[b] ?? 7))
          .map((d) => WEEKDAY_SHORT[d])
          .join(', ')
      : '';
    const prefix = interval === 1 ? 'Hàng tuần' : `Mỗi ${interval} tuần`;
    return days ? `${prefix} (${days})` : prefix;
  }

  WB.Utils = {
    WEEKDAY_SHORT,
    WEEKDAY_FULL,
    WEEKDAY_MON_FIRST,
    STATUS_LABELS,
    PRIORITY_LABELS,
    pad,
    toDateKey,
    parseDateKey,
    todayKey,
    addDays,
    addMonths,
    addYears,
    getWeekStart,
    getWeekDates,
    getMonthMatrix,
    formatDateVN,
    formatDayFullVN,
    formatShortDateVN,
    getISOWeekNumber,
    timeToMinutes,
    calcShiftDuration,
    getActiveShift,
    uid,
    escapeHTML,
    formatHours,
    generateRecurringDates,
    formatRecurrenceLabel,
  };
})(window.WorkBook = window.WorkBook || {});
