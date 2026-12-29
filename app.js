'use strict';

/* ---------- Perusapurit ---------- */
const KEY = 'leima.v1';
const SEED_VERSION = 2;
const DAYS = ['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su'];
const DAYS_LONG = ['maanantai', 'tiistai', 'keskiviikko', 'torstai', 'perjantai', 'lauantai', 'sunnuntai'];
const MONTHS = ['tammikuuta', 'helmikuuta', 'maaliskuuta', 'huhtikuuta', 'toukokuuta', 'kesäkuuta',
  'heinäkuuta', 'elokuuta', 'syyskuuta', 'lokakuuta', 'marraskuuta', 'joulukuuta'];
const MONTHS_SHORT = ['tammi', 'helmi', 'maalis', 'huhti', 'touko', 'kesä', 'heinä', 'elo', 'syys', 'loka', 'marras', 'joulu'];
const PARTS = { aamu: 'Aamu', paiva: 'Päivä', ilta: 'Ilta' };
const HABIT_PARTS = { aamu: 'Aamu', paiva: 'Päivä', ilta: 'Ilta', koko: 'Koko päivä' };
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const $ = (s, r = document) => r.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dow = d => (d.getDay() + 6) % 7;
const mondayKey = k => { const d = fromKey(k); return keyOf(addDays(d, -dow(d))); };
const today = () => keyOf(new Date());
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const shortDate = k => { const d = fromKey(k); return `${d.getDate()}.${d.getMonth() + 1}.`; };
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
}

function daysText(days) {
  if (days.length === 7) return 'Joka päivä';
  if (days.join() === '0,1,2,3,4') return 'Arkisin';
  if (days.join() === '5,6') return 'Viikonloppuisin';
  return days.map(d => DAYS[d]).join(', ');
}

/* ---------- Tila ---------- */
const OLD_EXAMPLES = ['Juo vettä', 'Liiku 30 minuuttia', 'Lue 20 sivua', 'Aamurutiini', 'Iltarutiini'];

function seedHabits() {
  const t = today();
  const d = (name, icon, part, extra = {}) =>
    ({ id: uid(), name, icon, part, freq: 'day', days: ALL_DAYS, target: 1, created: t, ...extra });
  const w = (name, icon, extra = {}) =>
    ({ id: uid(), name, icon, part: 'koko', freq: 'week', days: ALL_DAYS, target: 1, created: t, ...extra });
  return [
    d('Herätys klo 2.30–3.00', 'heratys', 'aamu'),
    d('Punnitus', 'vaaka', 'aamu'),
    d('Nesteytys', 'pisara', 'aamu'),
    d('Kahvi', 'kahvi', 'aamu'),
    d('Liikunta', 'lenkkari', 'aamu'),
    d('Venyttely', 'lootus', 'aamu'),
    d('Podcast-äänitys', 'mikki', 'aamu'),
    d('Kuituvanukas', 'kulho', 'aamu'),
    d('Hillitty aamupala', 'muna', 'aamu', { note: 'Treenipäivänä n. 60 g hiilaria, pieni aamupala.' }),
    d('Kasvojen hoito', 'pullo', 'aamu'),
    d('Ei jälkiruokaa lounaan jälkeen', 'kakku', 'paiva'),
    d('Vitamiinit', 'pilleri', 'paiva'),
    d('EI RAVINTOA KLO 18 JÄLKEEN!', 'kuu', 'ilta'),
    d('Ei sokeria, pl. treenihiilarit', 'karkki', 'koko'),
    d('3 ateriaikkunaa päivän aikana', 'lautanen', 'koko'),
    d('Kodin ylläpitotyöt', 'koti', 'koko'),
    d('Syö 500–600 kcal alle päivän kulutuksen', 'liekki', 'koko'),
    d('TARKKA RUOKAVALIO!', 'lehti', 'koko'),
    d('💩?', 'rulla', 'koko'),
    d('Voimatreeni', 'paino', 'koko', { days: [1, 3, 5] }),
    w('Paasto vähintään 12–16 h', 'tiimalasi'),
    w('Viikon elokuva/sarja', 'elokuva', { list: true, listLabel: 'Katsotut', entries: [] }),
    w('Viikon kirja', 'kirja', { list: true, listLabel: 'Luetut ja kuunnellut', entries: [] }),
    w('Kylmäaltistus', 'lumi'),
    w('Sauna', 'sauna'),
  ];
}

function seed() {
  return { seed: SEED_VERSION, habits: seedHabits(), routines: [], log: {} };
}

// Vanhat esimerkit pois ja Excelin tavat tilalle, omat lisäykset säilyvät.
function migrate(s) {
  if ((s.seed || 1) >= SEED_VERSION) return s;
  const old = new Set([...s.habits, ...s.routines].filter(x => OLD_EXAMPLES.includes(x.name)).map(x => x.id));
  s.habits = s.habits.filter(h => !old.has(h.id));
  s.routines = s.routines.filter(r => !old.has(r.id));
  for (const k of Object.keys(s.log)) {
    for (const id of old) { delete s.log[k].h?.[id]; delete s.log[k].r?.[id]; }
    if (!Object.keys(s.log[k].h || {}).length && !Object.keys(s.log[k].r || {}).length) delete s.log[k];
  }
  const names = new Set(s.habits.map(h => h.name));
  s.habits.push(...seedHabits().filter(h => !names.has(h.name)));
  s.seed = SEED_VERSION;
  return s;
}

// Emojikuvakkeet piirretyiksi; rutiinit saavat oman kuvakkeen.
function normalizeIcons(s) {
  for (const h of s.habits) if (EMOJI_ICON[h.icon]) h.icon = EMOJI_ICON[h.icon];
  for (const r of s.routines) { if (EMOJI_ICON[r.icon]) r.icon = EMOJI_ICON[r.icon]; r.icon ||= 'kierto'; }
  return s;
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.habits) && Array.isArray(s.routines)) {
      s.log ||= {};
      migrate(s);
      normalizeIcons(s);
      localStorage.setItem(KEY, JSON.stringify(s));
      return s;
    }
  } catch { /* korvataan alla */ }
  const s = seed();
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

let state = load();
let lastToday = today();
const ui = { date: lastToday, view: null, open: false, stamped: null, focusEntry: false };

const findItem = (kind, id) => (kind === 'habit' ? state.habits : state.routines).find(x => x.id === id);
const weekly = h => h.freq === 'week';
const scheduled = (item, k) => weekly(item) || item.days.includes(dow(fromKey(k)));
const isDaily = ([kind, it], k) => !(kind === 'habit' && weekly(it)) && scheduled(it, k);
const allItems = () => [...state.habits.map(h => ['habit', h]), ...state.routines.map(r => ['routine', r])];

function dayCount(h, k) {
  if (h.list) return (h.entries || []).filter(e => e.date === k).length;
  return state.log[k]?.h?.[h.id] || 0;
}
function weekCount(h, k) {
  const m = fromKey(mondayKey(k));
  let n = 0;
  for (let i = 0; i < 7; i++) n += dayCount(h, keyOf(addDays(m, i)));
  return n;
}
const count = (h, k) => weekly(h) ? weekCount(h, k) : dayCount(h, k);
const stepsDone = (r, k) => state.log[k]?.r?.[r.id] || [];
function isDone(kind, item, k) {
  if (kind === 'habit') return count(item, k) >= item.target;
  const d = stepsDone(item, k);
  return item.steps.length > 0 && item.steps.every(s => d.includes(s.id));
}
function entry(k) { return (state.log[k] ||= { h: {}, r: {} }); }
function tidy(k) {
  const e = state.log[k];
  if (e && !Object.keys(e.h).length && !Object.keys(e.r).length) delete state.log[k];
}
function touchCreated(item, k) { if (!item.created || k < item.created) item.created = k; }

function setCount(h, k, n) {
  const e = entry(k);
  n = Math.max(0, Math.min(n, h.target));
  if (n) e.h[h.id] = n; else delete e.h[h.id];
  touchCreated(h, k); tidy(k); save();
}
function setSteps(r, k, ids) {
  const e = entry(k);
  if (ids.length) e.r[r.id] = ids; else delete e.r[r.id];
  touchCreated(r, k); tidy(k); save();
}

function stats(kind, item) {
  const t = today();
  const start = item.created || t;
  if (kind === 'habit' && weekly(item)) return weekStats(item, t, start);
  let d = fromKey(t), streak = 0;
  if (scheduled(item, t) && !isDone(kind, item, t)) d = addDays(d, -1);
  for (let i = 0; i < 4000; i++, d = addDays(d, -1)) {
    const k = keyOf(d);
    if (k < start) break;
    if (!scheduled(item, k)) continue;
    if (isDone(kind, item, k)) streak++; else break;
  }
  let best = 0, run = 0;
  for (let x = fromKey(start); keyOf(x) <= t; x = addDays(x, 1)) {
    const k = keyOf(x);
    if (!scheduled(item, k)) continue;
    if (isDone(kind, item, k)) { run++; best = Math.max(best, run); } else if (k !== t) run = 0;
  }
  let sched = 0, hit = 0;
  for (let i = 0; i < 30; i++) {
    const k = keyOf(addDays(fromKey(t), -i));
    if (k < start) break;
    if (!scheduled(item, k)) continue;
    const done = isDone(kind, item, k);
    if (k === t && !done) continue;
    sched++; if (done) hit++;
  }
  return { streak, best, rate: sched ? Math.round(hit / sched * 100) : null, unit: 'pv', span: '30 päivää' };
}

function weekStats(h, t, start) {
  const first = mondayKey(start), cur = mondayKey(t);
  let w = fromKey(cur), streak = 0;
  if (!isDone('habit', h, cur)) w = addDays(w, -7);
  for (; keyOf(w) >= first; w = addDays(w, -7)) {
    if (isDone('habit', h, keyOf(w))) streak++; else break;
  }
  let best = 0, run = 0;
  for (let x = fromKey(first); keyOf(x) <= cur; x = addDays(x, 7)) {
    const k = keyOf(x);
    if (isDone('habit', h, k)) { run++; best = Math.max(best, run); } else if (k !== cur) run = 0;
  }
  let sched = 0, hit = 0;
  for (let i = 0; i < 12; i++) {
    const k = keyOf(addDays(fromKey(cur), -7 * i));
    if (k < first) break;
    const done = isDone('habit', h, k);
    if (k === cur && !done) continue;
    sched++; if (done) hit++;
  }
  return { streak, best, rate: sched ? Math.round(hit / sched * 100) : null, unit: 'vk', span: '12 viikkoa' };
}

/* Putki päivään k asti: päivittäisillä tavoilla päivinä, viikkotavoilla viikkoina. */
function streakAt(h, k) {
  const start = h.created || k;
  let n = 0;
  if (weekly(h)) {
    const first = mondayKey(start);
    for (let w = fromKey(mondayKey(k)); keyOf(w) >= first; w = addDays(w, -7)) {
      if (isDone('habit', h, keyOf(w))) n++; else break;
    }
    return n;
  }
  for (let d = fromKey(k), i = 0; i < 4000; i++, d = addDays(d, -1)) {
    const x = keyOf(d);
    if (x < start) break;
    if (!scheduled(h, x)) continue;
    if (isDone('habit', h, x)) n++; else break;
  }
  return Math.max(n, isDone('habit', h, k) ? 1 : 0);
}
/* Edelliset 7 päivää (k mukaan lukien), vanhimmasta uusimpaan: tehtiinkö tapa sinä päivänä. */
function last7(h, k) {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const x = keyOf(addDays(fromKey(k), -i));
    out.push(weekly(h) ? dayCount(h, x) > 0 : dayCount(h, x) >= h.target);
  }
  return out;
}

/* ---------- Piirto ---------- */
function arcPath(cx, cy, r, a0, a1) {
  const p = a => [(cx + r * Math.cos(a)).toFixed(2), (cy + r * Math.sin(a)).toFixed(2)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`;
}
function stampSvg(h, k) {
  const c = count(h, k), done = c >= h.target;
  const R = 26, C = 2 * Math.PI * R;
  const frac = Math.min(1, c / h.target);
  const label = h.target > 1 ? `${c}/${h.target}` : '+';
  let ink = '';
  if (done) {
    // keskellä putken pituus, reunalla 7 kaarta = viimeiset 7 päivää myötäpäivään, uusin viimeisenä
    const n = streakAt(h, k), days = last7(h, k);
    const seg = 2 * Math.PI / 7, gap = .2;
    const arcs = days.map((on, i) => {
      const a0 = -Math.PI / 2 + i * seg + gap / 2;
      return `<path class="st-seg${on ? ' on' : ''}" d="${arcPath(32, 32, 21.5, a0, a0 + seg - gap)}"/>`;
    }).join('');
    const digits = String(n).length;
    const size = digits <= 2 ? 23 : digits === 3 ? 18 : 14;
    ink = `<circle class="st-outer" cx="32" cy="32" r="27"/>${arcs}
      <text class="st-day" x="32" y="${weekly(h) ? 34 : 32 + size * .33}" style="font-size:${size}px">${n}</text>
      ${weekly(h) ? '<text class="st-unit" x="32" y="44">vk</text>' : ''}`;
  }
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <circle class="st-track" cx="32" cy="32" r="${R}"/>
    ${h.target > 1 && !done && c > 0 ? `<circle class="st-prog" cx="32" cy="32" r="${R}" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>` : ''}
    ${done ? '' : `<text class="st-count" x="32" y="${h.target > 1 ? 37 : 40}">${label}</text>`}
    <g class="st-ink">${ink}</g>
  </svg>`;
}

function miniStamp(kind, item, k) {
  const t = today();
  if (kind === 'habit' && weekly(item)) {
    if (dayCount(item, k) > 0) return '<span class="mini m-done" title="Tehty"></span>';
    return `<span class="mini ${k > t ? 'm-blank' : 'm-off'}"></span>`;
  }
  if (k < (item.created || t) && !isDone(kind, item, k)) return '<span class="mini m-blank"></span>';
  if (!scheduled(item, k)) {
    const extra = isDone(kind, item, k);
    return `<span class="mini ${extra ? 'm-done' : 'm-off'}" title="${extra ? 'Tehty (ei aikataulussa)' : 'Ei tälle päivälle'}"></span>`;
  }
  if (isDone(kind, item, k)) return '<span class="mini m-done" title="Tehty"></span>';
  if (k > t) return '<span class="mini m-future" title="Tulossa"></span>';
  if (k === t) return '<span class="mini m-open" title="Vielä tekemättä"></span>';
  return '<span class="mini m-miss" title="Jäi väliin"></span>';
}

function renderHeader() {
  const d = fromKey(ui.date), isToday = ui.date === today();
  $('#weekday').innerHTML = isToday
    ? `Tänään, ${DAYS_LONG[dow(d)]}`
    : cap(DAYS_LONG[dow(d)]);
  $('#logoBtn').classList.toggle('is-away', !isToday);
  $('#dateTitle').textContent = `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;

  const items = allItems().filter(x => isDaily(x, ui.date));
  const done = items.filter(([kind, x]) => isDone(kind, x, ui.date)).length;
  const total = items.length;
  const R = 30, C = 2 * Math.PI * R, frac = total ? done / total : 0;
  $('#ring').innerHTML = `<svg viewBox="0 0 76 76" aria-hidden="true">
      <circle class="ring-track" cx="38" cy="38" r="${R}"/>
      <circle class="ring-prog" cx="38" cy="38" r="${R}" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 38 38)"/>
    </svg><span class="ring-num">${done}<small>/${total}</small></span>`;
  $('#ring').classList.toggle('is-full', total > 0 && done === total);
  $('#ring').setAttribute('aria-label', `${done}/${total} päivän tavoitteesta tehty. Avaa viikkokatsaus`);

  const start = addDays(d, -dow(d)), t = today();
  let html = `<button class="wk-shift" data-shift="-7" aria-label="Edellinen viikko">‹</button>`;
  for (let i = 0; i < 7; i++) {
    const x = addDays(start, i), k = keyOf(x);
    const all = allItems().filter(it => isDaily(it, k));
    const full = all.length && all.every(([kind, it]) => isDone(kind, it, k));
    html += `<button class="wk-day${k === ui.date ? ' is-sel' : ''}${k === t ? ' is-today' : ''}${full ? ' is-full' : ''}"
      data-day="${k}" ${k > t ? 'disabled' : ''} aria-pressed="${k === ui.date}" aria-label="${DAYS_LONG[i]} ${x.getDate()}.${x.getMonth() + 1}.">
      <span class="wk-name">${DAYS[i]}</span><span class="wk-num">${x.getDate()}</span></button>`;
  }
  const nextDisabled = keyOf(addDays(start, 7)) > t;
  html += `<button class="wk-shift" data-shift="7" aria-label="Seuraava viikko" ${nextDisabled ? 'disabled' : ''}>›</button>`;
  $('#weekstrip').innerHTML = html;
}

function habitMeta(h, k) {
  const s = stats('habit', h), c = count(h, k);
  const parts = [];
  if (weekly(h)) {
    parts.push(`${Math.min(c, h.target)}/${h.target} tällä viikolla`);
    if (s.streak) parts.push(`putki ${s.streak} vk`);
    if (h.list && h.entries?.length) parts.push(esc(h.entries[h.entries.length - 1].text));
  } else {
    parts.push(s.streak ? `Putki ${s.streak} pv` : 'Ei putkea vielä');
    if (h.target > 1) parts.push(`${c}/${h.target} tänään`);
  }
  return parts.join(' · ');
}

function renderHabits() {
  const k = ui.date, future = k > today();
  const row = h => {
    const c = count(h, k), done = c >= h.target;
    const sel = ui.view?.kind === 'habit' && ui.view.id === h.id;
    const hint = done ? `putki ${streakAt(h, k)} ${weekly(h) ? 'vk' : 'pv'}, ${last7(h, k).filter(Boolean).length}/7 viimeisen viikon aikana` : '';
    const label = h.list ? (done ? `${hint}, lisää merkintä` : 'lisää merkintä') : done ? `tehty, ${hint}. Poista leima` : `lisää leima (${c}/${h.target})`;
    return `<li class="habit${done ? ' is-done' : ''}${sel ? ' is-sel' : ''}${scheduled(h, k) ? '' : ' is-off'}">
      <button class="habit-main" data-open="habit" data-id="${h.id}">
        <span class="h-icon" aria-hidden="true">${iconSvg(h.icon)}</span>
        <span class="h-text"><span class="h-name">${esc(h.name)}</span><span class="h-meta">${habitMeta(h, k)}</span></span>
      </button>
      <button class="stamp${ui.stamped === h.id ? ' just' : ''}" data-stamp="${h.id}" ${future ? 'disabled' : ''}
        aria-label="${esc(h.name)}: ${label}">${stampSvg(h, k)}</button>
    </li>`;
  };
  const daily = state.habits.filter(h => !weekly(h));
  const groups = Object.entries(HABIT_PARTS).map(([part, label]) =>
    [label, daily.filter(h => (h.part || 'koko') === part && scheduled(h, k))]);
  groups.push(['Viikon tavoitteet', state.habits.filter(weekly)]);
  groups.push(['Ei tälle päivälle', daily.filter(h => !scheduled(h, k))]);
  let html = groups.filter(([, list]) => list.length).map(([label, list]) => {
    const done = list.filter(h => isDone('habit', h, k)).length;
    return `<li class="group"><span>${label}</span><span class="group-count">${done}/${list.length}</span></li>${list.map(row).join('')}`;
  }).join('');
  if (!state.habits.length) html = `<li class="empty">Lisää ensimmäinen tapa, jota haluat seurata.</li>`;
  $('#habitList').innerHTML = html;
}

function renderRoutines() {
  const k = ui.date;
  const order = { aamu: 0, paiva: 1, ilta: 2 };
  const list = [...state.routines].sort((a, b) =>
    (scheduled(b, k) - scheduled(a, k)) || (order[a.part] - order[b.part]));
  let html = list.map(r => {
    const d = stepsDone(r, k), done = isDone('routine', r, k);
    const sel = ui.view?.kind === 'routine' && ui.view.id === r.id;
    const segs = r.steps.map(s => `<span class="seg${d.includes(s.id) ? ' on' : ''}"></span>`).join('');
    return `<li class="routine${done ? ' is-done' : ''}${sel ? ' is-sel' : ''}${scheduled(r, k) ? '' : ' is-off'}">
      <button class="routine-main" data-open="routine" data-id="${r.id}">
        <span class="r-icon" aria-hidden="true">${iconSvg(r.icon || 'kierto')}</span>
        <span class="r-part">${PARTS[r.part] || ''}</span>
        <span class="r-name">${esc(r.name)}</span>
        <span class="r-meta">${done ? 'Valmis' : `${d.filter(id => r.steps.some(s => s.id === id)).length}/${r.steps.length} vaihetta`}${scheduled(r, k) ? '' : ' · ei tälle päivälle'}</span>
        <span class="segs" aria-hidden="true">${segs}</span>
      </button>
    </li>`;
  }).join('');
  $('#routineList').innerHTML = html;
}

function calendar(kind, item) {
  const WEEKS = 20, t = today();
  const end = fromKey(t), start = addDays(end, -dow(end) - (WEEKS - 1) * 7);
  let labels = '', cells = '';
  for (let w = 0; w < WEEKS; w++) {
    const ws = addDays(start, w * 7);
    let label = '';
    for (let i = 0; i < 7; i++) { const x = addDays(ws, i); if (x.getDate() === 1) label = MONTHS_SHORT[x.getMonth()]; }
    if (w === 0) label = MONTHS_SHORT[ws.getMonth()];
    labels += `<span>${label}</span>`;
    for (let i = 0; i < 7; i++) {
      const k = keyOf(addDays(ws, i));
      const before = k < (item.created || t) && !isDone(kind, item, k);
      cells += k > t || before ? '<span class="mini m-blank"></span>' : miniStamp(kind, item, k);
    }
  }
  return `<div class="cal" style="--weeks:${WEEKS}">
    <div class="cal-days" aria-hidden="true">${DAYS.map(d => `<span>${d}</span>`).join('')}</div>
    <div class="cal-body"><div class="cal-months" aria-hidden="true">${labels}</div><div class="cal-grid">${cells}</div></div>
  </div>`;
}

function statLine(s) {
  return `<dl class="stats">
    <div><dt>Putki nyt</dt><dd>${s.streak}<small> ${s.unit}</small></dd></div>
    <div><dt>Paras putki</dt><dd>${s.best}<small> ${s.unit}</small></dd></div>
    <div><dt>${s.span}</dt><dd>${s.rate === null ? '–' : `${s.rate}<small> %</small>`}</dd></div>
  </dl>`;
}

const backBtn = `<button class="back" data-back aria-label="Takaisin päivään">‹ Päivä</button>`;
const dateLabel = k => k === today() ? 'Tänään' : `${cap(DAYS_LONG[dow(fromKey(k))])} ${shortDate(k)}`;

function renderOverview() {
  const d = fromKey(ui.date), start = addDays(d, -dow(d)), t = today();
  const keys = ALL_DAYS.map(i => keyOf(addDays(start, i)));
  let hit = 0, all = 0;
  const rows = (kind, list) => list.map(it => {
    const isWeekly = kind === 'habit' && weekly(it);
    if (isWeekly) { all += it.target; hit += Math.min(it.target, weekCount(it, keys[0])); }
    const cells = keys.map(k => {
      if (!isWeekly && scheduled(it, k) && k <= t) { all++; if (isDone(kind, it, k)) hit++; }
      return `<td>${miniStamp(kind, it, k)}</td>`;
    }).join('');
    return `<tr><th scope="row"><button class="row-link" data-open="${kind}" data-id="${it.id}">
      <span class="row-icon" aria-hidden="true">${iconSvg(it.icon || (kind === 'routine' ? 'kierto' : ''))}</span> <span class="row-name">${esc(it.name)}</span></button></th>${cells}</tr>`;
  }).join('');
  const sep = label => `<tr class="t-sep"><th colspan="8">${label}</th></tr>`;
  const daily = state.habits.filter(h => !weekly(h)), wk = state.habits.filter(weekly);
  const body = rows('habit', daily)
    + (wk.length ? sep('Viikon tavoitteet') + rows('habit', wk) : '')
    + (state.routines.length ? sep('Rutiinit') + rows('routine', state.routines) : '');

  const best = allItems().map(([kind, it]) => ({ it, s: stats(kind, it) }))
    .filter(x => x.s.unit === 'pv').sort((a, b) => b.s.streak - a.s.streak)[0];

  $('#detail').innerHTML = `
    <div class="detail-head">${backBtn}
      <div><p class="d-kicker">Viikko ${isoWeek(d)}</p><h2>Viikkokatsaus</h2></div>
    </div>
    <p class="lede">${all ? `Tällä viikolla <strong>${hit}</strong> leimaa <strong>${all}</strong> mahdollisesta.` : 'Tälle viikolle ei ole vielä mitään merkittävää.'}
      ${best && best.s.streak > 1 ? `Pisin käynnissä oleva putki: ${esc(best.it.name)}, ${best.s.streak} päivää.` : ''}</p>
    <p class="note diag">Näyttötiedot: ${viewportInfo()}</p>
    <button class="link-btn" data-settings>Asetukset ja varmuuskopio</button>
    <div class="table-wrap"><table class="week-table">
      <thead><tr><th></th>${keys.map((k, i) => `<th scope="col" class="${k === ui.date ? 'is-sel' : ''}">${DAYS[i]}<span>${fromKey(k).getDate()}</span></th>`).join('')}</tr></thead>
      <tbody>${body}</tbody>
    </table></div>
    <p class="legend"><span class="mini m-done"></span> tehty <span class="mini m-miss"></span> jäi väliin <span class="mini m-open"></span> tekemättä <span class="mini m-off"></span> ei aikataulussa</p>`;
}

function entriesBlock(h) {
  const k = ui.date, future = k > today();
  const list = [...(h.entries || [])].reverse();
  return `<form class="entry-form" data-entry-form="${h.id}">
      <label class="field"><span>Uusi merkintä, ${dateLabel(k).toLowerCase()}</span>
        <input name="text" required maxlength="120" autocomplete="off" ${future ? 'disabled' : ''}></label>
      <button class="btn btn-ink" type="submit" ${future ? 'disabled' : ''}>Lisää</button>
    </form>
    <h3 class="d-sub">${esc(h.listLabel || 'Merkinnät')}</h3>
    ${list.length ? `<ul class="entries">${list.map(e => `<li>
        <span class="e-date">${shortDate(e.date)}</span>
        <span class="e-text">${esc(e.text)}</span>
        <button class="e-del" data-del-entry="${e.id}" data-id="${h.id}" aria-label="Poista ${esc(e.text)}">×</button>
      </li>`).join('')}</ul>` : '<p class="note">Lista on vielä tyhjä.</p>'}`;
}

function renderHabitDetail(h) {
  const k = ui.date, future = k > today();
  const c = count(h, k), dc = dayCount(h, k);
  const kicker = weekly(h)
    ? `Viikoittain${h.target > 1 ? ` · ${h.target} kertaa viikossa` : ''}`
    : `${HABIT_PARTS[h.part || 'koko']} · ${daysText(h.days)}${h.target > 1 ? ` · ${h.target} kertaa päivässä` : ''}`;
  const counter = h.list ? '' : `
    <div class="counter${c >= h.target ? ' is-done' : ''}">
      <p class="counter-label">${weekly(h) ? `Viikko ${isoWeek(fromKey(k))} · merkintä päivälle ${dateLabel(k).toLowerCase()}` : dateLabel(k)}</p>
      <div class="counter-row">
        <button class="round" data-dec="${h.id}" ${dc <= 0 || future ? 'disabled' : ''} aria-label="Vähennä">−</button>
        <p class="counter-num"><span>${c}</span><small>/ ${h.target}</small></p>
        <button class="round" data-inc="${h.id}" ${c >= h.target || future ? 'disabled' : ''} aria-label="Lisää">+</button>
      </div>
    </div>`;
  $('#detail').innerHTML = `
    <div class="detail-head">${backBtn}
      <span class="d-icon" aria-hidden="true">${iconSvg(h.icon)}</span>
      <div><p class="d-kicker">${kicker}</p><h2>${esc(h.name)}</h2></div>
    </div>
    ${h.note ? `<p class="h-note">${esc(h.note)}</p>` : ''}
    ${counter}
    ${h.list ? `<p class="counter-label list-status">Tällä viikolla ${Math.min(c, h.target)}/${h.target}</p>${entriesBlock(h)}` : ''}
    ${statLine(stats('habit', h))}
    <h3 class="d-sub">20 viikkoa</h3>
    ${calendar('habit', h)}
    <div class="d-actions">
      <button class="btn" data-edit="habit" data-id="${h.id}">Muokkaa</button>
      <button class="btn btn-quiet" data-del="habit" data-id="${h.id}">Poista</button>
    </div>`;
  if (ui.focusEntry) { ui.focusEntry = false; setTimeout(() => $('.entry-form input')?.focus(), 400); }
}

function renderRoutineDetail(r) {
  const k = ui.date, d = stepsDone(r, k), done = isDone('routine', r, k), future = k > today();
  const n = r.steps.filter(s => d.includes(s.id)).length;
  $('#detail').innerHTML = `
    <div class="detail-head">${backBtn}
      <span class="d-icon" aria-hidden="true">${iconSvg(r.icon || 'kierto')}</span>
      <div><p class="d-kicker">${PARTS[r.part] || ''} · ${daysText(r.days)}</p><h2>${esc(r.name)}</h2></div>
      ${done ? `<span class="big-stamp${ui.stamped === r.id ? ' just' : ''}" aria-label="Valmis">Valmis</span>` : ''}
    </div>
    <p class="counter-label">${dateLabel(k)} · ${n}/${r.steps.length} vaihetta</p>
    <ol class="steps">
      ${r.steps.map((s, i) => `<li><button class="step${d.includes(s.id) ? ' on' : ''}" data-step="${s.id}" data-id="${r.id}" ${future ? 'disabled' : ''} aria-pressed="${d.includes(s.id)}">
        <span class="step-no">${i + 1}</span><span class="step-text">${esc(s.text)}</span><span class="step-check" aria-hidden="true"></span>
      </button></li>`).join('')}
    </ol>
    <div class="d-actions">
      ${done ? `<button class="btn btn-quiet" data-clear="${r.id}" ${future ? 'disabled' : ''}>Tyhjennä merkinnät</button>`
             : `<button class="btn" data-all="${r.id}" ${future ? 'disabled' : ''}>Merkitse kaikki tehdyksi</button>`}
    </div>
    ${statLine(stats('routine', r))}
    <h3 class="d-sub">20 viikkoa</h3>
    ${calendar('routine', r)}
    <div class="d-actions">
      <button class="btn" data-edit="routine" data-id="${r.id}">Muokkaa</button>
      <button class="btn btn-quiet" data-del="routine" data-id="${r.id}">Poista</button>
    </div>`;
}

function renderDetail() {
  const v = ui.view && findItem(ui.view.kind, ui.view.id);
  if (!v) { ui.view = null; renderOverview(); }
  else if (ui.view.kind === 'habit') renderHabitDetail(v);
  else renderRoutineDetail(v);
  $('#app').classList.toggle('detail-open', ui.open);
}

// Piirto korvaa listat; vierityskohta ja fokus palautetaan, ettei lista hyppää alkuun.
function render() {
  const list = $('.today-scroll'), detail = $('#detail');
  const listTop = list.scrollTop, detailTop = detail.scrollTop;
  const view = JSON.stringify(ui.view);
  const a = document.activeElement;
  const focusSel = a && a !== document.body && a.closest('#app')
    ? ['stamp', 'open', 'day', 'step', 'inc', 'dec'].map(k => k in a.dataset ? `[data-${k}="${CSS.escape(a.dataset[k])}"]${a.dataset.id ? `[data-id="${CSS.escape(a.dataset.id)}"]` : ''}` : null).find(Boolean)
    : null;
  renderHeader(); renderHabits(); renderRoutines(); renderDetail();
  ui.stamped = null;
  const sameView = render.lastView === view;
  const restore = () => {
    if (list.scrollTop !== listTop) list.scrollTop = listTop;
    if (sameView && detail.scrollTop !== detailTop) detail.scrollTop = detailTop;
  };
  restore();
  // Safari voi siirtää vierityskohtaa vielä asettelun jälkeen: palautetaan seuraavassa ruudussa uudelleen.
  requestAnimationFrame(restore);
  render.lastView = view;
  if (focusSel) $(focusSel)?.focus({ preventScroll: true });
}

/* ---------- Lomakkeet ---------- */
const sheet = $('#sheet');

function dayChips(days, hidden) {
  return `<fieldset class="chips" id="dayChips" ${hidden ? 'hidden' : ''}><legend>Päivät</legend>
    ${DAYS.map((d, i) => `<label class="chip"><input type="checkbox" name="days" value="${i}" ${days.includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}
  </fieldset>`;
}

function iconPicker(current) {
  const keys = Object.keys(ICONS);
  const extra = current && !ICONS[current] ? [current] : [];
  return `<fieldset class="icon-pick"><legend>Kuvake</legend><div class="icon-grid">
    ${[...extra, ...keys].map(key => `<label title="${esc(ICONS[key]?.[0] || 'Nykyinen')}">
      <input type="radio" name="icon" value="${esc(key)}" ${key === current ? 'checked' : ''} aria-label="${esc(ICONS[key]?.[0] || 'Nykyinen kuvake')}">
      <span>${iconSvg(key)}</span></label>`).join('')}
  </div></fieldset>`;
}

function openEditor(kind, id) {
  const item = id ? findItem(kind, id) : null;
  const isHabit = kind === 'habit';
  const v = item || (isHabit
    ? { name: '', icon: '', part: 'aamu', freq: 'day', days: ALL_DAYS, target: 1, note: '', list: false }
    : { name: '', part: 'aamu', days: ALL_DAYS, steps: [] });
  const isWeek = isHabit && v.freq === 'week';
  sheet.innerHTML = `<form class="sheet-body" id="editForm">
    <h2>${item ? 'Muokkaa' : 'Uusi'} ${isHabit ? 'tapa' : 'rutiini'}</h2>
    <label class="field"><span>Nimi</span><input name="name" value="${esc(v.name)}" required maxlength="80" autocomplete="off"></label>
    ${iconPicker(v.icon || (isHabit ? 'tahti' : 'kierto'))}
    ${isHabit ? `
      <label class="field"><span>Lisätieto</span><input name="note" value="${esc(v.note || '')}" maxlength="160" autocomplete="off"></label>
      <div class="field-row">
        <label class="field"><span>Toistuvuus</span><select name="freq" id="freqSel">
          <option value="day" ${!isWeek ? 'selected' : ''}>Päivittäin</option>
          <option value="week" ${isWeek ? 'selected' : ''}>Viikoittain</option>
        </select></label>
        <label class="field" id="partField" ${isWeek ? 'hidden' : ''}><span>Ajankohta</span><select name="part">
          ${Object.entries(HABIT_PARTS).map(([key, label]) => `<option value="${key}" ${(v.part || 'koko') === key ? 'selected' : ''}>${label}</option>`).join('')}
        </select></label>
        <label class="field field-narrow"><span id="targetLabel">${isWeek ? 'Kertaa viikossa' : 'Kertaa päivässä'}</span><input name="target" type="number" min="1" max="30" value="${v.target}" inputmode="numeric"></label>
      </div>
      <label class="field-check"><input type="checkbox" name="list" ${v.list ? 'checked' : ''}><span>Pidä listaa merkinnöistä, esimerkiksi katsotuista elokuvista</span></label>`
    : `<label class="field field-narrow"><span>Ajankohta</span><select name="part">
          ${Object.entries(PARTS).map(([key, label]) => `<option value="${key}" ${v.part === key ? 'selected' : ''}>${label}</option>`).join('')}
        </select></label>
        <label class="field"><span>Vaiheet, yksi per rivi</span><textarea name="steps" rows="6" required>${esc(v.steps.map(s => s.text).join('\n'))}</textarea></label>`}
    ${dayChips(v.days, isWeek)}
    <p class="form-error" id="formError" role="alert"></p>
    <div class="sheet-actions">
      <button type="button" class="btn btn-quiet" data-close>Peruuta</button>
      <button type="submit" class="btn btn-ink">Tallenna</button>
    </div>
  </form>`;
  $('#freqSel')?.addEventListener('change', e => {
    const wk = e.target.value === 'week';
    $('#dayChips').hidden = wk;
    $('#partField').hidden = wk;
    $('#targetLabel').textContent = wk ? 'Kertaa viikossa' : 'Kertaa päivässä';
  });
  $('#editForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name')).trim();
    if (!name) return;
    const freq = isHabit ? String(f.get('freq')) : 'day';
    const days = freq === 'week' ? ALL_DAYS : f.getAll('days').map(Number).sort();
    if (!days.length) { $('#formError').textContent = 'Valitse vähintään yksi päivä.'; return; }
    if (isHabit) {
      const list = f.get('list') === 'on';
      const data = {
        name, icon: String(f.get('icon') || 'tahti'), note: String(f.get('note')).trim(),
        freq, part: freq === 'week' ? 'koko' : String(f.get('part')), days, list,
        target: Math.max(1, Math.min(30, Number(f.get('target')) || 1)),
      };
      if (list) { data.entries = item?.entries || []; data.listLabel = item?.listLabel || 'Merkinnät'; }
      if (item) Object.assign(item, data);
      else { const h = { id: uid(), created: today(), ...data }; state.habits.push(h); ui.view = { kind, id: h.id }; }
    } else {
      const lines = String(f.get('steps')).split('\n').map(s => s.trim()).filter(Boolean);
      if (!lines.length) { $('#formError').textContent = 'Lisää vähintään yksi vaihe.'; return; }
      const old = item ? [...item.steps] : [];
      const steps = lines.map(text => {
        const i = old.findIndex(s => s.text === text);
        return i >= 0 ? old.splice(i, 1)[0] : { id: uid(), text };
      });
      const data = { name, icon: String(f.get('icon') || 'kierto'), part: String(f.get('part')), days, steps };
      if (item) Object.assign(item, data);
      else { const r = { id: uid(), created: today(), ...data }; state.routines.push(r); ui.view = { kind, id: r.id }; }
    }
    save(); sheet.close(); render();
  });
  sheet.showModal();
  if (!item) setTimeout(() => sheet.querySelector('input[name="name"]').focus(), 50);
}

/* ---------- Teema ---------- */
const THEME_KEY = 'leima.theme';
const THEMES = [['auto', 'Laitteen mukaan'], ['light', 'Vaalea'], ['dark', 'Tumma']];
const THEME_BG = { light: '#F3EBDD', dark: '#15171C' };
function getTheme() {
  try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'auto'; } catch { return 'auto'; }
}
function applyTheme() {
  const t = getTheme(), root = document.documentElement;
  if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t;
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
    const own = m.media.includes('dark') ? THEME_BG.dark : THEME_BG.light;
    m.content = t === 'auto' ? own : THEME_BG[t];
  });
}
function setTheme(t) {
  try { if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch { /* yksityinen selaus */ }
  applyTheme();
}
applyTheme();

function openSettings() {
  sheet.innerHTML = `<div class="sheet-body">
    <h2>Asetukset</h2>
    <p class="note">Tiedot tallentuvat vain tälle laitteelle. Ota varmuuskopio ennen kuin tyhjennät Safarin tiedot.</p>
    <div class="field"><span id="themeLabel">Ulkoasu</span>
      <div class="seg-ctl" role="radiogroup" aria-labelledby="themeLabel">
        ${THEMES.map(([v, l]) => `<label><input type="radio" name="theme" value="${v}" ${getTheme() === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}
      </div>
    </div>
    <div class="settings-list">
      <button class="btn" data-export>Vie tiedot tiedostoon</button>
      <label class="btn file-btn">Tuo tiedot tiedostosta<input type="file" accept="application/json,.json" id="importFile"></label>
      <button class="btn btn-quiet" data-reset>Aloita alusta</button>
    </div>
    <p class="note">Koko näytön sovellukseksi: Safari → Jaa → Lisää Koti-valikkoon.</p>
    <p class="note diag">Näyttötiedot: ${viewportInfo()}</p>
    <div class="sheet-actions"><button type="button" class="btn btn-ink" data-close>Valmis</button></div>
  </div>`;
  sheet.querySelectorAll('input[name="theme"]').forEach(r => r.addEventListener('change', () => setTheme(r.value)));
  $('#importFile').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.habits) || !Array.isArray(data.routines)) throw new Error();
      if (!confirm('Korvataanko nykyiset tiedot tuoduilla?')) return;
      state = normalizeIcons({ seed: SEED_VERSION, habits: data.habits, routines: data.routines, log: data.log || {} });
      save(); ui.view = null; sheet.close(); render();
    } catch { alert('Tiedostoa ei voitu lukea. Valitse Leimasta viety JSON-tiedosto.'); }
  });
  sheet.showModal();
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `leima-${today()}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Tapahtumat ---------- */
function openHabit(h, focusEntry = false) {
  ui.view = { kind: 'habit', id: h.id }; ui.open = true; ui.focusEntry = focusEntry;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-close]');
  if (!b) return;
  const ds = b.dataset;
  const k = ui.date;

  if ('stamp' in ds) {
    const h = findItem('habit', ds.stamp);
    const c = count(h, k), dc = dayCount(h, k);
    if (h.list) {
      openHabit(h, true);
    } else if (weekly(h)) {
      if (dc > 0) setCount(h, k, dc - 1);
      else if (c < h.target) { setCount(h, k, 1); if (c + 1 >= h.target) ui.stamped = h.id; }
      else openHabit(h);
    } else if (c >= h.target) {
      if (h.target === 1) setCount(h, k, 0); else openHabit(h);
    } else {
      setCount(h, k, c + 1); if (c + 1 >= h.target) ui.stamped = h.id;
    }
    render();
  } else if ('inc' in ds || 'dec' in ds) {
    const h = findItem('habit', ds.inc || ds.dec);
    const c = count(h, k), dc = dayCount(h, k);
    setCount(h, k, dc + ('inc' in ds ? 1 : -1));
    if ('inc' in ds && c + 1 >= h.target && c < h.target) ui.stamped = h.id;
    render();
  } else if ('delEntry' in ds) {
    const h = findItem('habit', ds.id);
    h.entries = (h.entries || []).filter(x => x.id !== ds.delEntry);
    save(); render();
  } else if ('step' in ds) {
    const r = findItem('routine', ds.id);
    const set = new Set(stepsDone(r, k));
    set.has(ds.step) ? set.delete(ds.step) : set.add(ds.step);
    const was = isDone('routine', r, k);
    setSteps(r, k, r.steps.map(s => s.id).filter(id => set.has(id)));
    if (!was && isDone('routine', r, k)) ui.stamped = r.id;
    render();
  } else if ('all' in ds) {
    const r = findItem('routine', ds.all);
    setSteps(r, k, r.steps.map(s => s.id)); ui.stamped = r.id; render();
  } else if ('clear' in ds) {
    setSteps(findItem('routine', ds.clear), k, []); render();
  } else if ('open' in ds) {
    ui.view = { kind: ds.open, id: ds.id }; ui.open = true; render();
    $('#detail').scrollTop = 0;
  } else if ('overview' in ds) {
    ui.view = null; ui.open = true; render();
  } else if ('back' in ds) {
    ui.open = false; render();
  } else if ('day' in ds) {
    ui.date = ds.day; render();
  } else if ('shift' in ds) {
    let d = keyOf(addDays(fromKey(ui.date), Number(ds.shift)));
    if (d > today()) d = today();
    ui.date = d; render();
  } else if ('today' in ds) {
    ui.date = today(); render();
  } else if ('add' in ds) {
    openEditor(ds.add);
  } else if ('edit' in ds) {
    openEditor(ds.edit, ds.id);
  } else if ('del' in ds) {
    const it = findItem(ds.del, ds.id);
    if (it && confirm(`Poistetaanko "${it.name}" ja sen kaikki merkinnät?`)) {
      const list = ds.del === 'habit' ? state.habits : state.routines;
      list.splice(list.indexOf(it), 1);
      for (const day of Object.keys(state.log)) {
        delete state.log[day][ds.del === 'habit' ? 'h' : 'r'][it.id];
        tidy(day);
      }
      save(); ui.view = null; render();
    }
  } else if ('settings' in ds) {
    openSettings();
  } else if ('export' in ds) {
    exportData();
  } else if ('reset' in ds) {
    if (confirm('Poistetaanko kaikki tavat, rutiinit ja merkinnät? Tätä ei voi perua.')) {
      localStorage.removeItem(KEY); state = load(); ui.view = null; sheet.close(); render();
    }
  } else if ('close' in ds) {
    sheet.close();
  }
});

document.addEventListener('submit', e => {
  const form = e.target.closest('[data-entry-form]');
  if (!form) return;
  e.preventDefault();
  const h = findItem('habit', form.dataset.entryForm);
  const text = String(new FormData(form).get('text')).trim();
  if (!h || !text) return;
  const wasDone = isDone('habit', h, ui.date);
  (h.entries ||= []).push({ id: uid(), date: ui.date, text });
  h.entries.sort((a, b) => a.date.localeCompare(b.date));
  touchCreated(h, ui.date);
  if (!wasDone && isDone('habit', h, ui.date)) ui.stamped = h.id;
  save(); render();
});

sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.open && !sheet.open) { ui.open = false; render(); }
});

function checkDayChange() {
  const t = today();
  if (t !== lastToday) {
    if (ui.date === lastToday) ui.date = t;
    lastToday = t;
    render();
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDayChange(); });
setInterval(checkDayChange, 60000);

// iOS ohittaa user-scalable-asetuksen Safarissa: nipistyszoomaus estetään erikseen.
// Tuplanapautuksen zoomin estää CSS:n touch-action, joten nopeat peräkkäiset leimat toimivat.
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

// Koti-valikosta avattuna iOS raportoi toisinaan ikkunan näyttöä matalammaksi
// (esim. avaamisen tai kääntämisen jälkeen), jolloin alareunaan jää tyhjä kaista.
// Silloin sovellus venytetään näytön koko korkeuteen.
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function screenFor(w) {
  const a = screen.width, b = screen.height;
  if (Math.abs(w - a) <= 1) return b;
  if (Math.abs(w - b) <= 1) return a;
  return 0;
}
// Mittari: piilotettu elementti, jolla luetaan CSS:n näkemät korkeudet ja reunat.
const probe = document.createElement('div');
probe.setAttribute('aria-hidden', 'true');
probe.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;' +
  'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
document.body.append(probe);
function measure(unit) {
  probe.style.height = unit;
  const cs = getComputedStyle(probe);
  return parseFloat(cs.height) || 0;
}
function safeAreas() {
  const cs = getComputedStyle(probe);
  return ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(p => Math.round(parseFloat(cs[p]) || 0));
}
function fitViewport() {
  const root = document.documentElement;
  // Venytys on toistaiseksi pois päältä: iOS ei piirtänyt venytettyä osaa, vaan se
  // peitti listan lopun. Mitataan ensin oikeat arvot laitteelta (Näyttötiedot).
  root.style.removeProperty('--app-h');
}
function viewportInfo() {
  const appH = getComputedStyle(document.documentElement).getPropertyValue('--app-h').trim();
  return `ikkuna ${innerWidth}×${innerHeight}, näyttö ${screen.width}×${screen.height}, ` +
    `vh ${Math.round(measure('100vh'))}, lvh ${Math.round(measure('100lvh'))}, dvh ${Math.round(measure('100dvh'))}, ` +
    `sovellus ${Math.round($('#app').getBoundingClientRect().height)}, html ${document.documentElement.clientHeight}, ` +
    `vv ${Math.round(visualViewport?.height || 0)}/${Math.round(visualViewport?.offsetTop || 0)}, reunat ${safeAreas().join('/')}, ` +
    `${standalone() ? 'koko näytön sovellus' : 'selain'}${appH ? `, venytetty ${appH}` : ''}`;
}
for (const ev of ['resize', 'orientationchange', 'pageshow']) addEventListener(ev, () => { fitViewport(); setTimeout(fitViewport, 300); });
visualViewport?.addEventListener('resize', fitViewport);
fitViewport();

document.documentElement.classList.toggle('reduce-motion', reduceMotion());
render();
requestAnimationFrame(() => document.body.classList.add('ready'));
setTimeout(() => document.body.classList.add('settled'), 1200);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
