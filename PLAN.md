# ASH TOWER · Kế hoạch phát triển

Cập nhật ngày 23/12/2026, phiên bản 0.3. [Bản chơi thử](https://ash-tower.kans-3029.chatgpt.site) · [Cách chạy và sơ đồ source](README.md)

## Trải nghiệm đích

Người chơi đứng trên mái nhà nhìn tháp giữa Sài Gòn, xuống hẻm tìm vật tư, đi qua cổng, săn quái rồi chọn mang đồ về hay leo tiếp. Camera sau lưng, hành động trực tiếp trên PC và điện thoại. Thành phố giữ chất đời thường qua nhà ống, bồn nước, xe máy, quán xá và mưa ngập. Câu chuyện tập trung vào sinh tồn, đồng đội và bí ẩn của tháp. Không có tuyến chính trị.

## Tiến độ thực tế

| Mốc | Đã có | Còn phải xác minh |
| --- | --- | --- |
| 0.1 | Sân thượng 3D, bối cảnh tháp, bốn zombie, thắng/thua, chơi lại | Tháp và khu phố hiện là phông cảnh |
| 0.2 | Rig khớp cứng, IK chân, camera tự do, điều khiển chuột và cảm ứng | Thử thao tác đa điểm trên máy thật |
| 0.3 | Chia module, ghép vệt chém thường và xoáy, bụi né, tia trúng đòn, tro khi hạ quái | Đo WebGL 2 trên PC và điện thoại |

Đã thử trận v0.3 bằng bộ vẽ CPU trong trình duyệt, thắng 4/4 và còn 40 HP. Sáu test tự động kiểm tra vùng đánh, giới hạn sân, tro và vòng đời hiệu ứng. Chưa xác nhận FPS thiết bị thật.

## Các mốc đề xuất

1. **0.4 · Hoàn thiện trận sân thượng.** Chỉnh hướng vệt theo gốc và mũi kiếm, thêm tín hiệu trước cú vồ và hiệu ứng né đúng lúc. Thử ở 30, 60 và 120 FPS. Kiểm tra mỗi lần vung chỉ gây sát thương một lần cho từng mục tiêu, né thoát cú vồ, Esc thả chuột và vuốt đồng thời với di chuyển không mất input. Đo thời gian khung hình và số lệnh vẽ trước và sau khi bật VFX. Mục tiêu 60 FPS trên PC và 30 FPS trên điện thoại thử nghiệm.
2. **0.5 · Đường xuống phố.** Mở cửa sân thượng, cầu thang, một hẻm và cửa hàng. Thêm va chạm camera, vật tư, ba lô giới hạn và điểm trú. Đạt khi đi từ mái nhà xuống phố, nhặt đồ và quay lại mà camera không xuyên tường, tải lại vẫn giữ đồ.
3. **0.6 · Cổng và tầng đầu.** Làm cổng 3D có thể tiếp cận, một tầng rừng nhiệt đới, quái phục kích và boss. Người chơi có thể rút về an toàn hoặc đánh boss lấy lõi. Mục tiêu một lượt 10–15 phút từ mái nhà đến lúc mang chiến lợi phẩm về. Thử cả chết, rút sớm và thắng.
4. **0.7 · Hệ sinh thái.** Dùng dữ liệu địa hình, mùa và dịch bệnh hư cấu để chọn quái, hành vi, chiến lợi phẩm. Thử ba tình huống bên dưới với cùng bản đồ, sau đó kiểm tra khu vực hồi phục khi sự kiện kết thúc.
5. **0.8 · Tiến trình leo tháp.** Chế tạo trang bị, tăng kỹ năng qua sử dụng, thức tỉnh năng lực và mở tầng kế tiếp. Thử dùng lõi nâng cấp vũ khí, lưu, tải lại và vào tầng mới. Sau đó mới thử sự kiện vỡ tầng theo chu kỳ bảy ngày trong game.

## Ba tình huống cho mốc 0.7

| Khu vực | Điều kiện | Thay đổi người chơi nhận thấy |
| --- | --- | --- |
| Hẻm nhà ống | Mùa khô | Zombie chạy và chuột biến dị áp sát theo tiếng động. Mái hiên là đường né |
| Hẻm ven kênh | Mùa mưa, ngập | Thủy quái phục kích ở vùng nước sâu, lối đi trên cao an toàn hơn |
| Chung cư | Dịch Bào Tử Đen | Nấm lan giữa các phòng, nhện chiếm cầu thang. Hạ ổ nguồn để mở lại lối đi |

## Cách thử hiệu ứng mới

Giữ logic sát thương riêng với hình ảnh. Đánh dấu nguồn, phiên bản, giấy phép và thay đổi cho từng phần lấy từ Eteru. Studio dùng Three.js r187 trong khi game đang dùng r169. Kiểm tra từng module với renderer hiện có trước khi cân nhắc nâng phiên bản. Ưu tiên hiệu ứng có thể tắt hoặc hạ chi tiết mà người chơi vẫn đọc được đòn đánh.
