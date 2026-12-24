// Personalise a link without putting names in the code: /pick-a-show/#to=Alex&from=Sam
const who = new URLSearchParams(location.hash.slice(1));
const TO = (who.get('to') || '').slice(0, 30), FROM = (who.get('from') || '').slice(0, 30);

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13z"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M6 3l15 9-15 9z"/></svg>';
const EQ = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>';
const SPEAKER = '<svg viewBox="0 0 100 100"><rect x="22" y="6" width="56" height="88" rx="4"/><circle cx="50" cy="30" r="11"/><circle cx="50" cy="66" r="20"/><circle cx="50" cy="66" r="7"/></svg>';

// ---------- Shows ----------
const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const parse = d => new Date(d.length > 10 ? d : d + 'T12:00');
const fmt = (d, o) => parse(d).toLocaleDateString('en-US', o);
const dayName = d => fmt(d, { weekday: 'short' }), month = d => fmt(d, { month: 'short' }), dayNum = d => parse(d).getDate();
const longDate = d => fmt(d, { weekday: 'long', month: 'long', day: 'numeric' });
const time = d => d.length > 10 ? parse(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
const uniqDays = s => s.dates.filter((d, i, a) => a.findIndex(x => x.slice(0, 10) === d.slice(0, 10)) === i);

const shows = SHOWS.map(s => ({ ...s, dates: s.dates.filter(d => d.slice(0, 10) >= today) })).filter(s => s.dates.length);
const byId = Object.fromEntries(shows.map(s => [s.id, s]));
// New York is hidden until the visitor adds it. Anything already kept or picked stays either way.
const isNyc = s => !!VENUES[s.venue].nyc;
const pool = () => st.nyc ? shows : shows.filter(s => !isNyc(s));
const city = v => v.place.split(',')[0];
const where = v => v.name + (v.nyc && !v.name.includes(city(v)) ? ', ' + city(v) : '');

// Filters: any choice within a group matches, and every group has to match.
const GROUPS = [
  { k: 'area', label: 'Area', nyc: true, opts: [['dc', 'DC area', s => !isNyc(s)], ['ny', 'New York City', isNyc]] },
  { k: 'venue', label: 'Venue', opts: ['DC', 'MD', 'VA', 'NY', 'NJ'].flatMap(x => Object.keys(VENUES).filter(v => VENUES[v].place.endsWith(x)).map(v => [v, VENUES[v].name, s => s.venue === v])) },
  { k: 'style', label: 'Music', opts: [['pop', 'Pop'], ['rock', 'Rock'], ['soul', 'R&B, soul & rap'], ['throwback', 'Throwbacks'], ['country', 'Country & folk'], ['latin', 'Latin'], ['dance', 'Dance'], ['orchestra', 'Orchestras']].map(([k, l]) => [k, l, s => s.styles.includes(k)]) },
  { k: 'month', label: 'Month', opts: [...new Set(shows.flatMap(s => s.dates.map(d => d.slice(0, 7))))].sort().map(m => [m, fmt(m + '-01', { month: 'short' }), s => s.dates.some(d => d.startsWith(m))]) },
  { k: 'size', label: 'Setting', opts: [['big', 'Stadiums & arenas', s => /Stadium|Arena/.test(VENUES[s.venue].kind)], ['out', 'Outdoors', s => VENUES[s.venue].out], ['hall', 'Halls & theaters', s => /hall|Theater/.test(VENUES[s.venue].kind)]] },
  { k: 'price', label: 'Price from', opts: [['a', 'Under $75', s => s.price && s.price < 75], ['b', '$75 to $125', s => s.price >= 75 && s.price <= 125], ['c', 'Over $125', s => s.price > 125]] }
].map(g => ({ ...g, opts: g.opts.map(([k, label, test]) => ({ k, label, test })).filter(o => shows.some(o.test)) }));
const passes = (s, skip) => GROUPS.every(g => g.k === skip || !st.f[g.k]?.length || g.opts.some(o => st.f[g.k].includes(o.k) && o.test(s)));
const chosen = () => GROUPS.flatMap(g => g.opts.filter(o => st.f[g.k]?.includes(o.k)).map(o => ({ g, o })));

// ---------- Saved state ----------
const LIMIT = 2;
// The date when there is nothing to choose: a single night, or one ticket that covers every day.
function soleDate(s) { return s.dates.length === 1 || s.bundle ? s.dates[0] : null; }
const KEY = 'pick-a-show';
// Opening /pick-a-show/?fresh clears this browser's keeps and picks, then drops the word so a reload doesn't clear them again.
if (new URLSearchParams(location.search).has('fresh')) {
  try { localStorage.removeItem(KEY); } catch {}
  window.history.replaceState(null, '', location.pathname + location.hash);
}
let st = { keeps: [], passed: [], picks: [], torn: false, nyc: false, seed: Math.floor(Math.random() * 1e6), f: {}, started: false };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
st.keeps = st.keeps.filter(id => byId[id]);
// Earlier versions held a single pick, and an opening page worth seeing again now that it says two.
if (st.pick) st.picks = [{ id: st.pick.id, date: st.pick.date }];
if (st.v !== 2) { st.v = 2; st.started = false; st.torn = false; }
delete st.pick; delete st.filter;
st.picks = st.picks.filter(p => byId[p.id]).map(p => {
  // Match on the day, since a start time may have been added after the pick was made.
  const s = byId[p.id];
  return { id: p.id, date: p.date && (s.dates.find(d => d === p.date) || s.dates.find(d => d.slice(0, 10) === p.date.slice(0, 10))) || soleDate(s) };
});
if (!st.picks.length) st.torn = false;
st.f = Object.fromEntries(GROUPS.map(g => [g.k, (st.f?.[g.k] || []).filter(k => g.opts.some(o => o.k === k))]));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} badge(); };
function badge(pop) {
  const b = $('#count');
  b.hidden = !st.keeps.length; b.textContent = st.keeps.length;
  const p = $('#picked');
  p.hidden = !st.picks.length; p.textContent = st.picks.length + '/' + LIMIT;
  if (pop) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
}
const isKept = id => st.keeps.includes(id);
const isPicked = id => st.picks.some(p => p.id === id);
function setKeep(id, on) {
  st.keeps = st.keeps.filter(x => x !== id);
  st.passed = st.passed.filter(x => x !== id);
  if (on) st.keeps.push(id);
  save(); badge(on);
}

// A shuffle that stays put for this visitor, biggest acts first.
const rnd = s => { let h = st.seed; for (const c of s.id) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0; return (h ^ h >>> 15) >>> 0; };
const order = [...shows].sort((a, b) => b.big - a.big || rnd(a) - rnd(b));
const queue = () => order.filter(s => (st.nyc || !isNyc(s)) && passes(s) && !isKept(s.id) && !st.passed.includes(s.id));

// ---------- Posters ----------
// Photos come from Wikimedia Commons (photos.js), then Deezer. If neither loads, the poster shows a drawn speaker.
const photos = s => [PHOTOS[s.deezer]?.[0], s.photo && `https://cdn-images.dzcdn.net/images/artist/${s.photo}/500x500-000000-80-0-0.jpg`].filter(Boolean);
function photo(s) {
  const [src, alt] = photos(s);
  return src ? `<img alt="" draggable="false" src="${src}"${alt ? ` data-alt="${alt}"` : ''}>` : `<div class="noimg">${SPEAKER}</div>`;
}
function poster(s, extra = '', cost = true) {
  const days = uniqDays(s), d = days[0], last = days[days.length - 1];
  const dd = days.length === 1 ? dayNum(d) : month(d) === month(last) ? dayNum(d) + '–' + dayNum(last) : dayNum(d) + '+';
  const v = VENUES[s.venue];
  return `<div class="poster g-${s.styles[0]}" data-id="${s.id}">
    <div class="pic">${photo(s)}
      <div class="when">${days.length === 1 ? dayName(d) : month(d)}<b>${dd}</b>${days.length === 1 ? month(d) : days.length + ' days'}</div>
      ${cost && s.price ? `<div class="cost"><small>about</small>$${s.price}</div>` : ''}${extra}
    </div>
    <div class="name"><span>${esc(s.name)}</span></div>
    <div class="band">${esc(v.name)}<span>${!s.support ? esc(v.place) : (v.nyc ? esc(city(v)) + ', ' : '') + 'with ' + esc(s.support)}</span></div>
  </div>`;
}
// Photos are only decoration, so a missing one never leaves a hole.
document.addEventListener('error', e => {
  const i = e.target;
  if (i.tagName !== 'IMG') return;
  if (i.dataset.alt) { i.src = i.dataset.alt; delete i.dataset.alt; }
  else i.outerHTML = `<div class="noimg">${SPEAKER}</div>`;
}, true);

// Set each name as large as its box allows.
function fit(root) {
  for (const box of root.querySelectorAll('.poster .name')) {
    const w = box.clientWidth, h = box.clientHeight, t = box.firstElementChild;
    if (!w) continue;
    let lo = 8, hi = h * 1.1;
    while (hi - lo > 1) {
      const m = (lo + hi) / 2;
      box.style.fontSize = m + 'px';
      box.scrollWidth > w || t.offsetHeight > h || t.offsetWidth > w ? hi = m : lo = m;
    }
    box.style.fontSize = lo + 'px';
  }
}
const refit = () => fit(document);
document.fonts?.ready.then(refit);
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refit, 120); });

// ---------- Songs: 30-second previews from Deezer's public API ----------
const songCache = {};
function songs(s) {
  if (!s.deezer) return Promise.resolve([]);
  return songCache[s.deezer] ||= new Promise((ok, no) => {
    const cb = 'dz' + s.deezer, el = document.createElement('script');
    const end = f => { clearTimeout(t); el.remove(); window[cb] = () => {}; f(); };
    const t = setTimeout(() => end(no), 8000);
    window[cb] = r => end(() => {
      const all = (r.data || []).filter(x => x.preview);
      const holiday = /christmas|santa|navidad|holiday|noel|silent night|let it snow|jingle|campana|snowman|silver bells|new year|mistletoe|go tell it on/i;
      const rest = all.filter(x => !holiday.test(x.title));
      const seen = new Set();
      ok((rest.length ? rest : all).filter(x => !seen.has(x.title_short) && seen.add(x.title_short)).slice(0, 3).map(x => ({ title: x.title_short || x.title, src: x.preview })));
    });
    el.onerror = () => end(no);
    el.src = `https://api.deezer.com/artist/${s.deezer}/top?limit=12&output=jsonp&callback=${cb}`;
    document.head.append(el);
  }).catch(() => { delete songCache[s.deezer]; return []; });
}

const audio = new Audio();
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let radio = false, unlocked = false, playing = null, ticket = 0;
async function play(s, i = 0, retry = true) {
  // Phones only allow sound that starts inside a tap, so claim the player before the lookup.
  if (!unlocked) { unlocked = true; audio.src = SILENCE; audio.play().catch(() => {}); }
  const mine = ++ticket;
  audio.pause();
  playing = { id: s.id, i, title: 'Loading…' }; paint();
  const list = await songs(s);
  if (mine !== ticket) return;
  if (!list[i]) { stop(); if (s.deezer) toast("Couldn't load a song just now"); return; }
  playing.title = list[i].title; audio.src = list[i].src;
  // Preview links can expire while the page sits open, so fetch a fresh one before giving up.
  try { await audio.play(); } catch { if (mine !== ticket) return; delete songCache[s.deezer]; return retry ? play(s, i, false) : stop(); }
  if (mine === ticket) paint();
}
function stop() { ticket++; audio.pause(); playing = null; paint(); }
audio.onended = () => { if (!playing) return; const s = byId[playing.id], n = playing.i + 1; songs(s).then(l => l[n] ? play(s, n) : stop()); };
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) { radio = false; stop(); } });

function paint() {
  for (const b of document.querySelectorAll('.play')) {
    const on = playing?.id === b.dataset.play;
    b.innerHTML = on ? EQ + `<span>${esc(playing.title)}</span>` : PLAY + '<span>Hear them</span>';
    b.setAttribute('aria-label', on ? 'Stop the music' : 'Play a song');
  }
  for (const b of document.querySelectorAll('.songs button')) {
    const on = playing?.id === b.dataset.song && playing.i === +b.dataset.i;
    b.classList.toggle('on', on);
    b.innerHTML = (on ? EQ : PLAY) + `<span>${esc(b.dataset.title)}</span>`;
  }
}

// ---------- Details ----------
function facts(s, actions) {
  const v = VENUES[s.venue];
  return `<div class="facts"><h3>${esc(s.name)}</h3>${s.tour ? `<p class="tour">${esc(s.tour)}</p>` : ''}
    <dl><dt>When</dt><dd>${s.dates.map(d => longDate(d) + (time(d) ? ', ' + time(d) : '')).join('<br>')}</dd>
    <dt>Where</dt><dd>${esc(v.name)}<small>${v.kind}, ${esc(v.place)}</small></dd>
    ${s.support ? `<dt>With</dt><dd>${esc(s.support)}</dd>` : ''}
    <dt>Price</dt><dd>${s.price ? 'From about $' + s.price : 'Not known yet'}<small>${esc(s.priceNote || `Lowest resale seat seen by ${fmt(CHECKED, { month: 'long', day: 'numeric' })}. It will move.`)}</small></dd></dl>
    <div class="songs" data-songs="${s.id}"></div>
    <div class="acts">${actions}</div></div>`;
}
async function fillSongs(root, s) {
  const list = await songs(s), box = root.querySelector(`[data-songs="${s.id}"]`);
  if (!box) return;
  if (!list.length) return box.remove();
  box.innerHTML = list.map((x, i) => `<button type="button" data-song="${s.id}" data-i="${i}" data-title="${esc(x.title)}"></button>`).join('');
  paint();
}
const sheet = $('#sheet');
const pickBtn = s => isPicked(s.id) ? '<button class="btn" type="button" data-go="won">See your picks</button>' : `<button class="btn" type="button" data-pick="${s.id}">Pick this show</button>`;
function openSheet(s) {
  sheet.innerHTML = `<button class="round x" type="button" data-close aria-label="Close">${CROSS}</button><div class="in">${poster(s)}${facts(s,
    `${pickBtn(s)}
     <button class="btn alt" type="button" data-toggle="${s.id}">${isKept(s.id) ? 'Remove from keeps' : 'Keep'}</button>
     <a class="link" href="${s.url}" target="_blank" rel="noopener">Tickets and info</a>`)}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0; fit(sheet); fillSongs(sheet, s);
}
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
sheet.addEventListener('close', () => { if (!radio) stop(); if (view !== 'won') render(); });

// ---------- Flip ----------
let history = [];
const deck = $('#deck');
const top_ = () => deck.querySelector('.poster:last-child');
const card = s => poster(s, `<b class="stamp yes">Keep</b><b class="stamp no">Pass</b>${s.deezer ? `<button class="play" type="button" data-play="${s.id}"></button>` : ''}`);

function drawFlip() { filterButtons(); drawDeck(); }
function drawDeck() {
  const q = queue();
  const ids = q.slice(0, 3).map(s => s.id).reverse();
  if (!q.length) {
    deck.innerHTML = `<div class="empty"><h2>That's every poster${chosen().length ? ' that fits your filters' : ''}</h2>
      ${st.keeps.length ? '<button class="btn big" type="button" data-go="keeps">See your keeps</button>' : ''}
      ${chosen().length ? '<button class="btn alt" type="button" data-clear>Clear the filters</button>' : ''}
      <button class="link" type="button" data-again>Bring back the ones you passed</button></div>`;
  } else {
    // Reuse cards already in the pile so photos never flash.
    deck.querySelector('.empty')?.remove();
    for (const el of [...deck.children]) if (!ids.includes(el.dataset.id)) el.remove();
    ids.forEach(id => {
      let el = deck.querySelector(`[data-id="${id}"]`);
      if (!el) { const t = document.createElement('template'); t.innerHTML = card(byId[id]); el = t.content.firstElementChild; }
      el.style.transform = ''; el.inert = id !== ids[ids.length - 1];
      el.querySelectorAll('.stamp').forEach(b => b.style.opacity = 0);
      if (deck.children[ids.indexOf(id)] !== el) deck.insertBefore(el, deck.children[ids.indexOf(id)] || null);
    });
    fit(deck);
  }
  for (const id of ['#pass', '#keep', '#info']) $(id).disabled = !q.length;
  $('#undo').disabled = !history.length;
  const s = q[0], side = $('#side');
  side.innerHTML = s ? facts(s, `${pickBtn(s)}<a class="link" href="${s.url}" target="_blank" rel="noopener">Tickets and info</a>`) : '';
  if (s && matchMedia('(min-width:900px)').matches) fillSongs(side, s);
  q.slice(0, 2).forEach(songs);
  paint();
}
function decide(keep, from = 0) {
  const el = top_(); if (!el) return;
  const id = el.dataset.id;
  history.push({ id }); if (history.length > 50) history.shift();
  if (keep) setKeep(id, true); else { st.passed.push(id); save(); }
  // The flying copy leaves the pile at once, so quick swipes never wait for the animation.
  if (!calm) {
    const r = deck.getBoundingClientRect(), dir = keep ? 1 : -1;
    el.classList.remove('move', 'drag'); el.inert = true;
    el.querySelector(keep ? '.yes' : '.no').style.opacity = 1;
    const holder = document.createElement('div');
    holder.className = 'deck'; holder.style.cssText = `position:fixed;pointer-events:none;z-index:15;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    holder.append(el); document.body.append(holder);
    el.animate([{ transform: el.style.transform || 'none' }, { transform: `translate(${dir * (innerWidth * .6 + 320)}px,${from ? 40 : -30}px) rotate(${dir * 24}deg)` }], { duration: 380, easing: 'cubic-bezier(.3,.1,.6,1)' }).onfinish = () => holder.remove();
  } else el.remove();
  navigator.vibrate?.(keep ? 18 : 8);
  drawDeck();
  const next = queue()[0];
  if (radio && next?.deezer) play(next); else stop();
}
function undo() {
  const h = history.pop(); if (!h) return;
  setKeep(h.id, false);
  // Put it back on top, even if the filters or the New York switch have changed since.
  if (isNyc(byId[h.id])) st.nyc = true;
  if (!passes(byId[h.id])) clearFilters();
  save();
  const i = order.indexOf(byId[h.id]); order.unshift(...order.splice(i, 1));
  drawFlip();
  if (radio) play(byId[h.id]); else stop();
}

let drag = null;
deck.addEventListener('pointerdown', e => {
  const el = e.target.closest('.poster');
  if (!el || el !== top_() || e.target.closest('.play') || e.button) return;
  drag = { el, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0 };
  el.classList.remove('move');
});
addEventListener('pointermove', e => {
  if (!drag) return;
  drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y;
  if (!drag.on && Math.abs(drag.dx) > 6) { drag.on = true; drag.el.classList.add('drag'); try { drag.el.setPointerCapture(e.pointerId); } catch {} }
  if (!drag.on) return;
  drag.el.style.transform = `translate(${drag.dx}px,${drag.dy * .3}px) rotate(${drag.dx / 18}deg)`;
  drag.el.querySelector('.yes').style.opacity = Math.max(0, Math.min(1, (drag.dx - 20) / 70));
  drag.el.querySelector('.no').style.opacity = Math.max(0, Math.min(1, (-drag.dx - 20) / 70));
});
function drop(e) {
  if (!drag) return;
  const { el, dx, dy = 0, t, on } = drag, speed = Math.abs(dx) / Math.max(1, e.timeStamp - t);
  drag = null; el.classList.remove('drag');
  if (e.type === 'pointerup' && on && (Math.abs(dx) > 90 || (speed > .5 && Math.abs(dx) > 35))) return decide(dx > 0, dy);
  if (e.type === 'pointerup' && !on && Math.abs(dy) < 8) { tapped = el.dataset.id; return; }
  el.classList.add('move'); el.style.transform = '';
  el.querySelectorAll('.stamp').forEach(b => b.style.opacity = 0);
}
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
// Open on the click, not the pointerup, or the same tap can land on the sheet's close button.
let tapped = null;
deck.addEventListener('click', () => { const id = tapped; tapped = null; if (id) openSheet(byId[id]); });
$('#pass').onclick = () => decide(false);
$('#keep').onclick = () => decide(true);
$('#undo').onclick = undo;
$('#info').onclick = () => { const el = top_(); if (el) openSheet(byId[el.dataset.id]); };
addEventListener('keydown', e => {
  if (view !== 'flip' || sheet.open || fbox.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') decide(true);
  else if (e.key === 'ArrowLeft') decide(false);
  else if (e.key === 'ArrowUp') $('#info').onclick();
  else if (e.key === 'ArrowDown' || e.key === 'Backspace') undo();
  else return;
  e.preventDefault();
});

// ---------- Filters ----------
const fbox = $('#filters');
const SLIDERS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h9M18 7h3M3 17h3M12 17h9"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/></svg>';
function filterButtons() {
  const c = chosen();
  for (const b of document.querySelectorAll('.filter')) {
    b.classList.toggle('on', c.length > 0);
    b.innerHTML = SLIDERS + '<span>' + (!c.length ? 'Filter' : view === 'flip' ? esc(c[0].o.label) + (c.length > 1 ? ` +${c.length - 1}` : '') : 'Filter') + '</span>' + (c.length && view !== 'flip' ? `<b>${c.length}</b>` : '');
    b.setAttribute('aria-label', c.length ? `Filters, ${c.length} on` : 'Filters');
  }
  for (const b of document.querySelectorAll('.nyc')) b.setAttribute('aria-checked', st.nyc);
  $('#active').innerHTML = c.map(({ g, o }) => `<button type="button" data-g="${g.k}" data-o="${o.k}" aria-label="Remove ${esc(o.label)}">${esc(o.label)}${CROSS}</button>`).join('') + (c.length > 1 ? '<button class="link" type="button" data-clear>Clear all</button>' : '');
}
function openFilters() {
  fbox.innerHTML = `<div class="fhead"><h2 id="ftitle">Filter</h2><button class="round x" type="button" data-fclose aria-label="Close">${CROSS}</button></div>
    <div class="fbody"></div>
    <div class="ffoot"><button class="link" type="button" data-clear>Clear all</button><button class="btn" type="button" data-fclose id="fdone"></button></div>`;
  fillFilters(); fbox.showModal(); fbox.querySelector('.fbody').scrollTop = 0;
}
function fillFilters() {
  const now = pool(), opt = (g, o) => `<button type="button" data-g="${g.k}" data-o="${o.k}">${esc(o.label)} <i></i></button>`;
  const set = (g, label, opts) => { const has = opts.filter(o => now.some(o.test)); return has.length ? `<fieldset><legend>${label}</legend><div class="opts">${has.map(o => opt(g, o)).join('')}</div></fieldset>` : ''; };
  fbox.querySelector('.fbody').innerHTML = `<button class="switch" type="button" role="switch" data-nyc aria-checked="${st.nyc}"><span>Include New York City<small>${shows.filter(isNyc).length} more shows, from the Garden to Brooklyn</small></span><i></i></button>`
    + GROUPS.filter(g => st.nyc || !g.nyc).map(g => g.k === 'venue' && st.nyc
      ? set(g, 'Venues around DC', g.opts.filter(o => !VENUES[o.k].nyc)) + set(g, 'Venues around New York', g.opts.filter(o => VENUES[o.k].nyc))
      : set(g, g.label, g.opts)).join('');
  paintFilters();
}
function toggleNyc() {
  st.nyc = !st.nyc;
  // Drop choices that only exist with New York on.
  if (!st.nyc) { st.f.area = []; st.f.venue = st.f.venue.filter(k => !VENUES[k].nyc); }
  save();
  if (fbox.open) { fillFilters(); fbox.querySelector('.switch').focus(); return; }
  refresh();
  toast(st.nyc ? `${shows.filter(isNyc).length} New York shows added` : 'Back to DC shows only');
}
// Each number is what tapping that option would show, given the other groups.
function paintFilters() {
  for (const b of fbox.querySelectorAll('[data-o]')) {
    const g = GROUPS.find(g => g.k === b.dataset.g), o = g.opts.find(o => o.k === b.dataset.o);
    const n = pool().filter(s => o.test(s) && passes(s, g.k)).length, on = st.f[g.k].includes(o.k);
    b.setAttribute('aria-pressed', on); b.classList.toggle('none', !n && !on); b.lastElementChild.textContent = n;
  }
  const n = pool().filter(s => passes(s)).length;
  $('#fdone').textContent = n ? `See ${n} show${n === 1 ? '' : 's'}` : 'No shows match';
  fbox.querySelector('[data-clear]').style.visibility = chosen().length ? '' : 'hidden';
}
function clearFilters() { for (const g of GROUPS) st.f[g.k] = []; save(); }
function toggleFilter(g, o) {
  st.f[g] = st.f[g].includes(o) ? st.f[g].filter(x => x !== o) : [...st.f[g], o];
  save(); fbox.open ? paintFilters() : render();
}
fbox.addEventListener('click', e => { if (e.target === fbox) fbox.close(); });
fbox.addEventListener('close', refresh);
// Redraw after the choices change, and move the music on if the top poster did.
function refresh() {
  const before = top_()?.dataset.id; render();
  if (view === 'flip' && top_()?.dataset.id !== before) { const n = queue()[0]; if (radio && n?.deezer) play(n); else stop(); }
}

// ---------- All shows ----------
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function drawList() {
  filterButtons();
  const q = plain($('#q').value.trim()), sort = $('#sort').value;
  const found = pool().filter(s => passes(s) && (!q || plain([s.name, s.support, s.tour, VENUES[s.venue].name, VENUES[s.venue].place].join(' ')).includes(q)));
  const cmp = { date: (a, b) => a.dates[0].localeCompare(b.dates[0]), price: (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9), name: (a, b) => a.name.localeCompare(b.name) }[sort];
  found.sort(cmp);
  const row = s => `<div class="row g-${s.styles[0]}"><button class="open" type="button" data-open="${s.id}">
      <span class="d">${month(s.dates[0])}<b>${dayNum(s.dates[0])}</b>${dayName(s.dates[0])}</span>
      <span class="t"><b>${esc(s.name)}</b><span>${esc(where(VENUES[s.venue]))}${uniqDays(s).length > 1 ? ', ' + uniqDays(s).length + ' days' : ''}</span>${s.price ? `<span>From about $${s.price}</span>` : ''}</span></button>
      <button class="heart" type="button" data-heart="${s.id}" aria-pressed="${isKept(s.id)}" aria-label="Keep ${esc(s.name)}">${HEART}</button></div>`;
  let html = '';
  if (!found.length) html = `<p class="lead">No shows match that${st.nyc ? '' : ' around DC. New York is switched off'}.</p><button class="btn alt" type="button" data-clear>Clear search and filters</button>`;
  else if (sort === 'date') {
    const groups = {};
    for (const s of found) (groups[s.dates[0].slice(0, 7)] ||= []).push(s);
    html = Object.entries(groups).map(([m, g]) => `<h3 class="month">${fmt(m + '-01', { month: 'long' })}</h3><div class="rows">${g.map(row).join('')}</div>`).join('');
  } else html = `<div class="rows">${found.map(row).join('')}</div>`;
  $('#rows').innerHTML = html;
}
$('#q').oninput = $('#sort').onchange = drawList;

// ---------- Keeps and the showdown ----------
function drawKeeps() {
  const k = st.keeps.map(id => byId[id]), el = $('#keeps');
  if (!k.length) {
    el.innerHTML = '<div class="empty"><h2>Nothing kept yet</h2><p>Swipe a poster right and it lands here.</p><button class="btn big" type="button" data-go="flip">Flip some posters</button></div>';
    return;
  }
  const need = LIMIT - st.picks.length, left = k.filter(s => !isPicked(s.id)).length, duel = need > 0 && left > need;
  const lead = !need ? 'Both of your picks are in. Tap a poster here to swap it in.' : duel ? `Tap a poster to pick it. Can't decide? Let them go head to head until ${need === 1 ? 'one is' : 'two are'} left.` : `You have ${need === 1 ? 'one pick' : 'two picks'} to make. Tap a poster to pick it, or keep flipping.`;
  el.innerHTML = `<h2>Your keeps</h2><p class="lead">${lead}</p>
    <div class="acts">${duel ? '<button class="btn" type="button" data-duel>Start the showdown</button>' : ''}<button class="btn alt" type="button" data-go="flip">Keep flipping</button></div>
    <div class="wall">${k.map(s => `<div class="cell"><button class="pbtn" type="button" data-open="${s.id}" aria-label="${esc(s.name)}">${poster(s, isPicked(s.id) ? '<b class="mine">Picked</b>' : '', false)}</button><button class="round off" type="button" data-drop="${s.id}" aria-label="Remove ${esc(s.name)}">${CROSS}</button></div>`).join('')}</div>`;
  fit(el);
}
// Two at a time: the loser is out, the winner goes to the back of the line, until only the open picks are left.
let bout = null;
function startDuel() {
  const need = LIMIT - st.picks.length, line = st.keeps.filter(id => !isPicked(id)).sort(() => Math.random() - .5);
  bout = { line, need, n: 1, total: line.length - need };
  go('duel');
}
function drawDuel() {
  if (!bout) return go('keeps');
  $('#duel').innerHTML = `<h2>Which one?</h2><p>Round ${bout.n} of ${bout.total}. ${bout.need === 1 ? 'The last one standing is your pick.' : 'The last two standing are your picks.'}</p>
    <div class="pair">${bout.line.slice(0, 2).map(id => byId[id]).map(s => `<button class="pbtn" type="button" data-win="${s.id}" aria-label="${esc(s.name)}">${poster(s)}</button>`).join('')}</div>
    <button class="link" type="button" data-go="keeps">Back to your keeps</button>`;
  fit($('#duel'));
}
function winRound(btn) {
  if (bout.busy) return; bout.busy = true;
  const id = btn.dataset.win;
  for (const b of btn.parentNode.children) b.classList.add(b === btn ? 'winr' : 'lost');
  setTimeout(() => {
    if (view !== 'duel') return;
    bout.busy = false; bout.line = [...bout.line.slice(2), id]; bout.n++;
    if (bout.line.length > bout.need) return drawDuel();
    st.picks.push(...bout.line.map(id => ({ id, date: soleDate(byId[id]) })));
    st.torn = false; bout = null; save(); go('won');
  }, calm ? 0 : 420);
}

// ---------- The two picks ----------
function ask(title, note, buttons) {
  sheet.innerHTML = `<button class="round x" type="button" data-close aria-label="Close">${CROSS}</button><div class="in ask"><div class="facts"><h3>${title}</h3>${note ? `<p class="tour">${note}</p>` : ''}<div class="acts">${buttons}</div></div></div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const night = d => longDate(d) + (time(d) ? ', ' + time(d) : '');
const askDate = s => ask('Which date?', esc(s.name), s.dates.map(d => `<button class="btn alt" type="button" data-pick="${s.id}" data-date="${d}">${night(d)}</button>`).join(''));
function pick(id, date, swap) {
  const s = byId[id], at = st.picks.findIndex(p => p.id === id);
  date ||= soleDate(s);
  if (!date) return askDate(s);
  if (at < 0 && st.picks.length === LIMIT && !swap) return ask('Swap which one?', `You have two picks already. ${esc(s.name)} can take the place of either.`, st.picks.map(p => `<button class="btn alt" type="button" data-pick="${id}" data-date="${date}" data-swap="${p.id}">${esc(byId[p.id].name)}</button>`).join(''));
  if (at >= 0) st.picks[at].date = date;
  else if (swap) st.picks = st.picks.map(p => p.id === swap ? { id, date } : p);
  else st.picks.push({ id, date });
  st.torn = false;
  if (!isKept(id)) setKeep(id, true); save();
  go('won'); sheet.close();
}
// JamBase has a page for each night, so link to the one that was chosen.
const link = (s, d) => d && /jambase\.com\/show\/.*\d{8}$/.test(s.url) ? s.url.slice(0, -8) + d.slice(0, 10).replaceAll('-', '') : s.url;
const days = (s, d) => s.bundle ? s.dates.map(longDate).join(' and ') : d ? night(d) : '';
function message() {
  const one = st.picks.length === 1, also = st.keeps.filter(id => !isPicked(id)).slice(-3).map(id => byId[id].name);
  return `I picked my ${one ? 'first show' : 'two shows'}${FROM ? ', ' + FROM : ''}! Two tickets to ${one ? 'it' : 'each'}, please.\n`
    + st.picks.map(p => { const s = byId[p.id], v = VENUES[s.venue]; return `\n${s.name}\n${days(s, p.date) || s.dates.map(longDate).join(' or ')}, 2027\n${v.name}, ${v.place}\n${link(s, p.date)}\n`; }).join('')
    + (also.length ? `\nBackups if ${one ? "it's" : 'one is'} sold out: ${also.join(', ')}.` : '');
}
function drawWon() {
  const n = st.picks.length, more = st.keeps.some(id => !isPicked(id)), ready = n === LIMIT && st.picks.every(p => p.date);
  const slot = `<button class="slot" type="button" data-go="${more ? 'keeps' : 'flip'}">${PLUS}<b>${n ? 'Pick your second show' : 'Pick a show'}</b><span>${more ? 'From your keeps' : 'From the posters'}</span></button>`;
  const seat = p => {
    const s = byId[p.id];
    return `<div class="seat">${poster({ ...s, dates: p.date && !s.bundle ? [p.date] : s.dates }, st.torn ? '' : `<button class="round off" type="button" data-unpick="${s.id}" aria-label="Remove ${esc(s.name)}">${CROSS}</button>`, false)}
      ${p.date ? `<p class="tmeta">${days(s, p.date).replace(/([a-z]) (\d)/g, '$1&nbsp;$2').replace(/ ([AP]M)/g, '&nbsp;$1')}<br>${esc(VENUES[s.venue].place)}</p>` : ''}
      ${!soleDate(s) && !st.torn ? `<button class="${p.date ? 'link' : 'btn'}" type="button" data-when="${s.id}">${p.date ? 'Change date' : 'Choose a date'}</button>` : ''}</div>`;
  };
  const title = st.torn ? (TO ? esc(TO) + ", you're" : "You're") + ' going out' : ['Pick your two', 'One down, one to go', ready ? 'These two?' : 'Nearly there'][n];
  const sub = n === 0 ? 'Your gift is two tickets each to two shows.' : n === LIMIT && !ready ? 'Choose a date and your ticket is ready.' : '';
  $('#won').innerHTML = `<h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}
    <div class="ticket"><div class="tmain">${st.picks.map(seat).join('')}${slot.repeat(LIMIT - n)}</div>
    ${ready && !st.torn ? `<button class="tstub" type="button" id="stub">Tear to claim both<small>Pull this stub down, or tap it</small></button>` : '<div class="tstub quiet">Two shows, two tickets each</div>'}</div>
    ${st.torn && n ? `<div class="after"><p>Last step: send your ${n === 1 ? 'pick' : 'picks'}${FROM ? ' to ' + esc(FROM) : ''} so the tickets can be bought.${n === 1 ? ' You can come back for the second one.' : ''}</p>
      <div class="acts">${navigator.share ? `<button class="btn big" type="button" data-send>Send my ${n === 1 ? 'pick' : 'picks'}</button>` : ''}<button class="btn ${navigator.share ? 'alt' : 'big'}" type="button" data-copy>Copy the message</button></div>
      <p class="msg">${esc(message())}</p>
      <button class="link" type="button" data-untear>I changed my mind</button></div>`
    : n === 1 && st.picks[0].date ? '<button class="link" type="button" data-claim>Send just this one for now</button>' : ''}`;
  fit($('#won'));
  const stub = $('#stub'); if (!stub) return;
  let y0 = null, dy = 0, done = false;
  const tear = () => { if (done) return; done = true; stub.style.transform = ''; stub.classList.add('torn'); navigator.vibrate?.([20, 40, 60]); setTimeout(claim, calm ? 0 : 450); };
  stub.onpointerdown = e => { y0 = e.clientY; dy = 0; stub.setPointerCapture(e.pointerId); };
  stub.onpointermove = e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); stub.style.transform = `translateY(${dy}px) rotate(${Math.min(10, dy / 9)}deg)`; if (dy > 80) { y0 = null; tear(); } };
  stub.onpointerup = stub.onpointercancel = () => { y0 = null; if (!done) stub.style.transform = ''; };
  stub.onclick = tear;
}
function claim() {
  st.torn = true; save(); confetti();
  if (view !== 'won') return;
  drawWon(); $('.after .acts').scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' });
}
function confetti() {
  if (calm) return;
  const c = $('#confetti'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight;
  const cols = ['#a3182a', '#c9a45c', '#ffffff', '#d4485a', '#e2c98f', '#8fc4ab'];
  const bits = Array.from({ length: 150 }, (_, i) => ({ x: W / 2 + (Math.random() - .5) * 200, y: H * .6, vx: (Math.random() - .5) * 17, vy: -Math.random() * 19 - 6, r: Math.random() * 6, w: 7 + Math.random() * 8, c: cols[i % 6] }));
  const t0 = performance.now(); let last = t0;
  (function f(t) {
    const k = Math.min(3, (t - last) / 16.7); last = t; x.clearRect(0, 0, W, H);
    for (const b of bits) { b.vy += .45 * k; b.vx *= .99; b.x += b.vx * k; b.y += b.vy * k; b.r += .15 * k; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.scale(1, Math.cos(b.r * 2)); x.fillStyle = b.c; x.fillRect(-b.w / 2, -b.w / 3, b.w, b.w / 1.5); x.restore(); }
    if (t - t0 < 3500) requestAnimationFrame(f); else x.clearRect(0, 0, W, H);
  })(t0);
}

// The ribbon slides off before the first posters appear.
function unwrap() {
  if (calm) return go('flip');
  $('#intro').classList.add('open');
  setTimeout(() => { if (view === 'intro') go('flip'); $('#intro').classList.remove('open'); }, 620);
}

// ---------- Getting around ----------
let view = 'intro', toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => e.classList.remove('on'), 2200); }
const render = () => ({ flip: drawFlip, list: drawList, keeps: drawKeeps, duel: drawDuel, won: drawWon }[view] || (() => {}))();
function go(v) {
  $('#toast').classList.remove('on');
  if (v !== 'flip' && v !== 'duel') { radio = false; if (playing) stop(); }
  view = v; if (v !== 'intro' && !st.started) { st.started = true; save(); }
  for (const s of document.querySelectorAll('.view')) s.hidden = s.id !== v;
  document.body.classList.toggle('bare', v === 'intro');
  for (const b of document.querySelectorAll('.top [data-go]')) b.dataset.go === v || v === 'duel' && b.dataset.go === 'keeps' ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  render(); scrollTo(0, 0);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go) { go(d.go); if (sheet.open) sheet.close(); }
  else if (b.id === 'open') unwrap();
  else if ('nyc' in d) toggleNyc();
  else if (b.id === 'home') go('intro');
  else if ('filters' in d) openFilters();
  else if ('fclose' in d) fbox.close();
  else if (d.o) toggleFilter(d.g, d.o);
  else if ('clear' in d) { clearFilters(); if (fbox.open) paintFilters(); else { $('#q').value = ''; render(); } }
  else if (d.play) { if (playing?.id === d.play) { radio = false; stop(); } else { radio = true; play(byId[d.play]); } }
  else if (d.song) { playing?.id === d.song && playing.i === +d.i ? stop() : play(byId[d.song], +d.i); }
  else if (d.open) openSheet(byId[d.open]);
  else if ('close' in d) sheet.close();
  else if (d.toggle) { setKeep(d.toggle, !isKept(d.toggle)); sheet.close(); }
  else if (d.heart) { setKeep(d.heart, !isKept(d.heart)); b.setAttribute('aria-pressed', isKept(d.heart)); }
  else if (d.drop) { setKeep(d.drop, false); st.passed.push(d.drop); save(); drawKeeps(); }
  else if ('again' in d) { const f = pool().filter(s => passes(s)).map(s => s.id); st.passed = st.passed.filter(id => !f.includes(id)); history = []; save(); drawFlip(); }
  else if ('duel' in d) startDuel();
  else if (d.win) winRound(b);
  else if (d.pick) pick(d.pick, d.date, d.swap);
  else if (d.when) askDate(byId[d.when]);
  else if (d.unpick) { st.picks = st.picks.filter(p => p.id !== d.unpick); st.torn = false; save(); drawWon(); }
  else if ('untear' in d) { st.torn = false; save(); drawWon(); scrollTo(0, 0); }
  else if ('claim' in d) claim();
  else if ('send' in d) { try { await navigator.share({ text: message() }); } catch {} }
  else if ('copy' in d) { try { await navigator.clipboard.writeText(message()); toast('Copied. Paste it into a text.'); } catch { toast('Press and hold the message to copy it'); } }
});

$('#names').innerHTML = [TO && `for ${esc(TO)}`, FROM && `from ${esc(FROM)}`].filter(Boolean).join(', ');
$('#introline').textContent = `Two tickets to each. Bring ${FROM ? FROM + ', or bring whoever' : 'whoever'} you like.`;
$('#howto').textContent = `Flip through ${shows.filter(s => !isNyc(s)).length} shows around DC in 2027 and pick your two.`;
$('#note').innerHTML = `Dates and prices were checked ${fmt(CHECKED, { month: 'long', day: 'numeric', year: 'numeric' })}. Prices are the lowest resale seat found for one ticket, so expect them to move. Shows and prices are updated several times a day. Song previews come from Deezer and photos from Wikimedia Commons (<a href="credits.html">photo credits</a>).`;
badge();
go(!st.started ? 'intro' : st.torn || st.picks.length === LIMIT ? 'won' : 'flip');
