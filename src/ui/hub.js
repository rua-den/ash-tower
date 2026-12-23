import { items } from '../world/route.js'
export const settingsKey = 'ash-tower.comfort.1'
export const defaults = {
  horizontal: 55,
  vertical: 45,
  touch: 72,
  fov: 64,
  shake: 0,
  smoothing: 40,
  invert: false,
  first: false,
}
export function preferences(storage) {
  let data
  try {
    data = JSON.parse(storage?.getItem(settingsKey))
  } catch {}
  const prefs = { ...defaults }
  for (const k of Object.keys(prefs)) {
    const v = data?.[k]
    if (typeof defaults[k] === 'boolean') {
      if (typeof v === 'boolean') prefs[k] = v
    } else if (Number.isFinite(v))
      prefs[k] = Math.max(
        k === 'shake' || k === 'smoothing' ? 0 : k === 'fov' ? 48 : 10,
        Math.min(
          k === 'shake' || k === 'smoothing' ? 100 : k === 'fov' ? 92 : 150,
          v,
        ),
      )
  }
  return prefs
}
export function lookDelta(p, x, y, touch) {
  const sx = touch ? p.touch : p.horizontal,
    sy = touch ? p.touch : p.vertical
  return [(x * sx) / 100, ((y * sy) / 100) * (p.invert ? -1 : 1)]
}
export function hub($, storage, prefs, run, hero, preview, change) {
  const tabs = [...document.querySelectorAll('[data-tab]')]
  const inputs = [...document.querySelectorAll('[data-setting]')]
  function select(id) {
    for (const el of tabs) {
      const on = el.dataset.tab === id
      el.setAttribute('aria-pressed', on)
      $('#' + el.dataset.tab).hidden = !on
    }
  }
  for (const el of tabs) el.onclick = () => select(el.dataset.tab)
  function sync(save) {
    for (const el of inputs) {
      const v = prefs[el.dataset.setting]
      if (el.type === 'checkbox') el.checked = v
      else {
        el.value = v
        el.nextElementSibling.textContent =
          v + (el.dataset.setting === 'fov' ? '°' : '%')
      }
    }
    $('#perspective').textContent = prefs.first ? '1P' : '3P'
    $('#view').textContent = prefs.first ? 'Thứ nhất' : 'Sau vai'
    $('main').classList.toggle('first', prefs.first)
    if (save) {
      try {
        storage.setItem(settingsKey, JSON.stringify(prefs))
      } catch {
        $('#saveNote').textContent = 'Chỉ áp dụng trong lượt này'
      }
    }
    change()
  }
  for (const el of inputs)
    el.oninput = () => {
      prefs[el.dataset.setting] =
        el.type === 'checkbox' ? el.checked : el.valueAsNumber
      sync(true)
    }
  function toggle() {
    prefs.first = !prefs.first
    sync(true)
  }
  $('#perspective').onclick = $('#view').onclick = toggle
  $('#restore').onclick = () => {
    Object.assign(prefs, defaults)
    sync(true)
  }
  sync(false)
  return {
    toggle,
    show(title, first = false) {
      const s = run.state
      select('basePanel')
      $('#hubState').textContent = preview
        ? 'CHƠI THỬ  /  KHÔNG LƯU'
        : s.saved
          ? 'CHIẾN DỊCH  /  SÀI GÒN'
          : 'LƯỢT CHƠI  /  KHÔNG LƯU'
      $('h1').textContent = first ? 'Trạm trú ẩn' : title
      $('#go').textContent = first && !s.clear ? 'Bắt đầu  ↗' : 'Tiếp tục  ↗'
      $('#hubZone').textContent = $('#zone').textContent
      $('#hubTask').textContent = $('#goal').textContent
      $('#hubHp').textContent = hero.hp + ' / ' + hero.maxHp
      $('#hubBag').textContent = s.bag.length + ' / 3'
      $('#hubStock').textContent = s.stash.length + ' / 4'
      $('#supplies').replaceChildren(
        ...items.map((item) => {
          const el = document.createElement('li'),
            label = document.createElement('span')
          el.textContent = item.name
          label.textContent = s.stash.includes(item.id)
            ? 'Trong kho'
            : s.bag.includes(item.id)
              ? 'Trong ba lô'
              : 'Chưa nhặt'
          el.classList.toggle(
            'found',
            s.stash.includes(item.id) || s.bag.includes(item.id),
          )
          el.append(label)
          return el
        }),
      )
      const x = s.expedition
      $('#expeditionLog').textContent = s.gear.includes('chime')
        ? 'Ngày ' +
          x.day +
          ' · Lõi ' +
          x.cores +
          ' · Luyện Âm Xoa ' +
          x.mastery +
          '/12 · ' +
          ['Hổ phách', 'Ngọc triều', 'Sợi nguyệt']
            .map((v, i) => v + ' ' + x.trophies[i])
            .join(' / ')
        : ''
      $('#practice').href = preview === 'phong-tap' ? './' : '?map=phong-tap'
      $('#practice').textContent =
        preview === 'phong-tap'
          ? 'Kết thúc tập · Về chiến dịch ↗'
          : 'Phòng tập · Né và phản kích ↗'
      const stages = [
        s.clear,
        s.open,
        !!preview || s.stash.length >= 3,
        s.pierClear,
        s.signal,
        s.depotClear,
        s.core,
        s.waveClear,
        s.railClear,
        s.pumped,
        s.tunnelWave,
        s.tunnelClear,
        s.power,
        s.trainWave,
        s.trainClear,
        s.departed,
        s.gateClear,
        s.floorClear,
        s.lit,
        s.expedition.cantor,
        s.gear.includes('chime'),
        s.expedition.cores > 0 || s.expedition.forged,
        s.expedition.forged,
        s.expedition.awakened,
        s.expedition.sealed,
      ]
      for (const [i, el] of [
        ...document.querySelectorAll('#stages li'),
      ].entries()) {
        el.hidden =
          preview === 'tang-1'
            ? i < 17
            : preview === 'ga-thap'
              ? i < 16
              : preview === 'boss-toa'
                ? i < 14
                : preview === 'toa-07'
                  ? i < 13
                  : preview === 'boss-ham'
                    ? i < 11
                    : preview === 'ham-tau'
                      ? i < 10
                      : preview === 'boss-ga'
                        ? i < 8
                        : preview === 'ga-mua'
                          ? i < 7
                          : preview === 'kho-47' || preview === 'boss-47'
                            ? i < 5
                            : preview === 'ben-den' && i < 3
        el.classList.toggle('done', stages[i])
        el.classList.toggle('current', i === stages.indexOf(false))
      }
      $('#hubMode').textContent = !s.saved
        ? 'Chưa lưu được tiến độ'
        : preview
          ? 'Lượt thử riêng · Tải lại để chơi lại'
          : s.lit
            ? 'Đã thắp ấn tầng 1'
            : s.departed
              ? 'Đã khởi hành · Tàu đêm'
              : s.power
                ? 'Đường ray đã có điện'
                : s.pumped
                  ? 'Máy bơm Ga Mưa đang chạy'
                  : s.core
                    ? 'Đã có Lõi Giám kho'
                    : s.signal
                      ? 'Đèn tín hiệu đang sáng'
                      : 'Tiến độ lưu trên thiết bị này'
      $('#trip').href = preview ? './' : '?map=ben-den'
      $('#trip').textContent = preview
        ? 'Về chiến dịch  ↗'
        : 'Thử riêng Bến Đèn  ↗'
      // The arena borrows a finished campaign, so its progress means nothing.
      if (preview === 'san') {
        $('#hubState').textContent = 'SĂN LÕI  /  HỒ SƠ THỢ SĂN'
        $('#hubMode').textContent = 'Lõi chỉ được giữ khi mang về trạm'
        $('#expeditionLog').textContent = ''
        for (const el of document.querySelectorAll('#stages li'))
          el.hidden = true
      }
    },
  }
}
