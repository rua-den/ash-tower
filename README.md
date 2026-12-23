# ASH TOWER · Sài Gòn

[Chơi bản web](https://ash-tower.kans-3029.chatgpt.site) · [Kế hoạch phát triển](PLAN.md)

**v0.3** mở đầu trên sân thượng. Quay lại phía sau và hạ bốn zombie. Tháp trong cảnh mở đầu là tranh nền, lối vào tháp thuộc mốc tiếp theo.

## Chạy thử

Từ thư mục gốc, chạy `python3 -m http.server 8000` và mở http://localhost:8000/. Game dùng ES modules và bản Three.js đi kèm. Chạy `npm test` với Node.js 22 trở lên để kiểm tra logic, không cần cài thêm thư viện.

- PC dùng WASD, Shift chạy, Space né. Bấm vào sân một lần rồi rê chuột để xoay. Esc tạm dừng. Chuột trái hoặc J chém thường, chuột phải hoặc K chém xoáy.
- Điện thoại nên cầm ngang. Dùng cần trái, vuốt phần trống bên phải và chạm nút hành động.

## Tìm mã nguồn

| Đường dẫn | Chức năng |
| --- | --- |
| index.html và styles/ | HUD, nút cảm ứng, menu |
| src/main.js | Khởi tạo, thời gian, trạng thái trận và thứ tự cập nhật |
| src/core/ | Hình học dùng chung, toán và âm thanh |
| src/actors/ | Bộ xương, trang bị, dáng đi và IK |
| src/input/ | Phím, chuột, Pointer Lock và cảm ứng |
| src/world/ | Bầu trời, sân thượng và biên di chuyển |
| src/combat/ | Tầm đánh, thời gian vung kiếm và AI zombie |
| src/vfx/ | Vệt kiếm, tia lửa, bụi và tro |
| src/render/ | Camera và bộ vẽ CPU dự phòng |
| assets/environment/ | Tranh nền Sài Gòn được tạo cho prototype |
| vendor/ | Three.js r169 và phần mã Eteru đã điều chỉnh |
| tests/ | Kiểm thử bằng node:test |

## Hiệu ứng

Hoạt ảnh và vệt kiếm dùng chung hàm swing. Sát thương do hitPower tính riêng. Khi thay VFX, kiểm tra cả hai mức chi tiết và giữ nguyên vùng đánh. Chế độ cảm ứng hoặc CPU dùng 18 đoạn mỗi dải và 76 hạt dùng lại. Chế độ đầy đủ dùng 36 đoạn và 158 hạt.

[Three.js](vendor/three/LICENSE.txt) dùng MIT. Hàm dựng cung trong [arc.js](vendor/eteru/arc.js) được điều chỉnh từ [ribbonSlash.js của SunneV](https://github.com/SunneV/Eteru-ThreeJS-VFX/blob/main/src/blocks/combat/ribbonSlash.js). Xem [Apache 2.0](vendor/eteru/LICENSE) và [NOTICE](vendor/eteru/NOTICE). Game không tải trình biên tập, nhạc hay kho preset Eteru.
