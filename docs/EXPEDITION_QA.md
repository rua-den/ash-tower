# Tuyến 09: báo cáo kiểm thử

**Mốc gốc:** tuyến 08, `1f1aa2fe931d1e8723f5eb7325084e37a24ebd0d`. Bản mở rộng dùng cùng `index.html`, renderer, input, chiến đấu và khóa save; các URL thử không ghi đè chiến dịch. Không đưa test hook, lệnh hạ boss hoặc cấp thưởng vào game.

## Kết quả Linux

- `npm test`: **117/117** (109 bài cũ, 8 bài mới). Có kiểm save cũ/chống bỏ qua boss, trang bị/tốn mana, rút sớm và quay lại, cả ba hệ sinh thái và phần thưởng theo ngày, luyện/rèn/mở đài rồi tải lại, vỡ tầng/chống nhân thưởng. Đường chết dùng checkpoint cùng tầng, không đánh dấu boss đã hạ hoặc cộng lõi. Test logic không thay cho hướng dẫn đánh boss bằng người chơi.
- Chromium 640×360: vào từ HUB, mở phòng tập, dùng Q, chuyển 1P/3P, quay lại không đổi save chính. Cả sáu lượt thử boss/rừng/ngập/bào tử/đài/vỡ tầng đều load, cập nhật HUD và nhận lệnh đánh.
- **Một chuỗi chơi qua giao diện, không sửa tọa độ, máu hoặc save:** mở trận Chủ Chuông 72 HP ở Điện Chuông, cầm AK047, bắn/nạp và nhảy khi có nhắc, kích hoạt pha cuồng nộ rồi hạ boss; dùng WASD đi nhặt Âm Xoa, tới khe ấn, bấm E vào rừng, dùng cáp rút sớm về sân thượng. Đầu chuỗi dùng chế độ thử có đủ vũ khí tuyến trước; không phải chơi từ mái nhà ban đầu.
- **Các checkpoint kiểm riêng:** save cũ sau boss, nhặt vũ khí rồi chuyển tầng; lượt đã thắng Cổ Thụ nhặt lõi một lần, rèn, tải lại còn vũ khí thức tỉnh và Hổ phách, mở đài. Các ca này dùng bản lưu kiểm thử đặt sẵn, không tính là một chuyến đánh liên tục từ đầu đến cuối.
- Chromium 390×844 mô phỏng cảm ứng: đổi góc nhìn, tấn công, vào cài đặt, bật FPS và trở lại. Cả Canvas CPU và WebGL phần mềm SwiftShader đều hoàn thành smoke, không lỗi JS/console nghiêm trọng. Đơn cử CPU 22 FPS/46,4 ms; SwiftShader 3 FPS/333,3 ms/36 draw calls. Đây là **số tức thời trên compute**, không đại diện cho điện thoại hoặc FPS ổn định.

## Chạy lại

```sh
npm test
# Tùy chọn cho người phát triển: cần Playwright và Chromium đã cài.
# Trỏ CHROMIUM vào executable của máy; không cài thêm dependency cho game.
CHROMIUM=/path/to/chromium FIGHT=1 node tools/browser-expedition.cjs
CHROMIUM=/path/to/chromium WEBGL=1 node tools/browser-expedition.cjs
```

Dùng demo hoặc localhost trong trình duyệt độc lập để thử tay. Máy GPU thật: bật FPS ở HUB, cùng đường và góc nhìn, so VFX bật/tắt; đo trận bốn quái và di chuyển trong hẻm. Việc chưa nghiệm thu: 60 FPS PC/30 FPS điện thoại; độ chính xác thao tác nhiều ngón, pose vũ khí; cảm giác/balance của người chơi; thời lượng 10–15 phút từ bản lưu trắng đến khi mang chiến lợi phẩm về. Bản 0.8 là phạm vi gameplay đã nối, **không phải** chứng nhận tất cả các chỉ tiêu thực địa đã PASS.
