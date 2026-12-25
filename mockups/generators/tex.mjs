// Renders procedural, seamlessly tiling textures (SVG turbulence + lighting,
// the same trick as 90s texture generators) to PNG files.
import { chromium } from 'playwright-core'
const out = process.argv[2]
const S = 256
const noise = (fx, fy, oct, seed) => `<feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="${oct}" seed="${seed}" stitchTiles="stitch" result="n"/>`
const gray = `<feColorMatrix in="n" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="g"/>`
const stretch = (s, i) => `<feComponentTransfer in="g" result="s"><feFuncR type="linear" slope="${s}" intercept="${i}"/><feFuncG type="linear" slope="${s}" intercept="${i}"/><feFuncB type="linear" slope="${s}" intercept="${i}"/></feComponentTransfer>`
const map = (r, g, b, inp = 's') => `<feComponentTransfer in="${inp}"><feFuncR type="table" tableValues="${r}"/><feFuncG type="table" tableValues="${g}"/><feFuncB type="table" tableValues="${b}"/></feComponentTransfer>`
const T = {
  // black chrome waves
  'night-chrome': noise(0.004, 0.03, 2, 7) + gray + stretch(4, -1.5) + map('0 0 .02 .25 .85 .3 .02 0 0 .1 .6 .15 0', '0 0 .03 .3 .9 .35 .03 0 0 .12 .65 .18 0', '0 .05 .12 .5 1 .6 .15 .04 .06 .3 .9 .35 .05'),
  // deep violet plasma, kept dim so a panel can sit on it
  'night-plasma': noise(0.012, 0.012, 4, 21) + gray + stretch(3.2, -1.1) + map('.02 .1 .22 .05 .3 .12 .02 .2 .06', '0 .02 .04 0 .05 .02 0 .08 .02', '.1 .25 .4 .15 .5 .3 .12 .45 .2'),
  // black with electric crackle
  'night-crackle': noise(0.02, 0.02, 5, 4) + gray + stretch(5, -2) + map('0 0 0 0 .1 0 0 0 0 0 .3 0 0 0', '0 0 0 .1 .9 .1 0 0 0 .2 1 .2 0 0', '0 0 .05 .3 1 .3 .05 0 .05 .4 1 .4 .05 0'),
  // lilac and ice ripple
  'day-ripple': noise(0.006, 0.05, 2, 12) + gray + stretch(4, -1.5) + map('.8 .75 .95 .7 .85 1 .72 .9 .78', '.85 .7 .95 .65 .9 1 .68 .92 .72', '1 1 1 1 1 1 1 1 1'),
  // embossed silver, lit from the top left
  'day-silver': `<feTurbulence type="fractalNoise" baseFrequency="0.03 0.03" numOctaves="3" seed="9" stitchTiles="stitch" x="0" y="0" width="256" height="256" result="n"/><feTile in="n" x="0" y="0" width="768" height="768" result="t"/><feDiffuseLighting in="t" surfaceScale="9" diffuseConstant="1.15" lighting-color="#f4f4f8"><feDistantLight azimuth="225" elevation="55"/></feDiffuseLighting>`,
  // candy sky
  'day-sky': noise(0.008, 0.02, 4, 33) + gray + stretch(3, -1) + map('.35 .55 .8 1 1 .7 .45', '.7 .82 .93 1 1 .9 .78', '1 1 1 1 1 1 1')
}
const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' })
const p = await (await b.newContext({ viewport: { width: 3 * S, height: 3 * S }, deviceScaleFactor: 1 })).newPage()
for (const [name, f] of Object.entries(T)) {
  await p.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${3 * S}" height="${3 * S}" style="display:block"><filter id="f" filterUnits="userSpaceOnUse" x="0" y="0" width="${name === 'day-silver' ? 3 * S : S}" height="${name === 'day-silver' ? 3 * S : S}" color-interpolation-filters="sRGB">${f}</filter><rect width="${3 * S}" height="${3 * S}" filter="url(#f)"/></svg>`)
  await p.screenshot({ path: `${out}/${name}.png`, clip: name === 'day-silver' ? { x: S, y: S, width: S, height: S } : { x: 0, y: 0, width: S, height: S } })
}
await b.close()
