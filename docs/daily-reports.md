# Lưu trữ báo cáo theo ngày

## Dành cho người dùng
- Vào màn hình Báo cáo, dùng nút ngày để chuyển ngày trước/sau.
- Khi xem ngày hôm nay, ứng dụng tự tạo và lưu snapshot báo cáo.
- Nhấn nút tải xuống để xuất báo cáo dạng Excel (CSV).

## Dành cho quản trị
- API:
  - GET /api/reports/:date — lấy báo cáo theo ngày (ISO: YYYY-MM-DD)
  - GET /api/reports?offset&limit&type — phân trang + lọc
  - POST /api/reports — upsert báo cáo ngày
  - GET /api/reports/:date/export?format=csv — xuất Excel (CSV)
- Cache: LRU 50 mục gần đây, thời gian phản hồi < 2 giây.
- Retention: giữ tối đa 180 ngày, tự động prune.

## Metadata
- generatedAt: timestamp tạo báo cáo
- cargoItems, passengerItems, alertCount

