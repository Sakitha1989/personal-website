// The 3D guide and the page must agree. Run: node tools/check_guide.js
// Checks: data-guide names a file and a still picture; every section has a stop and a line; ids are in page order.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), bad = [];
const page = read('index.html'), engine = read('assets/js/guide.js');
const name = (page.match(/data-guide="([\w-]+)"/) || [])[1];
const ids = [...page.matchAll(/<section id="([\w-]+)"/g)].map(m => m[1]);
const stops = [...engine.match(/const STOP=\{([^}]+)\}/)[1].matchAll(/([\w-]+):/g)].map(m => m[1]);
if (ids.join() !== stops.join()) bad.push(`sections (${ids}) differ from stops (${stops})`);
if (!name) bad.push('no data-guide on <html>');
else {
  for (const f of [`assets/js/guide-${name}.js`, `assets/images/guide-${name}.webp`]) if (!fs.existsSync(path.join(root, f))) bad.push(`missing ${f}`);
  if (!page.includes(`assets/images/guide-${name}.webp`)) bad.push('the still picture on the page belongs to another guide');
  const g = read(`assets/js/guide-${name}.js`), yaw = g.match(/yaw:\{([^}]+)\}/)[1], lines = g.slice(g.indexOf('lines:{'), g.indexOf('journey:['));
  for (const id of ids) {
    if (!new RegExp(`\\b${id}:`).test(yaw)) bad.push(`${name} has no pose direction for ${id}`);
    if (id !== 'journey' && !new RegExp(`\\b${id}:`).test(lines)) bad.push(`${name} has no line for ${id}`);
  }
}
console.log(bad.length ? 'FAIL\n' + bad.join('\n') : `OK: ${name}, ${ids.length} sections`);
process.exit(bad.length ? 1 : 0);
