#!/usr/bin/env node
/**
 * Gera public/og.png, a imagem das prévias de link (1200×630). O resultado vai
 * para o git; só é preciso rodar de novo se a arte mudar:
 *
 *   npx playwright install chromium && node scripts/make-og.mjs
 */
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const { chromium } = createRequire(import.meta.url)('playwright')

const html = `<!doctype html><meta charset="utf-8"><style>
  * { margin: 0; box-sizing: border-box }
  body { width: 1200px; height: 630px; background: #0d0f13; color: #eef1f5; padding: 84px;
    font-family: Inter, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    display: flex; flex-direction: column; justify-content: space-between }
  h1 { font-size: 118px; letter-spacing: -0.04em; line-height: 1 }
  p { font-size: 44px; line-height: 1.3; color: #98a2b3; max-width: 900px; margin-top: 28px }
  ul { display: flex; gap: 14px; padding: 0; list-style: none }
  li { height: 14px; border-radius: 7px }
</style><div><h1>Pantheon</h1><p>Trophy lists for the Nintendo games that never had them</p></div>
<ul>
  <li style="background:#cd7f4d;width:480px"></li><li style="background:#b8c1cf;width:290px"></li>
  <li style="background:#f0b429;width:150px"></li><li style="background:#7dd3fc;width:70px"></li>
</ul>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent(html)
await page.screenshot({ path: fileURLToPath(new URL('../public/og.png', import.meta.url)) })
await browser.close()
