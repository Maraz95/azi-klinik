// Open Graph paylaşım görselini (1200x630) sitenin kendi fontları ve renkleriyle üretir.
import { chromium } from 'playwright-core';
import { sun } from './sunucu.mjs';
const y = await sun();
const b = await chromium.launch({ channel: 'chrome' });
const s = await b.newPage({ viewport: { width: 1200, height: 630 } });
await s.goto(y.adres + '/');
await s.evaluate(async () => {
  const foto = document.querySelector('.slayt img').currentSrc;
  const logo = document.querySelector('.marka').innerHTML;
  document.body.innerHTML = `<div style="display:grid;grid-template-columns:560px 640px;height:630px;background:var(--mine)">
    <div style="padding:64px 40px 64px 64px;display:flex;flex-direction:column;justify-content:space-between">
      <div style="zoom:1.5">${logo}</div><div style="font:600 68px/72px var(--font-baslik);letter-spacing:-.02em">Tedavinizi başlamadan önce görün</div></div>
    <img src="${foto}" style="width:640px;height:630px;object-fit:cover"></div>`;
  await document.querySelector('img').decode(); await document.fonts.ready;
});
await s.screenshot({ path: 'public/paylasim.jpg', type: 'jpeg', quality: 82 });
await b.close(); y.kapat();
