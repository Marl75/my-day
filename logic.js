// Pure logic of Ma journée: no DOM, no storage. Tested by tests/logic.test.js.
const Logic = (() => {
  const COLORS = ['#3B6FE0', '#E8833A', '#1A9AA8', '#D6457A', '#7A5AC8', '#8C6D1F', '#2F8F4E', '#C0392B'];
  const DEFAULT_CATS = ['Boulot', 'Maison', 'Admin', 'Perso'];
  const DAY = /^\d{4}-\d\d-\d\d$/;
  const MAX_TITLE = 200, MAX_TASKS = 2000, MAX_CATS = 30;

  const pad = n => String(n).padStart(2, '0');
  // The device's own calendar day, as YYYY-MM-DD.
  const today = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function emptyState() {
    return { v: 1, cats: DEFAULT_CATS.map((name, i) => ({ id: 'c' + (i + 1), name, color: COLORS[i] })), tasks: [] };
  }

  function addCategory(state, name) {
    const clean = String(name || '').trim().slice(0, 40);
    if (!clean) return null;
    const same = state.cats.find(c => c.name.toLowerCase() === clean.toLowerCase());
    if (same) return same;
    const cat = { id: 'c' + newId(), name: clean, color: COLORS[state.cats.length % COLORS.length] };
    state.cats.push(cat);
    return cat;
  }

  function addTask(state, { title, cat, planToday }, day) {
    const clean = String(title || '').trim().slice(0, MAX_TITLE);
    if (!clean || !state.cats.some(c => c.id === cat)) return null;
    const task = { id: newId(), title: clean, cat, created: day, planned: planToday ? day : null, done: null };
    state.tasks.push(task);
    return task;
  }

  const find = (state, id) => state.tasks.find(t => t.id === id);

  function editTask(state, id, { title, cat }) {
    const t = find(state, id), clean = String(title || '').trim().slice(0, MAX_TITLE);
    if (!t || !clean || !state.cats.some(c => c.id === cat)) return false;
    t.title = clean; t.cat = cat;
    return true;
  }

  function removeTask(state, id) {
    const before = state.tasks.length;
    state.tasks = state.tasks.filter(t => t.id !== id);
    return state.tasks.length < before;
  }

  // Plan or unplan a task for today (from Ma liste).
  function togglePlanned(state, id, day) {
    const t = find(state, id);
    if (!t || t.done) return false;
    t.planned = t.planned === day ? null : day;
    return true;
  }

  // Tick or untick a task of the day (from Aujourd'hui).
  function toggleDone(state, id, day) {
    const t = find(state, id);
    if (!t) return false;
    t.done = t.done ? null : day;
    if (t.done) t.planned = day;
    return true;
  }

  // A new day: tasks planned on an earlier day and not done go back to the list.
  function rollOver(state, day) {
    let changed = false;
    for (const t of state.tasks) if (t.planned && t.planned < day && !t.done) { t.planned = null; changed = true; }
    return changed;
  }

  // Tasks still to do, for Ma liste.
  const openTasks = state => state.tasks.filter(t => !t.done);
  // Tasks of the day (done or not), for Aujourd'hui.
  const dayTasks = (state, day) => state.tasks.filter(t => t.planned === day);

  function progress(state, day) {
    const list = dayTasks(state, day);
    return { done: list.filter(t => t.done).length, total: list.length };
  }

  // Groups tasks by category, in the categories' order, skipping empty ones.
  function byCategory(state, tasks) {
    return state.cats
      .map(cat => ({ cat, tasks: tasks.filter(t => t.cat === cat.id) }))
      .filter(g => g.tasks.length);
  }

  // Keeps only the expected fields, also for an imported backup. Returns null if unusable.
  function clean(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cats) || !Array.isArray(raw.tasks)) return null;
    const str = (s, max) => typeof s === 'string' && s.trim() ? s.trim().slice(0, max) : null;
    const day = s => typeof s === 'string' && DAY.test(s) ? s : null;
    const cats = [];
    for (const c of raw.cats.slice(0, MAX_CATS)) {
      const id = str(c && c.id, 40), name = str(c && c.name, 40);
      if (!id || !name || cats.some(x => x.id === id)) continue;
      const color = typeof c.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(c.color) ? c.color : COLORS[cats.length % COLORS.length];
      cats.push({ id, name, color });
    }
    if (!cats.length) return null;
    const tasks = [];
    for (const t of raw.tasks.slice(0, MAX_TASKS)) {
      const id = str(t && t.id, 40), title = str(t && t.title, MAX_TITLE);
      if (!id || !title || !cats.some(c => c.id === t.cat) || tasks.some(x => x.id === id)) continue;
      tasks.push({ id, title, cat: t.cat, created: day(t.created), planned: day(t.planned), done: day(t.done) });
    }
    return { v: 1, cats, tasks };
  }

  // Sample data for demo mode (?demo).
  function demoState(day) {
    const s = emptyState();
    const add = (title, cat, planned, done) => s.tasks.push({ id: newId(), title, cat, created: day, planned: planned ? day : null, done: done ? day : null });
    add('Répondre au mail de Julie', 'c1', true);
    add('Préparer la présentation', 'c1');
    add('Mettre à jour le tableau de suivi', 'c1');
    add('Arroser les plantes', 'c2', true, true);
    add('Réparer la lampe du salon', 'c2');
    add('Déclarer les impôts', 'c3');
    add('Renouveler le passeport', 'c3');
    add('Prendre RDV chez le dentiste', 'c4', true);
    return s;
  }

  return { COLORS, today, emptyState, addCategory, addTask, editTask, removeTask, togglePlanned, toggleDone, rollOver, openTasks, dayTasks, progress, byCategory, clean, demoState };
})();
if (typeof module !== 'undefined') module.exports = Logic;
