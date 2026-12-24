# ASH TOWER · Đọc đòn, ra đòn và nhận biết kết quả

**24/12/2026 · Kế hoạch đề xuất sau hai lượt đánh giá kỹ thuật.** Mốc khảo sát [main 0d12e8c](https://github.com/rua-den/ash-tower/tree/0d12e8cdcc52414da7766be83e8a012dd92bba20). Phạm vi là tài liệu. Các thay đổi dưới đây chưa được triển khai.

**Quyết định đề xuất** — Giữ Three.js, thử trước với Thợ Rèn ở `?map=boss-lo`, rồi kiểm tra hai Thợ Học Việc ở `?map=tang-5`. Đích đầu tiên là người chơi có thể vừa di chuyển vừa bắn, đọc đúng hướng búa và hiểu vì sao mình mất máu hoặc né thành công. [PLAN.md](../PLAN.md) vẫn là lộ trình nội dung. Đề nghị hoàn tất P0 trước khi nhân rộng mẫu đòn cho boss tầng 5.

## 1. Căn cứ và giới hạn

| Bằng chứng tại mốc khảo sát | Hệ quả và mức chắc chắn |
|---|---|
| [Điều khiển](../src/input/controls.js#L67-L80) dùng cờ bắn chung. Gọi handler với ngón 11 giữ bắn rồi ngón 22 nhấc hoặc bị hủy, cả hai lần trạng thái bắn chuyển từ bật sang tắt. | Tái hiện được bằng Node với DOM giả. Cần thử chuỗi sự kiện thật trên điện thoại. |
| [Búa](../src/combat/smith.js#L36-L66) gọi burst loại perfect trước khi xét trúng. Ở 168 và 84 HP, mô phỏng 60 bước/giây đều ghi nhận perfect khi đứng chịu 30 sát thương lẫn khi chạy ra ngoài. | Xác nhận dùng chung hình ảnh. Không có nghĩa game cộng thưởng né hoàn hảo khi trúng đòn. |
| [Thông báo](../src/world/guide.js#L16-L21) dùng một ô và đồng hồ thực. [Cảnh báo](../src/main.js#L1004-L1007) tồn tại 0,85 giây trong khi búa lấy đà 1,22 hoặc 1,06 giây. | Chữ có thể mất sớm 370 hoặc 210 ms, còn có thể bị ghi đè. Vạch sàn vẫn có đồng hồ riêng theo đòn. |
| [Pose quái](../src/actors/motion.js#L60-L85) phân biệt lao và sóng chuông, chưa phân biệt ba thế búa. [Âm thanh](../src/core/audio.js) dùng cùng dạng sóng, [nhiều súng](../src/main.js#L872-L876) chung tín hiệu. | Đây là hạn chế biểu đạt trong mã. Mức độ người chơi nhầm cần đo. |
| Test main đạt 132/132. [Nhánh săn lõi fd69769](https://github.com/rua-den/ash-tower/tree/fd697691f97c9832b50016778d7a5e87cff73d08) đạt 134/134 riêng. | Chưa kiểm thử sau tích hợp. Chưa đo FPS máy thật, nghe bản phối hay chấm độ cuốn qua người chơi. |

## 2. Thứ tự triển khai và nghiệm thu

### P0.1 · Giữ thao tác và ưu tiên cảnh báo

- **Input** — Theo dõi pointerId sở hữu nút bắn. Nhấc, hủy hoặc mất capture của ngón khác không được ngắt bắn. Nhả đúng ngón phải dừng. Reset khi pause, mất focus và mở lại HUB. Giữ các đường nhập phím J và chuột độc lập. Kiểm tra trường hợp mất capture cũ sau lần nhấn mới.
- **HUD** — Giữ thanh HP, nhãn cuồng nộ, số đạn/MP và hồi chiêu hiện có. Dành một dòng sát thanh boss cho hướng né, để nhặt đồ và thiếu mana ở ô thông báo thường. Dòng này vẫn hoạt động khi thanh boss ẩn ở Cầu Băng. Không đặt chữ lên tâm ngắm. Cảnh báo tồn tại theo thời gian lấy đà còn lại, dừng cùng pause, xóa khi đòn bị ngắt, boss chết, hồi sinh hoặc đổi khu.
- **Nhiều nguồn** — Hiện hướng của đòn sắp chạm nhất, giữ tất cả vạch sàn. Khi hai hướng cùng lúc có thể mâu thuẫn, ưu tiên sơ đồ vùng nguy hiểm thay cho hai mệnh lệnh né. Hướng dẫn dựa trên trục sàn và góc nhìn, thử cả khi quay camera 90°.
- **Đạt khi** — A giữ bắn, B kéo cần, C xoay camera. Nhả B hoặc C vẫn bắn, nhả A thì dừng. Lặp với cancel và mất capture. Kiểm tra thêm chuột, J, pause giữa đòn, loot và cảnh báo thiếu MP đồng thời. Không có nút giao nhau hoặc bị che ở 360×800, 800×360 và 1366×768 CSS px.

### P0.2 · Bảng pose Thợ Rèn và nhịp tác động

Vẽ chín hình đen trắng trước khi chỉnh rig, mỗi hàng một đòn. Khóa máy quay theo góc gameplay, giữ tỷ lệ búa, chiều dài tay và điểm nắm. Dùng [mẫu nhân vật](art/hero/survivor-check.png) làm mốc tỷ lệ người chơi. Duyệt bóng dáng khi tắt hạt và vạch sàn trong bản kiểm tra mỹ thuật.

| Đòn | Lấy đà | Chạm | Thu thế |
|---|---|---|---|
| Dọc | Hai tay nâng cao, vai khép, trọng tâm lùi | Hạ gối, bổ thẳng trước chân, đường dọc chạy ra xa | Giữ đầu búa thấp rồi kéo về |
| Ngang | Vặn thân, một búa mở rộng sang hông | Hông dẫn vai, quét ngang thấp, chân trụ giữ đất | Búa đi quá thân, vai trả về sau hông |
| Chữ thập | Hai tay mở chữ V, hạ trọng tâm | Hai búa giáng đồng thời, hai trục cùng sáng | Dừng ở thế rộng rồi thu hai tay |

- Chốt trục từ trạng thái long/wide ở đầu đòn, lưu cả thời lượng ban đầu. Khi máu qua 84 giữa đòn, hình và vùng trúng của đòn đang chạy phải giữ nguyên. Đồng bộ động tác với lúc giải quyết sát thương, không đợi animation gọi damage. Pose tiếp xúc phải nhìn thấy ở khung hiển thị kế tiếp kể cả khi một khung chạy nhiều bước mô phỏng. Giữ cờ chạm tới khi [flushPoses](../src/main.js#L669-L687) xử lý, bỏ qua giới hạn cập nhật quái xa trên mobile ở khung đó. Thợ Học Việc dùng biến thể một búa cho hai hướng cơ bản.
- Giữ [nhịp kiếm](../src/combat/rules.js) hiện tại làm đối chứng. Chém thường chạm sau khoảng 171 ms, xoáy sau 340 ms. Kiểm tra [thân người](../src/actors/survivor.js), [tay góc nhìn thứ nhất](../src/render/hands.js) và vệt kiếm theo cùng mốc. Không đổi hitbox để che lệch hình.
- **Đạt khi** — Có bảng 3×3 và clip 1×, 0,25× ở góc thứ nhất và thứ ba. Log 30/60/120 Hz chứng minh mỗi đòn giải quyết đúng một lần, trục không đổi khi chuyển pha. Ghi riêng độ lệch hình thực tế và thời điểm phát lệnh.

### P0.3 · VFX và SFX theo kết quả

| Sự kiện | Hình ảnh | Âm thanh đề xuất |
|---|---|---|
| Khóa hướng | Viền ngoài cố định theo vùng trúng, vạch trong thu dần theo thời gian còn lại | Tiếng kim loại kéo căng một lần khi khóa |
| Búa chạm, kể cả trượt | Bụi ngắn chạy theo trục, không vẽ vòng thành công | Một tiếng nện trầm tại điểm chạm |
| Người chơi trúng | Giữ phản hồi mất HP, chỉ hướng nguồn đòn | Tiếng va đục, phân biệt với tiếng búa |
| Né hoàn hảo | Vòng xanh khép quanh người chơi, biểu tượng riêng | Tiếng kim loại sáng, ngắn |
| Lần trúng thứ ba liên tiếp cùng mục tiêu bằng Tinh Tú | Tia hình sao ở mục tiêu | Tiếng vỡ sắc, khác tiếng né |
| Sét lan hoặc nổ lan | Nhánh nối hoặc sóng lan từ tâm nổ | Một âm chính mỗi lần khai hỏa, gộp phản hồi trúng nhiều mục tiêu |

Dùng callback hiện có. Truyền nguồn, trục và thời lượng vào đầu đòn, cập nhật HUD theo trạng thái nguồn. Tách loại hiệu ứng ở [Smith](../src/combat/smith.js), [Eclipse](../src/combat/eclipse.js), [Conductor](../src/combat/conductor.js), [shoot và perfect](../src/main.js) rồi ánh xạ tại [effects](../src/vfx/effects.js) và [response](../src/vfx/response.js). Chỉ callback né thành công phát vòng né. Giữ vệt kiếm lấy từ vị trí vũ khí và tái sử dụng bộ đệm hạt.

**Đạt khi** — Trượt, trúng, nhảy qua, né thường và né hoàn hảo đều có test riêng. Chỉ ca cuối có đúng một tín hiệu thành công. Lệnh hình và âm phát trong bước xử lý tương ứng. Đo độ trễ phát thực trên thiết bị. VFX tối giản, tắt tiếng và ảnh xám vẫn phân biệt được nguy hiểm với thành công. Thử đồng thời hai đòn và súng lan, cảnh báo không bị tiếng trúng lặp lấn át. Lưu âm lượng và mute qua tải lại, xử lý được trường hợp trình duyệt chặn lưu.

### P1 · Thử đổi vũ khí và cân bằng

1. Trên cảm ứng, nút hiện tại có thể cần chín lần chạm khi đủ mười món. So sánh vòng chọn hiện tại với nút trở lại vũ khí trước. Đo thời gian đổi và số lần chọn nhầm cho hai bài A→B→A và A→món bất kỳ. Chỉ thử giữ để mở bộ chọn có hủy nếu bài thứ hai còn chậm. Giữ phím số.
2. Lặp trận Thợ Rèn với kiếm, AK047, Tinh Tú và Nhật Thực. Tách đứng yên, nhảy đều, nhảy theo đòn và né chủ động. Giữ cùng góc ngắm, tài nguyên đầu trận và khoảng cách trong từng cặp. Đổi thứ tự thử, đo cả hai pha, ghi thời gian hạ boss, HP mất, số phát trượt, lần hồi sinh và tài nguyên còn lại. Tách bài dọn nhóm để đánh giá súng lan.
3. Mốc 9,9 giây của Tinh Tú là quan sát từ một mô phỏng giữ bắn ở vị trí xuất phát. Chưa đủ căn cứ giảm sức mạnh. Nếu nhảy đều hiệu quả ngang né có chủ đích qua nhiều cự ly, thử thay nhịp búa có báo trước. Nếu cận chiến vẫn kém, thử riêng cửa sổ phản công sau né rồi mới cân nhắc combo kết thúc. Mỗi lượt chỉ đổi một biến.

### P2 · Thử săn lõi và quyết định công nghệ

Tách thử thanh phá thế khỏi phần thưởng săn lõi. Đối chiếu save cũ, hành trình tới tầng 5, điều khiển và bảng boss trước khi ghép nhánh. Thử lựa chọn mang một lõi về hoặc đánh tiếp để lấy hai lõi. Ghi tỷ lệ tự chọn chơi lại, lý do rút lui và số lần hiểu sai phần thưởng. Không quy thành công của vòng thưởng cho cảm giác đánh.

Giữ HTML/CSS cho HUD và Three.js cho trận mẫu. Đo cùng cảnh, thiết bị, trình duyệt và độ phân giải, ba lượt 60 giây sau làm nóng. Lưu p50/p95 thời gian khung hình, draw calls, tỷ lệ render thực và tình trạng WebGL hay CPU. Mục tiêu thử nghiệm p95 ≤ 33,3 ms trên điện thoại và ≤ 16,7 ms trên laptop tham chiếu. Nếu hụt, tách chi phí DOM, animation và render trước. Chỉ thử một cảnh đối chiếu Godot nếu đã tối ưu mà vẫn hụt hoặc thời gian sản xuất animation trở thành trở ngại đo được.

## 3. Cách duyệt

Mỗi PR ghi SHA, thiết bị, trình duyệt, camera, mức VFX và âm lượng. Đính kèm test, clip cùng tình huống trước/sau và lỗi còn lại. Thử thăm dò với 5 người chưa biết đòn, đảo thứ tự bản cũ/mới. Cho xem mỗi thế một lần trước khi chạm, ghi hướng họ dự đoán và kết quả họ nhận ra sau đòn. Mục tiêu nội bộ là ít nhất 4/5 nhận đúng từng thế. Báo số đếm gốc và lỗi theo từng người ẩn danh. Mẫu nhỏ chỉ dùng để phát hiện chỗ cần sửa.

**Đánh giá chéo** — Người phụ trách ban đầu ưu tiên cân bằng và ghép Hunt. Advisor ưu tiên lỗi đa chạm, đọc hướng búa và phân biệt tín hiệu. Sau khi tái hiện hai lỗi, cả hai ưu tiên sửa phản hồi trước khi đổi sát thương. Hoãn bộ chọn giữ chạm và kiến trúc sự kiện chung đến khi có nhu cầu rõ. Đây là đánh giá kỹ thuật của hai tác nhân AI, chưa có kết quả chơi thử từ người dùng.


## Phụ lục · Tái hiện trên mốc 0d12e8c

Chạy riêng từng khối bằng Node 24 từ thư mục gốc. Hai đoạn gọi thẳng handler và logic búa, không dựng hình hay phát âm thanh. Đây là cách quan sát hành vi cũ để viết test hồi quy.

**Đa chạm** — Cả hai dòng in true rồi false. Sau sửa, cả hai phải giữ true tới khi ngón 11 thả.

```sh
node --input-type=module <<'JS'
const events = {}, nodes = {}
globalThis.window = {addEventListener(k, fn) { events[k] = fn }}
globalThis.document = {addEventListener() {}}
const $ = id => nodes[id] ??= {setPointerCapture() {}, style:{}}
const {bindControls} = await import(process.cwd() + '/src/input/controls.js')
const c = bindControls({canvas:{}, $, keys:{KeyJ:false}, action() {}})
for (const k of ['pointerup','pointercancel']) {
  $('#hit').onpointerdown({pointerId:11})
  const before = c.firing
  events[k]({pointerId:22, button:0})
  console.log(k, before, c.firing)
}
JS
```

**Búa** — Cột thứ hai là độ dịch theo mỗi trục. Khi đứng yên, log có perfect và 30. Dịch chéo 2 m mỗi trục vẫn có perfect dù không mất HP. Không ca nào gọi callback dodge.

```sh
node --input-type=module <<'JS'
import {hammer} from './src/combat/smith.js'
for (const hp of [168,84]) for(const x of [0,2]){
  const lane = () => ({position:{},scale:{set(){}}})
  const a = {hp,wind:0,cd:0,boss:true,long:lane(),wide:lane(),
    warning:{position:{set(x,y,z){Object.assign(this,{x,y,z})}}}}
  const hero = {p:{x:0,z:2172}}, log=[]
  const step = () => hammer(a,6,1/60,hero,0,(_,n)=>log.push(n),
    ()=>log.push('dodge'),{burst:(_,kind)=>log.push(kind)},msg=>log.push(msg))
  step()
  hero.p.x += x
  hero.p.z += x
  for(let i=0; i<120 && a.wind>0; i++) step()
  console.log(hp,x,log)
}
JS
```
