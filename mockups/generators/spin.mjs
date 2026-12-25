import { chromium } from 'playwright-core'
const out = process.argv[2]
const N = 16, S = 48
const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' })
const p = await (await b.newContext({ viewport: { width: S, height: S }, deviceScaleFactor: 1 })).newPage()
const sprites = {
  at: (sx, back) => `<div style="position:absolute;inset:0;display:grid;place-items:center;transform:scaleX(${sx});font:900 46px/1 'Arial Black',Arial,sans-serif;color:${back ? '#003a9e' : '#2b7bff'};text-shadow:1px 1px 0 #001a55,2px 2px 0 #001a55,3px 3px 0 #001a55,-1px -1px 0 #9cc4ff"><span style="transform:translateY(-4px)">@</span></div>`
}
for (const [name, draw] of Object.entries(sprites)) {
  for (let k = 0; k < N; k++) {
    const c = Math.cos((k / N) * 2 * Math.PI)
    const sx = Math.max(Math.abs(c), 0.09).toFixed(3)
    await p.setContent(`<body style="margin:0;background:transparent"><div style="position:relative;width:${S}px;height:${S}px">${draw(sx, c < 0)}</div>`)
    await p.screenshot({ path: `${out}/${name}-${String(k).padStart(2, '0')}.png`, omitBackground: true })
  }
}
await b.close()
