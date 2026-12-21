'use strict';

/* ---------- Perusapurit ---------- */
const KEY = 'leima.v1';
const DAYS = ['ma', 'ti', 'ke', 'to', 'pe', 'la', 'su'];
const DAYS_LONG = ['maanantai', 'tiistai', 'keskiviikko', 'torstai', 'perjantai', 'lauantai', 'sunnuntai'];
const MONTHS = ['tammikuuta', 'helmikuuta', 'maaliskuuta', 'huhtikuuta', 'toukokuuta', 'kesäkuuta',
  'heinäkuuta', 'elokuuta', 'syyskuuta', 'lokakuuta', 'marraskuuta', 'joulukuuta'];
const MONTHS_SHORT = ['tammi', 'helmi', 'maalis', 'huhti', 'touko', 'kesä', 'heinä', 'elo', 'syys', 'loka', 'marras', 'joulu'];
const PARTS = { aamu: 'Aamu', paiva: 'Päivä', ilta: 'Ilta' };
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const $ = (s, r = document) => r.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dow = d => (d.getDay() + 6) % 7;
const today = () => keyOf(new Date());
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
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
function seed() {
  const t = today();
  const steps = list => list.map(text => ({ id: uid(), text }));
  return {
    habits: [
      { id: uid(), name: 'Juo vettä', icon: '💧', days: ALL_DAYS, target: 8, created: t },
      { id: uid(), name: 'Liiku 30 minuuttia', icon: '🏃', days: [0, 1, 2, 3, 4], target: 1, created: t },
      { id: uid(), name: 'Lue 20 sivua', icon: '📖', days: ALL_DAYS, target: 1, created: t },
    ],
    routines: [
      { id: uid(), name: 'Aamurutiini', part: 'aamu', days: ALL_DAYS, created: t,
        steps: steps(['Lasi vettä', 'Venyttely 5 min', 'Päivän kolme tärkeintä']) },
      { id: uid(), name: 'Iltarutiini', part: 'ilta', days: ALL_DAYS, created: t,
        steps: steps(['Näytöt pois klo 22', 'Huomisen vaatteet esille', 'Kolme hyvää asiaa päivästä']) },
    ],
    log: {},
  };
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.habits) && Array.isArray(s.routines)) { s.log ||= {}; return s; }
  } catch { /* korvataan alla */ }
  const s = seed();
  localStorage.setItem(KEY, JSON.stringify(s));
  return s;
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

let state = load();
let lastToday = today();
const ui = { date: lastToday, view: null, open: false, stamped: null };

const findItem = (kind, id) => (kind === 'habit' ? state.habits : state.routines).find(x => x.id === id);
const scheduled = (item, k) => item.days.includes(dow(fromKey(k)));
const count = (h, k) => state.log[k]?.h?.[h.id] || 0;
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
  return { streak, best, rate: sched ? Math.round(hit / sched * 100) : null };
}

/* ---------- Piirto ---------- */
function stampSvg(h, k) {
  const c = count(h, k), done = c >= h.target;
  const R = 26, C = 2 * Math.PI * R;
  const frac = Math.min(1, c / h.target);
  const label = h.target > 1 ? `${c}/${h.target}` : '+';
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <circle class="st-track" cx="32" cy="32" r="${R}"/>
    ${h.target > 1 && !done && c > 0 ? `<circle class="st-prog" cx="32" cy="32" r="${R}" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>` : ''}
    ${done ? '' : `<text class="st-count" x="32" y="${h.target > 1 ? 37 : 40}">${label}</text>`}
    <g class="st-ink">
      <circle class="st-outer" cx="32" cy="32" r="27"/>
      <circle class="st-inner" cx="32" cy="32" r="21.5"/>
      <text class="st-day" x="32" y="39.5">${fromKey(k).getDate()}</text>
    </g>
  </svg>`;
}

function miniStamp(kind, item, k) {
  const t = today();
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
    : `${cap(DAYS_LONG[dow(d)])} <button class="link-btn" data-today>Palaa tähän päivään</button>`;
  $('#dateTitle').textContent = `${d.getDate()}. ${MONTHS[d.getMonth()]}`;

  const items = [...state.habits.map(h => ['habit', h]), ...state.routines.map(r => ['routine', r])]
    .filter(([, x]) => scheduled(x, ui.date));
  const done = items.filter(([kind, x]) => isDone(kind, x, ui.date)).length;
  const total = items.length;
  const R = 30, C = 2 * Math.PI * R, frac = total ? done / total : 0;
  $('#ring').innerHTML = `<svg viewBox="0 0 76 76" aria-hidden="true">
      <circle class="ring-track" cx="38" cy="38" r="${R}"/>
      <circle class="ring-prog" cx="38" cy="38" r="${R}" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 38 38)"/>
    </svg><span class="ring-num">${done}<small>/${total}</small></span>`;
  $('#ring').classList.toggle('is-full', total > 0 && done === total);
  $('#ring').setAttribute('aria-label', `${done}/${total} tehty. Avaa viikkokatsaus`);

  const start = addDays(d, -dow(d)), t = today();
  let html = `<button class="wk-shift" data-shift="-7" aria-label="Edellinen viikko">‹</button>`;
  for (let i = 0; i < 7; i++) {
    const x = addDays(start, i), k = keyOf(x);
    const all = [...state.habits.map(h => ['habit', h]), ...state.routines.map(r => ['routine', r])]
      .filter(([, it]) => scheduled(it, k));
    const full = all.length && all.every(([kind, it]) => isDone(kind, it, k));
    html += `<button class="wk-day${k === ui.date ? ' is-sel' : ''}${k === t ? ' is-today' : ''}${full ? ' is-full' : ''}"
      data-day="${k}" ${k > t ? 'disabled' : ''} aria-pressed="${k === ui.date}" aria-label="${DAYS_LONG[i]} ${x.getDate()}.${x.getMonth() + 1}.">
      <span class="wk-name">${DAYS[i]}</span><span class="wk-num">${x.getDate()}</span></button>`;
  }
  const nextDisabled = keyOf(addDays(start, 7)) > t;
  html += `<button class="wk-shift" data-shift="7" aria-label="Seuraava viikko" ${nextDisabled ? 'disabled' : ''}>›</button>`;
  $('#weekstrip').innerHTML = html;
}

function renderHabits() {
  const k = ui.date, future = k > today();
  const on = state.habits.filter(h => scheduled(h, k));
  const off = state.habits.filter(h => !scheduled(h, k));
  const row = h => {
    const c = count(h, k), done = c >= h.target, s = stats('habit', h);
    const sel = ui.view?.kind === 'habit' && ui.view.id === h.id;
    const meta = [
      s.streak ? `Putki ${s.streak} pv` : 'Ei putkea vielä',
      h.target > 1 ? `${c}/${h.target} tänään` : null,
    ].filter(Boolean).join(' · ');
    return `<li class="habit${done ? ' is-done' : ''}${sel ? ' is-sel' : ''}${scheduled(h, k) ? '' : ' is-off'}">
      <button class="habit-main" data-open="habit" data-id="${h.id}">
        <span class="h-icon" aria-hidden="true">${esc(h.icon || '•')}</span>
        <span class="h-text"><span class="h-name">${esc(h.name)}</span><span class="h-meta">${meta}</span></span>
      </button>
      <button class="stamp${ui.stamped === h.id ? ' just' : ''}" data-stamp="${h.id}" ${future ? 'disabled' : ''}
        aria-label="${esc(h.name)}: ${done ? 'tehty, poista leima' : `lisää leima (${c}/${h.target})`}">${stampSvg(h, k)}</button>
    </li>`;
  };
  let html = on.map(row).join('');
  if (off.length) html += `<li class="divider">Ei tälle päivälle</li>` + off.map(row).join('');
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
        <span class="r-part">${PARTS[r.part] || ''}</span>
        <span class="r-name">${esc(r.name)}</span>
        <span class="r-meta">${done ? 'Valmis' : `${d.filter(id => r.steps.some(s => s.id === id)).length}/${r.steps.length} vaihetta`}${scheduled(r, k) ? '' : ' · ei tälle päivälle'}</span>
        <span class="segs" aria-hidden="true">${segs}</span>
      </button>
    </li>`;
  }).join('');
  if (!list.length) html = `<li class="empty">Kokoa aamuun tai iltaan vaiheet, jotka teet aina samassa järjestyksessä.</li>`;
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
    <div><dt>Putki nyt</dt><dd>${s.streak}<small> pv</small></dd></div>
    <div><dt>Paras putki</dt><dd>${s.best}<small> pv</small></dd></div>
    <div><dt>30 päivää</dt><dd>${s.rate === null ? '–' : `${s.rate}<small> %</small>`}</dd></div>
  </dl>`;
}

const backBtn = `<button class="back" data-back aria-label="Takaisin päivään">‹ Päivä</button>`;
const dateLabel = k => k === today() ? 'Tänään' : `${cap(DAYS_LONG[dow(fromKey(k))])} ${fromKey(k).getDate()}.${fromKey(k).getMonth() + 1}.`;

function renderOverview() {
  const d = fromKey(ui.date), start = addDays(d, -dow(d)), t = today();
  const keys = ALL_DAYS.map(i => keyOf(addDays(start, i)));
  let hit = 0, all = 0;
  const rows = (kind, list) => list.map(it => {
    const cells = keys.map(k => {
      if (scheduled(it, k) && k <= t) { all++; if (isDone(kind, it, k)) hit++; }
      return `<td>${miniStamp(kind, it, k)}</td>`;
    }).join('');
    return `<tr><th scope="row"><button class="row-link" data-open="${kind}" data-id="${it.id}">
      <span aria-hidden="true">${kind === 'habit' ? esc(it.icon || '•') : '↻'}</span> ${esc(it.name)}</button></th>${cells}</tr>`;
  }).join('');
  const body = rows('habit', state.habits) + (state.routines.length
    ? `<tr class="t-sep"><th colspan="8">Rutiinit</th></tr>${rows('routine', state.routines)}` : '');

  const best = [...state.habits.map(h => ['habit', h]), ...state.routines.map(r => ['routine', r])]
    .map(([kind, it]) => ({ it, s: stats(kind, it).streak })).sort((a, b) => b.s - a.s)[0];

  $('#detail').innerHTML = `
    <div class="detail-head">${backBtn}
      <div><p class="d-kicker">Viikko ${isoWeek(d)}</p><h2>Viikkokatsaus</h2></div>
    </div>
    <p class="lede">${all ? `Tällä viikolla <strong>${hit}</strong> leimaa <strong>${all}</strong> mahdollisesta.` : 'Tälle viikolle ei ole vielä mitään merkittävää.'}
      ${best && best.s > 1 ? `Pisin käynnissä oleva putki: ${esc(best.it.name)}, ${best.s} päivää.` : ''}</p>
    <div class="table-wrap"><table class="week-table">
      <thead><tr><th></th>${keys.map((k, i) => `<th scope="col" class="${k === ui.date ? 'is-sel' : ''}">${DAYS[i]}<span>${fromKey(k).getDate()}</span></th>`).join('')}</tr></thead>
      <tbody>${body}</tbody>
    </table></div>
    <p class="legend"><span class="mini m-done"></span> tehty <span class="mini m-miss"></span> jäi väliin <span class="mini m-open"></span> tekemättä <span class="mini m-off"></span> ei aikataulussa</p>`;
}

function renderHabitDetail(h) {
  const k = ui.date, c = count(h, k), future = k > today();
  $('#detail').innerHTML = `
    <div class="detail-head">${backBtn}
      <span class="d-icon" aria-hidden="true">${esc(h.icon || '•')}</span>
      <div><p class="d-kicker">${daysText(h.days)}${h.target > 1 ? ` · ${h.target} kertaa päivässä` : ''}</p><h2>${esc(h.name)}</h2></div>
    </div>
    <div class="counter${c >= h.target ? ' is-done' : ''}">
      <p class="counter-label">${dateLabel(k)}</p>
      <div class="counter-row">
        <button class="round" data-dec="${h.id}" ${c <= 0 || future ? 'disabled' : ''} aria-label="Vähennä">−</button>
        <p class="counter-num"><span>${c}</span><small>/ ${h.target}</small></p>
        <button class="round" data-inc="${h.id}" ${c >= h.target || future ? 'disabled' : ''} aria-label="Lisää">+</button>
      </div>
    </div>
    ${statLine(stats('habit', h))}
    <h3 class="d-sub">20 viikkoa</h3>
    ${calendar('habit', h)}
    <div class="d-actions">
      <button class="btn" data-edit="habit" data-id="${h.id}">Muokkaa</button>
      <button class="btn btn-quiet" data-del="habit" data-id="${h.id}">Poista</button>
    </div>`;
}

function renderRoutineDetail(r) {
  const k = ui.date, d = stepsDone(r, k), done = isDone('routine', r, k), future = k > today();
  const n = r.steps.filter(s => d.includes(s.id)).length;
  $('#detail').innerHTML = `
    <div class="detail-head">${backBtn}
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

function render() {
  renderHeader(); renderHabits(); renderRoutines(); renderDetail();
  ui.stamped = null;
}

/* ---------- Lomakkeet ---------- */
const sheet = $('#sheet');

function dayChips(days) {
  return `<fieldset class="chips"><legend>Päivät</legend>
    ${DAYS.map((d, i) => `<label class="chip"><input type="checkbox" name="days" value="${i}" ${days.includes(i) ? 'checked' : ''}><span>${d}</span></label>`).join('')}
  </fieldset>`;
}

function openEditor(kind, id) {
  const item = id ? findItem(kind, id) : null;
  const isHabit = kind === 'habit';
  const v = item || (isHabit
    ? { name: '', icon: '', days: ALL_DAYS, target: 1 }
    : { name: '', part: 'aamu', days: ALL_DAYS, steps: [] });
  sheet.innerHTML = `<form class="sheet-body" id="editForm">
    <h2>${item ? 'Muokkaa' : 'Uusi'} ${isHabit ? 'tapa' : 'rutiini'}</h2>
    <div class="field-row">
      ${isHabit ? `<label class="field field-icon"><span>Kuvake</span><input name="icon" value="${esc(v.icon || '')}" maxlength="4" autocomplete="off" placeholder="🌱"></label>` : ''}
      <label class="field"><span>Nimi</span><input name="name" value="${esc(v.name)}" required maxlength="60" autocomplete="off"></label>
    </div>
    ${isHabit
      ? `<label class="field field-narrow"><span>Kertaa päivässä</span><input name="target" type="number" min="1" max="30" value="${v.target}" inputmode="numeric"></label>`
      : `<label class="field field-narrow"><span>Ajankohta</span><select name="part">
          ${Object.entries(PARTS).map(([key, label]) => `<option value="${key}" ${v.part === key ? 'selected' : ''}>${label}</option>`).join('')}
        </select></label>
        <label class="field"><span>Vaiheet, yksi per rivi</span><textarea name="steps" rows="6" required>${esc(v.steps.map(s => s.text).join('\n'))}</textarea></label>`}
    ${dayChips(v.days)}
    <p class="form-error" id="formError" role="alert"></p>
    <div class="sheet-actions">
      <button type="button" class="btn btn-quiet" data-close>Peruuta</button>
      <button type="submit" class="btn btn-ink">Tallenna</button>
    </div>
  </form>`;
  $('#editForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const days = f.getAll('days').map(Number).sort();
    const name = String(f.get('name')).trim();
    if (!name) return;
    if (!days.length) { $('#formError').textContent = 'Valitse vähintään yksi päivä.'; return; }
    if (isHabit) {
      const data = { name, icon: String(f.get('icon')).trim(), days, target: Math.max(1, Math.min(30, Number(f.get('target')) || 1)) };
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
      const data = { name, part: String(f.get('part')), days, steps };
      if (item) Object.assign(item, data);
      else { const r = { id: uid(), created: today(), ...data }; state.routines.push(r); ui.view = { kind, id: r.id }; }
    }
    save(); sheet.close(); render();
  });
  sheet.showModal();
  if (!item) setTimeout(() => sheet.querySelector('input[name="name"]').focus(), 50);
}

function openSettings() {
  sheet.innerHTML = `<div class="sheet-body">
    <h2>Asetukset</h2>
    <p class="note">Tiedot tallentuvat vain tälle laitteelle. Ota varmuuskopio ennen kuin tyhjennät Safarin tiedot.</p>
    <div class="settings-list">
      <button class="btn" data-export>Vie tiedot tiedostoon</button>
      <label class="btn file-btn">Tuo tiedot tiedostosta<input type="file" accept="application/json,.json" id="importFile"></label>
      <button class="btn btn-quiet" data-reset>Aloita alusta</button>
    </div>
    <p class="note">Koko näytön sovellukseksi: Safari → Jaa → Lisää Koti-valikkoon.</p>
    <div class="sheet-actions"><button type="button" class="btn btn-ink" data-close>Valmis</button></div>
  </div>`;
  $('#importFile').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.habits) || !Array.isArray(data.routines)) throw new Error();
      if (!confirm('Korvataanko nykyiset tiedot tuoduilla?')) return;
      state = { habits: data.habits, routines: data.routines, log: data.log || {} };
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
document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-close]');
  if (!b) return;
  const ds = b.dataset;
  const k = ui.date;

  if ('stamp' in ds) {
    const h = findItem('habit', ds.stamp);
    const c = count(h, k);
    if (c >= h.target) setCount(h, k, h.target === 1 ? 0 : c);
    else { setCount(h, k, c + 1); if (c + 1 >= h.target) ui.stamped = h.id; }
    if (h.target > 1 && c >= h.target) { ui.view = { kind: 'habit', id: h.id }; ui.open = true; }
    render();
  } else if ('inc' in ds || 'dec' in ds) {
    const h = findItem('habit', ds.inc || ds.dec);
    const c = count(h, k), n = c + ('inc' in ds ? 1 : -1);
    setCount(h, k, n);
    if (n >= h.target && c < h.target) ui.stamped = h.id;
    render();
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

document.documentElement.classList.toggle('reduce-motion', reduceMotion());
render();
requestAnimationFrame(() => document.body.classList.add('ready'));
setTimeout(() => document.body.classList.add('settled'), 1200);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
