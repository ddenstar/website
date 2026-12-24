// Everything the shop sells. Add a piece here and it shows up in the shop, the bag and (tops and bottoms) the outfit builder.
const VIBES = {
  sunrise: { name: 'Sunrise', line: 'Warm colors for people who are up before the city.', lead: 'bakery' },
  saturday: { name: 'Saturday', line: 'Loose, green and nowhere to be.', lead: 'market' },
  rain: { name: 'After rain', line: 'Blues for wet streets and window seats.', lead: 'umbrella' },
  night: { name: 'Late night', line: 'Black, white and the lights in between.', lead: 'nightbus' },
};
const PIECES = [
  { id: 'nightbus', name: 'Night Bus Tee', price: 28, vibe: 'night', kind: 'top', big: true, about: 'Heavy white cotton with city lights printed across the front. Oversized fit.', with: 'laststop' },
  { id: 'first-train', name: 'First Train Tee', price: 26, vibe: 'sunrise', kind: 'top', about: 'Dyed to fade from coral at the shoulders to pale pink at the hem. Oversized fit.', with: 'delivery' },
  { id: 'rooftop', name: 'Rooftop Hoodie', price: 48, vibe: 'saturday', kind: 'top', about: 'Thick green cotton, a deep front pocket and white drawstrings. Oversized fit.', with: 'court' },
  { id: 'puddle', name: 'Puddle Jacket', price: 64, vibe: 'rain', kind: 'jacket', about: 'A glossy blue jacket with a hood and a full zip. Short, boxy fit.', with: 'laststop' },
  { id: 'corner', name: 'Corner Store Shorts', price: 34, vibe: 'sunrise', kind: 'bottom', about: 'Washed coral canvas with a drawstring waist and big side pockets. Loose fit.', with: 'first-train' },
  { id: 'umbrella', name: 'Umbrella Knit', price: 52, vibe: 'rain', kind: 'top', big: true, about: 'A chunky sweater with wide stripes in navy, sky blue and white. Relaxed fit.', with: 'delivery' },
  { id: 'market', name: 'Market Day Shirt', price: 38, vibe: 'saturday', kind: 'top', about: 'Cream and green stripes, short sleeves and an open collar. Boxy fit.', with: 'delivery' },
  { id: 'laststop', name: 'Last Stop Cargos', price: 46, vibe: 'night', kind: 'bottom', about: 'Black cargo trousers with a webbing belt and room in the pockets. Wide leg.', with: 'nightbus' },
  { id: 'hoodie', name: 'Street Smart Hoodie', price: 35, vibe: 'night', kind: 'top', about: 'A heavy black hoodie with a deep front pocket. Relaxed fit.', with: 'delivery' },
  { id: 'bakery', name: 'Bakery Sweatshirt', price: 42, vibe: 'sunrise', kind: 'top', big: true, about: 'Butter yellow and brushed soft on the inside. Boxy fit.', with: 'corner' },
  { id: 'raincheck', name: 'Rain Check Long Sleeve', price: 36, vibe: 'rain', kind: 'top', about: 'Navy cotton with rain and street lights printed across it. Loose fit.', with: 'delivery' },
  { id: 'court', name: 'Full Court Shorts', price: 30, vibe: 'saturday', kind: 'bottom', about: 'White mesh with green stripes and an elastic waist. Loose fit.', with: 'rooftop' },
  { id: 'city', name: 'City of Shirts Tee', price: 20, vibe: 'night', kind: 'top', about: 'The plain black tee. Regular fit.', with: 'corner' },
  { id: 'delivery', name: 'Delivery Jeans', price: 54, vibe: 'rain', kind: 'bottom', about: 'Washed blue denim, cut very wide from the hip down.', with: 'raincheck' },
  { id: 'urban', name: 'Urban Sweat Shirt', price: 30, vibe: 'night', kind: 'top', about: 'A black long sleeve with ribbed cuffs. Relaxed fit.', with: 'court' },
];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
const $ = (s, from = document) => from.querySelector(s), $$ = (s, from = document) => [...from.querySelectorAll(s)];
const piece = (id) => PIECES.find((p) => p.id === id);
const picture = (p, extra = '') => `<img src="clothes/${p.id}.webp" width="900" height="900" alt="" ${extra}>`;

/* The bag is kept in this browser, so it is still there on the next visit. */
const Bag = {
  read() { try { return JSON.parse(localStorage.getItem('flicxer-bag') ?? '[]').filter((l) => piece(l.id) && SIZES.includes(l.size) && l.n > 0); } catch { return []; } },
  write(lines) { try { localStorage.setItem('flicxer-bag', JSON.stringify(lines)); } catch { /* private window: the bag lasts until the page closes */ } Bag.show(lines); },
  add(id, size) { const lines = Bag.read(), same = lines.find((l) => l.id === id && l.size === size); same ? same.n = Math.min(same.n + 1, 20) : lines.push({ id, size, n: 1 }); Bag.write(lines); },
  change(i, by) { const lines = Bag.read(); lines[i].n = Math.min(lines[i].n + by, 20); Bag.write(lines.filter((l) => l.n > 0)); },
  show(lines = Bag.read()) {
    const count = lines.reduce((n, l) => n + l.n, 0), total = lines.reduce((n, l) => n + l.n * piece(l.id).price, 0);
    $$('.count').forEach((c) => { c.textContent = count; c.closest('a,button').setAttribute('aria-label', `Bag, ${count} ${count === 1 ? 'piece' : 'pieces'}`); });
    $$('.lines').forEach((list) => { list.innerHTML = lines.map((l, i) => { const p = piece(l.id); return `<li class="line"><span class="pic ${p.vibe}">${picture(p)}</span><div><b>${p.name}</b><span>Size ${l.size}, $${p.price}</span><span class="qty"><button type="button" data-by="-1" data-line="${i}" aria-label="One less ${p.name}">−</button><output>${l.n}</output><button type="button" data-by="1" data-line="${i}" aria-label="One more ${p.name}">+</button></span></div><strong>$${p.price * l.n}</strong></li>`; }).join('') || '<li class="empty">Nothing in here yet.</li>'; });
    $$('.total').forEach((t) => { t.textContent = `$${total}`; });
    $$('.pay').forEach((b) => { b.disabled = !count; });
  },
};
document.addEventListener('click', (e) => {
  const step = e.target.closest('[data-line]');
  if (step) { const { line, by } = step.dataset, list = step.closest('.lines'); Bag.change(+line, +by); ($(`[data-line="${line}"][data-by="${by}"]`, list) ?? $('button', list) ?? list.closest('dialog,main')?.querySelector('a,button'))?.focus(); }
  if (e.target.closest('.pay')) $$('.paynote').forEach((n) => { n.textContent = 'This is a sample shop, so there is no payment yet. Your bag is saved.'; });
  if (e.target.closest('[data-close]') || e.target.matches?.('dialog')) e.target.closest('dialog').close();
});
/* Forms say plainly that nothing was sent. Passwords never leave the page. */
$$('form[data-note]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  const again = f.elements['confirm-password'];
  $('.said', f).textContent = again && again.value !== f.elements.password.value ? 'The two passwords are not the same.' : f.dataset.note;
}));
addEventListener('storage', () => Bag.show());
Bag.show();
