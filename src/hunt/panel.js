// The hunt screens: prepare, choose after the boss, result.
// Renders and reports clicks only. The game pauses and resumes itself.
import { maxUpgrade, upgradable } from './profile.js'

const forge = {
  sword: '#huntSword',
  bow: '#huntBow',
  ak: '#huntAk',
  book: '#huntBook',
}
// Choice and result pop up mid-fight. Taps this soon after are still attacks.
const guardMs = 450

export function huntPanel($, record) {
  const root = $('#huntPanel')
  let openedAt = 0
  const write = (id, value) => {
    $(id).textContent = value
  }

  function render() {
    const d = record.data
    write('#huntLevel', d.level)
    write('#huntXp', d.level < 99 ? d.xp + ' / ' + record.need() : 'Tối đa')
    write('#huntPoints', d.points)
    write('#huntCores', d.cores)
    write('#huntHp', record.maxHp())
    write('#huntCong span', `+${8 * d.cong}% sát thương · mỗi điểm +8%`)
    write('#huntBen span', `+${10 * d.ben} HP · mỗi điểm +10`)
    $('#huntCong').disabled = $('#huntBen').disabled = !d.points
    for (const id of upgradable) {
      const level = d.upgrades[id]
      const max = level >= maxUpgrade
      write(
        forge[id] + ' span',
        `${level}/${maxUpgrade} · +${15 * level}% · ${max ? 'Tối đa' : '1 lõi'}`,
      )
      $(forge[id]).disabled = max || !d.cores
    }
    $('#huntUnsaved').hidden = record.saved
  }

  // Each change re-renders, so counts and disabled buttons stay true.
  for (const [stat, id] of [
    ['cong', '#huntCong'],
    ['ben', '#huntBen'],
  ])
    $(id).onclick = () => {
      if (record.spend(stat)) render()
    }
  for (const id of upgradable)
    $(forge[id]).onclick = () => {
      if (record.upgrade(id)) render()
    }

  function open(screen, title, text) {
    openedAt = performance.now()
    write('#huntTitle', title)
    write('#huntText', text)
    $('#huntRecord').hidden = screen === 'choice'
    $('#huntGo').hidden = screen !== 'prepare'
    $('#huntBank').hidden = $('#huntStay').hidden = screen !== 'choice'
    $('#huntAgain').hidden = screen !== 'result'
    // No way out by link during a choice: leaving would drop the core.
    $('#huntHome').hidden = screen === 'choice'
    render()
    root.hidden = false
    root.scrollTop = 0
  }
  const guarded = (action) => () => {
    if (performance.now() - openedAt >= guardMs) action()
  }

  return {
    prepare(onStart) {
      open(
        'prepare',
        'Săn lõi · Rừng Chìm',
        'Dọn đợt quái, hạ boss rồi mang lõi về để rèn vũ khí.',
      )
      $('#huntGo').onclick = () => onStart()
    },
    choice(onBank, onStay) {
      open(
        'choice',
        'Boss đã gục',
        'Chết hoặc rời trận sẽ mất lõi chưa mang về, nhưng vẫn giữ XP.',
      )
      $('#huntBank').onclick = guarded(onBank)
      $('#huntStay').onclick = guarded(onStay)
    },
    result({ result, cores, earned }, onAgain) {
      const banked = result === 'bank'
      open(
        'result',
        banked ? 'Đã về trạm' : 'Bạn đã gục',
        `Lõi mang về: ${banked ? cores : 0} · XP lượt này: +${earned}`,
      )
      $('#huntAgain').onclick = guarded(onAgain)
    },
    hide() {
      root.hidden = true
    },
  }
}
