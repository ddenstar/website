// Opens the shop in a hidden Chrome at four sizes and uses it like a customer.
// Usage: node check.mjs <browser helper> <folder for pictures>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [helper, out] = process.argv.slice(2);
const { launch, wait } = await import(pathToFileURL(path.resolve(helper)));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };
const server = http.createServer((q, r) => {
  const file = path.join(import.meta.dirname, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  fs.readFile(file, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }); r.end(d); });
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/`;
fs.mkdirSync(out, { recursive: true });
const chrome = await launch(9421);
let bad = 0;
const say = (ok, what, got) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', what, ok ? '' : JSON.stringify(got)); };

const sizes = { computer: {}, tablet: { width: 820, height: 1180, phone: true }, phone: { width: 390, height: 844, phone: true }, small: { width: 320, height: 640, phone: true } };
for (const [size, view] of Object.entries(sizes)) for (const page of ['index', 'cart', 'login', 'signUp']) {
  const t = await chrome.tab(`${base}${page}.html`, view);
  const r = await t.run(`
    document.querySelectorAll('img').forEach(i => i.loading = 'eager');
    await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
    const seen = (q) => [...document.querySelectorAll(q)].filter(e => e.offsetParent);
    return {
      wide: document.documentElement.scrollWidth - innerWidth,
      broken: [...document.images].filter(i => !i.naturalWidth).map(i => i.src),
      small: seen('button,.btn').filter(b => b.offsetHeight < 44 || b.offsetWidth < 40).map(b => b.className + b.textContent.slice(0, 20)),
      out: seen('h1 span,h2,.tag b,.btn').filter(e => !e.closest('.pick') && (e.getBoundingClientRect().right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 2)).map(e => e.textContent) }`);
  await wait(700);
  if (page === 'index') {
    const covered = await t.run(`
      const box = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 4 && b.top < a.bottom - 4;
      const vibe = box($('.three')), names = $$('.tile').filter(t => hit(box($('img', t)), box($('.tag', t)))).map(t => t.innerText);
      return { names, vibe: hit(box($('.vibes')), vibe) || (box($('.rack')).top < vibe.bottom - 14 && (vibe.right - box($('.rack')).left) / vibe.width > .2) }`);
    say(!covered.names.length && !covered.vibe, `nothing covers the words, ${size}`, covered);
  }
  say(r.wide <= 0 && !r.broken.length && !r.small.length && !r.out.length && !t.problems.length, `${page} looks right, ${size}`, { ...r, problems: t.problems });
  await t.picture(`${out}/${page}-${size}.png`);
  if (page === 'index') await t.picture(`${out}/${page}-${size}-full.png`, { full: true });
  await t.close();
}

const t = await chrome.tab(`${base}index.html`, {});
const job = async (what, code, ok) => {
  let got, good;
  try { got = await t.run(code); good = ok(got); } catch (e) { got ??= String(e); good = false; }
  say(good, what, got);
};
for (const v of ['sunrise', 'saturday', 'rain', 'night']) {
  await job(`${v}: the garment, color and clothes change`, `
    $('.vibes .${v}').click(); await new Promise(r => setTimeout(r, 900));
    const shown = $$('.grid li:not([hidden])');
    return [$$('.lead').length, $('.lead').dataset.open === VIBES['${v}'].lead, getComputedStyle($('.hero')).backgroundColor === getComputedStyle($('.contact')).backgroundColor, shown.every(l => l.dataset.vibe === '${v}'), shown.length]`,
  (r) => r[0] === 1 && r[1] && r[2] && r[3] && r[4] > 2);
  await job(`${v}: the words can be read`, `
    const buttons = $('.vibes').getBoundingClientRect(), garment = $('.rack').getBoundingClientRect();
    return $$('.hero h1 span').map(s => { const b = s.getBoundingClientRect(); return [b.bottom <= buttons.top + 4, (b.right - garment.left) / b.width]; })`,
  (r) => r.every(([clear, covered]) => clear && covered < 0.2));
  await t.picture(`${out}/vibe-${v}.png`);
}
await job('everything comes back', `$('[data-show=all]').click(); await new Promise(r => setTimeout(r, 500)); return $$('.grid li:not([hidden])').length`, (r) => r === 15);
await job('a piece opens', `$('.grid [data-open=puddle]').click(); $('#piece [value=L]').click(); return $('#piece').open`, (r) => r === true);
await wait(500); await t.picture(`${out}/piece.png`);
await job('it goes in the bag and the bag opens', `$('#piece .btn').click(); return [$('#bag').open, $('#piece').open, $('#bag .total').textContent, $('#bag .line').textContent.includes('Size L')]`, (r) => r[0] && !r[1] && r[2] === '$64' && r[3]);
await job('plus and minus work', `$('#bag [data-by="1"]').click(); const a = $('#bag .total').textContent; $('#bag [data-by="-1"]').click(); return [a, $('#bag .total').textContent, $('#bag').contains(document.activeElement)]`, (r) => r[0] === '$128' && r[1] === '$64' && r[2]);
await wait(400); await t.picture(`${out}/bag.png`);
await job('check out says it is a sample', `$('#bag .pay').click(); const n = $('#bag .paynote').textContent; $('#bag [data-close]').click(); return n`, (r) => r.includes('sample shop'));
await job('the outfit goes in the bag as two', `
  $('[data-turn=top][data-by="1"]').click(); $('[data-turn=bottom][data-by="1"]').click();
  const s = +$('.sum').textContent.slice(1); $('.outfit form .btn').click();
  return [s, $('#bag .total').textContent, $$('#bag .line').length]`, (r) => r[1] === '$' + (r[0] + 64) && r[2] === 3);
await t.go(`${base}cart.html`);
await job('the bag page still has them', `return [$$('.line').length, $('.total').textContent]`, (r) => r[0] === 3 && r[1] !== '$0');
await t.go(`${base}signUp.html`);
await job('different passwords are caught and nothing goes in the address', `
  const f = $('form').elements; f.name.value = 'A'; f.email.value = 'a@example.com'; f.password.value = 'one'; f['confirm-password'].value = 'two';
  $('form .btn').click(); const a = $('.said').textContent; f['confirm-password'].value = 'one'; $('form .btn').click();
  return [a, $('.said').textContent, location.search]`, (r) => r[0].includes('not the same') && r[1].includes('sample') && r[2] === '');
say(!t.problems.length, 'no errors on the way', t.problems);
await chrome.close();
server.close();
console.log(bad ? `${bad} failed` : 'All passed');
process.exit(bad ? 1 : 0);
