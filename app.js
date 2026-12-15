// Ma journée — user interface. Pure rules live in logic.js.
const L = Logic, $ = id => document.getElementById(id);
const KEY = 'my-day-v1';
const DEMO = new URLSearchParams(location.search).has('demo');
const RING = 2 * Math.PI * 84; // circumference of the progress ring

const ICONS = {
  today: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  add: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7'
};

const S = { tab: 'today', day: L.today(), data: null, pop: null };

// ---------- Storage ----------
function load() {
  if (DEMO) return L.demoState(S.day);
  try {
    const saved = L.clean(JSON.parse(localStorage.getItem(KEY)));
    if (saved) return saved;
  } catch {}
  return L.emptyState();
}
function save() {
  if (DEMO) return;
  try { localStorage.setItem(KEY, JSON.stringify(S.data)); }
  catch { toast("Impossible d'enregistrer sur cet appareil."); }
}
function change(fn) { fn(); save(); render(); }

// ---------- Small DOM helpers (no innerHTML: user text is always inserted as text) ----------
function h(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'color') n.style.setProperty('--c', v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat().filter(x => x != null && x !== false));
  return n;
}
function svg(path) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', path); s.append(p);
  return s;
}
const dot = color => h('span', { class: 'dot', color });
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

function longDate(day) {
  const [y, m, d] = day.split('-').map(Number);
  const s = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(y, m - 1, d));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function toast(text, action) {
  const t = $('toast');
  t.replaceChildren(text, action ? h('button', { class: 'link', onclick: () => { t.hidden = true; action.run(); } }, action.label) : '');
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), action ? 5000 : 2800);
}

// A round toggle: "plan for today" in Ma liste, "done" in Aujourd'hui.
function tick(pressed, label, onToggle, id) {
  const b = h('button', { class: 'tick' + (S.pop === id ? ' pop' : ''), 'aria-pressed': String(pressed), 'aria-label': label, onclick: () => { S.pop = pressed ? null : id; onToggle(); } },
    h('span', {}, svg(ICONS.check)));
  return b;
}

// ---------- Screens ----------
function ring(done, total) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 200 200'); s.setAttribute('aria-hidden', 'true');
  for (const cls of ['track', 'value']) {
    const c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', 100); c.setAttribute('cy', 100); c.setAttribute('r', 84); c.setAttribute('class', cls);
    if (cls === 'value') c.setAttribute('stroke-dasharray', `${(done / total) * RING} ${RING}`);
    s.append(c);
  }
  const allDone = done === total;
  return h('div', { class: 'ring' + (allDone ? ' full' : ''), role: 'img', 'aria-label': `${done} tâche${done > 1 ? 's' : ''} faite${done > 1 ? 's' : ''} sur ${total}` },
    s, h('div', { class: 'label' }, h('strong', {}, `${done}/${total}`), h('span', {}, allDone ? 'journée bouclée' : "aujourd'hui")));
}

function todayView() {
  const { done, total } = L.progress(S.data, S.day);
  const head = [h('p', { class: 'date center' }, longDate(S.day)), h('h1', { class: 'sr-only' }, "Aujourd'hui")];
  if (!total) {
    return h('div', { class: 'today' }, head,
      h('div', { class: 'empty' },
        h('p', {}, h('strong', {}, "Rien de prévu pour l'instant"), 'Choisis quelques tâches dans ta liste pour ta journée.'),
        h('button', { class: 'primary', onclick: () => go('list') }, 'Ouvrir ma liste')));
  }
  const groups = L.byCategory(S.data, L.dayTasks(S.data, S.day)).map(({ cat, tasks }) =>
    h('section', { class: 'group' },
      h('h2', {}, dot(cat.color), cat.name),
      h('div', { class: 'card' }, tasks.map(t =>
        h('div', { class: 'row' + (t.done ? ' done' : '') },
          tick(!!t.done, (t.done ? 'Remettre à faire : ' : 'Marquer comme fait : ') + t.title, () => change(() => L.toggleDone(S.data, t.id, S.day)), t.id),
          h('span', { class: 'title' }, t.title))))));
  return h('div', { class: 'today' }, head, ring(done, total),
    h('div', { class: 'groups' }, groups),
    h('button', { class: 'link', onclick: () => go('list') }, '+ Prévoir une tâche de plus'));
}

function listView() {
  const open = L.openTasks(S.data);
  const head = [h('h1', {}, 'Ma liste')];
  if (!open.length) {
    return h('div', { class: 'list' }, head,
      h('div', { class: 'empty' },
        h('p', {}, h('strong', {}, 'Ta liste est vide'), 'Note tout ce que tu as à faire, rangé par catégorie. Chaque matin, tu en choisis quelques-unes.'),
        h('button', { class: 'primary', onclick: () => openSheet() }, 'Ajouter une tâche')),
      backup());
  }
  const planned = open.filter(t => t.planned === S.day).length;
  const groups = L.byCategory(S.data, open).map(({ cat, tasks }) =>
    h('section', { class: 'group' },
      h('h2', {}, dot(cat.color), cat.name),
      h('div', { class: 'card' }, tasks.map(t =>
        h('div', { class: 'row' },
          h('button', { class: 'edit', 'aria-label': 'Modifier : ' + t.title, onclick: () => openSheet(t) }, t.title),
          tick(t.planned === S.day, (t.planned === S.day ? "Retirer d'aujourd'hui : " : "Prévoir aujourd'hui : ") + t.title, () => change(() => L.togglePlanned(S.data, t.id, S.day)), t.id))))));
  return h('div', { class: 'list' }, head,
    h('p', { class: 'hint' }, "Touche le rond pour prévoir une tâche aujourd'hui."),
    h('div', { class: 'groups' }, groups),
    backup(),
    planned ? h('div', { class: 'bar' }, h('span', {}, `${plural(planned, 'tâche')} prévue${planned > 1 ? 's' : ''} aujourd'hui`), h('button', { onclick: () => go('today') }, 'Voir')) : null);
}

// ---------- Backup (data lives only on this device) ----------
function backup() {
  return h('div', { class: 'backup' },
    h('button', { onclick: exportData }, 'Sauvegarder ma liste'),
    h('button', { onclick: () => $('import').click() }, 'Restaurer'),
    h('a', { href: 'privacy-policy.html' }, 'Confidentialité'),
    h('input', { id: 'import', type: 'file', accept: 'application/json,.json', hidden: true, onchange: importData }));
}
function exportData() {
  const blob = new Blob([JSON.stringify(S.data, null, 1)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `ma-journee-${S.day}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function importData(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  let data = null;
  try { data = L.clean(JSON.parse(await file.text())); } catch {}
  if (!data) return toast("Ce fichier n'est pas une sauvegarde de Ma journée.");
  if (!confirm(`Remplacer ta liste actuelle par cette sauvegarde (${plural(data.tasks.length, 'tâche')}) ?`)) return;
  change(() => { S.data = data; L.rollOver(S.data, S.day); });
  toast('Sauvegarde restaurée.');
}

// ---------- Add / edit sheet ----------
function openSheet(task) {
  const sheet = $('sheet'), editing = !!task;
  let cat = task ? task.cat : (S.lastCat && S.data.cats.some(c => c.id === S.lastCat) ? S.lastCat : S.data.cats[0].id);
  const title = h('input', { id: 'task-title', type: 'text', required: true, maxlength: 200, autocomplete: 'off', enterkeyhint: 'done', value: task ? task.title : '' });
  const newCat = h('input', { id: 'new-cat', type: 'text', maxlength: 40, autocomplete: 'off', placeholder: 'Nom de la catégorie', hidden: true });
  const chips = h('div', { class: 'chips', role: 'group', 'aria-labelledby': 'cat-label' });
  const drawChips = () => chips.replaceChildren(
    ...S.data.cats.map(c => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(c.id === cat && newCat.hidden), onclick: () => { cat = c.id; newCat.hidden = true; drawChips(); } }, dot(c.color), c.name)),
    h('button', { type: 'button', class: 'chip new', 'aria-pressed': String(!newCat.hidden), onclick: () => { newCat.hidden = false; drawChips(); newCat.focus(); } }, '+ Nouvelle'));
  drawChips();
  const today = h('input', { type: 'checkbox', id: 'plan-today' });

  function submit(e) {
    e.preventDefault();
    if (!title.value.trim()) return title.focus();
    change(() => {
      if (!newCat.hidden && newCat.value.trim()) cat = L.addCategory(S.data, newCat.value).id;
      S.lastCat = cat;
      if (editing) L.editTask(S.data, task.id, { title: title.value, cat });
      else L.addTask(S.data, { title: title.value, cat, planToday: today.checked }, S.day);
    });
    sheet.close();
    if (!editing) toast(today.checked ? 'Ajoutée à ta journée.' : 'Ajoutée à ta liste.');
  }
  function remove() {
    const snapshot = JSON.stringify(S.data);
    change(() => L.removeTask(S.data, task.id));
    sheet.close();
    toast('Tâche supprimée.', { label: 'Annuler', run: () => change(() => { S.data = JSON.parse(snapshot); }) });
  }

  sheet.replaceChildren(h('form', { onsubmit: submit },
    h('span', { class: 'grip', 'aria-hidden': 'true' }),
    h('h2', { id: 'sheet-title' }, editing ? 'Modifier la tâche' : 'Nouvelle tâche'),
    h('label', { for: 'task-title' }, 'Quoi ?'), title,
    h('p', { class: 'field-label', id: 'cat-label' }, 'Catégorie'), chips, newCat,
    editing ? null : h('label', { class: 'switch', for: 'plan-today' }, "La faire aujourd'hui", today),
    h('div', { class: 'actions' },
      editing ? h('button', { type: 'button', class: 'danger', onclick: remove }, 'Supprimer') : null,
      h('button', { type: 'submit', class: 'primary' }, editing ? 'Enregistrer' : 'Ajouter à ma liste'))));
  sheet.showModal();
  if (!editing) title.focus();
}
// Tap outside the sheet closes it.
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); });

// ---------- Navigation and render ----------
function go(tab) { S.tab = tab; S.pop = null; render(); scrollTo(0, 0); }

function render() {
  $('view').replaceChildren(S.tab === 'today' ? todayView() : listView());
  S.pop = null;
  const tab = (id, label, icon, onclick) => h('button', { 'aria-current': S.tab === id ? 'page' : null, onclick }, svg(icon), label);
  $('nav').replaceChildren(
    tab('today', "Aujourd'hui", ICONS.today, () => go('today')),
    tab('list', 'Ma liste', ICONS.list, () => go('list')),
    tab('add', 'Ajouter', ICONS.add, () => openSheet()));
}

// A new day while the app stays open: unfinished tasks go back to the list.
function checkDay() {
  const day = L.today();
  if (day === S.day) return;
  S.day = day;
  if (L.rollOver(S.data, day)) save();
  render();
}

S.data = load();
if (L.rollOver(S.data, S.day)) save();
$('demo').hidden = !DEMO;
render();
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
