// Pure logic of Ma journée: no DOM, no storage. Tested by tests/logic.test.js.
const Logic = (() => {
  const COLORS = ['#3B6FE0', '#E8833A', '#1A9AA8', '#D6457A', '#7A5AC8', '#8C6D1F', '#2F8F4E', '#C0392B'];
  const DEFAULT_CATS = ['Boulot', 'Maison', 'Admin', 'Perso'];
  const DAY = /^\d{4}-\d\d-\d\d$/;
  const MAX_TITLE = 200, MAX_TASKS = 2000, MAX_CATS = 30;

  const pad = n => String(n).padStart(2, '0');
  // The device's own calendar day, as YYYY-MM-DD.
  const today = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  // Adds n days to a YYYY-MM-DD day (local calendar, so DST-safe).
  function addDays(day, n) {
    const [y, m, d] = day.split('-').map(Number);
    return today(new Date(y, m - 1, d + n));
  }
  // Today and the following days: the days that can be planned.
  const nextDays = (day, n = 7) => Array.from({ length: n }, (_, i) => addDays(day, i));
  // A plannable day: null (not planned) or today or later.
  const okDay = (planned, day) => planned == null || (DAY.test(planned) && planned >= day);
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

  // planned: the day to do it (today or later), or null to keep it in the list.
  function addTask(state, { title, cat, planned = null }, day) {
    const clean = String(title || '').trim().slice(0, MAX_TITLE);
    if (!clean || !state.cats.some(c => c.id === cat) || !okDay(planned, day)) return null;
    const task = { id: newId(), title: clean, cat, created: day, planned, done: null };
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

  // Plan an open task for a given day (today or later), or unplan it with null.
  function setPlanned(state, id, planned, day) {
    const t = find(state, id);
    if (!t || t.done || !okDay(planned, day)) return false;
    t.planned = planned;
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
  // Tasks planned for later days keep their day.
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
    const add = (title, cat, inDays, done) => s.tasks.push({ id: newId(), title, cat, created: day, planned: inDays == null ? null : addDays(day, inDays), done: done ? day : null });
    add('Répondre au mail de Julie', 'c1', 0);
    add('Préparer la présentation', 'c1', 1);
    add('Mettre à jour le tableau de suivi', 'c1');
    add('Arroser les plantes', 'c2', 0, true);
    add('Réparer la lampe du salon', 'c2');
    add('Déclarer les impôts', 'c3');
    add('Renouveler le passeport', 'c3', 3);
    add('Prendre RDV chez le dentiste', 'c4', 0);
    return s;
  }

  return { COLORS, today, addDays, nextDays, emptyState, addCategory, addTask, editTask, removeTask, setPlanned, toggleDone, rollOver, openTasks, dayTasks, progress, byCategory, clean, demoState };
})();
if (typeof module !== 'undefined') module.exports = Logic;
