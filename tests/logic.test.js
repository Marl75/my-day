// Run: node tests/logic.test.js
const a = require('assert'), L = require('../logic.js');

const D1 = '2026-12-15', D2 = '2026-12-16';

// Calendar day of the device.
a.equal(L.today(new Date(2026, 11, 5, 23, 59)), '2026-12-05');

// Default categories.
let s = L.emptyState();
a.deepEqual(s.cats.map(c => c.name), ['Boulot', 'Maison', 'Admin', 'Perso']);

// Adding tasks: title is required, category must exist.
const t1 = L.addTask(s, { title: '  Répondre à Julie ', cat: 'c1' }, D1);
a.equal(t1.title, 'Répondre à Julie'); a.equal(t1.planned, null);
a.equal(L.addTask(s, { title: '   ', cat: 'c1' }, D1), null);
a.equal(L.addTask(s, { title: 'X', cat: 'nope' }, D1), null);
const t2 = L.addTask(s, { title: 'Dentiste', cat: 'c4', planToday: true }, D1);
a.equal(t2.planned, D1);

// Planning from the list.
a(L.togglePlanned(s, t1.id, D1)); a.equal(t1.planned, D1);
a.deepEqual(L.progress(s, D1), { done: 0, total: 2 });

// Ticking off; a done task leaves the list but stays in the day.
a(L.toggleDone(s, t1.id, D1));
a.deepEqual(L.progress(s, D1), { done: 1, total: 2 });
a.equal(L.openTasks(s).length, 1);
a(!L.togglePlanned(s, t1.id, D1), 'a done task cannot be unplanned');
L.toggleDone(s, t1.id, D1); a.equal(t1.done, null); L.toggleDone(s, t1.id, D1);

// Grouping by category, in category order, without empty ones.
const groups = L.byCategory(s, L.dayTasks(s, D1));
a.deepEqual(groups.map(g => g.cat.name), ['Boulot', 'Perso']);

// Next day: unfinished planned tasks go back to the list, done ones stay in their day.
a(L.rollOver(s, D2));
a.equal(t2.planned, null); a.equal(t1.planned, D1);
a.deepEqual(L.progress(s, D2), { done: 0, total: 0 });
a(!L.rollOver(s, D2));

// Editing and removing.
a(L.editTask(s, t2.id, { title: 'RDV dentiste', cat: 'c3' })); a.equal(t2.cat, 'c3');
a(!L.editTask(s, t2.id, { title: '', cat: 'c3' }));
a(L.removeTask(s, t2.id)); a(!L.removeTask(s, t2.id));

// Categories: no duplicates, colours cycle.
const c5 = L.addCategory(s, 'Sport'); a.equal(c5.name, 'Sport');
a.equal(L.addCategory(s, ' sport '), c5);
a.equal(L.addCategory(s, '  '), null);

// Cleaning an imported backup: keeps only valid fields and tasks.
const dirty = { cats: [{ id: 'c1', name: 'Boulot', color: 'red' }, { id: 'c1', name: 'Dup' }], tasks: [
  { id: 'a', title: 'Ok', cat: 'c1', planned: D1, done: 'hier', extra: '<script>' },
  { id: 'b', title: 'Bad cat', cat: 'zz' },
  { id: 'a', title: 'Dup id', cat: 'c1' },
  { title: 'No id', cat: 'c1' }
] };
const c = L.clean(dirty);
a.equal(c.cats.length, 1); a.equal(c.cats[0].color, L.COLORS[0]);
a.deepEqual(c.tasks, [{ id: 'a', title: 'Ok', cat: 'c1', created: null, planned: D1, done: null }]);
a.equal(L.clean(null), null); a.equal(L.clean({ cats: [], tasks: [] }), null);
a.deepEqual(L.clean(JSON.parse(JSON.stringify(s))), s, 'a saved state survives cleaning unchanged');

// Demo data is valid and has a day in progress.
const demo = L.demoState(D1);
a.deepEqual(L.clean(JSON.parse(JSON.stringify(demo))), demo);
a.deepEqual(L.progress(demo, D1), { done: 1, total: 3 });

console.log('OK logic');
