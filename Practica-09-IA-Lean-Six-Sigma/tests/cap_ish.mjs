import { chromium } from 'playwright-core'; import path from 'path';
const ctx = await chromium.launchPersistentContext('/tmp/perfil-e2e', { executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'], viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage(); await p.goto('file://' + path.resolve('dist/index.html')); await p.waitForSelector('.sel-proy');
for (const k of ['UAP', 'LAV']) { const v = await p.$eval('.sel-proy', (s, k) => [...s.options].find(o => o.textContent.includes(k)).value, k); await p.selectOption('.sel-proy', v);
  await p.click('.tab:has-text("DMAIC")'); await p.click('.paso:has-text("Analizar")'); await p.click('.st:has-text("Ishikawa")'); await p.waitForSelector('.ish-svg');
  const f = await p.$('.herr figure.grafico'); await f.screenshot({ path: `/tmp/cap5/13_ishikawa_${k}.png` });
  await p.click('.st:has-text("Pareto")'); await p.waitForTimeout(200); const g = await p.$('.herr figure.grafico'); await g.screenshot({ path: `/tmp/cap5/14_pareto_${k}.png` }); }
await ctx.close();
