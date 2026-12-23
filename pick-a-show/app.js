// Personalise a link without putting names in the code: /pick-a-show/#to=Alex&from=Sam
const who = new URLSearchParams(location.hash.slice(1));
const TO = (who.get('to') || '').slice(0, 30), FROM = (who.get('from') || '').slice(0, 30);

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill" d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.5A5 5 0 0 1 22 8c0 4-3 7.5-10 13z"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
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

const FILTERS = [
  ['all', 'Everything', () => true],
  ['big', 'Stadiums & arenas', s => /Stadium|Arena/.test(VENUES[s.venue].kind)],
  ['out', 'Outdoors', s => VENUES[s.venue].out],
  ['pop', 'Pop'], ['rock', 'Rock'], ['soul', 'R&B, soul & rap'], ['throwback', 'Throwbacks'],
  ['country', 'Country & folk'], ['latin', 'Latin'], ['dance', 'Dance'],
  ['orchestra', 'Orchestras']
].map(([k, label, test]) => ({ k, label, test: test || (s => s.styles.includes(k)) }));
const passes = (s, k) => FILTERS.find(f => f.k === k).test(s);

// ---------- Saved state ----------
const KEY = 'pick-a-show';
let st = { keeps: [], passed: [], pick: null, seed: Math.floor(Math.random() * 1e6), filter: 'all', started: false };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
st.keeps = st.keeps.filter(id => byId[id]);
if (st.pick && !byId[st.pick.id]) st.pick = null;
if (!FILTERS.some(f => f.k === st.filter)) st.filter = 'all';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} badge(); };
function badge(pop) {
  const b = $('#count');
  b.hidden = !st.keeps.length; b.textContent = st.keeps.length;
  if (pop) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
}
const isKept = id => st.keeps.includes(id);
function setKeep(id, on) {
  st.keeps = st.keeps.filter(x => x !== id);
  st.passed = st.passed.filter(x => x !== id);
  if (on) st.keeps.push(id);
  save(); badge(on);
}

// A shuffle that stays put for this visitor, biggest acts first.
const rnd = s => { let h = st.seed; for (const c of s.id) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0; return (h ^ h >>> 15) >>> 0; };
const order = [...shows].sort((a, b) => b.big - a.big || rnd(a) - rnd(b));
const queue = () => order.filter(s => passes(s, st.filter) && !isKept(s.id) && !st.passed.includes(s.id));

// ---------- Posters ----------
function poster(s, extra = '', cost = true) {
  const days = uniqDays(s), d = days[0], last = days[days.length - 1];
  const dd = days.length === 1 ? dayNum(d) : month(d) === month(last) ? dayNum(d) + '–' + dayNum(last) : dayNum(d) + '+';
  const v = VENUES[s.venue];
  return `<div class="poster g-${s.styles[0]}" data-id="${s.id}">
    <div class="pic">${s.photo ? `<img alt="" draggable="false" src="https://cdn-images.dzcdn.net/images/artist/${s.photo}/500x500-000000-80-0-0.jpg" data-alt="https://api.deezer.com/artist/${s.deezer}/image?size=big">` : `<div class="noimg">${SPEAKER}</div>`}
      <div class="when">${days.length === 1 ? dayName(d) : month(d)}<b>${dd}</b>${days.length === 1 ? month(d) : days.length + ' days'}</div>
      ${cost && s.price ? `<div class="cost"><small>about</small>$${s.price}</div>` : ''}${extra}
    </div>
    <div class="name"><span>${esc(s.name)}</span></div>
    <div class="band">${esc(v.name)}<span>${s.support ? 'with ' + esc(s.support) : esc(v.place)}</span></div>
  </div>`;
}
// Photos are only decoration: if Deezer moved one, try its lookup address, then fall back to plain ink.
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
async function play(s, i = 0) {
  // Phones only allow sound that starts inside a tap, so claim the player before the lookup.
  if (!unlocked) { unlocked = true; audio.src = SILENCE; audio.play().catch(() => {}); }
  const mine = ++ticket;
  audio.pause();
  playing = { id: s.id, i, title: 'Loading…' }; paint();
  const list = await songs(s);
  if (mine !== ticket) return;
  if (!list[i]) { stop(); if (s.deezer) toast("Couldn't load a song just now"); return; }
  playing.title = list[i].title; audio.src = list[i].src;
  try { await audio.play(); } catch { if (mine === ticket) stop(); return; }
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
function openSheet(s) {
  sheet.innerHTML = `<button class="round x" type="button" data-close aria-label="Close">${CROSS}</button><div class="in">${poster(s)}${facts(s,
    `<button class="btn" type="button" data-pick="${s.id}">This is the one</button>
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
const chipRow = active => FILTERS.map(f => ({ f, n: shows.filter(f.test).length })).filter(x => x.n)
  .map(({ f }) => `<button type="button" data-filter="${f.k}" aria-pressed="${f.k === active}">${esc(f.label)}</button>`).join('');
const card = s => poster(s, `<b class="stamp yes">Keep</b><b class="stamp no">Pass</b>${s.deezer ? `<button class="play" type="button" data-play="${s.id}"></button>` : ''}`);

function drawFlip() {
  const chips = $('#flipchips'), x = chips.scrollLeft;
  chips.innerHTML = chipRow(st.filter); chips.scrollLeft = x;
  drawDeck();
}
function drawDeck() {
  const q = queue();
  const ids = q.slice(0, 3).map(s => s.id).reverse();
  if (!q.length) {
    deck.innerHTML = `<div class="empty"><h2>That's every poster${st.filter === 'all' ? '' : ' in this pile'}</h2>
      ${st.keeps.length ? '<button class="btn big" type="button" data-go="keeps">See your keeps</button>' : ''}
      ${st.filter === 'all' ? '' : '<button class="btn alt" type="button" data-filter="all">Flip everything</button>'}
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
  side.innerHTML = s ? facts(s, `<button class="btn" type="button" data-pick="${s.id}">This is the one</button><a class="link" href="${s.url}" target="_blank" rel="noopener">Tickets and info</a>`) : '';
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
  // Put it back on top, even if the filter has changed since.
  if (!passes(byId[h.id], st.filter)) { st.filter = 'all'; }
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
  if (e.type === 'pointerup' && !on && Math.abs(dy) < 8) return openSheet(byId[el.dataset.id]);
  el.classList.add('move'); el.style.transform = '';
  el.querySelectorAll('.stamp').forEach(b => b.style.opacity = 0);
}
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
$('#pass').onclick = () => decide(false);
$('#keep').onclick = () => decide(true);
$('#undo').onclick = undo;
$('#info').onclick = () => { const el = top_(); if (el) openSheet(byId[el.dataset.id]); };
addEventListener('keydown', e => {
  if (view !== 'flip' || sheet.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') decide(true);
  else if (e.key === 'ArrowLeft') decide(false);
  else if (e.key === 'ArrowUp') $('#info').onclick();
  else if (e.key === 'ArrowDown' || e.key === 'Backspace') undo();
  else return;
  e.preventDefault();
});

// ---------- All shows ----------
let listFilter = 'all';
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function drawList() {
  const chips = $('#listchips'), x = chips.scrollLeft;
  chips.innerHTML = chipRow(listFilter); chips.scrollLeft = x;
  const q = plain($('#q').value.trim()), sort = $('#sort').value;
  const found = shows.filter(s => passes(s, listFilter) && (!q || plain([s.name, s.support, s.tour, VENUES[s.venue].name, VENUES[s.venue].place].join(' ')).includes(q)));
  const cmp = { date: (a, b) => a.dates[0].localeCompare(b.dates[0]), price: (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9), name: (a, b) => a.name.localeCompare(b.name) }[sort];
  found.sort(cmp);
  const row = s => `<div class="row g-${s.styles[0]}"><button class="open" type="button" data-open="${s.id}">
      <span class="d">${month(s.dates[0])}<b>${dayNum(s.dates[0])}</b>${dayName(s.dates[0])}</span>
      <span class="t"><b>${esc(s.name)}</b><span>${esc(VENUES[s.venue].name)}${uniqDays(s).length > 1 ? ', ' + uniqDays(s).length + ' days' : ''}</span>${s.price ? `<span>From about $${s.price}</span>` : ''}</span></button>
      <button class="heart" type="button" data-heart="${s.id}" aria-pressed="${isKept(s.id)}" aria-label="Keep ${esc(s.name)}">${HEART}</button></div>`;
  let html = '';
  if (!found.length) html = '<p class="lead">No shows match that. Try a different search or kind.</p>';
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
  el.innerHTML = `<h2>Your keeps</h2><p class="lead">${k.length === 1 ? 'Tap the poster to choose it, or keep flipping.' : "Tap a poster to choose it. Can't decide? Let them go head to head until one is left."}</p>
    <div class="acts">${k.length > 1 ? '<button class="btn" type="button" data-duel>Start the showdown</button>' : ''}<button class="btn alt" type="button" data-go="flip">Keep flipping</button></div>
    <div class="wall">${k.map(s => `<div class="cell"><button class="pbtn" type="button" data-open="${s.id}" aria-label="${esc(s.name)}">${poster(s, '', false)}</button><button class="round off" type="button" data-drop="${s.id}" aria-label="Remove ${esc(s.name)}">${CROSS}</button></div>`).join('')}</div>`;
  fit(el);
}
let bout = null;
function startDuel() {
  const line = [...st.keeps].sort(() => Math.random() - .5);
  bout = { line, champ: line.shift(), n: 1, total: line.length };
  go('duel');
}
function drawDuel() {
  if (!bout) return go('keeps');
  const pair = [byId[bout.champ], byId[bout.line[0]]];
  $('#duel').innerHTML = `<h2>Which one?</h2><p>Round ${bout.n} of ${bout.total}</p>
    <div class="pair">${pair.map(s => `<button class="pbtn" type="button" data-win="${s.id}" aria-label="${esc(s.name)}">${poster(s)}</button>`).join('')}</div>
    <button class="link" type="button" data-go="keeps">Back to your keeps</button>`;
  fit($('#duel'));
}
function winRound(btn) {
  if (bout.busy) return; bout.busy = true;
  const id = btn.dataset.win;
  for (const b of btn.parentNode.children) b.classList.add(b === btn ? 'winr' : 'lost');
  setTimeout(() => {
    if (view !== 'duel') return;
    bout.busy = false; bout.champ = id; bout.line.shift(); bout.n++;
    if (bout.line.length) drawDuel(); else { bout = null; go('keeps'); openSheet(byId[id]); }
  }, calm ? 0 : 420);
}

// ---------- The pick ----------
function pick(id, date) {
  const s = byId[id];
  if (!date && s.dates.length > 1 && !s.bundle) {
    sheet.innerHTML = `<button class="round x" type="button" data-close aria-label="Close">${CROSS}</button><div class="in" style="display:block"><div class="facts"><h3>Which date?</h3>
      <div class="acts" style="margin-top:20px;display:grid">${s.dates.map(d => `<button class="btn alt" type="button" data-pick="${id}" data-date="${d}">${longDate(d)}${time(d) ? ', ' + time(d) : ''}</button>`).join('')}</div></div></div>`;
    if (!sheet.open) sheet.showModal();
    return;
  }
  st.pick = { id, date: date || s.dates[0], torn: false };
  if (!isKept(id)) setKeep(id, true); save();
  go('won'); sheet.close();
}
function message() {
  const s = byId[st.pick.id], v = VENUES[s.venue], d = st.pick.date;
  const days = s.bundle ? s.dates.map(longDate).join(' and ') + ', 2027' : longDate(d) + ', 2027' + (time(d) ? ' at ' + time(d) : '');
  const also = st.keeps.filter(id => id !== s.id).slice(-3).map(id => byId[id].name);
  return { days, text: `I picked my show${FROM ? ', ' + FROM : ''}! ${s.name}, ${days}, at ${v.name}.` + (also.length ? `\nBackups if it's sold out: ${also.join(', ')}.` : '') + `\nTickets: ${s.url}` };
}
function drawWon() {
  const p = st.pick; if (!p) return go('keeps');
  const s = byId[p.id], v = VENUES[s.venue], m = message();
  $('#won').innerHTML = `${p.torn ? '' : '<h2>This one?</h2>'}
    <div class="ticket g-${s.styles[0]}"><div class="tmain">${poster({ ...s, dates: s.bundle ? s.dates : [p.date] }, '', false)}<p class="tmeta">${m.days}<br>${esc(v.place)}</p></div>
    ${p.torn ? '' : `<button class="tstub" type="button" id="stub">Tear to claim<small>Pull this stub down, or tap it</small></button>`}</div>
    ${p.torn ? `<div class="after"><h2>${TO ? esc(TO) + ", it's" : "It's"} a date</h2><p>Last step: send your pick${FROM ? ' to ' + esc(FROM) : ''} so the tickets can be bought.</p>
      <p class="msg">${esc(m.text)}</p>
      <div class="acts">${navigator.share ? '<button class="btn big" type="button" data-send>Send my pick</button>' : ''}<button class="btn ${navigator.share ? 'alt' : 'big'}" type="button" data-copy>Copy the message</button></div>
      <button class="link" type="button" data-unpick>I changed my mind</button></div>`
    : '<button class="link" type="button" data-unpick>Not yet, take me back</button>'}`;
  fit($('#won'));
  const stub = $('#stub'); if (!stub) return;
  let y0 = null, dy = 0, done = false;
  const tear = () => { if (done) return; done = true; stub.style.transform = ''; stub.classList.add('torn'); navigator.vibrate?.([20, 40, 60]); st.pick.torn = true; save(); confetti(); setTimeout(() => { if (view === 'won') { drawWon(); scrollTo({ top: document.body.scrollHeight, behavior: calm ? 'auto' : 'smooth' }); } }, calm ? 0 : 650); };
  stub.onpointerdown = e => { y0 = e.clientY; dy = 0; stub.setPointerCapture(e.pointerId); };
  stub.onpointermove = e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); stub.style.transform = `translateY(${dy}px) rotate(${Math.min(10, dy / 9)}deg)`; if (dy > 80) { y0 = null; tear(); } };
  stub.onpointerup = stub.onpointercancel = () => { y0 = null; if (!done) stub.style.transform = ''; };
  stub.onclick = tear;
}
function confetti() {
  if (calm) return;
  const c = $('#confetti'), x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight;
  const cols = ['#ff5fa8', '#ff8f2e', '#ffe12e', '#3fc6ff', '#a5e34a', '#131313'];
  const bits = Array.from({ length: 150 }, (_, i) => ({ x: W / 2 + (Math.random() - .5) * 200, y: H * .6, vx: (Math.random() - .5) * 17, vy: -Math.random() * 19 - 6, r: Math.random() * 6, w: 7 + Math.random() * 8, c: cols[i % 6] }));
  const t0 = performance.now(); let last = t0;
  (function f(t) {
    const k = Math.min(3, (t - last) / 16.7); last = t; x.clearRect(0, 0, W, H);
    for (const b of bits) { b.vy += .45 * k; b.vx *= .99; b.x += b.vx * k; b.y += b.vy * k; b.r += .15 * k; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.scale(1, Math.cos(b.r * 2)); x.fillStyle = b.c; x.fillRect(-b.w / 2, -b.w / 3, b.w, b.w / 1.5); x.restore(); }
    if (t - t0 < 3500) requestAnimationFrame(f); else x.clearRect(0, 0, W, H);
  })(t0);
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
  for (const b of document.querySelectorAll('.top [data-go]')) b.dataset.go === v || (v === 'duel' || v === 'won') && b.dataset.go === 'keeps' ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  render(); scrollTo(0, 0);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go) go(d.go === 'keeps' && st.pick?.torn && view !== 'won' ? 'won' : d.go);
  else if (b.id === 'home') go('intro');
  else if (d.filter) { if (view === 'list') { listFilter = d.filter; drawList(); } else { st.filter = d.filter; save(); if (!radio) stop(); drawFlip(); const n = queue()[0]; if (radio && n) play(n); } }
  else if (d.play) { if (playing?.id === d.play) { radio = false; stop(); } else { radio = true; play(byId[d.play]); } }
  else if (d.song) { playing?.id === d.song && playing.i === +d.i ? stop() : play(byId[d.song], +d.i); }
  else if (d.open) openSheet(byId[d.open]);
  else if ('close' in d) sheet.close();
  else if (d.toggle) { setKeep(d.toggle, !isKept(d.toggle)); sheet.close(); }
  else if (d.heart) { setKeep(d.heart, !isKept(d.heart)); b.setAttribute('aria-pressed', isKept(d.heart)); }
  else if (d.drop) { setKeep(d.drop, false); st.passed.push(d.drop); save(); drawKeeps(); }
  else if ('again' in d) { const f = shows.filter(s => passes(s, st.filter)).map(s => s.id); st.passed = st.passed.filter(id => !f.includes(id)); history = []; save(); drawFlip(); }
  else if ('duel' in d) startDuel();
  else if (d.win) winRound(b);
  else if (d.pick) pick(d.pick, d.date);
  else if ('unpick' in d) { st.pick = null; save(); go('keeps'); }
  else if ('send' in d) { try { await navigator.share({ text: message().text }); } catch {} }
  else if ('copy' in d) { try { await navigator.clipboard.writeText(message().text); toast('Copied. Paste it into a text.'); } catch { toast('Press and hold the message to copy it'); } }
});

if (TO) { $('#to').hidden = false; $('#to').textContent = 'For ' + TO; }
$('#introline').textContent = `${shows.length} shows around DC in 2027, from Nationals Park to Merriweather. Your pick${FROM ? ', from ' + FROM : ''}.`;
$('#note').textContent = `Dates and prices were checked ${fmt(CHECKED, { month: 'long', day: 'numeric', year: 'numeric' })}. Prices are the lowest resale seat found for one ticket, so expect them to move. More 2027 shows will be announced through the spring. Photos and song previews come from Deezer.`;
badge();
go(st.pick ? 'won' : st.started ? 'flip' : 'intro');
