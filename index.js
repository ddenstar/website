const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Opening: choosing a vibe changes the garment and the whole color of the page */
const hero = $('.hero'), rack = $('.rack');
function setVibe(key, first) {
  root.dataset.vibe = key;
  const lead = piece(VIBES[key].lead), old = $('.lead:not(.off)', rack);
  if (old) { old.classList.add('off'); setTimeout(() => old.remove(), calm.matches ? 0 : 420); }
  rack.insertAdjacentHTML('beforeend', `<button type="button" class="lead${first ? ' still' : ''}" data-open="${lead.id}" aria-label="See the ${lead.name}, $${lead.price}">${picture(lead, 'fetchpriority="high"')}</button>`);
  $('.vibe-line').textContent = VIBES[key].line;
  $$('.vibes button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.vibe === key));
}
$('.vibes').innerHTML = Object.entries(VIBES).map(([key, v]) => `<button type="button" class="${key}" data-vibe="${key}">${picture(piece(v.lead))}<span>${v.name}</span></button>`).join('');
$('.vibes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { setVibe(b.dataset.vibe); filter(b.dataset.vibe); } });
hero.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !calm.matches) rack.style.setProperty('--sway', ((e.clientX / innerWidth - .5) * 9).toFixed(2) + 'deg'); });

/* The shop */
const grid = $('.grid');
grid.innerHTML = PIECES.map((p) => `<li data-vibe="${p.vibe}"${p.big ? ' class="big"' : ''}><button type="button" class="tile ${p.vibe}" data-open="${p.id}">${picture(p, 'loading="lazy"')}<span class="tag"><b>${p.name}</b><span>$${p.price}</span></span></button></li>`).join('');
const pick = $('.pick');
pick.innerHTML = `<button type="button" data-show="all">Everything</button>` + Object.entries(VIBES).map(([k, v]) => `<button type="button" data-show="${k}">${v.name}</button>`).join('');
function filter(key) {
  $$('li', grid).forEach((li) => { li.hidden = key !== 'all' && li.dataset.vibe !== key; });
  grid.classList.toggle('few', key !== 'all');
  $$('button', pick).forEach((b) => b.setAttribute('aria-pressed', b.dataset.show === key));
  const n = $$('li:not([hidden])', grid).length;
  $('.howmany').textContent = `${n} pieces`;
}
pick.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const go = () => { filter(b.dataset.show); if (b.dataset.show !== 'all') setVibe(b.dataset.show); }; document.startViewTransition && !calm.matches ? document.startViewTransition(go) : go(); });

/* One piece, opened */
const sheet = $('#piece'), bagSheet = $('#bag');
const sizes = (name, now = 'M') => SIZES.map((s) => `<label><input type="radio" name="${name}" value="${s}"${s === now ? ' checked' : ''}><span>${s}</span></label>`).join('');
let opener;
function open(id) {
  const p = piece(id), mate = piece(p.with);
  $('.sheet', sheet).className = `sheet ${p.vibe}`;
  $('.sheet', sheet).innerHTML = `<div class="stage">${picture(p)}</div><form class="info" data-id="${p.id}"><button type="button" class="x" data-close>Close</button><h2 id="piece-name">${p.name}</h2><p class="cost">$${p.price}</p><p>${p.about}</p><fieldset><legend>Size</legend><div class="sizes">${sizes('size')}</div></fieldset><button class="btn">Add to bag</button><button type="button" class="mate" data-open="${mate.id}"><span class="pic ${mate.vibe}">${picture(mate)}</span><span>Wear it with<b>${mate.name}</b></span></button></form>`;
  if (!sheet.open) { opener = document.activeElement; sheet.showModal(); } else $('.x', sheet).focus();
}
sheet.addEventListener('submit', (e) => { e.preventDefault(); Bag.add(e.target.dataset.id, new FormData(e.target).get('size')); sheet.close(); bagSheet.showModal(); });
sheet.addEventListener('close', () => { if (!bagSheet.open) opener?.focus({ preventScroll: true }); });
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-open]'); if (b) open(b.dataset.open);
  if (e.target.closest('.bag-link') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); opener = e.target.closest('.bag-link'); bagSheet.showModal(); }
});
bagSheet.addEventListener('close', () => opener?.isConnected && opener.focus({ preventScroll: true }));

/* Build the outfit */
const fits = { top: PIECES.filter((p) => p.kind !== 'bottom'), bottom: PIECES.filter((p) => p.kind === 'bottom') };
const now = { top: fits.top.findIndex((p) => p.id === 'market'), bottom: fits.bottom.findIndex((p) => p.id === 'delivery') };
function dress(changed) {
  const t = fits.top[now.top], b = fits.bottom[now.bottom];
  for (const [part, p] of [['top', t], ['bottom', b]]) {
    if (changed && changed !== part) continue;
    const img = $(`.doll .${part}`); img.src = `clothes/${p.id}.webp`; img.dataset.id = p.id;
    if (changed && !calm.matches) img.animate([{ translate: '34px 0', opacity: .2 }, { translate: '0 0', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
    $(`.now-${part}`).innerHTML = `<b>${p.name}</b> $${p.price}`;
  }
  $('.outfit').dataset.vibe = t.vibe;
  $('.sum').textContent = `$${t.price + b.price}`;
}
$('.outfit').addEventListener('click', (e) => { const b = e.target.closest('[data-turn]'); if (!b) return; const { turn, by } = b.dataset, all = fits[turn]; now[turn] = (now[turn] + +by + all.length) % all.length; dress(turn); });
$('.outfit form').addEventListener('submit', (e) => { e.preventDefault(); const size = new FormData(e.target).get('fit'); Bag.add(fits.bottom[now.bottom].id, size); Bag.add(fits.top[now.top].id, size); opener = e.submitter; bagSheet.showModal(); });
$('.outfit .sizes').innerHTML = sizes('fit');

$$('.menu a').forEach((a) => a.addEventListener('click', () => { $('.menu').open = false; }));
setVibe(root.dataset.vibe, true); filter('all'); dress();
