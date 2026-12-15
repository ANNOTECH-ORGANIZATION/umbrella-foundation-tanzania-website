// usage: node render.js <dir>   renders every .svg in <dir> to .png (2x) and a contact sheet
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
(async () => {
  const dir = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2 });
  const svgs = fs.readdirSync(dir).filter(f => f.endsWith('.svg'));
  for (const f of svgs) {
    const svg = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = svg.match(/viewBox="0 0 (\d+) (\d+)"/); const w = +m[1], h = +m[2];
    const dark = f.includes('white');
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(`<html><body style="margin:0;background:${dark ? '#14325C' : 'transparent'}">${svg}</body></html>`);
    await p.screenshot({ path: path.join(dir, f.replace('.svg', '.png')), omitBackground: !dark, clip: { x: 0, y: 0, width: w, height: h } });
  }
  const imgs = svgs.map(f => `<div style="padding:16px;background:${f.includes('white') ? '#14325C' : '#fff'};border:1px solid #ddd;margin:8px"><img style="max-width:560px;max-height:260px" src="file://${path.resolve(dir, f.replace('.svg','.png'))}"><div style="font:12px sans-serif;color:#888">${f}</div></div>`).join('');
  await p.setViewportSize({ width: 1300, height: 900 });
  await p.goto('file://' + path.resolve(dir));
  await p.setContent(`<body style="display:flex;flex-wrap:wrap;background:#f3f3f3">${imgs}</body>`);
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(path.dirname(path.resolve(dir)), 'sheet.png'), fullPage: true });
  await b.close();
})();
