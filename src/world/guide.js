import { region, habitat, isSurge } from './expedition.js'
import { atGate, inTower } from './threshold.js'
import { aboard, underground, onRail } from './transit.js'
import { inside, gate } from './depot.js'
import { base, stairs, items, distance, beacon, pier } from './route.js'
export function guide($, route, hero, play, surround = false) {
  const fine = matchMedia('(pointer:fine)')
  function write(el, text) {
    if (el.textContent !== text) el.textContent = text
  }
  const { state: s } = route
  const label = $('#goal'),
    hint = $('#note'),
    btn = $('#use'),
    slots = $('#slots'),
    marker = $('#pointer')
  let message = '',
    until = 0
  const notify = (msg, seconds = 1.7) => {
    message = msg
    until = performance.now() + seconds * 1000
  }
  function interact() {
    const o = route.nearby(hero.p)
    const msg = route.use(hero.p)
    if (msg) {
      play(o === base ? 960 : 660, 0.32, 0.22)
      if (o === base) {
        hero.hp = 100
        route.save(hero.p)
      }
      notify(s.saved ? msg : 'Chưa lưu được trên trình duyệt này')
    }
  }
  function update(left, yaw, awake, mouseActive) {
    const p = hero.p,
      o = route.nearby(p),
      target = route.target(p)
    const area = region(p),
      x = s.expedition
    if (area !== 'forest' && area !== 'crown')
      write(
        $('#zone'),
        onRail(p)
          ? underground(p)
            ? aboard(p)
              ? inTower(p)
                ? 'TẦNG 01　/　ĐIỆN CHUÔNG'
                : atGate(p)
                  ? 'TUYẾN 08　/　GA CHÂN THÁP'
                  : 'TUYẾN 07　/　TÀU ĐÊM'
              : 'TUYẾN 06　/　HẦM TÀU ĐIỆN'
            : 'TUYẾN 05　/　GA MƯA'
          : inside(p)
            ? 'BẾN ĐÈN　/　KHO 47'
            : p.z > 68
              ? 'BẾN ĐÈN　/　TRẠM TÍN HIỆU'
              : p.z > 59
                ? 'BẾN ĐÈN　/　CẦU GỖ'
                : p.z > 43
                  ? 'SÀI GÒN　/　BẾN ĐÈN'
                  : p.z >= 36
                    ? 'HẺM 17　/　TẠP HÓA'
                    : p.z > 20
                      ? 'SÀI GÒN　/　HẺM 17'
                      : p.z > 12
                        ? 'HẺM 17　/　CẦU THANG'
                        : 'SÀI GÒN　/　SÂN THƯỢNG',
      )
    const success = s.stash.length >= 3
    if (area !== 'forest' && area !== 'crown' && !(area === 'hall' && s.lit))
      write(
        label,
        onRail(p)
          ? underground(p)
            ? aboard(p)
              ? inTower(p)
                ? s.lit
                  ? 'Ấn đã sáng · Hoàn thành tầng 1'
                  : s.floorClear
                    ? 'Thắp ấn ở chuông lớn'
                    : awake
                      ? 'Hạ hộ vệ · ' + (4 - left) + '/4'
                      : 'Tiến vào Điện Chuông'
                : atGate(p)
                  ? s.lit
                    ? 'Về toa 07'
                    : s.gateClear
                      ? 'Vào cổng tháp'
                      : awake
                        ? 'Dọn sân ga · ' + (6 - left) + '/6'
                        : 'Tiến tới chân tháp'
                  : s.flareDrop
                    ? 'Nhặt Hỏa Liên'
                    : s.departed
                      ? s.lit
                        ? 'Tầng 1 đã sáng'
                        : 'Xuống Ga Chân Tháp'
                      : s.trainClear
                        ? 'Khởi hành ở buồng lái'
                        : s.trainWave
                          ? 'Hạ Soát Vé · Nhảy qua sóng'
                          : awake
                            ? 'Dọn toa · ' + (6 - left) + '/6'
                            : 'Tiến vào toa hoặc khai hỏa'
              : s.lanceDrop
                ? 'Nhặt Xuyên Tâm'
                : s.power
                  ? s.lit
                    ? 'Đã cấp điện · Về ga'
                    : 'Lên tàu qua cửa 07'
                  : s.tunnelClear
                    ? 'Bật cầu dao cuối hầm'
                    : s.tunnelWave
                      ? 'Hạ Thiết Ngưu · Né đường húc'
                      : awake
                        ? 'Dọn đường ray · ' + (6 - left) + '/6'
                        : 'Tiến vào hầm hoặc khai hỏa'
            : s.arcDrop
              ? 'Nhặt Lôi Tuyến'
              : s.pumped
                ? s.lit
                  ? 'Ga an toàn · Về kho'
                  : 'Xuống hầm bên cạnh máy bơm'
                : s.railClear
                  ? 'Bật máy bơm cuối ga'
                  : s.waveClear
                    ? 'Hạ Trưởng Ga · Né sét'
                    : !awake
                      ? 'Vượt vạch vàng hoặc khai hỏa'
                      : 'Dọn sân ga · ' + (5 - left) + '/5'
          : inside(p)
            ? s.drop
              ? 'Nhặt Lõi Giám kho'
              : s.core && !s.lit
                ? 'Qua cửa cuối kho tới Ga Mưa'
                : s.depotClear
                  ? 'Kho an toàn · Về bến'
                  : s.guardsClear
                    ? 'Hạ Giám kho · Né vòng đỏ'
                    : !awake && p.z < 251
                      ? s.gear.length === 4
                        ? 'Vượt vạch xanh hoặc khai hỏa'
                        : 'Lấy vũ khí · Vượt vạch xanh'
                      : 'Dọn kho · ' + (5 - left) + '/5'
            : target === gate
              ? 'Đến cửa Kho 47'
              : p.z > 43
                ? s.signal
                  ? 'Đèn đã sáng  ·  Về kho'
                  : s.pierClear
                    ? 'Qua cầu bật đèn dẫn đường'
                    : p.z > 59
                      ? 'Quay lại dọn bến'
                      : 'Dọn bến  ·  ' + (3 - left) + '/3'
                : target === pier
                  ? 'Qua cửa sau Tạp hóa Cô Ba'
                  : left
                    ? 'Dọn sân thượng  ·  ' + (4 - left) + '/4'
                    : !s.open
                      ? 'Mở cửa xuống phố'
                      : success
                        ? 'Đã tiếp tế  ·  Kho ' + s.stash.length + '/4'
                        : target === base
                          ? 'Về kho trên sân thượng'
                          : 'Tìm vật tư  ·  ' +
                            (s.stash.length + s.bag.length) +
                            '/3',
      )
    if (area === 'hall' && s.lit)
      write(
        label,
        !x.cantor
          ? 'Hạ Chủ Chuông · Né hoặc nhảy qua sóng'
          : !s.gear.includes('chime')
            ? 'Nhặt Âm Xoa ở chuông'
            : 'Qua khe ấn lên Rừng Chìm',
      )
    if (area === 'forest') {
      write($('#zone'), 'TẦNG 02 / RỪNG CHÌM · NGÀY ' + x.day)
      const mood = habitat(x)
      write(
        label,
        x.guardian && !x.gathered
          ? 'Thu hạt cổ thụ ở cuối rừng'
          : x.awakened
            ? 'Qua cầu đá lên Đài Quan Trắc'
            : x.gathered
              ? x.forged
                ? 'Dùng Âm Xoa đánh trúng 3 lần · Nghỉ để đi săn tiếp'
                : 'Mang lõi về lò rèn tại trại'
              : x.hunt
                ? 'Hạ Cổ Thụ · Né vòng rễ'
                : mood.name + ' · ' + mood.cover + ' Còn ' + left,
      )
    }
    if (area === 'crown') {
      write($('#zone'), 'TẦNG 03 / ĐÀI QUAN TRẮC')
      write(
        label,
        isSurge(x)
          ? 'Vỡ tầng ngày ' + x.day + ' · Khép vết nứt · Còn ' + left
          : x.sealed
            ? 'Trụ đã sáng · Trở về trại'
            : x.summit
              ? 'Chạm trụ để ổn định đài'
              : 'Bảo vệ đài · Còn ' + left,
      )
    }
    write(
      slots,
      s.clear
        ? 'Ba lô ' +
            s.bag.length +
            '/3　' +
            s.bag.map((id) => items.find((i) => i.id === id).name).join('  ·  ')
        : '',
    )
    write(
      $('#score'),
      inside(p) || onRail(p)
        ? 'Vũ khí  ' + s.gear.length + ' / 8'
        : s.clear
          ? 'Kho  ' + s.stash.length + ' / 4'
          : 'Sinh lực',
    )
    btn.hidden = !o
    if (o)
      write(
        btn,
        (fine.matches ? 'E　' : '') +
          (o.action ??
            (o === beacon
              ? 'Bật đèn'
              : o === stairs
                ? 'Mở cửa'
                : o === base
                  ? 'Cất đồ và nghỉ'
                  : 'Nhặt ' + o.name)),
      )
    write(
      hint,
      performance.now() < until
        ? message
        : !mouseActive && fine.matches
          ? 'Bấm vào sân để điều khiển camera'
          : !awake && left && p.z < 12
            ? surround
              ? 'Di chuyển hoặc tấn công để bắt đầu'
              : 'Xoay lại phía sau để tìm quái'
            : '',
    )
    marker.hidden =
      (area === 'hall' && s.lit && !x.cantor) ||
      !target ||
      (!!o && (onRail(p) ? o === target : inside(p) || s.bag.length < 3)) ||
      o === base
    if (!marker.hidden) {
      let dest = target
      if (target === base && p.z > 20.5) dest = { x: 0, z: 19 }
      else if (target === base && p.z > 12) dest = { x: 0, z: 10 }
      else if (target !== base && s.open && p.z < 12) dest = { x: 0, z: 13 }
      else if (target !== base && s.open && p.z < 20) dest = { x: 0, z: 21 }
      if (
        (p.z > 21 && p.z < 35.5 && target.z > 36.5) ||
        (p.z > 36.5 && target.z < 35.5)
      )
        dest = { x: 0, z: 36 }
      if (p.z > 43 && target === base) dest = { x: 0, z: 42 }
      if (p.z > 68 && target.z < 68) dest = { x: 0, z: 66 }
      if (p.z < 59 && target === beacon) dest = { x: 0, z: 61 }
      if (p.z > 36.5 && p.z < 43 && target === pier) dest = { x: 0, z: 44 }
      const angle = -Math.PI / 2 + yaw - Math.atan2(p.x - dest.x, p.z - dest.z)
      marker.firstElementChild.style.transform = 'rotate(' + angle + 'rad)'
      write(
        marker.lastElementChild,
        target.name + '  ' + Math.ceil(distance(p, target)) + ' m',
      )
    }
  }
  return { update, interact, notify }
}
