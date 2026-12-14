// Renders every shot of the live scene to public/stills, used when WebGL is unavailable or switched off.
// Needs a running dev server, Chrome and playwright-core: node scripts/capture-stills.mjs http://localhost:5199
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)
const { chromium } = require('playwright-core')
const url = process.argv[2] ?? 'http://localhost:5173'
mkdirSync('public/stills', { recursive: true })

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
for (const [shape, width, height] of [['wide', 1600, 900], ['tall', 720, 1480]]) {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(`${url}/?scene=live`)
  await page.waitForSelector('canvas[data-lit="true"]')
  await page.waitForTimeout(9000)
  await page.addStyleTag({ content: 'main, header, .journey, .scrim { visibility: hidden !important }' })
  const save = async (name) => {
    const png = (await page.screenshot()).toString('base64')
    const webp = await page.evaluate(async (data) => {
      const image = new Image()
      image.src = `data:image/png;base64,${data}`
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
      canvas.getContext('2d').drawImage(image, 0, 0)
      return canvas.toDataURL('image/webp', 0.82).split(',')[1]
    }, png)
    writeFileSync(`public/stills/${name}-${shape}.webp`, Buffer.from(webp, 'base64'))
  }
  for (const id of await page.$$eval('[data-shot]', (panels) => panels.map((panel) => panel.dataset.shot))) {
    await page.evaluate((shot) => document.querySelector(`[data-shot="${shot}"]`).scrollIntoView(), id)
    await page.waitForTimeout(2200)
    await save(id)
    if (id !== 'venus-detail') continue
    await page.evaluate(() => document.querySelector('[role="switch"]').click())
    await page.waitForTimeout(3500)
    await save('venus-radar')
  }
  await page.close()
}
await browser.close()
