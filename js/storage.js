(function (WB) {
  'use strict';

  const STORAGE_KEY = 'so_tay_cong_viec_v1';

  const DEFAULT_SHIFTS = [
    { id: 'shift_1', name: 'Ca 1 — Sáng', start: '07:30', end: '11:30', color: '#2c5f4b' },
    { id: 'shift_2', name: 'Ca 2 — Trưa / Đầu chiều', start: '13:00', end: '17:00', color: '#2d6699' },
    { id: 'shift_3', name: 'Ca 3 — Chiều tối', start: '17:30', end: '20:30', color: '#c88318' },
    { id: 'shift_4', name: 'Ca 4 — Tối', start: '20:30', end: '23:00', color: '#7c4d8b' },
  ];

  function cloneDefaultShifts() {
    return DEFAULT_SHIFTS.map((s) => ({ ...s }));
  }

  const DEFAULT_TEMPLATES = [
    {
      id: 'tpl_1',
      title: 'Rà soát kế hoạch & mục tiêu trong ngày',
      shiftId: 'shift_1',
      priority: 'high',
      hours: 0.5,
      category: 'Công việc chính',
      defaultRepeat: 'daily',
      tags: ['kế hoạch', 'hàng ngày'],
      description: 'Kiểm tra danh sách đầu việc ưu tiên và phân bổ đều cho 4 ca.',
    },
    {
      id: 'tpl_2',
      title: 'Kiểm tra email & phản hồi khách hàng',
      shiftId: 'shift_2',
      priority: 'medium',
      hours: 1,
      category: 'Họp & Trao đổi',
      defaultRepeat: 'daily',
      tags: ['email', 'khách hàng'],
      description: 'Trả lời email quan trọng, cập nhật yêu cầu mới.',
    },
    {
      id: 'tpl_3',
      title: 'Họp giao ban / đồng bộ tiến độ nhóm',
      shiftId: 'shift_1',
      priority: 'high',
      hours: 1,
      category: 'Họp & Trao đổi',
      defaultRepeat: 'weekly',
      tags: ['họp', 'team'],
      description: 'Cập nhật tiến độ công việc, các vướng mắc cần tháo gỡ.',
    },
    {
      id: 'tpl_4',
      title: 'Lập báo cáo tiến độ tuần',
      shiftId: 'shift_3',
      priority: 'high',
      hours: 1.5,
      category: 'Dự án',
      defaultRepeat: 'weekly',
      tags: ['báo cáo'],
      description: 'Tổng hợp kết quả hoàn thành và đề xuất mục tiêu tuần mới.',
    },
    {
      id: 'tpl_5',
      title: 'Đối chiếu chứng từ & báo cáo tháng',
      shiftId: 'shift_2',
      priority: 'medium',
      hours: 2,
      category: 'Công việc chính',
      defaultRepeat: 'monthly',
      tags: ['định kỳ', 'tháng'],
      description: 'Rà soát số liệu tổng hợp cuối tháng và sao lưu hồ sơ.',
    },
    {
      id: 'tpl_6',
      title: 'Đọc tài liệu chuyên môn & tổng kết cuối ngày',
      shiftId: 'shift_4',
      priority: 'low',
      hours: 1,
      category: 'Học tập',
      defaultRepeat: 'daily',
      tags: ['tự học'],
      description: 'Ghi chú lại 2–3 ý chính và chuẩn bị việc cho sáng mai.',
    },
  ];

  function cloneDefaultTemplates() {
    return DEFAULT_TEMPLATES.map((t) => ({ ...t, tags: [...(t.tags || [])] }));
  }

  function createSeedData() {
    const U = WB.Utils;
    const today = U.todayKey();
    const nowDate = U.parseDateKey(today);
    const year = nowDate.getFullYear();
    const month = nowDate.getMonth();

    const tasks = [
      // Hôm nay (rải đều 4 ca)
      {
        id: U.uid('t'),
        title: 'Rà soát kế hoạch & mục tiêu trọng tâm trong ngày',
        date: today,
        shiftId: 'shift_1',
        status: 'done',
        priority: 'high',
        category: 'Công việc chính',
        hours: 0.5,
        tags: ['kế hoạch', 'hàng ngày'],
        description: 'Kiểm tra danh sách đầu việc ưu tiên, chốt lịch họp và phân bổ cho 4 ca.',
        createdAt: Date.now() - 3600000 * 5,
      },
      {
        id: U.uid('t'),
        title: 'Hoàn thiện báo cáo tiến độ dự án tuần này',
        date: today,
        shiftId: 'shift_1',
        status: 'done',
        priority: 'high',
        category: 'Dự án',
        hours: 2,
        tags: ['báo cáo', 'ưu tiên'],
        description: 'Tổng hợp số liệu KPI, cập nhật các hạng mục đã xong và rủi ro cần xử lý.',
        createdAt: Date.now() - 3600000 * 4,
      },
      {
        id: U.uid('t'),
        title: 'Họp đồng bộ với nhóm thiết kế & triển khai',
        date: today,
        shiftId: 'shift_2',
        status: 'in_progress',
        priority: 'high',
        category: 'Họp & Trao đổi',
        hours: 1.5,
        tags: ['họp', 'team'],
        description: 'Thống nhất lịch bàn giao giao diện và các điểm cần chỉnh sửa trước thứ 6.',
        createdAt: Date.now() - 3600000 * 3,
      },
      {
        id: U.uid('t'),
        title: 'Phản hồi email khách hàng & cập nhật hồ sơ',
        date: today,
        shiftId: 'shift_2',
        status: 'todo',
        priority: 'medium',
        category: 'Công việc chính',
        hours: 1,
        tags: ['khách hàng'],
        description: 'Trả lời 3 yêu cầu báo giá và gửi lại tài liệu hướng dẫn.',
        createdAt: Date.now() - 3600000 * 2,
      },
      {
        id: U.uid('t'),
        title: 'Kiểm tra chi phí và đối chiếu chứng từ tháng',
        date: today,
        shiftId: 'shift_3',
        status: 'todo',
        priority: 'medium',
        category: 'Công việc chính',
        hours: 1.5,
        tags: ['tài chính'],
        description: 'Rà soát hóa đơn đã thanh toán trong tuần.',
        createdAt: Date.now() - 3600000,
      },
      {
        id: U.uid('t'),
        title: 'Đọc tài liệu chuyên môn & ghi chú ý chính',
        date: today,
        shiftId: 'shift_4',
        status: 'todo',
        priority: 'low',
        category: 'Học tập',
        hours: 1,
        tags: ['tự học', 'kỹ năng'],
        description: 'Hoàn thành chương 4 và tóm tắt 3 điểm áp dụng thực tế.',
        createdAt: Date.now() - 1800000,
      },

      // Hôm qua
      {
        id: U.uid('t'),
        title: 'Chuẩn bị slide trình bày kế hoạch tháng mới',
        date: U.addDays(today, -1),
        shiftId: 'shift_1',
        status: 'done',
        priority: 'high',
        category: 'Dự án',
        hours: 2.5,
        tags: ['slide', 'kế hoạch'],
        description: 'Hoàn tất 12 slide kèm biểu đồ so sánh.',
        createdAt: Date.now() - 86400000,
      },
      {
        id: U.uid('t'),
        title: 'Trao đổi 1-1 với cộng sự về tiến độ module B',
        date: U.addDays(today, -1),
        shiftId: 'shift_2',
        status: 'done',
        priority: 'medium',
        category: 'Họp & Trao đổi',
        hours: 1,
        tags: ['1-1'],
        description: 'Tháo gỡ vướng mắc về dữ liệu đầu vào.',
        createdAt: Date.now() - 86400000,
      },
      {
        id: U.uid('t'),
        title: 'Dọn dẹp thư mục tài liệu & sao lưu dữ liệu',
        date: U.addDays(today, -1),
        shiftId: 'shift_3',
        status: 'done',
        priority: 'low',
        category: 'Cá nhân',
        hours: 0.75,
        tags: ['sao lưu'],
        description: '',
        createdAt: Date.now() - 86400000,
      },
      {
        id: U.uid('t'),
        title: 'Tổng kết nhật ký công việc trong ngày',
        date: U.addDays(today, -1),
        shiftId: 'shift_4',
        status: 'paused',
        priority: 'low',
        category: 'Cá nhân',
        hours: 0.5,
        tags: ['nhật ký'],
        description: 'Chuyển sang ghi bù vào sáng hôm sau.',
        createdAt: Date.now() - 86400000,
      },

      // 2 ngày trước
      {
        id: U.uid('t'),
        title: 'Khảo sát yêu cầu người dùng giai đoạn 2',
        date: U.addDays(today, -2),
        shiftId: 'shift_1',
        status: 'done',
        priority: 'high',
        category: 'Dự án',
        hours: 2,
        tags: ['nghiên cứu'],
        description: '',
        createdAt: Date.now() - 86400000 * 2,
      },
      {
        id: U.uid('t'),
        title: 'Lập bảng phân công lịch trực tuần',
        date: U.addDays(today, -2),
        shiftId: 'shift_2',
        status: 'done',
        priority: 'medium',
        category: 'Công việc chính',
        hours: 1,
        tags: ['lịch'],
        description: '',
        createdAt: Date.now() - 86400000 * 2,
      },

      // Ngày mai & ngày kia
      {
        id: U.uid('t'),
        title: 'Kiểm thử bản cập nhật mới trước khi bàn giao',
        date: U.addDays(today, 1),
        shiftId: 'shift_1',
        status: 'todo',
        priority: 'high',
        category: 'Dự án',
        hours: 2.5,
        tags: ['kiểm thử', 'bàn giao'],
        description: 'Chạy checklist toàn bộ quy trình chính.',
        createdAt: Date.now(),
      },
      {
        id: U.uid('t'),
        title: 'Gặp đối tác trao đổi hợp đồng quý mới',
        date: U.addDays(today, 1),
        shiftId: 'shift_2',
        status: 'todo',
        priority: 'high',
        category: 'Họp & Trao đổi',
        hours: 1.5,
        tags: ['đối tác'],
        description: 'Chuẩn bị phụ lục điều khoản và bảng giá.',
        createdAt: Date.now(),
      },
      {
        id: U.uid('t'),
        title: 'Ôn luyện tiếng Anh giao tiếp công việc',
        date: U.addDays(today, 1),
        shiftId: 'shift_4',
        status: 'todo',
        priority: 'low',
        category: 'Học tập',
        hours: 1,
        tags: ['ngoại ngữ'],
        description: '',
        createdAt: Date.now(),
      },
      {
        id: U.uid('t'),
        title: 'Tổng kết tuần & lên mục tiêu tuần kế tiếp',
        date: U.addDays(today, 2),
        shiftId: 'shift_3',
        status: 'todo',
        priority: 'medium',
        category: 'Công việc chính',
        hours: 1,
        tags: ['tổng kết'],
        description: '',
        createdAt: Date.now(),
      },
    ];

    // Thêm dữ liệu lịch sử rải rác trong năm hiện tại để chế độ Tháng / Năm / Dashboard sinh động
    const sampleTitles = [
      ['Đánh giá KPI định kỳ', 'Công việc chính', 'high'],
      ['Cập nhật quy trình vận hành', 'Dự án', 'medium'],
      ['Họp giao ban đầu tháng', 'Họp & Trao đổi', 'medium'],
      ['Học khóa quản lý thời gian', 'Học tập', 'low'],
      ['Rà soát kế hoạch tài chính', 'Công việc chính', 'high'],
      ['Tối ưu tài liệu nội bộ', 'Dự án', 'low'],
    ];

    for (let m = 0; m <= month; m++) {
      const daysInThisMonth = m === month ? Math.max(1, nowDate.getDate() - 3) : 24;
      const count = m === month ? 6 : 5;
      for (let k = 0; k < count; k++) {
        const dayNum = Math.max(1, Math.min(27, Math.floor(((k + 1) * daysInThisMonth) / (count + 1)) + 1));
        const dKey = `${year}-${U.pad(m + 1)}-${U.pad(dayNum)}`;
        if (dKey === today) continue;
        const tpl = sampleTitles[(m + k) % sampleTitles.length];
        const shiftIdx = (m + k) % 4;
        const doneChance = (m + k) % 5 !== 0;
        tasks.push({
          id: U.uid('t'),
          title: `${tpl[0]} (T${m + 1})`,
          date: dKey,
          shiftId: `shift_${shiftIdx + 1}`,
          status: doneChance ? 'done' : 'paused',
          priority: tpl[2],
          category: tpl[1],
          hours: [1, 1.5, 2, 2.5][(m + k) % 4],
          tags: ['định kỳ'],
          description: 'Dữ liệu mẫu giúp minh họa thống kê theo tháng và năm.',
          createdAt: U.parseDateKey(dKey).getTime(),
        });
      }
    }

    const notes = [
      {
        id: U.uid('n'),
        title: 'Nguyên tắc làm việc hiệu quả theo 4 ca',
        date: '',
        shiftId: '',
        color: 'amber',
        pinned: true,
        tags: ['nguyên tắc', 'năng suất'],
        content:
          '- [x] Ca 1 (Sáng): Ưu tiên 1–2 việc khó và quan trọng nhất khi đầu óc tỉnh táo\n' +
          '- [x] Ca 2 (Trưa/Chiều): Xử lý họp hành, trao đổi nhóm và email\n' +
          '- [ ] Ca 3 (Chiều tối): Rà soát tiến độ, hoàn tất việc còn dang dở\n' +
          '- [ ] Ca 4 (Tối): Đọc tài liệu nhẹ nhàng và chuẩn bị kế hoạch ngày mai',
        updatedAt: Date.now() - 3600000 * 6,
      },
      {
        id: U.uid('n'),
        title: 'Ghi chú họp nhanh hôm nay',
        date: today,
        shiftId: 'shift_2',
        color: 'sky',
        pinned: false,
        tags: ['họp', 'dự án'],
        content:
          '• Chốt mốc kiểm thử vào sáng ngày mai (Ca 1).\n' +
          '• Bổ sung báo cáo tỷ lệ hoàn thành theo từng ca làm việc.\n' +
          '- [ ] Gửi biên bản họp cho các thành viên trước 17:00\n' +
          '- [ ] Xác nhận lịch gặp đối tác',
        updatedAt: Date.now() - 3600000 * 2,
      },
      {
        id: U.uid('n'),
        title: 'Danh sách ý tưởng cải tiến tháng này',
        date: today,
        shiftId: '',
        color: 'sage',
        pinned: true,
        tags: ['ý tưởng'],
        content:
          '- [ ] Chuẩn hóa mẫu báo cáo tuần để tiết kiệm 30 phút mỗi thứ 6\n' +
          '- [ ] Tạo thói quen tổng kết 10 phút vào cuối Ca 4\n' +
          '• Lưu ý xuất file JSON sao lưu dữ liệu vào cuối mỗi tháng.',
        updatedAt: Date.now() - 3600000,
      },
    ];

    const dailyNotes = {};
    dailyNotes[today] =
      'Trọng tâm hôm nay:\n• Hoàn thành báo cáo tuần trong Ca 1.\n• Chốt lịch bàn giao khi họp Ca 2.\n• Dành 1 tiếng buổi tối đọc sách chuyên môn.';

    return {
      version: 1,
      theme: 'light',
      shifts: cloneDefaultShifts(),
      tasks,
      notes,
      dailyNotes,
      taskTemplates: cloneDefaultTemplates(),
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createSeedData();
        saveData(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      return {
        version: 1,
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        shifts: Array.isArray(parsed.shifts) && parsed.shifts.length === 4 ? parsed.shifts : cloneDefaultShifts(),
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        dailyNotes: parsed.dailyNotes && typeof parsed.dailyNotes === 'object' ? parsed.dailyNotes : {},
        taskTemplates: Array.isArray(parsed.taskTemplates) ? parsed.taskTemplates : cloneDefaultTemplates(),
      };
    } catch (e) {
      console.warn('Không thể đọc localStorage, dùng dữ liệu mặc định:', e);
      return createSeedData();
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Lỗi khi lưu dữ liệu vào localStorage:', e);
    }
  }

  function createEmptyData(currentShifts, currentTheme, currentTemplates) {
    return {
      version: 1,
      theme: currentTheme || 'light',
      shifts: Array.isArray(currentShifts) && currentShifts.length === 4 ? currentShifts : cloneDefaultShifts(),
      tasks: [],
      notes: [],
      dailyNotes: {},
      taskTemplates: Array.isArray(currentTemplates) ? currentTemplates : cloneDefaultTemplates(),
    };
  }

  WB.Storage = {
    STORAGE_KEY,
    DEFAULT_SHIFTS,
    DEFAULT_TEMPLATES,
    cloneDefaultShifts,
    cloneDefaultTemplates,
    createSeedData,
    createEmptyData,
    loadData,
    saveData,
  };
})(window.WorkBook = window.WorkBook || {});
