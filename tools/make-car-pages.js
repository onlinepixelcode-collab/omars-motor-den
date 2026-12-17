// Makes car/<id>.html for every car in assets/stock.js.
// Each page has the car's photo and details as its link preview (WhatsApp, Facebook),
// then sends the visitor to that car on the main site. Run again after updating stock.js:
//   node tools/make-car-pages.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SITE = 'https://onlinepixelcode-collab.github.io/omars-motor-den/';
const win = {}; new Function('window', fs.readFileSync(path.join(root, 'assets/stock.js'), 'utf8'))(win);
const cars = win.STOCK;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const fmt = n => 'R' + Math.round(n).toLocaleString('en-US').replace(/,/g, ' ');
const km = n => n.toLocaleString('en-US').replace(/,/g, ' ') + ' km';
const dir = path.join(root, 'car');
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
for (const c of cars) {
  const t = `${c.y} ${c.mk} ${c.md} ${c.v}`.trim();
  const title = `${t} · ${fmt(c.p)}`;
  const desc = `${km(c.km)} · ${c.t} · ${c.f}${c.c ? ' · ' + c.c : ''}. At Omar's Motor Den, Witbank & Nelspruit. Ref ${c.id}.`;
  const imgUrl = `https://img-ik.cars.co.za/carsimages/tr:w-1200/${c.id}.jpg`;
  const target = `../index.html#car-${c.id}`;
  fs.writeFileSync(path.join(dir, c.id + '.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(title)} | Omar's Motor Den</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="Omar's Motor Den">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${imgUrl}">
<meta property="og:image:width" content="1200">
<meta property="og:url" content="${SITE}car/${c.id}.html">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=${target}">
<link rel="canonical" href="${SITE}#car-${c.id}">
<script>location.replace(${JSON.stringify(target)});</script>
</head><body><p><a href="${target}">View the ${esc(t)} at Omar's Motor Den</a></p></body></html>
`);
}
console.log('Wrote', cars.length, 'car pages');
