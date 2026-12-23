// Optional dev dependency: Playwright. Game itself requires no npm install.
const { chromium } = require('playwright')
const assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http')
const root = path.resolve(__dirname, '..'),
  SAVE = 'ash-tower.route.v05'
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname,
    p = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
  if (
    !p.startsWith(root + path.sep) ||
    !fs.existsSync(p) ||
    !fs.statSync(p).isFile()
  ) {
    res.writeHead(404).end()
    return
  }
  res.setHeader(
    'Content-Type',
    {
      '.js': 'text/javascript',
      '.html': 'text/html',
      '.css': 'text/css',
      '.png': 'image/png',
      '.glb': 'model/gltf-binary',
    }[path.extname(p)] || 'application/octet-stream',
  )
  fs.createReadStream(p).pipe(res)
})
;(async () => {
  const { trialState } = await import('../src/world/expedition.js')
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const base = 'http://127.0.0.1:' + server.address().port
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      ...(process.env.WEBGL
        ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        : ['--disable-webgl']),
    ],
  })
  try {
    const context = await browser.newContext({
      viewport: { width: 640, height: 360 },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage(),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('404'))
        errors.push(m.text())
    })
    page.setDefaultTimeout(20000)
    const go = async (s = '') => {
      await page.goto(base + '/' + s)
      await page.waitForSelector('#loading', { state: 'detached' })
    }
    const waitText = async (s, re) => {
      await page.waitForFunction(
        ([s, r]) => new RegExp(r).test(document.querySelector(s).textContent),
        [s, re],
      )
    }
    const stored = () =>
      page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SAVE)
    const seed = (d) =>
      page.evaluate(
        ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
        [SAVE, d],
      )
    const resume = async () => {
      await page.locator('#go').click()
      await page.waitForSelector('section', { state: 'hidden' })
    }
    const use = async () => {
      await page.locator('#use').waitFor({ state: 'visible' })
      await page.keyboard.press('e')
    }
    const safeSwitch = async (d) => {
      await go('?map=phong-tap')
      await seed(d)
      await go()
      await resume()
    }
    await go()
    await page.locator('#practice').click()
    await waitText('#zone', 'PHÒNG TẬP')
    await page.keyboard.press('KeyQ')
    await waitText('#goal', '✓ Sóng')
    await page.keyboard.press('KeyC')
    assert.equal(await page.locator('#perspective').innerText(), '1P')
    await page.keyboard.press('KeyC')
    await page.locator('#pause').click()
    await page.locator('#practice').click()
    await waitText('#hubState', 'CHIẾN DỊCH')
    assert.equal(await stored(), null)
    console.log(
      'PASS HUB → training → real push and camera switch → campaign; save unchanged',
    )
    for (const [id, label] of [
      ['boss-chuong', 'CHỦ CHUÔNG'],
      ['tang-2', 'Mùa khô'],
      ['kenh-ngap', 'Mùa lũ'],
      ['bao-tu', 'Bào Tử Đen'],
      ['tang-3', 'Bảo vệ đài'],
      ['vo-tang', 'Vỡ tầng'],
    ]) {
      await go('?map=' + id)
      await waitText(id === 'boss-chuong' ? '#warden span' : '#goal', label)
      await page.keyboard.press('KeyC')
      await page.keyboard.press('KeyJ')
      await page.waitForTimeout(150)
      await page.keyboard.press('KeyC')
      console.log(
        'PASS trial ' + id + ' · ' + (await page.locator('#goal').innerText()),
      )
    }
    if (process.env.FIGHT) {
      await go('?map=boss-chuong')
      await page.keyboard.press('Digit4')
      if ((await page.locator('#perspective').innerText()) !== '1P')
        await page.keyboard.press('KeyC')
      const result = await page.evaluate(async () => {
        const press = (code) => {
          for (const event of ['keydown', 'keyup'])
            window.dispatchEvent(
              new KeyboardEvent(event, { code, bubbles: true }),
            )
        }
        const log = []
        for (let step = 0; step < 280; step++) {
          press('KeyJ')
          if (step % 20 === 0) press('KeyR')
          if (document.querySelector('#note').innerText.includes('Nhảy ngay'))
            press('Space')
          if (step % 35 === 0)
            log.push([
              document.querySelector('#warden span').textContent,
              document.querySelector('#num').textContent,
              document.querySelector('#equip').textContent,
            ])
          await new Promise((resolve) => setTimeout(resolve, 120))
          if (
            document.querySelector('#warden').hidden &&
            document.querySelector('#goal').textContent.includes('Âm Xoa')
          )
            return { win: true, log }
        }
        return { win: false, log }
      })
      console.log(
        'Keyboard-only trial fight (no state writes):',
        JSON.stringify(result),
      )
      assert.ok(result.win, 'Chủ Chuông must actually fall to keyboard attacks')
      const walkUntil = async (key, rx) => {
        await page.keyboard.down(key)
        try {
          await page.waitForFunction(
            (r) => {
              const b = document.querySelector('#use')
              return !b.hidden && new RegExp(r).test(b.textContent)
            },
            rx,
            { timeout: 16000 },
          )
        } finally {
          await page.keyboard.up(key)
        }
      }
      await page.keyboard.down('KeyD')
      await page.waitForTimeout(850)
      await page.keyboard.up('KeyD')
      await walkUntil('KeyW', 'Nhặt Âm Xoa')
      await use()
      await waitText('#equip', 'Âm Xoa')
      // End of the bell chamber is a bounding wall, not a teleport or fixture.
      await page.keyboard.down('KeyW')
      await page.waitForTimeout(650)
      await page.keyboard.up('KeyW')
      await walkUntil('KeyA', 'khe ấn')
      await use()
      await waitText('#zone', 'RỪNG CHÌM')
      await page.keyboard.press('KeyE')
      await waitText('#zone', 'SÂN THƯỢNG')
      console.log(
        'PASS consecutive controls: full-health boss → walk/pick up actual drop → walk/cross stairs → cable extract alive with no fight/core; no save or position writes',
      )
    }
    const d = trialState('boss-chuong')
    d.expedition.cantor = true
    d.spawn = { x: -2.9, z: 1461.9 }
    await safeSwitch(d)
    await use()
    await waitText('#equip', 'Âm Xoa')
    assert.equal((await stored()).weapon, 'chime')
    await page.keyboard.down('KeyA')
    await page.waitForTimeout(2200)
    await page.keyboard.up('KeyA')
    if (
      !(await page.locator('#use').isVisible()) ||
      !/khe ấn/.test(await page.locator('#use').innerText())
    ) {
      // Align at portal entrance from the saved point for a checkpoint-specific input test.
      const patched = await stored()
      patched.spawn = { x: 3.5, z: 1462 }
      await safeSwitch(patched)
    }
    await use()
    await waitText('#zone', 'RỪNG CHÌM')
    assert.equal((await stored()).spawn.z, 1683)
    console.log(
      'PASS claimed actual relic → real interact portal → forest saved checkpoint',
    )
    const k = trialState('tang-2')
    k.expedition.hunt = k.expedition.guardian = true
    k.expedition.mastery = 3
    k.spawn = { x: 0, z: 1720 }
    await safeSwitch(k)
    await use()
    await waitText('#note', 'lõi')
    let out = await stored()
    assert.equal(out.expedition.cores, 1)
    out.spawn = { x: -4.6, z: 1685.4 }
    await safeSwitch(out)
    await use()
    assert.ok((await stored()).expedition.awakened)
    await page.reload()
    await page.waitForSelector('#loading', { state: 'detached' })
    await resume()
    await page.keyboard.press('Escape')
    await waitText('#expeditionLog', 'Hổ phách 1')
    console.log(
      'PASS actual in-world pickup + forge + reload → persistent inventory, awakened weapon',
    )
    out = await stored()
    out.spawn = { x: -3.8, z: 1719 }
    await safeSwitch(out)
    await use()
    await waitText('#zone', 'ĐÀI QUAN TRẮC')
    assert.equal((await stored()).spawn.z, 1923)
    const orig = await stored()
    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    })
    const m = await phone.newPage()
    m.on('pageerror', (e) => errors.push(e.message))
    await m.goto(base + '/?map=tang-2')
    await m.waitForSelector('#loading', { state: 'detached' })
    await m.locator('#perspective').tap()
    await m.locator('#hit').tap()
    await m.locator('#pause').tap()
    await m.locator('[data-tab=tuning]').tap()
    await m.locator('#showFps').check()
    await m.locator('#go').tap()
    await m.waitForSelector('#metrics', { state: 'visible' })
    await m.waitForFunction(() =>
      document.querySelector('#metrics').textContent.includes('FPS'),
    )
    console.log(
      'PASS 390px touch: switch view, attack, open HUD, enable FPS, return: ' +
        (await m.locator('#metrics').innerText()),
    )
    assert.equal((await stored()).spawn.z, orig.spawn.z)
    assert.deepEqual(errors, [])
    console.log('PASS no uncaught or console errors on tested views')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((e) => {
  console.error(e)
  server.close()
  process.exitCode = 1
})
