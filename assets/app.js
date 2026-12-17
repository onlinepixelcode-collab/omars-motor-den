/* Omar's Motor Den demo: filters, brands, car detail and the car finder assistant. */
(() => {
  'use strict';
  const BOOTQ = location.search;
  const CARS = window.STOCK || [];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const WA = '27712883852';
  const RATE = 0.12, TERM = 72; // finance estimate: 12% over 72 months

  /* ---------- helpers ---------- */
  const fmt = n => 'R' + Math.round(n).toLocaleString('en-ZA').replace(/,/g, ' ');
  const fmtK = n => n >= 1e6 ? 'R' + (n / 1e6).toFixed(n % 1e6 ? 1 : 0).replace('.0', '') + 'm' : 'R' + Math.round(n / 1000) + 'k';
  const km = n => n.toLocaleString('en-ZA').replace(/,/g, ' ') + ' km';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = (c, i = 0, w = 800) => `https://img-ik.cars.co.za/carsimages/tr:w-${w}/${c.id}${i ? '_' + (i + 1) : ''}.jpg`;
  const name = c => `${c.y} ${c.mk} ${c.md}`;
  const title = c => `${c.y} ${c.mk} ${c.md} ${c.v}`.trim();
  /* WhatsApp: neat car details + a link whose preview shows the car photo */
  const SITE = 'https://onlinepixelcode-collab.github.io/omars-motor-den/';
  const carUrl = c => `${SITE}car/${c.id}.html`;
  const waCar = c => [`*${title(c)}*`, `Price: *${fmt(c.p)}*`, `Year: ${c.y} · Mileage: ${km(c.km)}`, `Gearbox: ${c.t} · Fuel: ${c.f}`, `${c.c ? 'Colour: ' + c.c + ' · ' : ''}Ref: ${c.id}`].join('\n');
  const waCarMsg = (c, ask) => `Hi Omar's Motor Den 👋\n${ask}\n\n${waCar(c)}\n\n${carUrl(c)}`;
  const monthly = (price, dep = 0, term = TERM, rate = RATE) => { const P = price - dep, r = rate / 12; return P <= 0 ? 0 : P * r / (1 - Math.pow(1 + r, -term)); };
  const priceFromMonthly = (m, term = TERM, rate = RATE) => { const r = rate / 12; return m * (1 - Math.pow(1 + r, -term)) / r; };
  const by = k => (a, b) => a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0;
  const newestIds = new Set([...CARS].sort((a, b) => b.id - a.id).slice(0, 24).map(c => c.id));
  const sporty = c => c.b === 'Coupe & Sports' || c.b === 'Convertible' || /\bAMG\b|GTI|\bGT3\b|GTS|Raptor|SVR|Competition|\bRS\d?\b|Black Series|Dark Horse|GR-S/.test(c.v + ' ' + c.md) || /^(M\d|RS\d|RSQ8|XM)$/.test(c.md) || c.mk === 'Mercedes-AMG';

  /* ---------- body types ---------- */
  const TYPES = [
    ['SUV', 'M4 22h4m40 0h4M8 22c0-4 2-6 6-7l6-6h22l7 6c5 1 7 3 7 7M8 22h48', 'Room for everyone'],
    ['Bakkie', 'M4 22h4m42 0h4M8 22v-6l8-1 5-7h13v8h20v6M8 22h48', 'Built for anything'],
    ['Hatchback', 'M6 22h4m38 0h6M10 22v-5l8-2 7-7h16l6 8 5 1v5M10 22h44', 'Easy to own'],
    ['Sedan', 'M4 22h4m42 0h6M8 22v-4l10-3 7-6h14l8 6 8 2v5M8 22h48', 'Smooth and comfy'],
    ['Coupe & Sports', 'M4 22h4m42 0h6M8 22v-3l12-4 9-5h10l10 5 9 2v5M8 22h48', 'Fast and fun'],
    ['MPV / 7-Seater', 'M6 22h4m38 0h6M10 22V12l6-4h26l8 7 4 1v6M10 22h44', 'Seats seven'],
    ['Minibus & Van', 'M6 22h4m38 0h6M10 22V8h36l6 8 2 1v5M10 22h44M16 8v8m10-8v8m10-8v8', 'Seats 14+'],
    ['Convertible', 'M4 22h4m42 0h6M8 22v-3l12-4h28l8 2v5M8 22h48M24 15l4-5', 'Roof down']
  ];
  const typeIcon = d => `<svg viewBox="0 0 64 30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/><circle cx="16" cy="23" r="4" fill="#fff"/><circle cx="46" cy="23" r="4" fill="#fff"/></svg>`;

  /* ---------- brand logos (Simple Icons CDN; monogram fallback) ---------- */
  const LOGO = { Toyota: 'toyota', Suzuki: 'suzuki', Volkswagen: 'volkswagen', BMW: 'bmw', Ford: 'ford', 'Mercedes-Benz': 'mercedes', 'Mercedes-AMG': 'mercedes', Renault: 'renault', Nissan: 'nissan', Porsche: 'porsche', Hyundai: 'hyundai', Audi: 'audi', Citroen: 'citroen', Kia: 'kia', Mitsubishi: 'mitsubishi', Ferrari: 'ferrari', Lamborghini: 'lamborghini', 'Aston Martin': 'astonmartin', Bentley: 'bentley', Infiniti: 'infiniti', Peugeot: 'peugeot', Smart: 'smart', Mahindra: 'mahindra', 'Land Rover': 'landrover', Isuzu: 'isuzu', MG: 'mg' };
  const mono = mk => mk.replace(/[^A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 3).toUpperCase();

  /* ---------- state ---------- */
  const PAGE = 24;
  const blank = () => ({ q: '', mk: '', md: '', b: '', pmax: '', pmin: '', y: '', km: '', t: '', f: '', s: 0, x: 0, c: '', sp: 0, sort: 'new' });
  let S = blank();
  let saved = new Set(JSON.parse(localStorage.getItem('omd-saved') || '[]'));
  let savedOnly = false;
  const heartBtn = c => `<button class="heart${saved.has(c.id) ? ' on' : ''}" type="button" data-save="${c.id}" aria-pressed="${saved.has(c.id)}" aria-label="Save ${esc(name(c))}"><svg><use href="#i-heart"/></svg></button>`;
  let shown = PAGE;

  const brands = Object.entries(CARS.reduce((a, c) => (a[c.mk] = (a[c.mk] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const models = mk => Object.entries(CARS.filter(c => !mk || c.mk === mk).reduce((a, c) => (a[c.md] = (a[c.md] || 0) + 1, a), {})).sort((a, b) => a[0].localeCompare(b[0]));

  function match(c, f = S) {
    if (f.mk && c.mk !== f.mk) return false;
    if (f.md && c.md !== f.md) return false;
    if (f.b && c.b !== f.b) return false;
    if (f.pmax && c.p > +f.pmax) return false;
    if (f.pmin && c.p < +f.pmin) return false;
    if (f.y && c.y < +f.y) return false;
    if (f.km && c.km > +f.km) return false;
    if (f.t && c.t !== f.t) return false;
    if (f.f && c.f !== f.f) return false;
    if (f.s && c.s < f.s) return false;
    if (f.x && !c.x) return false;
    if (f.c && c.c.toLowerCase() !== f.c.toLowerCase()) return false;
    if (f.sp && !sporty(c)) return false;
    if (f.q) {
      const hay = `${c.y} ${c.mk} ${c.md} ${c.v} ${c.b} ${c.c} ${c.f} ${c.t}`.toLowerCase();
      if (!f.q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w))) return false;
    }
    return true;
  }
  const SORTS = {
    new: (a, b) => b.id - a.id,
    plo: (a, b) => a.p - b.p,
    phi: (a, b) => b.p - a.p,
    km: (a, b) => a.km - b.km,
    yr: (a, b) => b.y - a.y || a.p - b.p
  };
  const results = (f = S) => CARS.filter(c => match(c, f) && (f !== S || !savedOnly || saved.has(c.id))).sort(SORTS[f.sort] || SORTS.new);

  /* ---------- render: hero, types, brands ---------- */
  function renderStatic() {
    $('#hero-count').textContent = CARS.length;
    $('#st-cars').textContent = CARS.length;
    $$('.js-count').forEach(e => e.textContent = CARS.length);
    $('#st-brands').textContent = brands.length;
    $('#st-from').textContent = fmtK(Math.min(...CARS.map(c => c.p)));
    $('#yr').textContent = new Date().getFullYear();

    heroSlider();

    $('#types').innerHTML = TYPES.map(([t, d]) => {
      const n = CARS.filter(c => c.b === t).length;
      return n ? `<button class="type" type="button" data-type="${esc(t)}"><b>${esc(t)}</b><span>${n}</span></button>` : '';
    }).join('');

    $('#brand-grid').innerHTML = brands.map(([mk, n]) => {
      const slug = LOGO[mk];
      const logo = slug ? `<span class="bl"><img src="https://cdn.simpleicons.org/${slug}/3A3D42" alt="" loading="lazy" width="30" height="30" onerror="this.closest('.brand').classList.add('nologo')"></span><b>${esc(mk)}</b>` : '';
      return `<button class="brand${slug ? '' : ' nologo'}" type="button" data-brand="${esc(mk)}">${logo}<span class="wm">${esc(mk)}</span><span class="n">${n} car${n > 1 ? 's' : ''}</span></button>`;
    }).join('');

    // selects
    $('#f-mk').innerHTML = '<option value="">All brands</option>' + brands.map(([mk, n]) => `<option value="${esc(mk)}">${esc(mk)} (${n})</option>`).join('');
    const years = [...new Set(CARS.map(c => c.y))].sort((a, b) => b - a);
    const PSTEPS = [50e3, 100e3, 150e3, 200e3, 250e3, 300e3, 400e3, 500e3, 750e3, 1e6, 1.5e6, 2e6, 3e6, 5e6, 10e6];
    $('#f-pmin').innerHTML = '<option value="">No minimum</option>' + PSTEPS.map(p => `<option value="${p}">${fmt(p)}</option>`).join('');
    $('#f-pmax').innerHTML = '<option value="">No maximum</option>' + PSTEPS.map(p => `<option value="${p}">${fmt(p)}</option>`).join('');
    $('#f-y').innerHTML = '<option value="">Any year</option>' + years.map(y => `<option value="${y}">${y} or newer</option>`).join('');
  }

  /* ---------- featured cars slider (hero) ---------- */
  function heroSlider() {
    const FEATURED_IDS = ['11380070', '11213955', '11213903', '11213771', '11213985', '11261559', '11213956']; // edit to change the line-up
    let feats = FEATURED_IDS.map(id => CARS.find(c => c.id === id)).filter(Boolean);
    if (feats.length < 3) { const seen = new Set(); feats = CARS.slice().sort((a, b) => b.p - a.p).filter(c => !seen.has(c.mk + c.md) && seen.add(c.mk + c.md)).slice(0, 6); }
    const box = $('#hero-feature'), slides = $('#hf-slides'), dots = $('#hf-dots'), bar = $('#hf-bar');
    slides.innerHTML = feats.map((c, i) => `<img src="${img(c, 0, 1400)}" alt="${esc(title(c))}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} class="${i ? '' : 'on'}">`).join('');
    dots.innerHTML = feats.map((c, i) => `<button type="button" data-hf="${i}" aria-label="Show ${esc(c.mk + ' ' + c.md)}" ${i ? '' : 'aria-current="true"'}></button>`).join('');
    const imgs = $$('img', slides), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0, t = null, paused = false;
    function show(n) {
      i = (n + feats.length) % feats.length; const c = feats[i];
      imgs.forEach((im, j) => im.classList.toggle('on', j === i));
      $$('button', dots).forEach((d, j) => d.toggleAttribute('aria-current', j === i));
      $('#hero-feature-name').textContent = `${c.y} ${c.mk} ${c.md}`;
      $('#hero-feature-sub').textContent = `${km(c.km)} · ${c.c} · ${c.t}`;
      $('#hero-feature-price').textContent = fmt(c.p);
      box.href = '#car-' + c.id; box.setAttribute('aria-label', 'See the ' + title(c));
      bar.classList.remove('run'); void bar.offsetWidth; if (!paused && !reduce) bar.classList.add('run');
    }
    function play() { clearInterval(t); if (!paused && !reduce) t = setInterval(() => show(i + 1), 4500); }
    const pause = v => { paused = v; box.classList.toggle('paused', v); if (v) clearInterval(t); else { show(i); play(); } };
    dots.addEventListener('click', e => { const d = e.target.closest('[data-hf]'); if (!d) return; e.preventDefault(); e.stopPropagation(); show(+d.dataset.hf); play(); });
    box.addEventListener('mouseenter', () => pause(true));
    box.addEventListener('mouseleave', () => pause(false));
    let sx = null;
    box.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) { box.dataset.swiped = '1'; show(i + (dx < 0 ? 1 : -1)); play(); } }, { passive: true });
    document.addEventListener('visibilitychange', () => document.hidden ? clearInterval(t) : play());
    show(0); play();
  }

  function fillHero() {
    const hm = $('#h-mk'), hmd = $('#h-md');
    hm.innerHTML = '<option value="">Any brand</option>' + brands.map(([mk, n]) => `<option value="${esc(mk)}">${esc(mk)} (${n})</option>`).join('');
    const upd = () => {
      const mk = hm.value, keep = hmd.value;
      hmd.innerHTML = '<option value="">Any model</option>' + models(mk).map(([m, n]) => `<option value="${esc(m)}">${esc(m)} (${n})</option>`).join('');
      hmd.value = models(mk).some(([m]) => m === keep) ? keep : '';
      hmd.disabled = !mk;
      const n = results({ ...blank(), mk, md: hmd.value }).length;
      $('#h-go').textContent = n ? `Show ${n} car${n > 1 ? 's' : ''}` : 'No cars, try another';
    };
    const live = () => { upd(); set({ ...blank(), sort: S.sort, mk: hm.value, md: hmd.value }, false); setTimeout(() => $('#stock').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 150); };
    hm.addEventListener('change', live); hmd.addEventListener('change', live);
    $('#tab-search').addEventListener('submit', e => { e.preventDefault(); set({ ...blank(), mk: hm.value, md: hmd.value }); });
    upd();
  }

  function fillModels() {
    const ms = models(S.mk);
    $('#f-md').innerHTML = `<option value="">${S.mk ? 'All ' + esc(S.mk) + ' models' : 'All models'}</option>` + ms.map(([m, n]) => `<option value="${esc(m)}">${esc(m)} (${n})</option>`).join('');
    $('#f-md').value = S.md;
  }

  /* ---------- render: stock ---------- */
  function card(c) {
    const isNew = c.km <= 1000;
    const badge = newestIds.has(c.id) ? '<span class="badge new">Just in</span>' : '';
    return `<article class="card">
      <a class="ph" href="#car-${c.id}" data-car="${c.id}" aria-label="${esc(title(c))}, ${fmt(c.p)}">
        <img src="${img(c, 0, 640)}" alt="" loading="lazy" width="640" height="480">
        ${badge}<span class="pcount"><svg><use href="#i-cam"/></svg>${c.n}</span>
      </a>
      ${heartBtn(c)}
      <a class="bd" href="#car-${c.id}" data-car="${c.id}" tabindex="-1">
        <span class="meta"><span class="cond${isNew ? ' new' : ''}">${isNew ? 'New' : 'Used'}</span>${c.y} · ${esc(c.b)}</span>
        <h3>${esc(c.mk + ' ' + c.md)}</h3>
        <p class="var">${esc(c.v || '\u00a0')}</p>
        <ul class="sp">
          <li><svg><use href="#i-gauge"/></svg>${km(c.km)}</li>
          <li><svg><use href="#i-gear"/></svg>${c.t === 'Automatic' ? 'Auto' : 'Manual'}</li>
          <li><svg><use href="#i-fuel"/></svg>${c.f}</li>
        </ul>
        <div class="pr">
          <div><b>${fmt(c.p)}</b></div>
          <span class="go" aria-hidden="true"><svg><use href="#i-right"/></svg></span>
        </div>
      </a>
    </article>`;
  }

  const LABELS = {
    mk: v => v, md: v => v, b: v => v, pmax: v => 'Up to ' + fmt(v), pmin: v => 'From ' + fmt(v), y: v => v + ' or newer',
    km: v => 'Under ' + km(+v), t: v => v, f: v => v, s: v => v + '+ seats', x: () => '4x4 / AWD', c: v => v, sp: () => 'Sporty', q: v => '“' + v + '”'
  };

  function render() {
    const list = results();
    const grid = $('#grid');
    if (!list.length && savedOnly) {
      grid.innerHTML = `<div class="empty"><h3>Your garage is empty</h3><p>Tap the heart on any car to park it in My Garage.</p><p style="margin-top:16px"><button class="btn btn-o" type="button" id="saved-off">Browse all cars</button></p></div>`;
    } else if (!list.length) {
      grid.innerHTML = `<div class="empty"><h3>No cars match yet</h3><p>Try removing a filter, or tap Ask Omar Motors and we'll suggest the closest cars.</p><p style="margin-top:16px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn btn-o" type="button" data-reset>Clear all filters</button><a class="btn btn-wa" href="https://wa.me/${WA}?text=${encodeURIComponent("Hi Omar's Motor Den, I'm looking for a car. Can you help me find one?")}" target="_blank" rel="noopener">Ask us on WhatsApp</a></p></div>`;
    } else {
      grid.innerHTML = list.slice(0, shown).map(card).join('');
    }
    const lm = $('#loadmore');
    lm.innerHTML = list.length > shown ? `<button class="btn btn-dark" type="button" id="more">Show ${Math.min(PAGE, list.length - shown)} more cars</button><p>Showing ${shown} of ${list.length}</p>` : '';

    // active tags
    const tags = Object.keys(LABELS).filter(k => S[k]).map(k => `<button class="tag" type="button" data-untag="${k}">${esc(LABELS[k](S[k]))}<svg><use href="#i-x"/></svg></button>`).join('');
    $('#active-row').innerHTML = `<span class="count"><b>${list.length}</b> ${savedOnly ? 'liked ' : ''}car${list.length === 1 ? '' : 's'}${savedOnly ? '' : ' found'}</span>${savedOnly ? '<button class="tag" type="button" id="saved-off2">Saved cars only<svg><use href="#i-x"/></svg></button>' : ''}${tags}${tags ? '<button class="clear" type="button" data-reset>Clear all</button>' : ''}
      <select class="sortsel" id="sort" aria-label="Sort cars"><option value="new">Newest arrivals</option><option value="plo">Price: low to high</option><option value="phi">Price: high to low</option><option value="km">Lowest mileage</option><option value="yr">Newest year</option></select>`;
    $('#sort').value = S.sort;

    // sync controls
    for (const k of ['pmin', 'pmax']) { // Ask Omar Motors can set any amount: add it to the list if missing
      const el = $('#f-' + k);
      if (S[k] && ![...el.options].some(o => o.value === String(S[k]))) { const o = new Option(fmt(+S[k]), S[k]); const after = [...el.options].find(x => x.value && +x.value > +S[k]); el.add(o, after || null); }
      [...el.options].forEach(o => { if (o.value) o.disabled = k === 'pmin' ? !!S.pmax && +o.value >= +S.pmax : !!S.pmin && +o.value <= +S.pmin; });
    }
    for (const k of ['mk', 't', 'f', 'y', 'km', 'pmin', 'pmax']) {
      const el = $('#f-' + k);
      el.value = S[k];
      el.closest('.field').classList.toggle('set', !!S[k]);
    }
    fillModels();
    $('#f-md').closest('.field').classList.toggle('set', !!S.md);
    if (document.activeElement !== $('#f-q')) $('#f-q').value = S.q;
    $$('.type').forEach(b => b.classList.toggle('on', b.dataset.type === S.b));
    $$('.brand').forEach(b => b.classList.toggle('on', b.dataset.brand === S.mk));
    const extra = ['pmin', 'pmax', 'y', 'km', 't', 'f'].filter(k => S[k]).length;
    $('#f-more-t').textContent = $('#fextra').hidden ? (extra ? `More filters (${extra})` : 'More filters') : 'Fewer filters';
    $('#saved-n').textContent = saved.size; $('#saved-n').dataset.n = saved.size;
    $('#tb-n').textContent = saved.size; $('#tb-n').dataset.n = saved.size;
    $('#saved-btn').classList.toggle('on', savedOnly);
    $('#f-apply').textContent = list.length ? `Show ${list.length} car${list.length === 1 ? '' : 's'}` : 'No cars match, clear a filter';
    saveUrl();
  }

  function set(patch, scroll = true) {
    Object.assign(S, patch);
    if ('mk' in patch && !('md' in patch)) S.md = '';
    shown = PAGE;
    render();
    if (scroll) $('#stock').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /* ---------- URL (shareable filters) ---------- */
  function saveUrl() {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(S)) if (v && !(k === 'sort' && v === 'new')) p.set(k, v);
    const qs = p.toString();
    history.replaceState(null, '', (qs ? '?' + qs : location.pathname) + (location.hash.startsWith('#car-') ? location.hash : ''));
  }
  function loadUrl() {
    const p = new URLSearchParams(location.search);
    for (const k of Object.keys(S)) if (p.has(k)) S[k] = ['s', 'x', 'sp'].includes(k) ? +p.get(k) : p.get(k);
  }

  /* ---------- car detail ---------- */
  const dlg = $('#car');
  let gi = 0, cur = null;
  function openCar(id, push = true) {
    const c = CARS.find(x => x.id === String(id));
    if (!c) return;
    cur = c; gi = 0;
    const waText = encodeURIComponent(waCarMsg(c, "I'm interested in this car. Is it still available?"));
    const thumbs = Array.from({ length: c.n }, (_, i) => `<button type="button" data-gi="${i}" aria-label="Photo ${i + 1}"><img src="${img(c, i, 200)}" alt="" loading="lazy"></button>`).join('');
    $('#car-body').innerHTML = `
      <div class="gal">
        <img class="main" id="gmain" src="${img(c, 0, 1400)}" alt="${esc(title(c))}, photo 1 of ${c.n}" width="1400" height="1050">
        ${c.n > 1 ? `<button class="nav-b prev" type="button" data-g="-1" aria-label="Previous photo"><svg><use href="#i-left"/></svg></button><button class="nav-b next" type="button" data-g="1" aria-label="Next photo"><svg><use href="#i-right"/></svg></button><button class="g-play" type="button" id="g-play" aria-label="Pause slideshow"><i class="pa"></i></button><span class="g-count" id="g-count">1 / ${c.n}</span><span class="g-bar" id="g-bar"></span>` : ''}
        <div class="thumbs">${thumbs}</div>
      </div>
      <div class="info">
        <span class="ref">${c.km <= 1000 ? 'New' : 'Used'} · ${esc(c.b)} · Ref ${c.id}</span>
        <h2 id="car-title">${esc(name(c))}<small>${esc(c.v)}</small></h2>
        <div class="bigprice"><b>${fmt(c.p)}</b></div>
        <dl class="kv">
          <div><dt>Year</dt><dd>${c.y}</dd></div>
          <div><dt>Mileage</dt><dd>${km(c.km)}</dd></div>
          <div><dt>Gearbox</dt><dd>${c.t}</dd></div>
          <div><dt>Fuel</dt><dd>${c.f}</dd></div>
          <div><dt>Colour</dt><dd>${esc(c.c)}</dd></div>
          <div><dt>Drive</dt><dd>${c.x ? '4x4 / AWD' : '2WD'}</dd></div>
        </dl>
        <div class="acts">
          <a class="btn btn-wa full" href="https://wa.me/${WA}?text=${waText}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>WhatsApp about this car</a>
          <a class="btn btn-o" href="tel:+27712883852"><svg><use href="#i-phone"/></svg>Call now</a>
          <a class="btn btn-line" href="https://wa.me/${WA}?text=${encodeURIComponent(waCarMsg(c, "I'd like to book a test drive in this car. When can I come in?"))}" target="_blank" rel="noopener">Book test drive</a>
          <button class="btn btn-line full" type="button" data-save="${c.id}" id="det-save">${saved.has(c.id) ? '♥ In My Garage' : '♡ Add to My Garage'}</button>
        </div>
        <ul class="assure">
          <li><svg><use href="#i-check"/></svg>Delivered anywhere in South Africa</li>
          <li><svg><use href="#i-check"/></svg>Trade-ins welcome, send us photos of yours</li>
          <li><svg><use href="#i-check"/></svg>Family-run in Witbank since 1990</li>
        </ul>
        ${similarHTML(c)}
      </div>`;
    setPhoto(0);
    autoOn = !reduceMotion; autoStart();
    if (!dlg.open) dlg.showModal();
    $('.info', dlg).scrollTop = 0;
    if (push && location.hash !== '#car-' + c.id) history.pushState(null, '', location.search + '#car-' + c.id);
  }
  function similar(c, n = 4) {
    const score = x => (x.b === c.b ? 0 : 2) + Math.abs(x.p - c.p) / c.p + (x.mk === c.mk ? -0.3 : 0);
    const pool = CARS.filter(x => x.id !== c.id && Math.abs(x.p - c.p) / c.p < 0.6).sort((a, b) => score(a) - score(b));
    const out = [], seen = new Set([c.mk + c.md]);
    for (const x of pool) { if (out.length >= n) break; if (!seen.has(x.mk + x.md)) { seen.add(x.mk + x.md); out.push(x); } }
    for (const x of pool) { if (out.length >= n) break; if (!out.includes(x)) out.push(x); }
    return out;
  }
  function similarHTML(c) {
    const list = similar(c);
    if (!list.length) return '';
    return `<section class="similar" aria-labelledby="sim-title"><h3 id="sim-title">Similar cars</h3><div class="sim-grid">${list.map(x => `<button class="sim" type="button" data-car="${x.id}"><img src="${img(x, 0, 400)}" alt="" loading="lazy"><span class="sim-t">${esc(name(x))}</span><span class="sim-m">${km(x.km)} · ${x.t === 'Automatic' ? 'Auto' : 'Manual'}</span><b>${fmt(x.p)}</b></button>`).join('')}</div></section>`;
  }
  function setPhoto(i) {
    if (!cur) return;
    gi = (i + cur.n) % cur.n;
    const m = $('#gmain');
    m.src = img(cur, gi, 1400);
    m.alt = `${title(cur)}, photo ${gi + 1} of ${cur.n}`;
    m.classList.remove('fade'); void m.offsetWidth; m.classList.add('fade');
    const gc = $('#g-count'); if (gc) gc.textContent = `${gi + 1} / ${cur.n}`;
    if (cur.n > 1) new Image().src = img(cur, (gi + 1) % cur.n, 1400);
    $$('.thumbs button', dlg).forEach((b, j) => { b.classList.toggle('on', j === gi); if (j === gi) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  }
  /* slideshow: changes photo every few seconds, pauses on hover or when the user takes over */
  const AUTO_MS = 3500, reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let autoT = null, autoOn = true, hoverPause = false;
  function autoStop() { clearTimeout(autoT); autoT = null; const b = $('#g-bar'); if (b) b.classList.remove('run'); }
  function autoStart() {
    autoStop();
    if (!cur || cur.n < 2 || !autoOn || hoverPause) return syncPlay();
    const b = $('#g-bar'); if (b) { b.style.animationDuration = AUTO_MS + 'ms'; void b.offsetWidth; b.classList.add('run'); }
    autoT = setTimeout(() => { setPhoto(gi + 1); autoStart(); }, AUTO_MS);
    syncPlay();
  }
  function syncPlay() { const p = $('#g-play'); if (!p) return; p.setAttribute('aria-label', autoOn ? 'Pause slideshow' : 'Play slideshow'); p.firstElementChild.className = autoOn ? 'pa' : 'pl'; }
  function userNav(i) { setPhoto(i); autoStart(); }
  dlg.addEventListener('mouseover', e => { if (e.target.closest('.gal') && !hoverPause) { hoverPause = true; autoStart(); } });
  dlg.addEventListener('mouseout', e => { if (e.target.closest('.gal') && !e.relatedTarget?.closest?.('.gal')) { hoverPause = false; autoStart(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoStop(); else if (cur) autoStart(); });
  function closeCar() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', () => { autoStop(); hoverPause = false; cur = null; if (location.hash.startsWith('#car-')) history.pushState(null, '', location.pathname + location.search); });
  dlg.addEventListener('click', e => {
    if (e.target === dlg) return closeCar();
    const g = e.target.closest('[data-g]'); if (g) userNav(gi + +g.dataset.g);
    const t = e.target.closest('[data-gi]'); if (t) userNav(+t.dataset.gi);
    if (e.target.closest('#g-play')) { autoOn = !autoOn; autoStart(); }
  });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') userNav(gi + 1); if (e.key === 'ArrowLeft') userNav(gi - 1); });
  let tx = 0;
  dlg.addEventListener('touchstart', e => { if (e.target.id === 'gmain') tx = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', e => { if (e.target.id === 'gmain') { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) userNav(gi + (d < 0 ? 1 : -1)); } });
  $('#car-x').addEventListener('click', closeCar);
  const routeHash = () => { const m = location.hash.match(/^#car-(\d+)/); if (m) openCar(m[1], false); else closeCar(); };
  window.addEventListener('popstate', routeHash);
  window.addEventListener('hashchange', routeHash);

  /* =====================================================================
     CAR FINDER: reads a plain-English request (budget, monthly payment,
     brand, model, body type, seats, fuel, gearbox, 4x4, year, mileage)
     and matches it against the stock. Runs in the browser; no data leaves it.
     ===================================================================== */
  const ALIAS = { merc: 'Mercedes-Benz', mercedes: 'Mercedes-Benz', benz: 'Mercedes-Benz', amg: 'Mercedes-AMG', vw: 'Volkswagen', volkswagen: 'Volkswagen', beemer: 'BMW', bmw: 'BMW', landy: 'Land Rover', 'land rover': 'Land Rover', 'range rover': 'Land Rover', lambo: 'Lamborghini', 'aston': 'Aston Martin' };
  const MODEL_ALIAS = { 'g wagon': 'G-Class', 'g-wagon': 'G-Class', 'g63': 'G-Class', 'gwagon': 'G-Class', 'lc79': 'Land Cruiser', 'cruiser': 'Land Cruiser', 'prado': 'Land Cruiser Prado', 'vivo': 'Polo Vivo', 'd max': 'D-Max', 'dmax': 'D-Max', 'p series': 'P-Series', 'pikup': 'Pik Up', 'pick up': '' };
  const COLOURS = ['white', 'black', 'silver', 'grey', 'gray', 'blue', 'red', 'orange', 'green', 'bronze', 'beige', 'maroon', 'yellow', 'brown'];
  const allModels = [...new Set(CARS.map(c => c.md))].sort((a, b) => b.length - a.length);

  function money(str) {
    // "300k" "R1.2m" "1 million" "R 450 000" "450,000"
    const m = str.match(/^r?\s*(\d+(?:[.,]\d+)?)\s*(k|m|mil|million|thousand)?$/i) || str.match(/^r?\s*(\d{1,3}(?:[\s,]\d{3})+)$/i);
    if (!m) return null;
    let n = parseFloat(m[1].replace(/[\s,](?=\d{3}\b)/g, '').replace(',', '.'));
    const u = (m[2] || '').toLowerCase();
    if (u === 'k' || u === 'thousand') n *= 1e3; else if (u.startsWith('m')) n *= 1e6;
    return n;
  }

  function parse(text) {
    const t = ' ' + text.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').replace(/\b([a-z]) ?class\b/g, '$1-class').replace(/\bmerc\b/g, 'mercedes') + ' ';
    const f = blank(); const said = []; let monthlyAmt = 0;
    f.sort = '';

    // money tokens (keep position to read words before/after)
    const re = /r\s?\d[\d\s,.]*\s*(?:k|m\b|mil\b|million|thousand)?|\b\d+(?:[.,]\d+)?\s*(?:k|m|mil|million|thousand)\b|\b\d{1,3}(?:[\s,]\d{3})+\b|\b\d{4,7}\b/g;
    const amounts = [];
    let m;
    while ((m = re.exec(t))) {
      const raw = m[0].trim();
      const before = t.slice(Math.max(0, m.index - 22), m.index);
      const after = t.slice(m.index + m[0].length, m.index + m[0].length + 22);
      if (/^(19|20)\d{2}$/.test(raw) && !/r\s?$/.test(before)) continue;           // a year
      if (/^\s*(km|kms|kilo)/.test(after)) { const v = money(raw); if (v) { f.km = String(v); said.push('Under ' + km(v)); } continue; }
      if (/^\s*(seat|seater|people|passenger)/.test(after)) continue;
      const v = money(raw.replace(/\s+$/, ''));
      if (!v || v < 500) continue;
      const pm = /^\s*(pm|p\/m|per month|a month|monthly|\/month|month|a mnth|p\.m)/.test(after) || /(monthly|per month|a month|instal+ment|repayment)[^0-9]{0,14}$/.test(before);
      amounts.push({ v, pm, before, after });
    }
    const pmAmt = amounts.find(a => a.pm);
    if (pmAmt) {
      monthlyAmt = pmAmt.v;
      f.pmax = String(Math.round(priceFromMonthly(monthlyAmt) / 1000) * 1000);
      said.push(`Budget up to ${fmt(+f.pmax)}`);
    } else {
      const cash = amounts.filter(a => a.v >= 20000);
      if (cash.length >= 2 && /between|from|-|to/.test(t)) {
        const [a, b] = cash.map(x => x.v).sort((x, y) => x - y);
        f.pmin = String(a); f.pmax = String(b); said.push(`${fmt(a)} to ${fmt(b)}`);
      } else if (cash.length) {
        const a = cash[0];
        if (/(over|above|more than|at least|from|min)\s*$/.test(a.before.trim() + ' ') || /(over|above|more than|at least|min)[^0-9]*$/.test(a.before)) { f.pmin = String(a.v); said.push('From ' + fmt(a.v)); }
        else if (/(around|about|roughly|ish|close to)/.test(a.before + a.after)) { f.pmin = String(a.v * 0.8); f.pmax = String(a.v * 1.1); said.push('Around ' + fmt(a.v)); }
        else { f.pmax = String(a.v); said.push('Up to ' + fmt(a.v)); }
      }
    }

    // year
    const ym = t.match(/(?:from|newer than|after|at least|min|20\d\d\s*(?:\+|or newer|and newer|or later|onwards))\s*((?:19|20)\d{2})?/);
    const yr = t.match(/\b((?:19|20)\d{2})\b\s*(\+|or newer|and newer|or later|onwards|model|and up)?/);
    if (yr && !/r\s?$/.test(t.slice(0, yr.index))) { f.y = yr[1]; said.push(yr[1] + ' or newer'); }
    else if (ym && ym[1]) { f.y = ym[1]; said.push(ym[1] + ' or newer'); }
    if (/\b(new|brand new|0 ?km|zero km|demo)\b/.test(t) && !f.km) { f.km = '1000'; said.push('Brand new (under 1 000 km)'); }
    if (/low (mileage|km|kms)/.test(t) && !f.km) { f.km = '50000'; said.push('Low mileage'); }

    // brand + model
    for (const [mk] of brands) if (t.includes(' ' + mk.toLowerCase() + ' ') || t.includes(' ' + mk.toLowerCase() + 's ')) { f.mk = mk; break; }
    if (!f.mk) for (const [a, mk] of Object.entries(ALIAS)) if (new RegExp('\\b' + a + 's?\\b').test(t)) { f.mk = mk; break; }
    for (const [a, md] of Object.entries(MODEL_ALIAS)) if (md && t.includes(a)) { f.md = md; break; }
    if (!f.md) for (const md of allModels) { const k = md.toLowerCase(); if (k.length > 1 && new RegExp('(^|[^a-z0-9])' + k.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '($|[^a-z0-9])').test(t)) { if (!/^(m\d|q\d|x\d|c3|t2|h6|i8|gt)$/.test(k) || new RegExp('\\b' + k + '\\b').test(t)) { f.md = md; break; } } }
    if (f.md && !f.mk) f.mk = (CARS.find(c => c.md === f.md) || {}).mk || '';
    if (f.md && f.mk && !CARS.some(c => c.mk === f.mk && c.md === f.md)) f.mk = (CARS.find(c => c.md === f.md) || {}).mk || f.mk;
    if (f.mk) said.push(f.md ? `${f.mk} ${f.md}` : f.mk);
    if (/\bgti\b/.test(t)) f.q = 'gti'; else if (/\braptor\b/.test(t)) f.q = 'raptor'; else if (/\blegend\b/.test(t)) f.q = 'legend';
    if (f.q) said.push(f.q.toUpperCase());

    // body type / use
    const B = [
      [/bakkie|bakie|\bute\b|pick ?up|double ?cab|single ?cab|\bdc\b|\bloader\b|work vehicle|for work|farm/, 'Bakkie'],
      [/minibus|mini bus|\bvan\b|taxi|kombi|quantum|\bbus\b|14 ?seat|16 ?seat|panel van|shuttle/, 'Minibus & Van'],
      [/convertible|cabrio|spider|roof down|soft ?top/, 'Convertible'],
      [/\bcoupe\b|sports ?car|supercar/, 'Coupe & Sports'],
      [/\bmpv\b|people carrier/, 'MPV / 7-Seater'],
      [/\bsuv\b|crossover|\bsuvs\b/, 'SUV'],
      [/hatch|small car|city car|runabout|first car|student|starter car|little car/, 'Hatchback'],
      [/sedan|saloon/, 'Sedan']
    ];
    for (const [r, b] of B) if (r.test(t)) { f.b = b; said.push(b); break; }
    const seats = t.match(/(\d{1,2})\s*(?:seat|seater|people|passenger)/) || (/(seven|7)[- ]?seat|third row|big family|large family/.test(t) ? [0, 7] : null);
    if (seats) { f.s = +seats[1]; if (f.s > 5) { said.push(f.s + '+ seats'); if (f.b === 'Hatchback' || f.b === 'Sedan') f.b = ''; } else f.s = 0; }
    if (/famil|kids|children/.test(t) && !f.b && !f.s) { f.s = 5; f.b = 'SUV'; said.push('Family SUV'); }
    if (/sport|fast|quick|performance|fun to drive|power|amg\b|\bm ?power|gti|rs\b/.test(t) && f.b !== 'Coupe & Sports' && f.b !== 'Convertible') { f.sp = 1; said.push('Sporty'); }

    // drivetrain, gearbox, fuel, colour
    if (/4x4|4 ?x ?4|4wd|awd|all wheel|off ?road|bush|gravel|farm|4 wheel/.test(t)) { f.x = 1; said.push('4x4 / AWD'); }
    if (/\bauto(matic)?\b|\bauto\b/.test(t)) { f.t = 'Automatic'; said.push('Automatic'); }
    else if (/manual|stick|gear ?stick/.test(t)) { f.t = 'Manual'; said.push('Manual'); }
    if (/diesel/.test(t)) { f.f = 'Diesel'; said.push('Diesel'); }
    else if (/hybrid|electric|\bev\b|plug ?in/.test(t)) { f.f = 'Hybrid'; said.push('Hybrid'); }
    else if (/petrol/.test(t)) { f.f = 'Petrol'; said.push('Petrol'); }
    if (/economical|fuel saver|save fuel|cheap to run|low fuel/.test(t) && !f.f) { said.push('Easy on fuel'); f.sort = 'plo'; if (!f.b) f.b = 'Hatchback'; }
    for (const c of COLOURS) if (new RegExp('\\b' + c + '\\b').test(t)) { f.c = c === 'gray' ? 'Grey' : c[0].toUpperCase() + c.slice(1); said.push(f.c); break; }

    // sort intent
    if (!f.sort) {
      if (/cheap|cheapest|budget|afford|lowest price|least expensive|bargain|first car|student/.test(t)) f.sort = 'plo';
      else if (/luxury|best|top of the range|most expensive|flagship|exotic|supercar/.test(t)) f.sort = 'phi';
      else if (/newest|latest/.test(t)) f.sort = 'yr';
      else if (f.pmax && !f.pmin) f.sort = 'phi'; // show the best car the budget buys first
      else f.sort = 'new';
    }
    return { f, said: [...new Set(said)], monthlyAmt, understood: said.length > 0 || f.sort !== 'new' };
  }

  // Relax a search step by step when nothing matches, and say what changed.
  function findWithRelax(f) {
    let list = results(f); const relaxed = [];
    const steps = [
      ['c', 'colour'], ['q', 'trim'], ['y', 'year'], ['km', 'mileage'], ['f', 'fuel'], ['t', 'gearbox'], ['sp', 'sporty'], ['x', '4x4'], ['s', 'seats'],
      ['pmax', 'budget', ff => { ff.pmax = String(Math.round(+ff.pmax * 1.15)); }], ['md', 'model'], ['b', 'body type'], ['pmin', 'minimum price']
    ];
    const ff = { ...f };
    for (const [k, label, fn] of steps) {
      if (list.length) break;
      if (!ff[k]) continue;
      if (fn) fn(ff); else ff[k] = k === 's' || k === 'x' || k === 'sp' ? 0 : '';
      relaxed.push(label);
      list = results(ff);
    }
    return { list, f: ff, relaxed };
  }

  /* ---------- assistant UI ---------- */
  const drawer = $('#drawer'), scrim = $('#scrim'), msgs = $('#msgs');
  let greeted = false, lastF = null;
  function openAI(q) {
    drawer.classList.add('open'); scrim.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
    if (!greeted) {
      greeted = true;
      bot(`<p>Hi! I can search all ${CARS.length} cars for you.</p><p>Tell me your <b>budget</b> and what you need, like <i>“SUV under R400k”</i> or <i>“automatic bakkie, diesel”</i>.</p>`);
    }
    if (q) ask(q); else setTimeout(() => $('#drawer-q').focus(), 250);
  }
  function closeAI() { if (typeof stopMic === 'function') stopMic(); drawer.classList.remove('open'); scrim.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); }
  const bot = html => { const d = document.createElement('div'); d.className = 'm bot'; d.innerHTML = html; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; return d; };
  const me = txt => { const d = document.createElement('div'); d.className = 'm me'; d.textContent = txt; msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight; };
  const mini = c => `<button class="mini" type="button" data-car="${c.id}"><img src="${img(c, 0, 240)}" alt="" loading="lazy"><span><b>${esc(name(c))}</b><span>${esc(c.v)}</span><span> · ${km(c.km)}</span><strong>${fmt(c.p)}</strong></span></button>`;

  function ask(q) {
    q = q.trim(); if (!q) return;
    me(q);
    const wait = bot('<span class="typing" aria-label="Searching"><i></i><i></i><i></i></span>');
    drawer.classList.add('thinking');
    setTimeout(() => {
      wait.remove(); drawer.classList.remove('thinking');
      let { f, said, understood } = parse(q);
      // follow-ups like "cheaper", "automatic only", "show more"
      if (lastF && /^(cheaper|less|lower|show me cheaper|something cheaper)/i.test(q)) { f = { ...lastF, pmax: String(Math.round((+lastF.pmax || 1e6) * 0.8)), sort: 'phi' }; said = ['Up to ' + fmt(+f.pmax)]; understood = true; }
      else if (lastF && understood && q.split(' ').length <= 3) { const keep = { ...lastF }; for (const [k, v] of Object.entries(f)) if (v && k !== 'sort') keep[k] = v; f = keep; }
      if (!understood) {
        bot(`<p>I didn't quite catch that. Try telling me a <b>budget</b>, a <b>brand</b> or a <b>type of car</b>, for example:</p><div class="pills"><span>Under R250k</span><span>Automatic SUV</span><span>Toyota Fortuner</span><span>Diesel bakkie 4x4</span></div><p style="margin-top:10px">Or WhatsApp our team on <a href="https://wa.me/${WA}" target="_blank" rel="noopener">071 288 3852</a> and a person will help.</p>`);
        return;
      }
      const { list, f: used, relaxed } = findWithRelax(f);
      lastF = used;
      const pills = said.length ? `<div class="pills">${said.map(s => `<span>${esc(s)}</span>`).join('')}</div>` : '';
      if (!list.length) {
        bot(`<p>I looked for:</p>${pills}<p>Nothing matches right now, but stock changes every week. WhatsApp us what you want and we'll find it for you.</p><p><a class="btn btn-wa" style="min-height:40px" href="https://wa.me/${WA}?text=${encodeURIComponent('Hi, I am looking for: ' + q)}" target="_blank" rel="noopener">Send my request on WhatsApp</a></p>`);
        return;
      }
      const top = list.slice(0, 5);
      const lead = relaxed.length
        ? `<p>Nothing matched exactly, so I loosened the <b>${relaxed.join(', ')}</b>. Here are the closest <b>${list.length}</b>:</p>`
        : `<p>I found <b>${list.length} car${list.length > 1 ? 's' : ''}</b> for you:</p>`;
      const tail = '';
      const d = bot(`${lead}${pills}<div class="res" style="margin-top:10px">${top.map(mini).join('')}</div>${list.length > 5 ? `<p style="margin-top:10px"><button class="btn btn-o" type="button" data-showall style="min-height:42px">See all ${list.length} in the list</button></p>` : ''}${tail}`);
      d.querySelector('[data-showall]')?.addEventListener('click', () => { closeAI(); savedOnly = false; set({ ...blank(), ...used }); });
    }, 650);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const sv = e.target.closest('[data-save]');
    if (sv) {
      e.preventDefault(); e.stopPropagation();
      const id = sv.dataset.save; saved.has(id) ? saved.delete(id) : saved.add(id);
      localStorage.setItem('omd-saved', JSON.stringify([...saved]));
      $$(`[data-save="${id}"]`).forEach(b => { if (b.id === 'det-save') b.textContent = saved.has(id) ? '♥ In My Garage' : '♡ Add to My Garage'; else { b.classList.toggle('on', saved.has(id)); b.setAttribute('aria-pressed', saved.has(id)); } });
      $('#saved-n').textContent = saved.size; $('#saved-n').dataset.n = saved.size;
      $('#tb-n').textContent = saved.size; $('#tb-n').dataset.n = saved.size;
      const sb = $('#saved-btn'); sb.classList.remove('bump'); void sb.offsetWidth; if (saved.has(id)) sb.classList.add('bump');
      renderGarage();
      if (savedOnly) render();
      return;
    }
    if (e.target.closest('#saved-btn,[data-garage]')) { openGarage(); return; }
    if (e.target.closest('[data-home]')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (e.target.closest('#f-apply')) { $('#fextra').hidden = true; $('#fbar').classList.remove('open'); $('#f-more').setAttribute('aria-expanded', 'false'); render(); $('#grid').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (e.target.closest('#g-showlist')) { closeGarage(); savedOnly = true; set({}, true); return; }
    if (e.target.closest('#saved-off,#saved-off2')) { savedOnly = false; set({}, false); return; }
    const carEl = e.target.closest('[data-car]');
    if (carEl) { e.preventDefault(); openCar(carEl.dataset.car); return; }
    if (e.target.closest('[data-open-ai]')) { e.preventDefault(); openAI(); return; }
    const ty = e.target.closest('[data-type]'); if (ty) return set({ b: S.b === ty.dataset.type ? '' : ty.dataset.type });
    const br = e.target.closest('[data-brand]'); if (br) return set({ mk: S.mk === br.dataset.brand ? '' : br.dataset.brand });
    const un = e.target.closest('[data-untag]'); if (un) { const k = un.dataset.untag; return set({ [k]: ['s', 'x', 'sp'].includes(k) ? 0 : '', ...(k === 'mk' ? { md: '' } : {}) }, false); }
    if (e.target.closest('[data-reset]')) return set(blank(), false);
    if (e.target.id === 'more') { shown += PAGE; render(); return; }
    const tb = e.target.closest('[data-tab]');
    if (tb) { $$('[data-tab]').forEach(b => { const on = b === tb; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); $('#' + b.dataset.tab).hidden = !on; }); if (tb.dataset.tab === 'tab-ai') $('#hero-q').focus(); return; }
    const hc = e.target.closest('#hero-chips .chip'); if (hc) return openAI(hc.textContent);
    const dc = e.target.closest('#drawer-chips .chip'); if (dc) return ask(dc.textContent);
    if (e.target.closest('#hero-feature')) { e.preventDefault(); const hb = $('#hero-feature'); if (hb.dataset.swiped) { delete hb.dataset.swiped; return; } openCar(hb.hash.slice(5)); }
  });
  $('#hero-ai').addEventListener('submit', e => { e.preventDefault(); const q = $('#hero-q').value; $('#hero-q').value = ''; openAI(q); });
  $('#drawer-form').addEventListener('submit', e => { e.preventDefault(); const q = $('#drawer-q').value; $('#drawer-q').value = ''; ask(q); });

  /* restart the chat */
  $('#ai-restart').addEventListener('click', () => {
    stopMic();
    $('#msgs').innerHTML = ''; greeted = false; lastF = null; $('#drawer-q').value = '';
    openAI();
  });

  /* voice notes: speak instead of typing (browser speech recognition, where supported) */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, micBtn = null;
  function stopMic() { if (rec) { try { rec.abort(); } catch (e) {} } }
  function micState(btn, on) {
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-label', on ? 'Stop listening' : 'Speak instead of typing');
    const inp = btn.dataset.mic === 'hero' ? $('#hero-q') : $('#drawer-q');
    if (on) { inp.dataset.ph = inp.placeholder; inp.placeholder = 'Listening… say your budget or the car'; }
    else if (inp.dataset.ph) inp.placeholder = inp.dataset.ph;
  }
  if (SR) {
    $$('[data-mic]').forEach(b => { b.hidden = false; });
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-mic]'); if (!btn) return;
      e.preventDefault();
      if (rec && micBtn === btn) { rec.stop(); return; }
      stopMic();
      const inp = btn.dataset.mic === 'hero' ? $('#hero-q') : $('#drawer-q');
      const r = new SR(); rec = r; micBtn = btn;
      r.lang = 'en-ZA'; r.interimResults = true; r.maxAlternatives = 1;
      let text = '', failed = false;
      r.onresult = ev => { text = Array.from(ev.results).map(x => x[0].transcript).join(' ').trim(); inp.value = text; };
      r.onerror = ev => {
        failed = true;
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { inp.value = ''; inp.placeholder = 'Microphone blocked. Allow it in your browser, or type instead'; }
        else if (ev.error === 'no-speech') inp.placeholder = "Didn't catch that, tap the mic and try again";
      };
      r.onend = () => {
        if (rec === r) { rec = null; micBtn = null; }
        micState(btn, false);
        if (failed && !text) { setTimeout(() => { if (inp.dataset.ph && !rec) inp.placeholder = inp.dataset.ph; }, 3500); return; }
        if (!text) return;
        inp.value = '';
        if (btn.dataset.mic === 'hero') openAI(text); else ask(text);
      };
      micState(btn, true);
      try { r.start(); } catch (err) { rec = null; micState(btn, false); }
    });
  }
  $('#drawer-x').addEventListener('click', closeAI);
  scrim.addEventListener('click', closeAI);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.classList.contains('open')) closeAI(); });

  const map = { 'f-mk': 'mk', 'f-md': 'md', 'f-y': 'y', 'f-km': 'km', 'f-t': 't', 'f-f': 'f', 'f-pmin': 'pmin', 'f-pmax': 'pmax' };
  for (const [id, k] of Object.entries(map)) $('#' + id).addEventListener('change', e => set({ [k]: e.target.value }, false));
  let qt; $('#f-q').addEventListener('input', e => { clearTimeout(qt); qt = setTimeout(() => set({ q: e.target.value.trim() }, false), 120); });
  $('#f-q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); $('#grid').scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
  document.addEventListener('change', e => { if (e.target.id === 'sort') set({ sort: e.target.value }, false); });
  $('#f-more').addEventListener('click', () => {
    const x = $('#fextra'); x.hidden = !x.hidden;
    $('#fbar').classList.toggle('open', !x.hidden);
    $('#f-more').setAttribute('aria-expanded', String(!x.hidden));
    render();
  });

  // sticky bar shadow
  const fbar = $('#fbar');
  new IntersectionObserver(([en]) => fbar.classList.toggle('stuck', en.intersectionRatio < 1), { threshold: [1], rootMargin: '-73px 0px 0px 0px' }).observe(fbar);

  /* ---------- my garage ---------- */
  const garage = $('#garage');
  function renderGarage() {
    const list = CARS.filter(c => saved.has(c.id));
    $('#g-sub').textContent = list.length ? `${list.length} car${list.length > 1 ? 's' : ''} you like` : 'Cars you like, saved on this device';
    if (!list.length) {
      $('#g-list').innerHTML = `<div class="gempty"><span class="big"><svg width="28" height="28"><use href="#i-heart"/></svg></span><h3>Your garage is empty</h3><p>Tap the heart on any car to park it here. Then send them all to us in one WhatsApp message.</p></div>`;
      $('#g-foot').innerHTML = `<div class="gacts"><button class="btn btn-o" type="button" id="g-browse">Browse cars</button></div>`;
      return;
    }
    for (const id of [...cmpSel]) if (!saved.has(id)) cmpSel.delete(id);
    if (!cmpSel.size) list.slice(0, 3).forEach(c => cmpSel.add(c.id));
    $('#g-list').innerHTML = list.map(c => `<div class="gitem">${mini(c)}${heartBtn(c)}${list.length > 1 ? `<label class="gcmp"><input type="checkbox" data-cmp="${c.id}" ${cmpSel.has(c.id) ? 'checked' : ''}><span>Compare</span></label>` : ''}</div>`).join('');
    const msg = "Hi Omar's Motor Den 👋\nI'm interested in these cars from my garage. Are they still available?\n\n" + list.map((c, i) => `${i + 1}. ${waCar(c)}\n${carUrl(c)}`).join('\n\n');
    $('#g-foot').innerHTML = `<div class="gtotal"><span>${list.length} car${list.length > 1 ? 's' : ''}</span><span>From <b>${fmt(Math.min(...list.map(c => c.p)))}</b></span></div>
      <div class="gacts"><a class="btn btn-wa" href="https://wa.me/${WA}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>Send my garage to Omar's</a>
      ${list.length > 1 ? `<button class="btn btn-dark" type="button" id="g-compare">Compare ${cmpSel.size} cars</button>` : ''}
      <button class="btn btn-line" type="button" id="g-showlist">Show them in the showroom</button></div>`;
  }
  /* ---------- compare (from My Garage) ---------- */
  const cmpSel = new Set();
  const cmpDlg = $('#cmp');
  function syncCmpBtn() { const b = $('#g-compare'); if (b) { b.textContent = cmpSel.size >= 2 ? `Compare ${cmpSel.size} cars` : 'Pick 2 or 3 to compare'; b.disabled = cmpSel.size < 2; } }
  function openCompare() {
    const cars = [...cmpSel].map(id => CARS.find(c => c.id === id)).filter(Boolean).slice(0, 3);
    if (cars.length < 2) return;
    const best = { p: Math.min(...cars.map(c => c.p)), km: Math.min(...cars.map(c => c.km)), y: Math.max(...cars.map(c => c.y)) };
    const tag = '<em class="best">Best</em>';
    const same = k => new Set(cars.map(c => c[k])).size === 1;
    if (same('p')) best.p = NaN; if (same('km')) best.km = NaN; if (same('y')) best.y = NaN;
    const rows = [
      ['Price', c => `<b class="cp">${fmt(c.p)}</b>${c.p === best.p ? tag : ''}`],
      ['Year', c => `${c.y}${c.y === best.y ? tag : ''}`],
      ['Mileage', c => `${km(c.km)}${c.km === best.km ? tag : ''}`],
      ['Condition', c => c.km <= 1000 ? 'New' : 'Used'],
      ['Gearbox', c => esc(c.t)], ['Fuel', c => esc(c.f)], ['Body', c => esc(c.b)],
      ['Drive', c => c.x ? '4x4 / AWD' : '2WD'], ['Seats', c => c.s || '-'], ['Colour', c => esc(c.c || '-')]
    ];
    const msg = "Hi Omar's Motor Den 👋\nI'm comparing these cars. Can you help me choose?\n\n" + cars.map((c, i) => `${i + 1}. ${waCar(c)}\n${carUrl(c)}`).join('\n\n');
    $('#cmp-body').innerHTML = `<h2 id="cmp-title">Compare cars</h2>
      <div class="cmp-scroll"><table class="cmp-t" style="--n:${cars.length}">
        <thead><tr><th scope="col"><span class="sr">Spec</span></th>${cars.map(c => `<th scope="col"><button type="button" class="cmp-car" data-car="${c.id}"><img src="${img(c, 0, 500)}" alt=""><span>${esc(name(c))}</span><small>${esc(c.v)}</small></button></th>`).join('')}</tr></thead>
        <tbody>${rows.map(([k, f]) => `<tr><th scope="row">${k}</th>${cars.map(c => `<td>${f(c)}</td>`).join('')}</tr>`).join('')}
        <tr class="acts"><th scope="row"></th>${cars.map(c => `<td><button class="btn btn-line" type="button" data-car="${c.id}">View car</button></td>`).join('')}</tr></tbody>
      </table></div>
      <div class="cmp-foot"><a class="btn btn-wa" href="https://wa.me/${WA}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg>Ask us which one to choose</a></div>`;
    closeGarage();
    cmpDlg.showModal();
  }
  $('#cmp-x').addEventListener('click', () => cmpDlg.close());
  cmpDlg.addEventListener('click', e => {
    if (e.target === cmpDlg) return cmpDlg.close();
    if (e.target.closest('[data-car]')) cmpDlg.close();
  });
  document.addEventListener('change', e => {
    const cb = e.target.closest('[data-cmp]'); if (!cb) return;
    if (cb.checked) { if (cmpSel.size >= 3) { cb.checked = false; cb.closest('.gcmp').classList.add('shake'); setTimeout(() => cb.closest('.gcmp')?.classList.remove('shake'), 400); return; } cmpSel.add(cb.dataset.cmp); }
    else cmpSel.delete(cb.dataset.cmp);
    syncCmpBtn();
  });
  document.addEventListener('click', e => { if (e.target.closest('#g-compare')) openCompare(); });

  function openGarage() { closeAI(); renderGarage(); garage.classList.add('open'); scrim.classList.add('open'); garage.setAttribute('aria-hidden', 'false'); $('#garage-x').focus(); }
  function closeGarage() { garage.classList.remove('open'); if (!drawer.classList.contains('open')) scrim.classList.remove('open'); garage.setAttribute('aria-hidden', 'true'); }
  $('#garage-x').addEventListener('click', closeGarage);
  scrim.addEventListener('click', closeGarage);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && garage.classList.contains('open')) closeGarage(); });
  document.addEventListener('click', e => {
    if (e.target.closest('#g-browse')) { closeGarage(); savedOnly = false; set(blank()); }
    if (e.target.closest('#garage [data-car]')) closeGarage();
  });

  /* ---------- Google reviews slider (auto-plays, pauses on hover/touch) ---------- */
  (() => {
    const track = $('#rtrack'), dots = $('#rdots'), R = window.REVIEWS || [];
    if (!track || !R.length) { const s = $('#reviews'); if (s) s.hidden = true; return; }
    const ini = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
    track.innerHTML = R.map((r, i) => `<article class="rcard" aria-roledescription="slide" aria-label="Review ${i + 1} of ${R.length}">
      <div class="rstars" aria-label="${r.stars} out of 5 stars">${'★'.repeat(r.stars)}<span>${'★'.repeat(5 - r.stars)}</span></div>
      <p>${esc(r.text)}</p>
      <div class="rwho"><span class="rav">${esc(ini(r.name))}</span><span><b>${esc(r.name)}</b><small>${esc(r.when || '')}</small></span><span class="rg" aria-label="Google review">G</span></div>
    </article>`).join('');
    const cards = () => [...track.children];
    const per = () => Math.max(1, Math.round(track.clientWidth / cards()[0].getBoundingClientRect().width));
    const pages = () => Math.max(1, cards().length - per() + 1);
    let idx = 0, t = null, paused = false;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function drawDots() { dots.innerHTML = Array.from({ length: pages() }, (_, i) => `<button type="button" data-rd="${i}" aria-label="Go to review ${i + 1}" ${i === idx ? 'aria-current="true"' : ''}></button>`).join(''); }
    function go(i, smooth = true) {
      idx = (i + pages()) % pages();
      track.scrollTo({ left: cards()[idx].offsetLeft - track.offsetLeft, behavior: smooth && !reduce ? 'smooth' : 'auto' });
      $$('button', dots).forEach((d, j) => d.toggleAttribute('aria-current', j === idx));
    }
    function play() { clearInterval(t); if (!paused && !reduce) t = setInterval(() => go(idx + 1), 4500); }
    const pause = v => { paused = v; v ? clearInterval(t) : play(); };
    document.addEventListener('click', e => {
      const n = e.target.closest('[data-rv]'); if (n) { go(idx + +n.dataset.rv); play(); }
      const d = e.target.closest('[data-rd]'); if (d) { go(+d.dataset.rd); play(); }
    });
    const sec = $('#reviews');
    sec.addEventListener('mouseenter', () => pause(true));
    sec.addEventListener('mouseleave', () => pause(false));
    sec.addEventListener('focusin', () => pause(true));
    sec.addEventListener('focusout', () => pause(false));
    track.addEventListener('touchstart', () => pause(true), { passive: true });
    track.addEventListener('touchend', () => setTimeout(() => pause(false), 3000), { passive: true });
    let st; track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => { const x = track.scrollLeft; const i = cards().reduce((b, c, j) => Math.abs(c.offsetLeft - track.offsetLeft - x) < Math.abs(cards()[b].offsetLeft - track.offsetLeft - x) ? j : b, 0); idx = Math.min(i, pages() - 1); $$('button', dots).forEach((d, j) => d.toggleAttribute('aria-current', j === idx)); }, 120); }, { passive: true });
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { go(idx + 1); play(); } if (e.key === 'ArrowLeft') { go(idx - 1); play(); } });
    addEventListener('resize', () => { drawDots(); go(Math.min(idx, pages() - 1), false); });
    document.addEventListener('visibilitychange', () => document.hidden ? clearInterval(t) : play());
    drawDots(); play();
  })();

  /* ---------- mega menu ---------- */
  const mega = $('#mega'); let mmTimer;
  const hoverable = matchMedia('(hover: hover) and (min-width: 861px)');
  function openMega(which) {
    clearTimeout(mmTimer);
    mega.hidden = false; mega.dataset.show = which;
    $$('[data-mm]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.mm === which)));
    $('#burger').setAttribute('aria-expanded', String(which === 'all'));
  }
  function closeMega() { delete mega.dataset.pin; mega.hidden = true; mega.dataset.show = ''; $$('[data-mm]').forEach(b => b.setAttribute('aria-expanded', 'false')); $('#burger').setAttribute('aria-expanded', 'false'); }
  $$('[data-mm]').forEach(b => {
    b.addEventListener('click', () => (!hoverable.matches && mega.dataset.show === b.dataset.mm && !mega.hidden) ? closeMega() : openMega(b.dataset.mm));
    b.addEventListener('mouseenter', () => { if (hoverable.matches) openMega(b.dataset.mm); });
  });
  $('#burger').addEventListener('click', () => mega.hidden ? openMega('all') : closeMega());
  $('.top').addEventListener('mouseleave', () => { if (hoverable.matches && !mega.dataset.pin && mega.dataset.show !== 'all') mmTimer = setTimeout(closeMega, 250); });
  $('.top').addEventListener('mouseenter', () => { clearTimeout(mmTimer); delete mega.dataset.pin; });
  $$('.nav a').forEach(a => a.addEventListener('mouseenter', () => { if (hoverable.matches && !mega.dataset.pin) closeMega(); }));
  document.addEventListener('click', e => {
    if (!mega.hidden && !e.target.closest('.top')) closeMega();
    if (e.target.closest('#mega [data-type],#mega [data-brand],[data-close-mega],[data-allcars],#mega [data-open-ai]')) closeMega();
    if (e.target.closest('[data-allcars]')) { e.preventDefault(); savedOnly = false; set(blank()); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mega.hidden) closeMega(); });

  /* ---------- bottom bar state ---------- */
  const tbHome = $('.tabbar [data-home]'), tbShow = $('.tabbar [data-allcars]');
  const tbSync = () => { const y = $('#stock').getBoundingClientRect().top; const inShow = y < innerHeight * 0.5 && $('footer').getBoundingClientRect().top > innerHeight * 0.5; tbShow.classList.toggle('on', inShow); tbHome.classList.toggle('on', !inShow && scrollY < $('#stock').offsetTop); };
  addEventListener('scroll', tbSync, { passive: true });

  /* ---------- start ---------- */
  renderStatic();
  fillHero();
  (() => { const d = new Date(), day = d.getDay(), h = d.getHours() + d.getMinutes() / 60; const el = $('#open-now'); if (!el) return; if (day >= 1 && day <= 5 && h >= 8 && h < 17) el.innerHTML = '<i class="dot"></i> Open now · closes 17:00'; else el.textContent = 'Mon to Fri, until 17:00. WhatsApp us any time.'; })();
  loadUrl();
  render();
  routeHash();
  (() => {
    const p = new URLSearchParams(BOOTQ);
    const clean = () => { ['menu', 'ai', 'garage'].forEach(k => p.delete(k)); const q = p.toString(); history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); };
    if (p.has('ai')) { clean(); setTimeout(() => openAI(), 200); }
    else if (p.has('garage')) { clean(); setTimeout(() => openGarage(), 200); }
    else if (p.has('menu')) { const m = p.get('menu'); clean(); setTimeout(() => { const b = document.querySelector(`.mm-btn[data-mm="${m}"]`); if (b && getComputedStyle(b).display !== 'none') { b.click(); mega.dataset.pin = '1'; } else { const bg = document.getElementById('burger'); if (bg) bg.click(); } }, 200); }
  })();
  tbSync();
  window.__omd = { parse, findWithRelax }; // handy for testing in the console
})();
