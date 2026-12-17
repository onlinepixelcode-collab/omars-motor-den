/* Footer: opening hours with today highlighted and an "open now" status (South African time). */
(() => {
  const HOURS = [ // Sun..Sat; null = closed. Saturday to be confirmed by Omar.
    null, [8, 17], [8, 17], [8, 17], [8, 17], [8, 17], 'tbc'
  ];
  const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Johannesburg' }));
  const day = now.getDay(), h = now.getHours() + now.getMinutes() / 60;
  const fmt = x => String(Math.floor(x)).padStart(2, '0') + ':' + String(Math.round((x % 1) * 60)).padStart(2, '0');
  const label = v => v === 'tbc' ? 'Call to confirm' : v ? `${fmt(v[0])} – ${fmt(v[1])}` : 'Closed';
  const days = document.querySelector('[data-sf-days]');
  if (days) days.innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `<li class="${d === day ? 'today' : ''}${!HOURS[d] ? ' closed' : ''}${HOURS[d] === 'tbc' ? ' tbc' : ''}"><span class="d">${NAMES[d]}${d === day ? '<em>Today</em>' : ''}</span><b>${label(HOURS[d])}</b></li>`).join('');
  const t = HOURS[day], open = Array.isArray(t) && h >= t[0] && h < t[1];
  let next = '';
  if (!open) { for (let i = 1; i <= 7; i++) { const d = (day + i) % 7, v = HOURS[d]; if (Array.isArray(v)) { next = `Opens ${i === 1 ? 'tomorrow' : NAMES[d]} at ${fmt(v[0])}`; break; } } if (Array.isArray(t) && h < t[0]) next = `Opens today at ${fmt(t[0])}`; }
  const nowEl = document.querySelector('[data-sf-now]');
  if (nowEl) { nowEl.classList.toggle('is-open', open); nowEl.innerHTML = open ? `<i></i><b>Open now</b><span>Until ${fmt(t[1])} today</span>` : `<i></i><b>Closed now</b><span>${next}</span>`; }
  const st = document.querySelector('[data-sf-status]');
  if (st) { st.classList.toggle('is-open', open); st.innerHTML = open ? `<i></i><span>Open now · Until ${fmt(t[1])} today</span>` : `<i></i><span>Closed now · ${next}</span>`; }
  const yr = document.getElementById('yr'); if (yr) yr.textContent = now.getFullYear();
})();
