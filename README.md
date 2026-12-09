# Sổ Tay Công Việc (4 Ca Làm Việc)

Ứng dụng web sổ tay ghi chép và theo dõi công việc hàng ngày theo **4 ca làm việc tùy chỉnh**, hỗ trợ xem theo **Ngày / Tuần / Tháng / Năm**, bộ lọc nâng cao, **Dashboard thống kê** trực quan và **Sổ Ghi Chú** tích hợp checklist.

## Cách mở ứng dụng

Ứng dụng chạy hoàn toàn thuần HTML/CSS/JavaScript, **không cần cài đặt thư viện hay máy chủ**:

1. Mở trực tiếp tệp `index.html` bằng trình duyệt bất kỳ (Chrome, Edge, Firefox...).
2. Mọi dữ liệu công việc, cấu hình 4 ca và ghi chú được lưu tự động trên `localStorage` của trình duyệt.
3. Bạn có thể dùng mục **Cài đặt & Dữ liệu** ở góc dưới bên trái để **Xuất / Nhập file JSON** sao lưu bất cứ lúc nào.

## Tính năng chính

- **4 ca làm việc tùy chỉnh**: Đổi tên ca, khung giờ bắt đầu/kết thúc (hỗ trợ cả ca đêm qua 00:00) và màu sắc đại diện. Tự động hiển thị ca đang diễn ra theo giờ hiện tại.
- **4 chế độ thời gian + Danh sách**:
  - **Ngày**: Chia rõ 4 bảng ca làm việc kèm thanh tiến độ từng ca và khung **Ghi chú nhanh trong ngày** tự động lưu.
  - **Tuần**: Ma trận 7 ngày (T2–CN) × 4 ca làm việc, thêm việc trực tiếp vào từng ô ca/ngày.
  - **Tháng**: Lịch tháng hiển thị 4 thanh màu đại diện cho 4 ca mỗi ngày, xem nhanh công việc và dấu hiệu có ghi chú.
  - **Năm**: Bản đồ nhiệt năng suất 365 ngày (nhấn trực tiếp từng ô ngày để mở sổ ngày đó) + 12 thẻ tổng hợp theo tháng.
  - **Danh sách**: Bảng tổng hợp toàn bộ công việc phù hợp bộ lọc.
- **Bộ lọc đa chiều**: Tìm kiếm từ khóa, lọc theo Ca làm việc, Trạng thái, Mức độ ưu tiên và Danh mục.
- **Dashboard Thống kê**: Chọn phạm vi Hôm nay / Tuần này / Tháng này / Năm nay / Toàn bộ với KPI, biểu đồ tiến độ theo thời gian, biểu đồ Donut trạng thái, hiệu suất 4 ca, phân bổ danh mục và nhận xét nhanh.
- **Sổ Ghi Chú**: Ghi chú gắn ngày/ca hoặc ghi chú tự do, chọn màu giấy, ghim lên đầu, hỗ trợ checklist `- [ ]` bấm tích chọn trực tiếp.
- **Chế độ Sáng / Tối** và **phím tắt nhanh** (`N`, `/`, `1`–`4`, `D`, `G`, `Esc`).
