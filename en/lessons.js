/* CappyPasta - Unreal Engine: lekcje, sceny, grafy startowe i rozwiązania, testy zachowania */
(function (root) {
'use strict';
const BP = root.BP || (typeof require !== 'undefined' ? require('./bp.js') : null);

/* ---------- DSL grafów ---------- */
function g(vars, nodes, links) {
  return {
    vars: (vars || []).map(([name, type, def, o]) => Object.assign({ name, type, def }, o || {})),
    nodes: (nodes || []).map(([id, t, x, y, e]) => Object.assign({ id, t, x, y }, e || {})),
    links: (links || []).map(L),
  };
}
function L(s) { const [A, B] = s.split('>'); const [a, ap] = A.split('.'); const [b, bp] = B.split('.'); return { a, ap, b, bp }; }
function add(base, more, drop) {
  const r = JSON.parse(JSON.stringify(base)), m = g(more[0], more[1], more[2]);
  if (drop) drop.forEach(s => { const q = L(s); r.links = r.links.filter(x => !(x.a === q.a && x.ap === q.ap && x.b === q.b && x.bp === q.bp)); });
  r.vars = r.vars.concat(m.vars.filter(v => !r.vars.some(w => w.name === v.name)));
  m.nodes.forEach(n => { if (r.nodes.some(x => x.id === n.id)) throw new Error('Duplicate node id: ' + n.id); r.nodes.push(n); });
  r.links = r.links.concat(m.links); return r;
}
const MOVE = () => g([], [
  ['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }],
  ['ay', 'Axis', 0, 200, { axis: 'MoveForward' }], ['my', 'MoveInput', 300, 200, { p: { dir: [0, -1, 0] } }],
], ['ax.then>mx.in', 'ax.val>mx.sc', 'ay.then>my.in', 'ay.val>my.sc']);
const MOVE_SIDE = () => g([], [
  ['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }],
  ['kj', 'Key', 0, 200, { key: 'SpaceBar' }], ['jp', 'Jump', 300, 200],
], ['ax.then>mx.in', 'ax.val>mx.sc', 'kj.pr>jp.in']);

/* ---------- klasy aktorów ---------- */
const LOOK = { capy: [110, 75], knight: [120, 85], leaf: [65, 55], rock: [100, 85], pond: [320, 220], caiman: [165, 60], melon: [70, 60], flag: [50, 95], bush: [110, 80],
  ground: [400, 60], spikes: [120, 40], coin: [40, 40], bullet: [30, 30], gem: [40, 40], wall: [100, 100], door: [100, 100], key: [60, 30], fire: [90, 90], bat: [75, 50], orb: [35, 35], chest: [90, 70], block: [100, 100], boss: [150, 110] };
function C(look, o) { return Object.assign({ look, w: LOOK[look][0], h: LOOK[look][1], coll: 'overlap' }, o || {}); }
const KAPI = (o) => C('capy', Object.assign({ coll: 'pawn', player: true }, o || {}));
const KAPI_MOVE = (o) => KAPI(Object.assign({ move: 'top', speed: 500 }, o || {}));
const WALL = () => C('wall', { coll: 'block' });
const BLOCK = () => C('block', { coll: 'block' });

const CATS = [
  ['start', 'First steps'], ['zmienne', 'Variables and types'], ['ruch', 'Input and movement'], ['kolizje', 'Collisions and communication'],
  ['czas', 'Spawning, loops and time'], ['ui', 'HUD, levels and saving'], ['mech', 'Game mechanics'], ['plat', 'Prototype: platformer'],
  ['bh', 'Prototype: bullet hell'], ['bv', 'Prototype: bullet heaven'], ['dc', 'Prototype: dungeon crawler'], ['sl', 'Prototype: 3D soulslike'],
];

/* ---------- pomocniki testów ---------- */
function project(L0, graphs) {
  const sc = L0.scene, P = { view: sc.view, classes: {}, graphs: {}, level: sc.level, hud: sc.hud || [], gi: sc.gi || [], saveCls: sc.saveCls || null };
  Object.entries(sc.classes).forEach(([k, c]) => { P.classes[k] = c; if (c.graph) P.graphs[k] = c.graph; });
  Object.entries(graphs || {}).forEach(([k, gr]) => { P.graphs[k] = gr; });
  return P;
}
const run = (P, o) => BP.run(P, Object.assign({ seed: 7 }, o || {}));
const bad = (W) => W.err ? { ok: false, msg: (W.err.compile ? 'The Blueprint does not compile: ' : 'Error during the game: ') + W.err.msg, node: W.err.node, cls: W.err.cls } : null;
const ok = (msg) => ({ ok: true, msg });
const no = (msg) => ({ ok: false, msg });
const one = (W, cls) => W.actors.find(a => a.cls === cls && !a.dead);
const all = (W, cls) => W.actors.filter(a => a.cls === cls && !a.dead);
const hold = (map) => (t) => { const k = {}; map.forEach(([a, b, key]) => { if (t >= a && t < b) k[key] = true; }); return k; };
const taps = (list) => (t) => { const k = {}; list.forEach(([at, key]) => { if (t >= at && t < at + 0.08) k[key] = true; }); return k; };
const near = (a, b, e) => Math.abs(a - b) <= e;
const r0 = (n) => Math.round(n);

/* ---------- lekcje ---------- */
const lessons = [];
function lesson(o) { lessons.push(o); }

/* ===== 1. Pierwsze kroki ===== */
lesson({
  id: 'witaj', cat: 'start', title: 'Your first Blueprint',
  goal: 'Connect <b>Event BeginPlay</b> to the <b>Print String</b> node with a white wire and type “Hi, capybara here!” in it. Then click Play.',
  concepts: [['Blueprint', 'a visual script of an actor: instead of writing code, you connect nodes with wires.'], ['Event BeginPlay', 'a red event node: it runs once when the game starts.'], ['White wire (exec)', 'says in what order the nodes run. Without it a node never starts.']],
  examples: [
    { cap: 'The simplest Blueprint: game start → text.', g: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 260, 0, { p: { s: 'Hello' } }]], ['b.then>p.in']) },
    { cap: 'Two texts one after another — the wire continues from the “then” output.', g: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 240, 0, { p: { s: 'One' } }], ['q', 'Print', 500, 0, { p: { s: 'Two' } }]], ['b.then>p.in', 'p.then>q.in']) },
  ],
  tasks: ['Add a second Print String with different text and connect it after the first one.', 'Disconnect the wire (Alt + click on a pin) and see what the compiler shows.', 'Find Print String in the action menu by typing “print” in the search box.'],
  hints: ['Drag from the white triangle on the right of BeginPlay to the triangle on the left of Print String.', 'Type the text in the “In String” field right on the node.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 320, 80, { p: { s: 'Hello' } }]], []) },
  solution: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['p', 'Print', 320, 80, { p: { s: 'Hi, capybara here!' } }]], ['b.then>p.in']) },
  check(P) {
    const W = run(P, { maxT: 0.5 }); const e = bad(W); if (e) return e;
    if (!W.prints.length) return no('Nothing was printed. Is BeginPlay connected to Print String with a white wire?');
    if (W.prints.every(p => p.s.trim() === 'Hello' || !p.s.trim())) return no('It works! Now change the text “Hello” to “Hi, capybara here!”.');
    return ok('The capybara said hello: “' + W.prints[0].s + '”.');
  },
});
lesson({
  id: 'tick', cat: 'start', title: 'Event Tick and Delta Seconds',
  goal: 'The capybara should walk right at <b>150 cm per second</b> — the same at 30 and at 144 frames per second. Multiply the vector (150, 0, 0) by <b>Delta Seconds</b>.',
  concepts: [['Event Tick', 'runs every frame, for example 60 times per second.'], ['Delta Seconds', 'the duration of one frame. At 60 FPS it is about 0.0167 s.'], ['Why multiply?', 'speed × time = distance. Without multiplying, a faster computer = a faster capybara.']],
  input: '',
  examples: [
    { cap: 'Movement that depends on FPS — wrong: 5 cm every frame.', g: g([], [['t', 'Tick', 0, 0], ['o', 'AddOffset', 300, 0, { p: { d: [5, 0, 0] } }]], ['t.then>o.in']) },
    { cap: 'Movement that does not depend on FPS — right: 150 cm/s × Delta Seconds.', g: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 260, 130, { p: { a: [150, 0, 0] } }], ['o', 'AddOffset', 480, 0]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d']) },
  ],
  tasks: ['Change the speed to 300 cm/s.', 'Make the capybara walk down the screen (Y axis).', 'Work out: how many centimetres will it walk in 4 seconds at 150 cm/s?'],
  hints: ['Search for the “Multiply (vector * float)” node — its symbol is ×. The top input is the vector (150, 0, 0), the bottom one is Delta Seconds from Event Tick.', 'Connect the result of the multiplication (yellow pin) to “Delta Location” in Add Actor World Offset.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 200, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['t', 'Tick', 0, 0], ['o', 'AddOffset', 420, 0, { p: { d: [5, 0, 0] } }]], ['t.then>o.in']) },
  solution: { BP_Capybara: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 220, 140, { p: { a: [150, 0, 0] } }], ['o', 'AddOffset', 420, 0]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d']) },
  check(P) {
    const res = [30, 144].map(fps => { const W = run(P, { maxT: 2, fps }); return W; });
    for (const W of res) { const e = bad(W); if (e) return e; }
    const d = res.map(W => one(W, 'BP_Capybara').x - 200);
    if (Math.abs(d[0] - d[1]) > 15) return no('At 30 FPS the capybara walked ' + r0(d[0]) + ' cm, and at 144 FPS ' + r0(d[1]) + ' cm. The movement depends on the frame rate — multiply by Delta Seconds.');
    if (!near(d[1], 300, 15)) return no('After 2 seconds the capybara walked ' + r0(d[1]) + ' cm, but it should be about 300 cm (150 cm/s).');
    return ok('At 30 and 144 FPS the capybara walked the same distance: ' + r0(d[1]) + ' cm in 2 s.');
  },
});
lesson({
  id: 'lokacja', cat: 'start', title: 'Vectors and Set Actor Location',
  goal: 'At the start, move the capybara to the middle of the pond: <b>X = 1250, Y = 500</b>. This is a top view: X grows to the right, Y grows downwards.',
  concepts: [['Vector', 'three numbers X, Y, Z — a position or a direction. Yellow pin.'], ['Units', 'in Unreal Engine 1 unit = 1 cm. The map is 1600 × 1000 cm.'], ['Set Actor Location', 'teleports the actor to a given place.']],
  examples: [
    { cap: 'Teleport at the start of the game.', g: g([], [['b', 'BeginPlay', 0, 0], ['s', 'SetLoc', 260, 0, { p: { loc: [400, 300, 0] } }]], ['b.then>s.in']) },
    { cap: 'Printing the position of the actor.', g: g([], [['b', 'BeginPlay', 0, 0], ['l', 'GetLoc', 20, 130], ['p', 'Print', 300, 0]], ['b.then>p.in', 'l.rv>p.s']) },
  ],
  tasks: ['Move the capybara to the top left corner (X = 100, Y = 100).', 'Print the position of the capybara with Print String after the teleport.', 'What happens when you enter X = 3000? Check it.'],
  hints: ['In the Set Actor Location node click the X, Y, Z fields next to “New Location”.', 'The middle of the pond: X = 1250, Y = 500, Z = 0.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI(), BP_Pond: C('pond', { coll: 'none' }) }, level: [{ c: 'BP_Pond', x: 1250, y: 500 }, { c: 'BP_Capybara', x: 250, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'SetLoc', 300, 0, { p: { loc: [0, 0, 0] } }]], ['b.then>s.in']) },
  solution: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'SetLoc', 300, 0, { p: { loc: [1250, 500, 0] } }]], ['b.then>s.in']) },
  check(P) {
    const W = run(P, { maxT: 0.3 }); const e = bad(W); if (e) return e;
    const a = one(W, 'BP_Capybara'); if (!a) return no('The capybara is not in the world.');
    if (Math.hypot(a.x - 1250, a.y - 500) > 40) return no('The capybara is at X = ' + r0(a.x) + ', Y = ' + r0(a.y) + '. The middle of the pond is X = 1250, Y = 500.');
    return ok('The capybara is splashing in the middle of the pond.');
  },
});

/* ===== 2. Zmienne i typy ===== */
lesson({
  id: 'zmienne', cat: 'zmienne', title: 'Variables and Append',
  goal: 'Print <b>“Health: 3”</b>. Use the <b>Health</b> variable (Integer) and the <b>Append</b> node, which joins text.',
  concepts: [['Variable', 'a box for a value that belongs to the actor. The list is in the My Blueprint panel.'], ['Integer', 'a whole number — turquoise pin.'], ['Conversion', 'when you connect an Integer to a String pin, Unreal turns the number into text by itself.']],
  examples: [
    { cap: 'Reading a variable (Get node) connected to text.', g: g([['Score', 'int', 7]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 30, 130, { v: 'Score' }], ['p', 'Print', 280, 0]], ['b.then>p.in', 'v.rv>p.s']) },
    { cap: 'Append joins “Score: ” with a number.', g: g([['Score', 'int', 7]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 170, { v: 'Score' }], ['a', 'Append', 170, 110, { p: { a: 'Score: ' } }], ['p', 'Print', 420, 0]], ['b.then>p.in', 'v.rv>a.b', 'a.rv>p.s']) },
  ],
  tasks: ['Change the default value of Health to 5 in the Details panel.', 'Add a variable Name (String) and print “Hi, (name)!”.', 'Check what Print String prints when you connect a Float variable to it.'],
  hints: ['Connect the Health variable to pin B of the Append node, and the result of Append to In String.', 'Pin A in Append already has the text “Health: ” (with a space at the end).'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([['Health', 'int', 3]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 200, { v: 'Health' }], ['a', 'Append', 200, 120, { p: { a: 'Health: ' } }], ['p', 'Print', 470, 0, { p: { s: 'Health: ' } }]], ['b.then>p.in']) },
  solution: { BP_Capybara: g([['Health', 'int', 3]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 200, { v: 'Health' }], ['a', 'Append', 200, 120, { p: { a: 'Health: ' } }], ['p', 'Print', 470, 0]], ['b.then>p.in', 'v.rv>a.b', 'a.rv>p.s']) },
  check(P) {
    const W = run(P, { maxT: 0.3 }); const e = bad(W); if (e) return e;
    const k = W.actors.find(a => a.cls === 'BP_Capybara'), z = k ? k.vars.Health : 3;
    if (!W.prints.length) return no('Nothing was printed.');
    const want = 'Health: ' + z;
    if (!W.prints.some(p => p.s.trim() === want)) return no('It printed “' + W.prints[0].s + '”, but it should be “' + want + '”. Connect the variable to Append.');
    return ok('It printed “' + want + '” — the number turned into text by itself.');
  },
});
lesson({
  id: 'float', cat: 'zmienne', title: 'Float and the default value',
  goal: 'The movement of the capybara uses the <b>Speed</b> variable. Change its <b>default value</b> to <b>250</b> and connect the variable instead of the fixed number 100.',
  concepts: [['Float', 'a number with a decimal point — light green pin.'], ['Default value', 'the value a variable starts with. You set it in the Details panel after clicking the variable.'], ['Make Vector', 'builds a vector from three numbers X, Y, Z.']],
  examples: [
    { cap: 'Speed from a variable, direction to the right.', g: g([['Speed', 'float', 250]], [['v', 'VarGet', 0, 0, { v: 'Speed' }], ['m', 'MakeVec', 200, 0]], ['v.rv>m.x']) },
    { cap: 'Multiplying Float numbers.', g: g([['Speed', 'float', 250]], [['v', 'VarGet', 0, 0, { v: 'Speed' }], ['m', 'MulF', 200, 0, { p: { b: 2 } }]], ['v.rv>m.a']) },
  ],
  tasks: ['Set Speed to −250. Which way will the capybara go?', 'Add a variable SpeedY and use it in the Y pin of the Make Vector node.', 'Change the variable type to Integer and check if it still works.'],
  hints: ['Click the Speed variable in My Blueprint — you will see Default Value in Details.', 'Drag the Speed variable to the X pin in Make Vector (in place of the number 100).'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 200, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([['Speed', 'float', 100]], [['t', 'Tick', 0, 0], ['v', 'VarGet', 0, 300, { v: 'Speed' }], ['m', 'MakeVec', 170, 150, { p: { x: 100 } }], ['x', 'MulVF', 380, 120], ['o', 'AddOffset', 560, 0]], ['t.then>o.in', 'm.rv>x.a', 't.dt>x.b', 'x.rv>o.d']) },
  solution: { BP_Capybara: g([['Speed', 'float', 250]], [['t', 'Tick', 0, 0], ['v', 'VarGet', 0, 300, { v: 'Speed' }], ['m', 'MakeVec', 170, 150, { p: { x: 100 } }], ['x', 'MulVF', 380, 120], ['o', 'AddOffset', 560, 0]], ['t.then>o.in', 'v.rv>m.x', 'm.rv>x.a', 't.dt>x.b', 'x.rv>o.d']) },
  check(P) {
    const W = run(P, { maxT: 2 }); const e = bad(W); if (e) return e;
    const vi = (P.graphs.BP_Capybara.vars || []).find(v => v.name === 'Speed');
    if (!vi) return no('There is no Speed variable.');
    const d = one(W, 'BP_Capybara').x - 200;
    if (near(d, 200, 20)) return no('The capybara walks at 100 cm/s — the movement still uses the fixed number 100. Connect the variable to X in Make Vector.');
    if (!near(d, 500, 25)) return no('The capybara walked ' + r0(d) + ' cm in 2 s, but at 250 cm/s it should be about 500 cm. Check the default value.');
    return ok('The capybara walks at 250 cm/s — the speed comes from the variable.');
  },
});
lesson({
  id: 'branch', cat: 'zmienne', title: 'Boolean and Branch',
  goal: 'When <b>E</b> is pressed: if <b>IsSleeping</b> is true, print “Zzz…” and set IsSleeping to false. Otherwise print “Hey!”.',
  input: 'E — poke the capybara',
  concepts: [['Boolean', 'true or false. Red pin.'], ['Branch', 'a fork: True or False, depending on the condition. It is the “if” from code.'], ['SET', 'a node that sets a variable — it has white pins, so you have to connect it to the exec wire.']],
  examples: [
    { cap: 'Branch checks a Boolean variable.', g: g([['Hungry', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['v', 'VarGet', 20, 150, { v: 'Hungry' }], ['b', 'Branch', 220, 0], ['p', 'Print', 440, -40, { p: { s: 'Give me a leaf!' } }], ['q', 'Print', 440, 90, { p: { s: 'Full' } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>p.in', 'b.F>q.in']) },
    { cap: 'Setting a variable to false.', g: g([['Hungry', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['s', 'VarSet', 220, 0, { v: 'Hungry', p: { val: false } }]], ['k.pr>s.in']) },
  ],
  tasks: ['Add an R key that puts the capybara back to sleep (IsSleeping = true).', 'Instead of SET false use NOT IsSleeping, so that E keeps toggling.', 'Print “Zzz…” three times (Sequence node).'],
  hints: ['Connect the IsSleeping variable to Condition in Branch. True output → Print “Zzz…” → SET IsSleeping (box unchecked = false).', 'False output → Print “Hey!”.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([['IsSleeping', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['v', 'VarGet', 30, 170, { v: 'IsSleeping' }], ['b', 'Branch', 260, 0], ['q', 'Print', 520, 120, { p: { s: 'Hey!' } }]], ['k.pr>q.in']) },
  solution: { BP_Capybara: g([['IsSleeping', 'bool', true]], [['k', 'Key', 0, 0, { key: 'E' }], ['v', 'VarGet', 30, 170, { v: 'IsSleeping' }], ['b', 'Branch', 260, 0], ['p', 'Print', 520, -60, { p: { s: 'Zzz…' } }], ['s', 'VarSet', 780, -60, { v: 'IsSleeping', p: { val: false } }], ['q', 'Print', 520, 120, { p: { s: 'Hey!' } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>p.in', 'p.then>s.in', 'b.F>q.in']) },
  check(P) {
    const W = run(P, { maxT: 1.2, keys: taps([[0.2, 'E'], [0.6, 'E']]) }); const e = bad(W); if (e) return e;
    const s = W.prints.map(p => p.s.toLowerCase());
    if (s.length < 2) return no('After pressing E twice, the number of texts printed was ' + s.length + ', but there should be two.');
    if (!s[0].includes('zz')) return no('The first E should print “Zzz…” (the capybara is asleep), but it printed “' + W.prints[0].s + '”.');
    if (!s[1].includes('hey')) return no('The second E should print “Hey!”, because the capybara is already awake. It printed “' + W.prints[1].s + '”. Do you set IsSleeping to false?');
    return ok('First “Zzz…”, then “Hey!” — Branch and the variable work.');
  },
});
lesson({
  id: 'porownania', cat: 'zmienne', title: 'Comparing numbers',
  goal: 'The capybara walks right. When its <b>X</b> is <b>greater than 1500</b>, move it to <b>X = 100</b> (same height, Y = 500). It should keep walking in a loop.',
  concepts: [['Comparison', 'the >, <, ==, >= nodes give a Boolean — a great condition for Branch.'], ['Break Vector', 'splits a vector into X, Y and Z.'], ['Wrapping', 'it disappears on one side of the screen and comes back on the other — like in old games.']],
  examples: [
    { cap: 'Checking if X > 1500.', g: g([], [['l', 'GetLoc', 0, 0], ['k', 'BreakVec', 200, 0], ['c', 'Gt', 400, 0, { p: { b: 1500 } }]], ['l.rv>k.v', 'k.x>c.a']) },
    { cap: 'A teleport when the condition is true.', g: g([], [['t', 'Tick', 0, 0], ['b', 'Branch', 240, 0], ['s', 'SetLoc', 460, 0, { p: { loc: [100, 500, 0] } }]], ['t.then>b.in', 'b.T>s.in']) },
  ],
  tasks: ['Wrap the other way too, when X < 100.', 'Print “Round!” on every wrap.', 'Count the laps in an Integer variable.'],
  hints: ['After Add Actor World Offset add a Branch. Condition: Get Actor Location → Break Vector → X > 1500.', 'From True lead a wire to Set Actor Location with New Location (100, 500, 0).'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 300, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 200, 160, { p: { a: [600, 0, 0] } }], ['o', 'AddOffset', 400, 0], ['l', 'GetLoc', 420, 220], ['k', 'BreakVec', 620, 220], ['c', 'Gt', 820, 220, { p: { b: 1500 } }], ['b', 'Branch', 700, 0], ['s', 'SetLoc', 940, 0, { p: { loc: [100, 500, 0] } }]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d']) },
  solution: { BP_Capybara: g([], [['t', 'Tick', 0, 0], ['m', 'MulVF', 200, 160, { p: { a: [600, 0, 0] } }], ['o', 'AddOffset', 400, 0], ['l', 'GetLoc', 420, 220], ['k', 'BreakVec', 620, 220], ['c', 'Gt', 820, 220, { p: { b: 1500 } }], ['b', 'Branch', 700, 0], ['s', 'SetLoc', 940, 0, { p: { loc: [100, 500, 0] } }]], ['t.then>o.in', 't.dt>m.b', 'm.rv>o.d', 'o.then>b.in', 'l.rv>k.v', 'k.x>c.a', 'c.rv>b.c', 'b.T>s.in']) },
  check(P) {
    let wraps = 0, maxX = 0, last = null;
    const W = run(P, { maxT: 5, each: (w) => { const a = one(w, 'BP_Capybara'); if (!a) return; maxX = Math.max(maxX, a.x); if (last != null && last - a.x > 800) wraps++; last = a.x; } }); const e = bad(W); if (e) return e;
    if (!wraps) return no('The capybara reached X = ' + r0(maxX) + ' and did not come back to the left side.');
    if (maxX > 1530) return no('The capybara went as far as X = ' + r0(maxX) + '. It should come back when X > 1500.');
    return ok('The capybara walked ' + wraps + ' laps, and each time it came back to X = 100.');
  },
});

/* ===== 3. Wejście i ruch ===== */
lesson({
  id: 'osie', cat: 'ruch', title: 'Input axes and Add Movement Input',
  goal: 'Horizontal movement already works (axis <b>MoveRight</b>). Add the <b>MoveForward</b> axis: W should go up the screen, S down. Up is the direction <b>(0, −1, 0)</b>.',
  input: 'WASD or arrow keys',
  concepts: [['InputAxis', 'an axis event runs every frame. Axis Value is 1, −1 or 0.'], ['Character Movement', 'a component of the capybara that works out speed and collisions by itself.'], ['Add Movement Input', 'says which way to go. Scale Value multiplies the direction.']],
  examples: [
    { cap: 'MoveRight axis: D = 1, A = −1.', g: g([], [['a', 'Axis', 0, 0, { axis: 'MoveRight' }], ['m', 'MoveInput', 280, 0, { p: { dir: [1, 0, 0] } }]], ['a.then>m.in', 'a.val>m.sc']) },
    { cap: '“Up” in the top view is minus Y.', g: g([], [['a', 'Axis', 0, 0, { axis: 'MoveForward' }], ['m', 'MoveInput', 280, 0, { p: { dir: [0, -1, 0] } }]], ['a.then>m.in', 'a.val>m.sc']) },
  ],
  tasks: ['Change the direction to (0, 1, 0) — what happens to W and S?', 'Set Scale Value to 0.5 for vertical walking.', 'Check if the capybara is faster diagonally (Character Movement evens it out).'],
  hints: ['Add the InputAxis MoveForward event (menu: Input). Connect its then to a new Add Movement Input.', 'In Add Movement Input set World Direction to (0, −1, 0), and connect Axis Value to Scale Value.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI_MOVE() }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }]], ['ax.then>mx.in', 'ax.val>mx.sc']) },
  solution: { BP_Capybara: MOVE() },
  check(P) {
    const test = (key) => { const W = run(P, { maxT: 0.6, keys: hold([[0, 0.5, key]]) }); const a = one(W, 'BP_Capybara'); return { W, dx: a.x - 800, dy: a.y - 500 }; };
    const w = test('W'), s = test('S'), d = test('D');
    for (const r of [w, s, d]) { const e = bad(r.W); if (e) return e; }
    if (d.dx < 150) return no('The D key does not move the capybara right — do not break the MoveRight axis.');
    if (w.dy > -150) return no(w.dy > 150 ? 'With W the capybara goes down. The “up” direction is (0, −1, 0).' : 'With W the capybara does not go up. Add InputAxis MoveForward.');
    if (s.dy < 150) return no('With S the capybara does not go down.');
    return ok('WASD works in all four directions.');
  },
});
lesson({
  id: 'sprint', cat: 'ruch', title: 'Is Input Key Down — sprint',
  goal: 'While you hold <b>Left Shift</b>, the capybara runs at <b>1000</b>. Without Shift it walks at <b>500</b>. Check this in Event Tick.',
  input: 'WASD + Left Shift',
  concepts: [['Is Input Key Down', 'a pure node: gives true as long as the key is held down.'], ['Pure node', 'green, with no white pins. It is calculated only when something reads its result.'], ['Max Walk Speed', 'the highest walking speed in cm/s.']],
  examples: [
    { cap: 'Choosing the speed with Branch.', g: g([], [['t', 'Tick', 0, 0], ['k', 'KeyDown', 20, 150, { key: 'LeftShift' }], ['b', 'Branch', 260, 0], ['f', 'SetSpeed', 480, -60, { p: { s: 1000 } }], ['w', 'SetSpeed', 480, 110, { p: { s: 500 } }]], ['t.then>b.in', 'k.rv>b.c', 'b.T>f.in', 'b.F>w.in']) },
  ],
  tasks: ['Add sneaking: the Q key lowers the speed to 200.', 'Print “Sprint!” only at the moment Shift is pressed (a key event instead of Tick).', 'Make a Sprint variable (Float) instead of the number 1000.'],
  hints: ['In Event Tick add a Branch with the condition Is Input Key Down (Left Shift) — you choose the key in Details.', 'True → Set Max Walk Speed 1000, False → Set Max Walk Speed 500.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI_MOVE() }, level: [{ c: 'BP_Capybara', x: 200, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[], [['t', 'Tick', 0, 420], ['k', 'KeyDown', 20, 560, { key: 'LeftShift' }]], []]) },
  solution: { BP_Capybara: add(MOVE(), [[], [['t', 'Tick', 0, 420], ['k', 'KeyDown', 20, 560, { key: 'LeftShift' }], ['b', 'Branch', 300, 420], ['f', 'SetSpeed', 540, 360, { p: { s: 1000 } }], ['w', 'SetSpeed', 540, 520, { p: { s: 500 } }]], ['t.then>b.in', 'k.rv>b.c', 'b.T>f.in', 'b.F>w.in']]) },
  check(P) {
    const a = run(P, { maxT: 1, keys: hold([[0, 1, 'D']]) }), b = run(P, { maxT: 1, keys: hold([[0, 1, 'D'], [0, 1, 'LeftShift']]) });
    for (const W of [a, b]) { const e = bad(W); if (e) return e; }
    const da = one(a, 'BP_Capybara').x - 200, db = one(b, 'BP_Capybara').x - 200;
    if (!near(da, 500, 40)) return no('Without Shift the capybara walked ' + r0(da) + ' cm in 1 s, but it should be about 500.');
    if (!near(db, 1000, 60)) return no('With Shift the capybara ran ' + r0(db) + ' cm in 1 s, but it should be about 1000.');
    return ok('Walk: ' + r0(da) + ' cm/s, sprint: ' + r0(db) + ' cm/s.');
  },
});
lesson({
  id: 'flipflop', cat: 'ruch', title: 'FlipFlop — a toggle',
  goal: 'The <b>F</b> key should hide and show the capybara in turns (<b>Set Actor Hidden In Game</b>). Use the <b>FlipFlop</b> node.',
  input: 'F — hide / show',
  concepts: [['FlipFlop', 'a toggle: the first time it goes through output A, the second time B, then A again.'], ['Hidden actor', 'still exists, works and collides — you just cannot see it.']],
  examples: [
    { cap: 'FlipFlop with two texts.', g: g([], [['k', 'Key', 0, 0, { key: 'F' }], ['f', 'FlipFlop', 220, 0], ['a', 'Print', 440, -50, { p: { s: 'On' } }], ['b', 'Print', 440, 90, { p: { s: 'Off' } }]], ['k.pr>f.in', 'f.A>a.in', 'f.B>b.in']) },
  ],
  tasks: ['Add the text “Where am I?” when the capybara hides.', 'Do the same without FlipFlop: a Boolean variable and NOT.', 'Hide the capybara automatically after 3 seconds (Delay).'],
  hints: ['F key → FlipFlop. A → Set Actor Hidden In Game (New Hidden checked). B → a second node like this with New Hidden unchecked.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'F' }], ['h', 'SetHidden', 480, -40, { p: { h: true } }]], ['k.pr>h.in']) },
  solution: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'F' }], ['f', 'FlipFlop', 240, 0], ['h', 'SetHidden', 480, -40, { p: { h: true } }], ['s', 'SetHidden', 480, 120, { p: { h: false } }]], ['k.pr>f.in', 'f.A>h.in', 'f.B>s.in']) },
  check(P) {
    const st = []; const W = run(P, { maxT: 1.4, keys: taps([[0.2, 'F'], [0.6, 'F'], [1.0, 'F']]), each: (w) => { const a = one(w, 'BP_Capybara'); st.push([w.t, a.hidden]); } }); const e = bad(W); if (e) return e;
    const at = (t) => (st.find(x => x[0] >= t) || st[st.length - 1])[1];
    if (!at(0.4)) return no('After the first F the capybara should hide.');
    if (at(0.8)) return no('After the second F the capybara should show up again.');
    if (!at(1.2)) return no('After the third F the capybara should hide again.');
    return ok('F hides and shows the capybara in turns.');
  },
});
lesson({
  id: 'doonce', cat: 'ruch', title: 'DoOnce — only once',
  goal: 'Space prints “Start!”, but <b>only the first time</b>. The <b>R</b> key resets DoOnce, so that you can start again.',
  input: 'Space — start, R — reset',
  concepts: [['DoOnce', 'lets the wire through only once. Further inputs are blocked.'], ['Reset', 'the second white input of DoOnce — opens it again.']],
  examples: [
    { cap: 'A reward you can collect once.', g: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['d', 'DoOnce', 220, 0], ['p', 'Print', 440, 0, { p: { s: '+100 coins' } }]], ['k.pr>d.in', 'd.then>p.in']) },
  ],
  tasks: ['Instead of R, reset DoOnce automatically after 2 s (Delay).', 'Count in a variable how many times the player tried to press Space.', 'Use DoOnce in Event Tick to print something only in the first frame.'],
  hints: ['Space Bar Pressed → DoOnce → Print “Start!”.', 'R Pressed → the Reset pin in DoOnce.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'SpaceBar' }], ['p', 'Print', 480, 0, { p: { s: 'Start!' } }], ['r', 'Key', 0, 200, { key: 'R' }]], ['k.pr>p.in']) },
  solution: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'SpaceBar' }], ['d', 'DoOnce', 240, 20], ['p', 'Print', 480, 0, { p: { s: 'Start!' } }], ['r', 'Key', 0, 200, { key: 'R' }]], ['k.pr>d.in', 'd.then>p.in', 'r.pr>d.reset']) },
  check(P) {
    const W = run(P, { maxT: 2, keys: taps([[0.1, 'SpaceBar'], [0.3, 'SpaceBar'], [0.5, 'SpaceBar'], [0.9, 'R'], [1.3, 'SpaceBar'], [1.6, 'SpaceBar']]) }); const e = bad(W); if (e) return e;
    const n1 = W.prints.filter(p => p.t < 0.8 && /start/i.test(p.s)).length, n2 = W.prints.filter(p => p.t > 1 && /start/i.test(p.s)).length;
    if (n1 > 1) return no('Pressing Space three times printed “Start!” this many times: ' + n1 + '. It should be once. Insert DoOnce.');
    if (n1 < 1) return no('Space does not print “Start!”.');
    if (n2 !== 1) return no('After R, Space should print “Start!” once more, but the number of times was ' + n2 + '. Connect R to the Reset pin.');
    return ok('“Start!” only once, and after R — once more.');
  },
});

/* ===== 4. Kolizje i komunikacja ===== */
lesson({
  id: 'overlap', cat: 'kolizje', title: 'Overlap — collecting leaves',
  goal: 'Open the <b>BP_Leaf</b> Blueprint. When something steps on it (<b>Event ActorBeginOverlap</b>), the leaf should disappear: <b>Destroy Actor</b>.',
  input: 'WASD — the capybara walks',
  concepts: [['Overlap', 'two actors are inside each other but do not block each other.'], ['Destroy Actor', 'removes an actor. Target “self” = the actor whose Blueprint you are in.'], ['Every actor has its own Blueprint', 'the logic of the leaf is in BP_Leaf, not in the capybara.']],
  examples: [
    { cap: 'The leaf disappears when something touches it.', g: g([], [['o', 'Overlap', 0, 0], ['d', 'Destroy', 300, 0]], ['o.then>d.in']) },
  ],
  tasks: ['Add a Print String “Yum!” before it is destroyed.', 'Make the leaf disappear only after 0.5 s (Delay).', 'Make the leaf only hide, and come back after 3 s.'],
  hints: ['In the BP_Leaf tab connect Event ActorBeginOverlap to Destroy Actor. Leave Target as “self”.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI_MOVE({ graph: MOVE() }), BP_Leaf: C('leaf') }, level: [{ c: 'BP_Capybara', x: 200, y: 500 }, { c: 'BP_Leaf', x: 550, y: 500 }, { c: 'BP_Leaf', x: 850, y: 500 }, { c: 'BP_Leaf', x: 1150, y: 500 }] },
  edit: ['BP_Leaf'],
  starter: { BP_Leaf: g([], [['o', 'Overlap', 0, 0], ['p', 'Print', 300, 0, { p: { s: 'Somebody touched me' } }]], ['o.then>p.in']) },
  solution: { BP_Leaf: g([], [['o', 'Overlap', 0, 0], ['p', 'Print', 300, 0, { p: { s: 'Somebody touched me' } }], ['d', 'Destroy', 560, 0]], ['o.then>p.in', 'p.then>d.in']) },
  check(P) {
    const W = run(P, { maxT: 2.6, keys: hold([[0, 2.6, 'D']]) }); const e = bad(W); if (e) return e;
    const n = all(W, 'BP_Leaf').length;
    if (n === 3) return no('The capybara walked through the leaves, but none disappeared.');
    if (n) return no('Leaves left: ' + n + '.');
    return ok('All three leaves eaten.');
  },
});
lesson({
  id: 'cast', cat: 'kolizje', title: 'Cast To — who touched me?',
  goal: 'The capybara eats <b>only leaves</b>: in Event ActorBeginOverlap use <b>Cast To BP_Leaf</b>. The rock should stay. Add 1 to <b>Score</b> for each leaf.',
  input: 'WASD',
  concepts: [['Cast To', 'checks the class of an object. Success → the top output and the “As BP_Leaf” pin. No → Cast Failed.'], ['Other Actor', 'the one who stepped on us. It is a general reference — you do not know if it is a leaf or a rock.'], ['Counter', 'SET Score = Score + 1.']],
  examples: [
    { cap: 'Cast checks if it is a leaf.', g: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 280, 0, { cls: 'BP_Leaf' }], ['d', 'Destroy', 560, 0]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt']) },
    { cap: 'Increasing a counter by 1.', g: g([['Score', 'int', 0]], [['v', 'VarGet', 0, 100, { v: 'Score' }], ['a', 'AddI', 160, 100, { p: { b: 1 } }], ['s', 'VarSet', 320, 0, { v: 'Score' }]], ['v.rv>a.a', 'a.rv>s.val']) },
  ],
  tasks: ['Add Cast Failed → Print “This is not food”.', 'Print the score after every leaf.', 'Add a BP_Watermelon class worth 5 points (a second Cast on Cast Failed).'],
  hints: ['Connect Other Actor to Object in Cast To BP_Leaf. Destroy Actor gets its Target from the “As BP_Leaf” pin, not from Other Actor.', 'After Destroy: SET Score, and connect Score + 1 to the value (the + node for Integer).'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI_MOVE(), BP_Leaf: C('leaf'), BP_Rock: C('rock') }, level: [{ c: 'BP_Capybara', x: 150, y: 500 }, { c: 'BP_Leaf', x: 450, y: 500 }, { c: 'BP_Rock', x: 700, y: 500 }, { c: 'BP_Leaf', x: 950, y: 500 }, { c: 'BP_Leaf', x: 1200, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[['Score', 'int', 0]], [['o', 'Overlap', 0, 420], ['d', 'Destroy', 600, 420]], ['o.then>d.in', 'o.other>d.tgt']]) },
  solution: { BP_Capybara: add(MOVE(), [[['Score', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 280, 420, { cls: 'BP_Leaf' }], ['d', 'Destroy', 600, 420], ['v', 'VarGet', 620, 600, { v: 'Score' }], ['a', 'AddI', 780, 600, { p: { b: 1 } }], ['s', 'VarSet', 860, 420, { v: 'Score' }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt', 'd.then>s.in', 'v.rv>a.a', 'a.rv>s.val']]) },
  check(P) {
    const W = run(P, { maxT: 3, keys: hold([[0, 3, 'D']]) }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Capybara');
    if (!one(W, 'BP_Rock')) return no('The rock disappeared! The capybara eats everything it touches. Use Cast To BP_Leaf.');
    if (all(W, 'BP_Leaf').length) return no('Leaves left: ' + all(W, 'BP_Leaf').length + '.');
    if (!k || k.vars.Score !== 3) return no('Score = ' + (k ? k.vars.Score : '?') + ', but it should be 3.');
    return ok('Three leaves eaten, the rock is still there, Score = 3.');
  },
});
lesson({
  id: 'damage', cat: 'kolizje', title: 'Apply Damage and Event AnyDamage',
  goal: 'The caimans damage the capybara with the Apply Damage node. In <b>BP_Capybara</b> handle <b>Event AnyDamage</b>: subtract Damage from <b>Health</b>, and when Health ≤ 0 — Destroy Actor.',
  input: 'WASD',
  concepts: [['Apply Damage', 'the built-in damage system of UE: one actor deals it, another receives it.'], ['Event AnyDamage', 'runs on the victim. The Damage pin says how much damage.'], ['Communication', 'the caiman does not need to know how the health of the capybara works — it only sends damage.']],
  examples: [
    { cap: 'This is how the caiman deals damage (BP_Caiman).', g: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Capybara' }], ['d', 'Damage', 540, 0, { p: { dmg: 1 } }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt']) },
    { cap: 'Subtracting damage from health.', g: g([['Health', 'float', 3]], [['e', 'AnyDamage', 0, 0], ['v', 'VarGet', 0, 140, { v: 'Health' }], ['m', 'SubF', 170, 120], ['s', 'VarSet', 330, 0, { v: 'Health' }]], ['e.then>s.in', 'v.rv>m.a', 'e.dmg>m.b', 'm.rv>s.val']) },
  ],
  tasks: ['Print “Ouch! Left: (health)” after every bite.', 'Add Clamp so that Health does not drop below 0.', 'After death print “Game over” and restart the level (Open Level).'],
  hints: ['Event AnyDamage → SET Health = Health − Damage (the − node for Float).', 'Then a Branch with the condition Health <= 0 → True → Destroy Actor (self).'],
  scene: { view: 'meadow', classes: {
    BP_Capybara: KAPI_MOVE(),
    BP_Caiman: C('caiman', { graph: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Capybara' }], ['d', 'Damage', 540, 0, { p: { dmg: 1 } }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt']) }),
  }, level: [{ c: 'BP_Capybara', x: 150, y: 500 }, { c: 'BP_Caiman', x: 450, y: 500 }, { c: 'BP_Caiman', x: 800, y: 500 }, { c: 'BP_Caiman', x: 1150, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[['Health', 'float', 3]], [['e', 'AnyDamage', 0, 420], ['p', 'Print', 300, 420, { p: { s: 'Ouch!' } }]], ['e.then>p.in']]) },
  solution: { BP_Capybara: add(MOVE(), [[['Health', 'float', 3]], [['e', 'AnyDamage', 0, 420], ['p', 'Print', 300, 420, { p: { s: 'Ouch!' } }], ['v', 'VarGet', 300, 600, { v: 'Health' }], ['m', 'SubF', 480, 580], ['s', 'VarSet', 580, 420, { v: 'Health' }], ['c', 'Le', 820, 560, { p: { b: 0 } }], ['b', 'Branch', 840, 420], ['d', 'Destroy', 1080, 420]], ['e.then>p.in', 'p.then>s.in', 'v.rv>m.a', 'e.dmg>m.b', 'm.rv>s.val', 's.then>b.in', 's.out>c.a', 'c.rv>b.c', 'b.T>d.in']]) },
  check(P) {
    let after1 = null;
    const W = run(P, { maxT: 3.4, keys: hold([[0, 3.4, 'D']]), each: (w) => { const k = one(w, 'BP_Capybara'); if (k && w.t > 0.8 && w.t < 0.85) after1 = k.vars.Health; } }); const e = bad(W); if (e) return e;
    if (after1 !== 2) return no('After the first caiman Health = ' + after1 + ', but it should be 2. Subtract Damage from Health in Event AnyDamage.');
    if (one(W, 'BP_Capybara')) return no('After three bites Health = ' + one(W, 'BP_Capybara').vars.Health + ', but the capybara is still alive. Add Branch (Health <= 0) → Destroy Actor.');
    return ok('Health dropped 3 → 2 → 1 → 0, and then the capybara disappeared.');
  },
});
lesson({
  id: 'inny-aktor', cat: 'kolizje', title: 'Variables of another actor',
  goal: 'Each chest has a <b>Coins</b> variable (5, 10, 20). After Cast To BP_Chest read <b>Coins from the As BP_Chest pin</b> and add it to the <b>Score</b> of the capybara.',
  input: 'WASD',
  concepts: [['Instance', 'each chest in the world is a separate copy of the class with its own variable values.'], ['Target', 'a Get node with a Target pin reads a variable of another actor — the one you connect.']],
  examples: [
    { cap: 'Reading a variable of another actor through Cast.', g: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Chest' }], ['m', 'VarGet', 540, 140, { v: 'Coins', cls: 'BP_Chest' }], ['p', 'Print', 620, 0]], ['o.then>c.in', 'o.other>c.obj', 'c.then>p.in', 'c.as>m.tgt', 'm.rv>p.s']) },
  ],
  tasks: ['Print “+X coins” at every chest.', 'Change Coins in a chest to 0 and see what happens.', 'Add a trap chest with a negative number of coins.'],
  hints: ['Connect Get Coins instead of the fixed 1 in Add. Its Target is the “As BP_Chest” pin from Cast.', 'You will find Get Coins by dragging a wire from the “As BP_Chest” pin to an empty spot.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI_MOVE(), BP_Chest: C('chest', { vars: [{ name: 'Coins', type: 'int', def: 5 }] }) },
    level: [{ c: 'BP_Capybara', x: 150, y: 500 }, { c: 'BP_Chest', x: 500, y: 500, vars: { Coins: 5 } }, { c: 'BP_Chest', x: 850, y: 500, vars: { Coins: 10 } }, { c: 'BP_Chest', x: 1200, y: 500, vars: { Coins: 20 } }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[['Score', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Chest' }], ['v', 'VarGet', 560, 620, { v: 'Score' }], ['a', 'AddI', 740, 600, { p: { b: 1 } }], ['s', 'VarSet', 560, 420, { v: 'Score' }], ['d', 'Destroy', 860, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  solution: { BP_Capybara: add(MOVE(), [[['Score', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Chest' }], ['v', 'VarGet', 560, 620, { v: 'Score' }], ['m', 'VarGet', 540, 720, { v: 'Coins', cls: 'BP_Chest' }], ['a', 'AddI', 740, 600, { p: { b: 1 } }], ['s', 'VarSet', 560, 420, { v: 'Score' }], ['d', 'Destroy', 860, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'c.as>m.tgt', 'm.rv>a.b', 'a.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  check(P) {
    const W = run(P, { maxT: 3, keys: hold([[0, 3, 'D']]) }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Capybara'), p = k ? k.vars.Score : 0;
    if (all(W, 'BP_Chest').length) return no('The capybara did not open all the chests.');
    if (p === 3) return no('Score = 3 — each chest gave 1. Read the Coins variable from the chest.');
    if (p !== 35) return no('Score = ' + p + ', but it should be 5 + 10 + 20 = 35.');
    return ok('Score = 35 — each chest gave its own number of coins.');
  },
});

/* ===== 5. Spawn, pętle i czas ===== */
lesson({
  id: 'spawn', cat: 'czas', title: 'SpawnActor and random numbers',
  goal: 'At the start create a leaf (<b>SpawnActor BP_Leaf</b>) in a <b>random place</b>: X from 200 to 1400, Y from 200 to 800. Use <b>Random Float in Range</b>.',
  concepts: [['SpawnActor', 'creates a new actor from a class — like a cookie cutter.'], ['Random Float in Range', 'a random number between Min and Max.'], ['The pure node trap', 'every read draws a new number. Two wires from one Random = two different numbers!']],
  examples: [
    { cap: 'A leaf in a fixed place.', g: g([], [['b', 'BeginPlay', 0, 0], ['s', 'Spawn', 260, 0, { cls: 'BP_Leaf', p: { loc: [800, 500, 0] } }]], ['b.then>s.in']) },
    { cap: 'A random X position.', g: g([], [['r', 'RandF', 0, 0, { p: { a: 200, b: 1400 } }], ['m', 'MakeVec', 260, 0, { p: { y: 500 } }]], ['r.rv>m.x']) },
  ],
  tasks: ['Create three leaves (three Spawn nodes, or a loop in the next lesson).', 'Also draw at random whether a leaf or a watermelon appears.', 'Print the position of the new leaf (Return Value → Get Actor Location).'],
  hints: ['Connect Make Vector to Spawn Location. Connect Random Float in Range (200–1400) to X and a second Random (200–800) to Y.', 'You choose the BP_Leaf class in the Details of the Spawn node.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI(), BP_Leaf: C('leaf') }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'Spawn', 500, 0, { cls: 'BP_Leaf', p: { loc: [0, 0, 0] } }], ['m', 'MakeVec', 250, 160]], ['b.then>s.in']) },
  solution: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['s', 'Spawn', 500, 0, { cls: 'BP_Leaf', p: { loc: [0, 0, 0] } }], ['rx', 'RandF', 0, 140, { p: { a: 200, b: 1400 } }], ['ry', 'RandF', 0, 280, { p: { a: 200, b: 800 } }], ['m', 'MakeVec', 250, 160]], ['b.then>s.in', 'rx.rv>m.x', 'ry.rv>m.y', 'm.rv>s.loc']) },
  check(P) {
    const pos = [];
    for (let s = 1; s <= 4; s++) { const W = BP.run(P, { maxT: 0.2, seed: s * 97 }); const e = bad(W); if (e) return e; const l = all(W, 'BP_Leaf'); if (l.length !== 1) return no('Exactly one leaf should be created at the start, but the number is ' + l.length + '.'); pos.push(l[0]); }
    if (pos.some(p => p.x < 190 || p.x > 1410 || p.y < 190 || p.y > 810)) { const p = pos.find(q => q.x < 190 || q.x > 1410 || q.y < 190 || q.y > 810); return no('The leaf appeared at X = ' + r0(p.x) + ', Y = ' + r0(p.y) + ' — outside the 200–1400 × 200–800 area.'); }
    if (new Set(pos.map(p => r0(p.x) + ',' + r0(p.y))).size < 3) return no('The leaf always appears in the same place. Use Random Float in Range for X and Y.');
    return ok('The leaf lands somewhere else each time, always on the meadow.');
  },
});
lesson({
  id: 'forloop', cat: 'czas', title: 'For Loop — a row of leaves',
  goal: 'Use a <b>For Loop</b> from 0 to 4 to create <b>5 leaves in a row</b>: X = 300 + Index × 250, Y = 300.',
  concepts: [['For Loop', 'repeats Loop Body for Index = First Index … Last Index (inclusive).'], ['Index', 'the number of the repetition: 0, 1, 2, 3, 4.'], ['Completed', 'runs once, after all repetitions.']],
  examples: [
    { cap: 'Print the numbers 0–4.', g: g([], [['b', 'BeginPlay', 0, 0], ['f', 'ForLoop', 230, 0, { p: { a: 0, b: 4 } }], ['p', 'Print', 480, 0]], ['b.then>f.in', 'f.body>p.in', 'f.i>p.s']) },
    { cap: 'A position calculated from the index.', g: g([], [['f', 'ForLoop', 0, 0], ['m', 'MulF', 230, 90, { p: { b: 250 } }], ['a', 'AddF', 380, 90, { p: { b: 300 } }], ['v', 'MakeVec', 530, 60, { p: { y: 300 } }]], ['f.i>m.a', 'm.rv>a.a', 'a.rv>v.x']) },
  ],
  tasks: ['Make two rows of leaves (a loop in a loop or two For Loops).', 'Print “Done!” after the loop (Completed).', 'Change the spacing to 200 and make 7 leaves.'],
  hints: ['BeginPlay → For Loop (First 0, Last 4) → Loop Body → SpawnActor.', 'Connect Index × 250 + 300 to X in Make Vector and set Y to 300.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI(), BP_Leaf: C('leaf') }, level: [{ c: 'BP_Capybara', x: 800, y: 750 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['f', 'ForLoop', 230, 0, { p: { a: 0, b: 4 } }], ['s', 'Spawn', 560, 0, { cls: 'BP_Leaf', p: { loc: [300, 300, 0] } }]], ['b.then>s.in']) },
  solution: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['f', 'ForLoop', 230, 0, { p: { a: 0, b: 4 } }], ['m', 'MulF', 230, 220, { p: { b: 250 } }], ['a', 'AddF', 380, 220, { p: { b: 300 } }], ['v', 'MakeVec', 520, 200, { p: { y: 300 } }], ['s', 'Spawn', 560, 0, { cls: 'BP_Leaf', p: { loc: [300, 300, 0] } }]], ['b.then>f.in', 'f.body>s.in', 'f.i>m.a', 'm.rv>a.a', 'a.rv>v.x', 'v.rv>s.loc']) },
  check(P) {
    const W = run(P, { maxT: 0.2 }); const e = bad(W); if (e) return e;
    const l = all(W, 'BP_Leaf').sort((a, b) => a.x - b.x);
    if (l.length !== 5) return no('Leaves created: ' + l.length + ', but it should be 5.');
    const xs = l.map(a => r0(a.x)), want = [300, 550, 800, 1050, 1300];
    if (xs.some((x, i) => Math.abs(x - want[i]) > 2) || l.some(a => Math.abs(a.y - 300) > 2)) return no('The leaves are at X = ' + xs.join(', ') + '. They should be at X = 300, 550, 800, 1050, 1300 and Y = 300.');
    return ok('Five leaves in an even row, 250 cm apart.');
  },
});
lesson({
  id: 'delay', cat: 'czas', title: 'Delay — a countdown',
  goal: 'Make a countdown: <b>“3”</b>, after a second <b>“2”</b>, after a second <b>“1”</b>, after a second <b>“Start!”</b>. Use the <b>Delay</b> node (Duration 1).',
  concepts: [['Delay', 'a node with a clock: it holds the wire for a given time while the game keeps running.'], ['Latent', 'this is what UE calls nodes that finish later. They have a clock icon.'], ['A trap', 'Delay in Event Tick: while it is already waiting, further inputs are ignored.']],
  examples: [
    { cap: 'Text after 2 seconds.', g: g([], [['b', 'BeginPlay', 0, 0], ['d', 'Delay', 230, 0, { p: { d: 2 } }], ['p', 'Print', 450, 0, { p: { s: '2 s have passed' } }]], ['b.then>d.in', 'd.then>p.in']) },
  ],
  tasks: ['Shorten the countdown to 0.5 s per number.', 'After “Start!” let the capybara move (a CanWalk variable).', 'Make the countdown with a loop — why does For Loop with Delay not work in UE?'],
  hints: ['Insert a Delay with Duration = 1 between every two Print Strings.', 'Order: Print 3 → Delay → Print 2 → Delay → Print 1 → Delay → Print Start!.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['p3', 'Print', 220, 0, { p: { s: '3' } }], ['p2', 'Print', 460, 0, { p: { s: '2' } }], ['p1', 'Print', 700, 0, { p: { s: '1' } }], ['ps', 'Print', 940, 0, { p: { s: 'Start!' } }], ['d1', 'Delay', 460, 160, { p: { d: 1 } }]], ['b.then>p3.in', 'p3.then>p2.in', 'p2.then>p1.in', 'p1.then>ps.in']) },
  solution: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['p3', 'Print', 220, 0, { p: { s: '3' } }], ['d1', 'Delay', 420, 160, { p: { d: 1 } }], ['p2', 'Print', 620, 0, { p: { s: '2' } }], ['d2', 'Delay', 820, 160, { p: { d: 1 } }], ['p1', 'Print', 1020, 0, { p: { s: '1' } }], ['d3', 'Delay', 1220, 160, { p: { d: 1 } }], ['ps', 'Print', 1420, 0, { p: { s: 'Start!' } }]], ['b.then>p3.in', 'p3.then>d1.in', 'd1.then>p2.in', 'p2.then>d2.in', 'd2.then>p1.in', 'p1.then>d3.in', 'd3.then>ps.in']) },
  check(P) {
    const W = run(P, { maxT: 3.6 }); const e = bad(W); if (e) return e;
    const want = ['3', '2', '1', 'start'], got = W.prints.map(p => p.s.trim().toLowerCase().replace('!', ''));
    if (got.length !== 4 || want.some((w, i) => got[i] !== w)) return no('It printed: ' + (W.prints.map(p => '“' + p.s + '”').join(', ') || 'nothing') + '. It should be: 3, 2, 1, Start!');
    const ts = W.prints.map(p => p.t);
    for (let i = 1; i < 4; i++) if (!near(ts[i] - ts[i - 1], 1, 0.08)) return no('Between “' + W.prints[i - 1].s + '” and “' + W.prints[i].s + '” the time that passed was ' + (ts[i] - ts[i - 1]).toFixed(2) + ' s, but it should be one second.');
    return ok('3… 2… 1… Start! — every second.');
  },
});
lesson({
  id: 'timer', cat: 'czas', title: 'Timer and Custom Event',
  goal: 'Every <b>1 second</b> create a leaf in a random place, but <b>at most 5</b> at once. Use <b>Set Timer by Function Name</b> with Looping and the condition <b>Length &lt; 5</b>.',
  concepts: [['Custom Event', 'your own event with a name. You can run it from another place or with a timer.'], ['Set Timer by Function Name', 'after Time it runs the event with the given name; with Looping — over and over.'], ['Limit', 'Get All Actors Of Class → Length says how many leaves there already are.']],
  examples: [
    { cap: 'A timer runs the Ping event every 2 s.', g: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 230, 0, { p: { fn: 'Ping', t: 2, loop: true } }], ['c', 'Custom', 0, 200, { name: 'Ping' }], ['p', 'Print', 230, 200, { p: { s: 'Ping!' } }]], ['b.then>t.in', 'c.then>p.in']) },
    { cap: 'How many leaves are there?', g: g([], [['a', 'GetAll', 0, 0, { cls: 'BP_Leaf' }], ['l', 'Len', 270, 70], ['c', 'Lt', 400, 70, { p: { b: 5 } }]], ['a.arr>l.arr', 'l.rv>c.a']) },
  ],
  tasks: ['Change the limit to 8 leaves and the time to 0.5 s.', 'After 10 s stop the timer (Clear Timer by Function Name).', 'Collect the leaves with the capybara — new ones will take their place.'],
  hints: ['Check Looping in Set Timer. Function Name must be exactly “NewLeaf”.', 'In NewLeaf: Get All Actors Of Class (BP_Leaf) → Branch with the condition LENGTH < 5 → True → SpawnActor.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI(), BP_Leaf: C('leaf') }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 230, 0, { p: { fn: 'NewLeaf', t: 1, loop: false } }], ['c', 'Custom', 0, 220, { name: 'NewLeaf' }], ['s', 'Spawn', 820, 220, { cls: 'BP_Leaf' }], ['rx', 'RandF', 300, 400, { p: { a: 200, b: 1400 } }], ['ry', 'RandF', 300, 530, { p: { a: 200, b: 800 } }], ['m', 'MakeVec', 560, 420]], ['b.then>t.in', 'c.then>s.in', 'rx.rv>m.x', 'ry.rv>m.y', 'm.rv>s.loc']) },
  solution: { BP_Capybara: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 230, 0, { p: { fn: 'NewLeaf', t: 1, loop: true } }], ['c', 'Custom', 0, 220, { name: 'NewLeaf' }], ['g', 'GetAll', 200, 220, { cls: 'BP_Leaf' }], ['l', 'Len', 420, 330], ['lt', 'Lt', 540, 330, { p: { b: 5 } }], ['br', 'Branch', 600, 220], ['s', 'Spawn', 820, 220, { cls: 'BP_Leaf' }], ['rx', 'RandF', 300, 400, { p: { a: 200, b: 1400 } }], ['ry', 'RandF', 300, 530, { p: { a: 200, b: 800 } }], ['m', 'MakeVec', 560, 420]], ['b.then>t.in', 'c.then>g.in', 'g.then>br.in', 'g.arr>l.arr', 'l.rv>lt.a', 'lt.rv>br.c', 'br.T>s.in', 'rx.rv>m.x', 'ry.rv>m.y', 'm.rv>s.loc']) },
  check(P) {
    let at35 = 0; const W = run(P, { maxT: 8.5, each: (w) => { if (w.t > 3.4 && w.t < 3.45) at35 = all(w, 'BP_Leaf').length; } }); const e = bad(W); if (e) return e;
    const n = all(W, 'BP_Leaf').length;
    if (at35 < 3) return no('Leaves after 3.5 s: ' + at35 + ', but there should be 3 (one per second). Check Looping in the timer.');
    if (n > 5) return no('Leaves after 8 s: ' + n + '. The limit is 5 — check Length < 5.');
    if (n < 5) return no('After 8 s there are only this many leaves: ' + n + ', but it should be 5.');
    return ok('A leaf every second, up to the limit of 5.');
  },
});
lesson({
  id: 'foreach', cat: 'czas', title: 'For Each Loop',
  goal: 'When <b>E</b> is pressed the capybara eats only the leaves <b>closer than 400 cm</b>. Go through all the leaves with a <b>For Each Loop</b> and check <b>Get Distance To</b>.',
  input: 'E — eat nearby leaves',
  concepts: [['Array', 'a list of many references. Get All Actors Of Class returns an array.'], ['For Each Loop', 'Loop Body runs for every element. Array Element is the current leaf.'], ['Get Distance To', 'the distance in cm between two actors.']],
  examples: [
    { cap: 'Print the name of every leaf.', g: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['a', 'GetAll', 200, 0, { cls: 'BP_Leaf' }], ['f', 'ForEach', 470, 0], ['p', 'Print', 720, 0]], ['k.pr>a.in', 'a.then>f.in', 'a.arr>f.arr', 'f.body>p.in', 'f.el>p.s']) },
  ],
  tasks: ['Print how many leaves the capybara ate with one E.', 'Change the distance to a Range variable (Float).', 'Instead of destroying the leaves, pull them to the capybara (Set Actor Location).'],
  hints: ['In Loop Body add a Branch. Condition: Get Distance To (Other Actor = Array Element) < 400.', 'True → Destroy Actor with Target = Array Element.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI(), BP_Leaf: C('leaf') }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }, { c: 'BP_Leaf', x: 600, y: 420 }, { c: 'BP_Leaf', x: 980, y: 620 }, { c: 'BP_Leaf', x: 800, y: 260 }, { c: 'BP_Leaf', x: 200, y: 200 }, { c: 'BP_Leaf', x: 1400, y: 850 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['a', 'GetAll', 200, 0, { cls: 'BP_Leaf' }], ['f', 'ForEach', 470, 0], ['d', 'Destroy', 980, 0]], ['k.pr>a.in', 'a.then>f.in', 'a.arr>f.arr', 'f.body>d.in', 'f.el>d.tgt']) },
  solution: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['a', 'GetAll', 200, 0, { cls: 'BP_Leaf' }], ['f', 'ForEach', 470, 0], ['ds', 'Dist', 560, 220], ['lt', 'Lt', 780, 220, { p: { b: 400 } }], ['b', 'Branch', 740, 0], ['d', 'Destroy', 980, 0]], ['k.pr>a.in', 'a.then>f.in', 'a.arr>f.arr', 'f.body>b.in', 'f.el>ds.oth', 'ds.rv>lt.a', 'lt.rv>b.c', 'b.T>d.in', 'f.el>d.tgt']) },
  check(P) {
    const W = run(P, { maxT: 0.6, keys: taps([[0.2, 'E']]) }); const e = bad(W); if (e) return e;
    const l = all(W, 'BP_Leaf');
    if (l.length === 0) return no('All the leaves disappeared, also the distant ones. Check that the distance is < 400.');
    if (l.length !== 2) return no('Leaves left: ' + l.length + ', but there should be 2 (the distant ones).');
    return ok('Three close leaves eaten, two distant ones left.');
  },
});

/* ===== 6. HUD, poziomy i zapis ===== */
lesson({
  id: 'hud', cat: 'ui', title: 'HUD — a score counter',
  goal: 'After a leaf is eaten change the text in the HUD: <b>SetText (TXT_Score)</b> to “Score: 3” and so on. Use Append.',
  input: 'WASD',
  concepts: [['HUD', 'texts on top of the game. In UE you make them in a widget (UMG).'], ['Text Block', 'a widget element with text. SetText changes its content.'], ['When to refresh?', 'only when the value changes — not every frame.']],
  examples: [
    { cap: 'The text “Score: X”.', g: g([['Score', 'int', 0]], [['v', 'VarGet', 0, 100, { v: 'Score' }], ['a', 'Append', 160, 60, { p: { a: 'Score: ' } }], ['s', 'SetText', 400, 0, { w: 'TXT_Score' }]], ['v.rv>a.b', 'a.rv>s.txt']) },
  ],
  tasks: ['Add a second text with the health of the capybara.', 'Show “You win!” when Score = 3.', 'Set the text in BeginPlay so that it says “Score: 0” from the start.'],
  hints: ['After SET Score add SetText (TXT_Score).', 'In Text = Append(“Score: ”, Score). You can connect the output pin of SET instead of a new Get.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI_MOVE(), BP_Leaf: C('leaf') }, hud: [{ w: 'TXT_Score', x: 24, y: 18, text: 'Score: 0', size: 22 }],
    level: [{ c: 'BP_Capybara', x: 150, y: 500 }, { c: 'BP_Leaf', x: 500, y: 500 }, { c: 'BP_Leaf', x: 850, y: 500 }, { c: 'BP_Leaf', x: 1200, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[['Score', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Leaf' }], ['d', 'Destroy', 560, 420], ['v', 'VarGet', 560, 600, { v: 'Score' }], ['a', 'AddI', 720, 600, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Score' }], ['ap', 'Append', 1040, 560, { p: { a: 'Score: ' } }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt', 'd.then>s.in', 'v.rv>a.a', 'a.rv>s.val']]) },
  solution: { BP_Capybara: add(MOVE(), [[['Score', 'int', 0]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Leaf' }], ['d', 'Destroy', 560, 420], ['v', 'VarGet', 560, 600, { v: 'Score' }], ['a', 'AddI', 720, 600, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Score' }], ['ap', 'Append', 1040, 560, { p: { a: 'Score: ' } }], ['t', 'SetText', 1080, 420, { w: 'TXT_Score' }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>d.in', 'c.as>d.tgt', 'd.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>t.in', 's.out>ap.b', 'ap.rv>t.txt']]) },
  check(P) {
    let mid = ''; const W = run(P, { maxT: 3, keys: hold([[0, 3, 'D']]), each: (w) => { if (w.t > 1.6 && w.t < 1.65) mid = w.hud.TXT_Score; } }); const e = bad(W); if (e) return e;
    if (W.hud.TXT_Score === 'Score: 0') return no('The text still says “Score: 0”. Add SetText after the score changes.');
    if (W.hud.TXT_Score.trim() !== 'Score: 3') return no('At the end the HUD shows “' + W.hud.TXT_Score + '”, but it should be “Score: 3”.');
    if (mid.trim() !== 'Score: 2') return no('Halfway through the HUD showed “' + mid + '” instead of “Score: 2”.');
    return ok('The HUD counts: 1, 2, 3.');
  },
});
lesson({
  id: 'gi', cat: 'ui', title: 'Open Level and Game Instance',
  goal: 'The <b>R</b> key loads the level again (<b>Open Level</b>). The attempt counter should survive the restart — move it to the <b>Game Instance</b> (variable <b>Attempts</b> in BP_GameInstance).',
  input: 'R — restart the level',
  concepts: [['Open Level', 'destroys all actors and creates the level again. Actor variables go back to their default values.'], ['Game Instance', 'an object that lives through the whole game, whatever the level. A good place for counters and checkpoints.'], ['In real UE', 'you write Get Game Instance → Cast To BP_GameInstance. Here is a shortcut: nodes marked BP_GameInstance.']],
  examples: [
    { cap: 'A variable from the Game Instance (it survives Open Level).', g: g([], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 130, { v: 'Attempts', gi: true }], ['a', 'AddI', 170, 130, { p: { b: 1 } }], ['s', 'VarSet', 300, 0, { v: 'Attempts', gi: true }]], ['b.then>s.in', 'v.rv>a.a', 'a.rv>s.val']) },
  ],
  tasks: ['Show “Best attempt: …” in the HUD from a second Game Instance variable.', 'Restart the level automatically after 5 s (Delay).', 'Check: what happens when Attempts is an ordinary variable of the capybara?'],
  hints: ['Replace the nodes of the capybara’s Attempts variable with Attempts from BP_GameInstance (action menu: search for “Attempts”).', 'BeginPlay: SET Attempts (GI) = Attempts (GI) + 1 → SetText “Attempt: ” + Attempts.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, gi: [{ name: 'Attempts', type: 'int', def: 0 }], hud: [{ w: 'TXT_Attempt', x: 24, y: 18, text: 'Attempt: ?', size: 22 }], level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([['Attempts', 'int', 0]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 160, { v: 'Attempts' }], ['a', 'AddI', 170, 160, { p: { b: 1 } }], ['s', 'VarSet', 300, 0, { v: 'Attempts' }], ['ap', 'Append', 520, 150, { p: { a: 'Attempt: ' } }], ['t', 'SetText', 560, 0, { w: 'TXT_Attempt' }], ['r', 'Key', 0, 320, { key: 'R' }], ['o', 'OpenLevel', 240, 320]], ['b.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>t.in', 's.out>ap.b', 'ap.rv>t.txt', 'r.pr>o.in']) },
  solution: { BP_Capybara: g([['Attempts', 'int', 0]], [['b', 'BeginPlay', 0, 0], ['v', 'VarGet', 0, 160, { v: 'Attempts', gi: true }], ['a', 'AddI', 170, 160, { p: { b: 1 } }], ['s', 'VarSet', 300, 0, { v: 'Attempts', gi: true }], ['ap', 'Append', 520, 150, { p: { a: 'Attempt: ' } }], ['t', 'SetText', 560, 0, { w: 'TXT_Attempt' }], ['r', 'Key', 0, 320, { key: 'R' }], ['o', 'OpenLevel', 240, 320]], ['b.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>t.in', 's.out>ap.b', 'ap.rv>t.txt', 'r.pr>o.in']) },
  check(P) {
    const W = run(P, { maxT: 1.4, keys: taps([[0.3, 'R'], [0.8, 'R']]) }); const e = bad(W); if (e) return e;
    if (W.restarts < 2) return no('The R key does not restart the level (Open Level).');
    const t = (W.hud.TXT_Attempt || '').trim();
    if (t === 'Attempt: 1') return no('After two restarts the HUD shows “Attempt: 1”. The capybara’s variable goes back to 0 at every Open Level — use Attempts from the Game Instance.');
    if (t !== 'Attempt: 3') return no('The HUD shows “' + t + '”, but after two restarts it should be “Attempt: 3”.');
    return ok('After two restarts: “Attempt: 3”. The Game Instance remembers.');
  },
});
lesson({
  id: 'save', cat: 'ui', title: 'Save Game — saving the high score',
  goal: 'The <b>E</b> key saves the high score: <b>Create Save Game Object</b> (BP_Save) → SET <b>HighScore</b> in this object = Score → <b>Save Game to Slot</b> “HighScore”. Loading at the start is already there.',
  input: 'E — save the high score',
  concepts: [['Save Game', 'an object with data to save. You create it, fill it in and save it in a slot.'], ['Slot', 'the name of the save file. The save survives closing the game.'], ['Load Game from Slot', 'loads a save. You have to cast the result (Cast To) to your save class.']],
  examples: [
    { cap: 'Loading the save at the start (already in the graph).', g: g([], [['b', 'BeginPlay', 0, 0], ['e', 'SaveExists', 0, 130, { p: { slot: 'HighScore' } }], ['br', 'Branch', 220, 0], ['l', 'LoadSlot', 430, 0, { p: { slot: 'HighScore' } }]], ['b.then>br.in', 'e.rv>br.c', 'br.T>l.in']) },
  ],
  tasks: ['Save only when Score is greater than the previous high score.', 'Add a Q key that shows “No save” if the slot is empty.', 'Also save the name of the player (String) in BP_Save.'],
  hints: ['E → Create Save Game Object (class BP_Save) → SET HighScore with the pin Target = Return Value → Save Game to Slot.', 'Save Game Object in Save Game to Slot is also the Return Value from Create. Slot Name: “HighScore”.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI() }, saveCls: { BP_Save: { vars: [{ name: 'HighScore', type: 'int', def: 0 }] } }, hud: [{ w: 'TXT_HighScore', x: 24, y: 18, text: 'High score: none', size: 22 }], level: [{ c: 'BP_Capybara', x: 800, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([['Score', 'int', 12]], [['b', 'BeginPlay', 0, 0], ['e', 'SaveExists', 0, 160, { p: { slot: 'HighScore' } }], ['br', 'Branch', 220, 0], ['l', 'LoadSlot', 430, 0, { p: { slot: 'HighScore' } }], ['c', 'Cast', 700, 0, { cls: 'BP_Save' }], ['r', 'VarGet', 760, 170, { v: 'HighScore', cls: 'BP_Save' }], ['ap', 'Append', 940, 150, { p: { a: 'High score: ' } }], ['t', 'SetText', 1000, 0, { w: 'TXT_HighScore' }], ['k', 'Key', 0, 360, { key: 'E' }], ['p', 'Print', 260, 360, { p: { s: 'Saved!' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>l.in', 'l.then>c.in', 'l.rv>c.obj', 'c.then>t.in', 'c.as>r.tgt', 'r.rv>ap.b', 'ap.rv>t.txt', 'k.pr>p.in']) },
  solution: { BP_Capybara: g([['Score', 'int', 12]], [['b', 'BeginPlay', 0, 0], ['e', 'SaveExists', 0, 160, { p: { slot: 'HighScore' } }], ['br', 'Branch', 220, 0], ['l', 'LoadSlot', 430, 0, { p: { slot: 'HighScore' } }], ['c', 'Cast', 700, 0, { cls: 'BP_Save' }], ['r', 'VarGet', 760, 170, { v: 'HighScore', cls: 'BP_Save' }], ['ap', 'Append', 940, 150, { p: { a: 'High score: ' } }], ['t', 'SetText', 1000, 0, { w: 'TXT_HighScore' }], ['k', 'Key', 0, 360, { key: 'E' }], ['cs', 'CreateSave', 200, 360, { cls: 'BP_Save' }], ['pv', 'VarGet', 260, 540, { v: 'Score' }], ['sr', 'VarSet', 460, 360, { v: 'HighScore', cls: 'BP_Save' }], ['sv', 'SaveSlot', 720, 360, { p: { slot: 'HighScore' } }], ['p', 'Print', 980, 360, { p: { s: 'Saved!' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>l.in', 'l.then>c.in', 'l.rv>c.obj', 'c.then>t.in', 'c.as>r.tgt', 'r.rv>ap.b', 'ap.rv>t.txt', 'k.pr>cs.in', 'cs.then>sr.in', 'cs.rv>sr.tgt', 'pv.rv>sr.val', 'sr.then>sv.in', 'cs.rv>sv.obj', 'sv.then>p.in']) },
  check(P) {
    const store = {};
    const W1 = run(P, { maxT: 0.6, keys: taps([[0.2, 'E']]), store }); const e = bad(W1); if (e) return e;
    if (!store['slot:HighScore']) return no('After pressing E nothing was saved in the “HighScore” slot.');
    const W2 = run(P, { maxT: 0.3, store }); const e2 = bad(W2); if (e2) return e2;
    if ((W2.hud.TXT_HighScore || '').trim() !== 'High score: 12') return no('After starting the game again the HUD shows “' + W2.hud.TXT_HighScore + '”, but it should be “High score: 12”. Do you set HighScore in the save object?');
    return ok('The high score was saved and loaded after restarting the game: 12.');
  },
});

/* ===== 7. Mechaniki gier ===== */
lesson({
  id: 'leczenie', cat: 'mech', title: 'Healing with Clamp',
  goal: 'A watermelon heals 2, but <b>Health cannot go above MaxHealth (5)</b>. Use <b>Clamp (float)</b>: Min 0, Max = MaxHealth.',
  input: 'WASD',
  concepts: [['Clamp', 'trims a value to a range. Clamp(7, 0, 5) = 5.'], ['Health bar', 'almost every game makes sure that health is between 0 and the maximum.']],
  examples: [
    { cap: 'Clamp trims the result to 0–5.', g: g([['Health', 'float', 4]], [['v', 'VarGet', 0, 0, { v: 'Health' }], ['a', 'AddF', 150, 0, { p: { b: 2 } }], ['c', 'Clamp', 300, 0, { p: { a: 0, b: 5 } }]], ['v.rv>a.a', 'a.rv>c.v']) },
  ],
  tasks: ['Print the health after every watermelon.', 'Do not eat the watermelon when health is full (Branch before Destroy).', 'Add a poisonous mushroom that takes away 3 — also with Clamp.'],
  hints: ['Insert Clamp (float) between Add and SET. Value = Health + 2, Min = 0, Max = MaxHealth.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI_MOVE(), BP_Watermelon: C('melon') }, level: [{ c: 'BP_Capybara', x: 150, y: 500 }, { c: 'BP_Watermelon', x: 550, y: 500 }, { c: 'BP_Watermelon', x: 950, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[['Health', 'float', 4], ['MaxHealth', 'float', 5]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Watermelon' }], ['v', 'VarGet', 520, 600, { v: 'Health' }], ['a', 'AddF', 680, 600, { p: { b: 2 } }], ['mz', 'VarGet', 700, 720, { v: 'MaxHealth' }], ['s', 'VarSet', 900, 420, { v: 'Health' }], ['d', 'Destroy', 1140, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'a.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  solution: { BP_Capybara: add(MOVE(), [[['Health', 'float', 4], ['MaxHealth', 'float', 5]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Watermelon' }], ['v', 'VarGet', 520, 600, { v: 'Health' }], ['a', 'AddF', 680, 600, { p: { b: 2 } }], ['mz', 'VarGet', 700, 720, { v: 'MaxHealth' }], ['cl', 'Clamp', 840, 600, { p: { a: 0 } }], ['s', 'VarSet', 900, 420, { v: 'Health' }], ['d', 'Destroy', 1140, 420]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>a.a', 'a.rv>cl.v', 'mz.rv>cl.b', 'cl.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  check(P) {
    const W = run(P, { maxT: 2.4, keys: hold([[0, 2.4, 'D']]) }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Capybara'), z = k ? k.vars.Health : 0;
    if (all(W, 'BP_Watermelon').length) return no('The capybara did not eat both watermelons.');
    if (z > 5.001) return no('Health = ' + z + ' — more than the maximum of 5. Use Clamp.');
    if (!near(z, 5, 0.01)) return no('Health = ' + z + ', but it should be 5.');
    return ok('Health 4 → 5 → 5: it does not go above the maximum.');
  },
});
lesson({
  id: 'cooldown', cat: 'mech', title: 'A dash with a cooldown',
  goal: 'Space makes a dash to the right (<b>Launch Character</b>, 1500 cm/s), but then you have to wait <b>1.5 s</b>. Use the <b>CanDash</b> variable, Branch and Delay.',
  input: 'WASD, Space — dash',
  concepts: [['Cooldown', 'after use, the ability is blocked for a moment.'], ['Launch Character', 'gives the character speed. Character Movement then slows it down.'], ['Pattern', 'Branch(Can?) → action → SET Can = false → Delay → SET Can = true.']],
  examples: [
    { cap: 'A shot with a 0.5 s pause.', g: g([['CanShoot', 'bool', true]], [['k', 'Key', 0, 0, { key: 'F' }], ['v', 'VarGet', 0, 140, { v: 'CanShoot' }], ['b', 'Branch', 200, 0], ['p', 'Print', 400, 0, { p: { s: 'Bang!' } }], ['s', 'VarSet', 620, 0, { v: 'CanShoot', p: { val: false } }], ['d', 'Delay', 860, 0, { p: { d: 0.5 } }], ['s2', 'VarSet', 1060, 0, { v: 'CanShoot', p: { val: true } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>p.in', 'p.then>s.in', 's.then>d.in', 'd.then>s2.in']) },
  ],
  tasks: ['A dash in the direction the capybara is facing (movement direction).', 'Show “Dash ready” / “Charging…” in the HUD.', 'Add a second, shorter cooldown for the jump.'],
  hints: ['Space → Branch(CanDash) → Launch Character (1500, 0, 0) → SET CanDash false.', 'Then Delay 1.5 → SET CanDash true.'],
  scene: { view: 'grid', classes: { BP_Capybara: KAPI_MOVE() }, level: [{ c: 'BP_Capybara', x: 150, y: 500 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[['CanDash', 'bool', true]], [['k', 'Key', 0, 420, { key: 'SpaceBar' }], ['v', 'VarGet', 0, 580, { v: 'CanDash' }], ['l', 'Launch', 480, 420, { p: { v: [1500, 0, 0] } }]], ['k.pr>l.in']]) },
  solution: { BP_Capybara: add(MOVE(), [[['CanDash', 'bool', true]], [['k', 'Key', 0, 420, { key: 'SpaceBar' }], ['v', 'VarGet', 0, 580, { v: 'CanDash' }], ['b', 'Branch', 240, 420], ['l', 'Launch', 480, 420, { p: { v: [1500, 0, 0] } }], ['s', 'VarSet', 760, 420, { v: 'CanDash', p: { val: false } }], ['d', 'Delay', 1000, 420, { p: { d: 1.5 } }], ['s2', 'VarSet', 1220, 420, { v: 'CanDash', p: { val: true } }]], ['k.pr>b.in', 'v.rv>b.c', 'b.T>l.in', 'l.then>s.in', 's.then>d.in', 'd.then>s2.in']]) },
  check(P) {
    const W = run(P, { maxT: 2.6, keys: taps([[0.1, 'SpaceBar'], [0.4, 'SpaceBar'], [0.7, 'SpaceBar'], [1.0, 'SpaceBar'], [1.9, 'SpaceBar']]) }); const e = bad(W); if (e) return e;
    const d = W.events.filter(x => x.k === 'dash');
    if (!d.length) return no('Space does not make a dash.');
    const early = d.filter(x => x.t < 1.5).length;
    if (early > 1) return no('Dashes in the first second: ' + early + ', but there should be one — add a cooldown.');
    if (!d.some(x => x.t > 1.8)) return no('After 1.5 s the dash should work again. Do you set CanDash to true after Delay?');
    return ok('One dash, a pause, then a dash again.');
  },
});
lesson({
  id: 'poscig', cat: 'mech', title: 'Chase — simple AI',
  goal: 'In <b>BP_Caiman</b>: if the capybara is <b>closer than 500 cm</b>, the caiman walks towards it at 200 cm/s. Farther away — it stands still.',
  concepts: [['Get Player Pawn', 'a reference to the player’s character.'], ['Get Unit Direction', 'the direction from one point to another as a vector of length 1.'], ['Sight range', 'a distance condition is the basis of almost every AI.']],
  examples: [
    { cap: 'Direction to the player.', g: g([], [['a', 'GetLoc', 0, 0], ['p', 'Player', 0, 120], ['b', 'GetLoc', 160, 120], ['d', 'Dir', 340, 30]], ['a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to']) },
  ],
  tasks: ['The caiman runs away when the capybara is closer than 200 (reversed direction).', 'Change the speed to a variable and make the caiman faster over time.', 'Add a second range: up close the caiman deals damage.'],
  hints: ['After Event Tick insert a Branch with the condition: Get Distance To (Other Actor = Get Player Pawn) < 500.', 'True → the existing Add Actor World Offset.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI(), BP_Caiman: C('caiman') }, level: [{ c: 'BP_Capybara', x: 800, y: 500 }, { c: 'BP_Caiman', x: 1150, y: 500 }, { c: 'BP_Caiman', x: 150, y: 150 }] },
  edit: ['BP_Caiman'],
  starter: { BP_Caiman: g([], [['t', 'Tick', 0, 0], ['a', 'GetLoc', 0, 160], ['p', 'Player', 0, 300], ['b', 'GetLoc', 170, 300], ['d', 'Dir', 340, 180], ['m', 'MulVF', 560, 160, { p: { b: 200 } }], ['m2', 'MulVF', 720, 160], ['o', 'AddOffset', 900, 0]], ['t.then>o.in', 'a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d']) },
  solution: { BP_Caiman: g([], [['t', 'Tick', 0, 0], ['a', 'GetLoc', 0, 160], ['p', 'Player', 0, 300], ['b', 'GetLoc', 170, 300], ['d', 'Dir', 340, 180], ['m', 'MulVF', 560, 160, { p: { b: 200 } }], ['m2', 'MulVF', 720, 160], ['ds', 'Dist', 300, 420], ['lt', 'Lt', 500, 420, { p: { b: 500 } }], ['br', 'Branch', 640, 0], ['o', 'AddOffset', 900, 0]], ['t.then>br.in', 'p.rv>ds.oth', 'ds.rv>lt.a', 'lt.rv>br.c', 'br.T>o.in', 'a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d']) },
  check(P) {
    const W = run(P, { maxT: 1 }); const e = bad(W); if (e) return e;
    const k = all(W, 'BP_Caiman'), nearK = k.find(a => a.x > 700), farK = k.find(a => a.x < 700);
    if (!nearK || nearK.x > 1100) return no('The close caiman (350 cm from the capybara) did not move. It should chase.');
    if (!farK || Math.hypot(farK.x - 150, farK.y - 150) > 5) return no('The distant caiman (about 730 cm) also walks to the capybara. It should chase only from less than 500.');
    return ok('The close caiman chases, the distant one stands still.');
  },
});
lesson({
  id: 'losowanie', cat: 'mech', title: 'Random loot',
  goal: 'The <b>E</b> key opens a chest: with a <b>10%</b> chance a gem (BP_Gem) drops, otherwise a coin (BP_Coin). Use <b>Random Bool with Weight</b>.',
  input: 'E — open the chest',
  concepts: [['Random Bool with Weight', 'returns true with a given probability: 0.1 = 10%.'], ['Loot table', 'rare things have a small chance — most games with rewards work this way.']],
  examples: [
    { cap: 'A coin toss: 50%.', g: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['r', 'RandB', 0, 140, { p: { w: 0.5 } }], ['b', 'Branch', 220, 0], ['o', 'Print', 440, -40, { p: { s: 'Heads' } }], ['x', 'Print', 440, 90, { p: { s: 'Tails' } }]], ['k.pr>b.in', 'r.rv>b.c', 'b.T>o.in', 'b.F>x.in']) },
  ],
  tasks: ['Add a third, legendary drop with a 1% chance.', 'Count in variables how many gems and coins dropped.', 'Make a “guarantee”: after 10 coins in a row always a gem.'],
  hints: ['Set the Branch condition to Random Bool with Weight with Weight = 0.1.', 'True → Spawn BP_Gem, False → Spawn BP_Coin.'],
  scene: { view: 'meadow', classes: { BP_Capybara: KAPI(), BP_Gem: C('gem', { coll: 'none' }), BP_Coin: C('coin', { coll: 'none' }) }, level: [{ c: 'BP_Capybara', x: 800, y: 600 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['r', 'RandB', 0, 160, { p: { w: 0.5 } }], ['b', 'Branch', 240, 0], ['g', 'Spawn', 480, -60, { cls: 'BP_Gem', p: { loc: [760, 400, 0] } }], ['m', 'Spawn', 480, 120, { cls: 'BP_Coin', p: { loc: [840, 400, 0] } }]], ['k.pr>b.in', 'r.rv>b.c', 'b.T>g.in', 'b.F>m.in']) },
  solution: { BP_Capybara: g([], [['k', 'Key', 0, 0, { key: 'E' }], ['r', 'RandB', 0, 160, { p: { w: 0.1 } }], ['b', 'Branch', 240, 0], ['g', 'Spawn', 480, -60, { cls: 'BP_Gem', p: { loc: [760, 400, 0] } }], ['m', 'Spawn', 480, 120, { cls: 'BP_Coin', p: { loc: [840, 400, 0] } }]], ['k.pr>b.in', 'r.rv>b.c', 'b.T>g.in', 'b.F>m.in']) },
  check(P) {
    const W = run(P, { maxT: 40, keys: (t) => ({ E: Math.floor(t * 10) % 2 === 0 }), seed: 11 }); const e = bad(W); if (e) return e;
    const sp = W.events.filter(x => x.k === 'spawn'), gem = sp.filter(x => W.actors.find(a => a.id === x.id && a.cls === 'BP_Gem')).length, n = sp.length;
    if (n < 100) return no('The chest opened only this many times: ' + n + ' — does E create loot?');
    const pct = gem / n * 100;
    if (pct < 4 || pct > 18) return no('Out of ' + n + ' openings the gem dropped ' + gem + ' times (' + pct.toFixed(0) + '%). It should be about 10%.');
    return ok('Out of ' + n + ' openings the gem dropped ' + gem + ' times (' + pct.toFixed(0) + '%).');
  },
});

/* ===== 8. Prototyp: platformówka ===== */
const PF_LEVEL = [
  { c: 'BP_Ground', x: 300, y: 950, w: 600, h: 100 }, { c: 'BP_Ground', x: 1250, y: 950, w: 700, h: 100 },
  { c: 'BP_Ground', x: 760, y: 800, w: 240, h: 40 },
];
lesson({
  id: 'pf-ruch', cat: 'plat', title: 'Platformer: walking and jumping',
  goal: 'A side view: the <b>Z</b> axis is up. Walking with A/D already works. Add a jump: <b>Space Bar → Jump</b>. Character Movement adds gravity by itself.',
  input: 'A/D — walk, Space — jump',
  concepts: [['Side view', 'in a platformer the character walks along X and jumps along Z (up).'], ['Jump', 'a character node: it jumps only when standing on the ground — you do not need to check this.'], ['Is Falling', 'whether the character is in the air — useful for animations and a double jump.']],
  examples: [
    { cap: 'A jump after pressing Space.', g: g([], [['k', 'Key', 0, 0, { key: 'SpaceBar' }], ['j', 'Jump', 240, 0]], ['k.pr>j.in']) },
    { cap: 'A message in the air.', g: g([], [['t', 'Tick', 0, 0], ['f', 'IsFalling', 0, 130], ['b', 'Branch', 220, 0]], ['t.then>b.in', 'f.rv>b.c']) },
  ],
  tasks: ['Jump over the gap to the right side of the map.', 'Add a Shift key — a higher jump with Launch Character.', 'Print “Landing!” when Is Falling changes from true to false.'],
  hints: ['Add the Space Bar (Pressed) key event and connect it to the Jump node.'],
  scene: { view: 'side', classes: { BP_Capybara: KAPI({ move: 'side', speed: 450, jumpZ: 820 }), BP_Ground: C('ground', { coll: 'block' }), BP_Flag: C('flag') }, level: PF_LEVEL.concat([{ c: 'BP_Capybara', x: 150, y: 850 }, { c: 'BP_Flag', x: 1450, y: 852 }]) },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: g([], [['ax', 'Axis', 0, 0, { axis: 'MoveRight' }], ['mx', 'MoveInput', 300, 0, { p: { dir: [1, 0, 0] } }]], ['ax.then>mx.in', 'ax.val>mx.sc']) },
  solution: { BP_Capybara: MOVE_SIDE() },
  check(P) {
    let maxUp = 0, base = null;
    const W = run(P, { maxT: 1.6, keys: taps([[0.5, 'SpaceBar']]), each: (w) => { const a = one(w, 'BP_Capybara'); if (!a) return; if (w.t < 0.45) base = a.y; else if (base != null) maxUp = Math.max(maxUp, base - a.y); } }); const e = bad(W); if (e) return e;
    if (maxUp < 80) return no('After Space the capybara jumped only ' + r0(maxUp) + ' cm. Add Space Bar → Jump.');
    const a = one(W, 'BP_Capybara'); if (!a || a.mv.falling) return no('The capybara did not land after the jump.');
    const W2 = run(P, { maxT: 3.2, keys: (t) => ({ D: true, SpaceBar: (t > 0.6 && t < 0.68) || (t > 1.5 && t < 1.58) }) }); const e2 = bad(W2); if (e2) return e2;
    const b = one(W2, 'BP_Capybara'); if (!b || b.x < 1100) return no('The jump works (' + r0(maxUp) + ' cm), but the capybara did not jump over the gap.');
    return ok('A jump of ' + r0(maxUp) + ' cm, a landing and crossing the gap.');
  },
});
lesson({
  id: 'pf-checkpoint', cat: 'plat', title: 'Platformer: checkpoint',
  goal: 'Touching the flag saves a checkpoint in the <b>Game Instance</b> (HasCheckpoint = true, Checkpoint = position of the flag). Spikes restart the level. In <b>BeginPlay</b>: if HasCheckpoint — move the capybara to Checkpoint.',
  input: 'A/D, Space',
  concepts: [['Checkpoint', 'the point you start from after you fail.'], ['Why the Game Instance?', 'Open Level clears the variables of actors, but the Game Instance stays.'], ['Cast Failed', 'if it is not the flag, we check the next class (spikes).']],
  examples: [
    { cap: 'Saving the position of the flag in the Game Instance.', g: g([], [['c', 'Cast', 0, 0, { cls: 'BP_Flag' }], ['l', 'GetLoc', 0, 150], ['s', 'VarSet', 300, 0, { v: 'Checkpoint', gi: true }]], ['c.then>s.in', 'c.as>l.tgt', 'l.rv>s.val']) },
  ],
  tasks: ['Show “Checkpoint!” in the HUD for 2 seconds.', 'Add a death counter in the Game Instance.', 'Make a second flag farther along the map.'],
  hints: ['After Cast To BP_Flag: SET HasCheckpoint (true) → SET Checkpoint = Get Actor Location(As BP_Flag).', 'BeginPlay → Branch(HasCheckpoint) → True → Set Actor Location(Checkpoint).'],
  scene: { view: 'side', gi: [{ name: 'HasCheckpoint', type: 'bool', def: false }, { name: 'Checkpoint', type: 'vector', def: [0, 0, 0] }],
    classes: { BP_Capybara: KAPI({ move: 'side', speed: 450, jumpZ: 820 }), BP_Ground: C('ground', { coll: 'block' }), BP_Flag: C('flag'), BP_Spikes: C('spikes') },
    level: [{ c: 'BP_Ground', x: 800, y: 950, w: 1600, h: 100 }, { c: 'BP_Flag', x: 600, y: 852 }, { c: 'BP_Spikes', x: 1100, y: 880 }, { c: 'BP_Capybara', x: 150, y: 850 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE_SIDE(), [[], [['o', 'Overlap', 0, 380], ['cf', 'Cast', 260, 380, { cls: 'BP_Flag' }], ['ck', 'Cast', 560, 520, { cls: 'BP_Spikes' }], ['ol', 'OpenLevel', 860, 520], ['b', 'BeginPlay', 0, 760]], ['o.then>cf.in', 'o.other>cf.obj', 'cf.fail>ck.in', 'o.other>ck.obj', 'ck.then>ol.in']]) },
  solution: { BP_Capybara: add(MOVE_SIDE(), [[], [['o', 'Overlap', 0, 380], ['cf', 'Cast', 260, 380, { cls: 'BP_Flag' }], ['s1', 'VarSet', 560, 300, { v: 'HasCheckpoint', gi: true, p: { val: true } }], ['fl', 'GetLoc', 600, 420], ['s2', 'VarSet', 820, 300, { v: 'Checkpoint', gi: true }], ['ck', 'Cast', 560, 520, { cls: 'BP_Spikes' }], ['ol', 'OpenLevel', 860, 520], ['b', 'BeginPlay', 0, 760], ['m', 'VarGet', 0, 880, { v: 'HasCheckpoint', gi: true }], ['br', 'Branch', 240, 760], ['cp', 'VarGet', 260, 900, { v: 'Checkpoint', gi: true }], ['sl', 'SetLoc', 480, 760]],
    ['o.then>cf.in', 'o.other>cf.obj', 'cf.then>s1.in', 's1.then>s2.in', 'cf.as>fl.tgt', 'fl.rv>s2.val', 'cf.fail>ck.in', 'o.other>ck.obj', 'ck.then>ol.in', 'b.then>br.in', 'm.rv>br.c', 'br.T>sl.in', 'cp.rv>sl.loc']]) },
  check(P) {
    let restartX = null;
    const W = run(P, { maxT: 3.6, keys: (t) => ({ D: t < 2.6 }), each: (w) => { if (w.restarts === 1 && restartX == null) { const a = one(w, 'BP_Capybara'); if (a) restartX = a.x; } } }); const e = bad(W); if (e) return e;
    if (!W.restarts) return no('The capybara stepped on the spikes, but the level did not restart.');
    if (!W.gi.HasCheckpoint) return no('After touching the flag HasCheckpoint in the Game Instance is still false.');
    if (restartX == null || Math.abs(restartX - 600) > 40) return no('After the restart the capybara appeared at X = ' + r0(restartX || 150) + ', but it should be at the flag (X = 600). Add Set Actor Location in BeginPlay.');
    return ok('After the spikes the capybara goes back to the flag at X = ' + r0(restartX) + '.');
  },
});

/* ===== 9. Prototyp: bullet hell ===== */
const POCISK = () => C('bullet', { vars: [{ name: 'Direction', type: 'vector', def: [1, 0, 0], spawn: true }],
  graph: g([['Direction', 'vector', [1, 0, 0], { spawn: true }]], [['t', 'Tick', 0, 0], ['k', 'VarGet', 0, 150, { v: 'Direction' }], ['m', 'MulVF', 180, 150, { p: { b: 320 } }], ['m2', 'MulVF', 340, 120], ['o', 'AddOffset', 520, 0], ['b', 'BeginPlay', 0, 300], ['d', 'Delay', 220, 300, { p: { d: 4 } }], ['x', 'Destroy', 440, 300]],
    ['t.then>o.in', 'k.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d', 'b.then>d.in', 'd.then>x.in']) });
lesson({
  id: 'bh-wzor', cat: 'bh', title: 'Bullet hell: a ring of bullets',
  goal: 'Every second the boss fires <b>12 bullets in a circle</b>. In a For Loop (0–11) set the <b>Direction</b> pin to the vector (cos(Index × 30°), sin(Index × 30°), 0).',
  concepts: [['Expose on Spawn', 'a class variable shows up as a pin in SpawnActor — you can set it when creating the actor.'], ['Sin and Cos', 'turn an angle into a direction. 360° / 12 bullets = 30° apart.'], ['Bullet pattern', 'the heart of the bullet hell genre: a loop + an angle.']],
  examples: [
    { cap: 'A direction from an angle (in degrees).', g: g([], [['f', 'ForLoop', 0, 0, { p: { a: 0, b: 11 } }], ['m', 'MulF', 240, 100, { p: { b: 30 } }], ['c', 'CosD', 380, 60], ['s', 'SinD', 380, 140], ['v', 'MakeVec', 500, 80]], ['f.i>m.a', 'm.rv>c.a', 'm.rv>s.a', 'c.rv>v.x', 's.rv>v.y']) },
  ],
  tasks: ['Make 24 bullets every 15°.', 'Rotate the ring: add Get Game Time × 40 to the angle.', 'Fire a ring and a spiral in turns (FlipFlop).'],
  hints: ['Connect Index × 30 to Cos (Degrees) and Sin (Degrees). The results go to X and Y in Make Vector.', 'Connect Make Vector to the Direction pin in SpawnActor BP_Bullet.'],
  scene: { view: 'arena', classes: { BP_Boss: C('boss', { coll: 'none' }), BP_Bullet: POCISK() }, level: [{ c: 'BP_Boss', x: 800, y: 500 }] },
  edit: ['BP_Boss'],
  starter: { BP_Boss: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 220, 0, { p: { fn: 'Volley', t: 1, loop: true } }], ['c', 'Custom', 0, 220, { name: 'Volley' }], ['f', 'ForLoop', 220, 220, { p: { a: 0, b: 11 } }], ['l', 'GetLoc', 300, 420], ['s', 'Spawn', 720, 220, { cls: 'BP_Bullet' }]], ['b.then>t.in', 'c.then>f.in', 'f.body>s.in', 'l.rv>s.loc']) },
  solution: { BP_Boss: g([], [['b', 'BeginPlay', 0, 0], ['t', 'SetTimer', 220, 0, { p: { fn: 'Volley', t: 1, loop: true } }], ['c', 'Custom', 0, 220, { name: 'Volley' }], ['f', 'ForLoop', 220, 220, { p: { a: 0, b: 11 } }], ['l', 'GetLoc', 300, 420], ['m', 'MulF', 300, 520, { p: { b: 30 } }], ['co', 'CosD', 440, 500], ['si', 'SinD', 440, 570], ['v', 'MakeVec', 540, 480], ['s', 'Spawn', 720, 220, { cls: 'BP_Bullet' }]], ['b.then>t.in', 'c.then>f.in', 'f.body>s.in', 'l.rv>s.loc', 'f.i>m.a', 'm.rv>co.a', 'm.rv>si.a', 'co.rv>v.x', 'si.rv>v.y', 'v.rv>s.v_Direction']) },
  check(P) {
    const W = run(P, { maxT: 1.5 }); const e = bad(W); if (e) return e;
    const b = all(W, 'BP_Bullet');
    if (b.length < 12) return no('Bullets after 1.5 s: ' + b.length + ', but there should be at least 12.');
    const ang = new Set(b.map(a => Math.round(Math.atan2(a.vars.Direction.y, a.vars.Direction.x) * 180 / Math.PI / 5) * 5));
    if (ang.size < 10) return no('The number of different directions the bullets fly in is only ' + ang.size + '. Each of the 12 should fly at a different angle (every 30°).');
    return ok('12 bullets fly out; number of directions: ' + ang.size + ' — a full ring.');
  },
});
lesson({
  id: 'bh-unik', cat: 'bh', title: 'Bullet hell: invincible after a hit',
  goal: 'After a hit the capybara loses 1 of its <b>Lives</b> and is invincible for <b>1 second</b> (<b>Invincible</b> = true), so further bullets do not take lives.',
  input: 'WASD',
  concepts: [['Invincibility frames', 'after a hit the player has a moment of protection — without it three bullets at once would kill them right away.'], ['NOT', 'reverses a Boolean: “if it is NOT invincible”.']],
  examples: [
    { cap: 'Blinking while invincible.', g: g([], [['t', 'Tick', 0, 0], ['f', 'FlipFlop', 220, 0], ['a', 'SetHidden', 420, -50, { p: { h: true } }], ['b', 'SetHidden', 420, 110, { p: { h: false } }]], ['t.then>f.in', 'f.A>a.in', 'f.B>b.in']) },
  ],
  tasks: ['The capybara blinks while it is invincible.', 'Show the lives in the HUD as hearts.', 'After losing all lives restart the level.'],
  hints: ['After Cast To BP_Bullet insert a Branch with the condition NOT Invincible.', 'True → SET Lives − 1 → SET Invincible true → Destroy the bullet → Delay 1 → SET Invincible false.'],
  scene: { view: 'arena', classes: { BP_Capybara: KAPI_MOVE(), BP_Bullet: POCISK() },
    level: [{ c: 'BP_Capybara', x: 800, y: 500 }, { c: 'BP_Bullet', x: 790, y: 495 }, { c: 'BP_Bullet', x: 810, y: 510 }, { c: 'BP_Bullet', x: 800, y: 490 }, { c: 'BP_Bullet', x: 300, y: 500, vars: { Direction: { x: 1, y: 0, z: 0 } } }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[['Lives', 'int', 3], ['Invincible', 'bool', false]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Bullet' }], ['v', 'VarGet', 560, 600, { v: 'Lives' }], ['m', 'SubI', 720, 600, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Lives' }], ['d', 'Destroy', 1040, 420], ['n', 'VarGet', 300, 620, { v: 'Invincible' }]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'v.rv>m.a', 'm.rv>s.val', 's.then>d.in', 'c.as>d.tgt']]) },
  solution: { BP_Capybara: add(MOVE(), [[['Lives', 'int', 3], ['Invincible', 'bool', false]], [['o', 'Overlap', 0, 420], ['c', 'Cast', 260, 420, { cls: 'BP_Bullet' }], ['n', 'VarGet', 300, 620, { v: 'Invincible' }], ['no', 'Not', 460, 620], ['br', 'Branch', 560, 420], ['v', 'VarGet', 560, 700, { v: 'Lives' }], ['m', 'SubI', 720, 700, { p: { b: 1 } }], ['s', 'VarSet', 800, 420, { v: 'Lives' }], ['s1', 'VarSet', 1040, 420, { v: 'Invincible', p: { val: true } }], ['d', 'Destroy', 1280, 420], ['dl', 'Delay', 1500, 420, { p: { d: 1 } }], ['s2', 'VarSet', 1700, 420, { v: 'Invincible', p: { val: false } }]],
    ['o.then>c.in', 'o.other>c.obj', 'c.then>br.in', 'n.rv>no.a', 'no.rv>br.c', 'br.T>s.in', 'v.rv>m.a', 'm.rv>s.val', 's.then>s1.in', 's1.then>d.in', 'c.as>d.tgt', 'd.then>dl.in', 'dl.then>s2.in']]) },
  check(P) {
    let z1 = null; const W = run(P, { maxT: 2.5, each: (w) => { const k = one(w, 'BP_Capybara'); if (k && w.t > 0.3 && z1 == null) z1 = k.vars.Lives; } }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Capybara'), z = k ? k.vars.Lives : -9;
    if (z1 !== 2) return no('Lives taken by three bullets at once: ' + (3 - z1) + '. After a hit the capybara should be invincible for 1 s — take only 1.');
    if (z !== 1) return no('The bullet that arrived after 1.6 s should take another life (Lives = 1), but the value is ' + z + '. Do you turn invincibility off after Delay?');
    return ok('The volley took 1 life and the later bullet took another. Lives = 1.');
  },
});

/* ===== 10. Prototyp: bullet heaven ===== */
const NIETOPERZ = () => C('bat', { graph: g([], [['t', 'Tick', 0, 0], ['a', 'GetLoc', 0, 150], ['p', 'Player', 0, 280], ['b', 'GetLoc', 160, 280], ['d', 'Dir', 320, 170], ['m', 'MulVF', 520, 150, { p: { b: 60 } }], ['m2', 'MulVF', 680, 150], ['o', 'AddOffset', 860, 0]], ['t.then>o.in', 'a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d']) });
const STRZALA = () => C('orb', { vars: [{ name: 'Direction', type: 'vector', def: [1, 0, 0], spawn: true }],
  graph: g([['Direction', 'vector', [1, 0, 0], { spawn: true }]], [['t', 'Tick', 0, 0], ['k', 'VarGet', 0, 150, { v: 'Direction' }], ['m', 'MulVF', 180, 150, { p: { b: 900 } }], ['m2', 'MulVF', 340, 120], ['o', 'AddOffset', 520, 0], ['ov', 'Overlap', 0, 300], ['c', 'Cast', 260, 300, { cls: 'BP_Bat' }], ['x', 'Destroy', 540, 300], ['y', 'Destroy', 780, 300], ['b', 'BeginPlay', 0, 480], ['d', 'Delay', 220, 480, { p: { d: 2 } }], ['z', 'Destroy', 440, 480]],
    ['t.then>o.in', 'k.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>o.d', 'ov.then>c.in', 'ov.other>c.obj', 'c.then>x.in', 'c.as>x.tgt', 'x.then>y.in', 'b.then>d.in', 'd.then>z.in']) });
lesson({
  id: 'bv-auto', cat: 'bv', title: 'Bullet heaven: automatic shooting',
  goal: 'The capybara shoots by itself every 0.4 s at the <b>nearest bat</b>: Get All Actors Of Class → <b>Find Nearest Actor</b> → direction from <b>Get Unit Direction</b>. Shoot only when the target <b>Is Valid</b>.',
  input: 'WASD — dodge',
  concepts: [['Bullet heaven', 'a genre where the character shoots by itself and the player only moves (like survivor games).'], ['Find Nearest Actor', 'picks the actor closest to the Origin point from an array.'], ['Is Valid', 'protects against the Accessed None error when there are no more bats.']],
  examples: [
    { cap: 'The nearest bat.', g: g([], [['a', 'GetAll', 0, 0, { cls: 'BP_Bat' }], ['l', 'GetLoc', 0, 160], ['n', 'Nearest', 260, 100]], ['l.rv>n.org', 'a.arr>n.arr']) },
  ],
  tasks: ['Shoot every 0.2 s once 10 crystals are collected.', 'Shoot two bullets at once (the second slightly rotated).', 'Shoot only at targets closer than 600 cm.'],
  hints: ['Get All Actors Of Class (BP_Bat) → Find Nearest Actor (Origin = Get Actor Location, Actors to Check = Out Actors).', 'Branch(Is Valid(Return Value)) → SpawnActor BP_Arrow, Direction = Get Unit Direction(from the capybara to the target).'],
  scene: { view: 'arena', classes: { BP_Capybara: KAPI_MOVE(), BP_Bat: NIETOPERZ(), BP_Arrow: STRZALA() },
    level: [{ c: 'BP_Capybara', x: 800, y: 500 }, { c: 'BP_Bat', x: 1300, y: 500 }, { c: 'BP_Bat', x: 300, y: 480 }, { c: 'BP_Bat', x: 820, y: 120 }, { c: 'BP_Bat', x: 760, y: 900 }, { c: 'BP_Bat', x: 300, y: 150 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['t', 'SetTimer', 220, 420, { p: { fn: 'Shoot', t: 0.4, loop: true } }], ['c', 'Custom', 0, 640, { name: 'Shoot' }], ['l', 'GetLoc', 400, 840], ['s', 'Spawn', 760, 640, { cls: 'BP_Arrow', p: { v_Direction: [1, 0, 0] } }]], ['b.then>t.in', 'c.then>s.in', 'l.rv>s.loc']]) },
  solution: { BP_Capybara: add(MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['t', 'SetTimer', 220, 420, { p: { fn: 'Shoot', t: 0.4, loop: true } }], ['c', 'Custom', 0, 640, { name: 'Shoot' }], ['a', 'GetAll', 200, 640, { cls: 'BP_Bat' }], ['l', 'GetLoc', 0, 860], ['n', 'Nearest', 200, 920], ['iv', 'IsValid', 470, 790], ['br', 'Branch', 520, 640], ['nl', 'GetLoc', 470, 1010], ['d', 'Dir', 650, 930], ['s', 'Spawn', 760, 640, { cls: 'BP_Arrow', p: { v_Direction: [1, 0, 0] } }]],
    ['b.then>t.in', 'c.then>a.in', 'a.then>br.in', 'l.rv>n.org', 'a.arr>n.arr', 'n.rv>iv.obj', 'iv.rv>br.c', 'br.T>s.in', 'l.rv>s.loc', 'n.rv>nl.tgt', 'l.rv>d.from', 'nl.rv>d.to', 'd.rv>s.v_Direction']]) },
  check(P) {
    const W = run(P, { maxT: 6 }); const e = bad(W); if (e) return e;
    const left = all(W, 'BP_Bat').length;
    if (left >= 4) return no('Bats left after 6 s: ' + left + ' of 5. The capybara shoots only one way — aim at the nearest one.');
    if (left > 0) return no('Bats still left: ' + left + '.');
    return ok('All 5 bats hit on every side — and no Accessed None error when they ran out.');
  },
});
lesson({
  id: 'bv-magnes', cat: 'bv', title: 'Bullet heaven: crystal magnet',
  goal: 'In <b>BP_Crystal</b>: when the capybara is <b>closer than 350 cm</b>, the crystal flies to it at <b>500 cm/s</b>. Collecting (XP + 1) already works.',
  concepts: [['Magnet', 'items fly to the player by themselves — this makes collecting pleasant.'], ['Variable of another actor', 'the crystal adds XP to the capybara with SET XP and Target.']],
  examples: [
    { cap: 'Moving towards the player at a speed of 500.', g: g([], [['a', 'GetLoc', 0, 0], ['p', 'Player', 0, 120], ['b', 'GetLoc', 160, 120], ['d', 'Dir', 330, 30], ['m', 'MulVF', 520, 30, { p: { b: 500 } }]], ['a.rv>d.from', 'p.rv>b.tgt', 'b.rv>d.to', 'd.rv>m.a']) },
  ],
  tasks: ['Increase the range of the magnet with the level of the character.', 'Make the crystal faster the closer it is.', 'Print “New level!” every 5 XP.'],
  hints: ['Event Tick → Branch(Get Distance To(Get Player Pawn) < 350) → Add Actor World Offset.', 'Delta Location = Get Unit Direction(crystal → player) × 500 × Delta Seconds.'],
  scene: { view: 'arena', classes: { BP_Capybara: KAPI_MOVE({ vars: [{ name: 'XP', type: 'int', def: 0 }], graph: add(MOVE(), [[['XP', 'int', 0]], [], []]) }), BP_Crystal: C('gem') },
    level: [{ c: 'BP_Capybara', x: 800, y: 500 }, { c: 'BP_Crystal', x: 1050, y: 500 }, { c: 'BP_Crystal', x: 800, y: 260 }, { c: 'BP_Crystal', x: 600, y: 700 }, { c: 'BP_Crystal', x: 200, y: 150 }, { c: 'BP_Crystal', x: 1450, y: 880 }] },
  edit: ['BP_Crystal'],
  starter: { BP_Crystal: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Capybara' }], ['x', 'VarGet', 520, 160, { v: 'XP', cls: 'BP_Capybara' }], ['a', 'AddI', 700, 160, { p: { b: 1 } }], ['s', 'VarSet', 760, 0, { v: 'XP', cls: 'BP_Capybara' }], ['d', 'Destroy', 1020, 0], ['t', 'Tick', 0, 320]], ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'c.as>x.tgt', 'x.rv>a.a', 'a.rv>s.val', 'c.as>s.tgt', 's.then>d.in']) },
  solution: { BP_Crystal: g([], [['o', 'Overlap', 0, 0], ['c', 'Cast', 260, 0, { cls: 'BP_Capybara' }], ['x', 'VarGet', 520, 160, { v: 'XP', cls: 'BP_Capybara' }], ['a', 'AddI', 700, 160, { p: { b: 1 } }], ['s', 'VarSet', 760, 0, { v: 'XP', cls: 'BP_Capybara' }], ['d', 'Destroy', 1020, 0], ['t', 'Tick', 0, 320], ['p', 'Player', 0, 480], ['ds', 'Dist', 180, 480], ['lt', 'Lt', 380, 480, { p: { b: 350 } }], ['br', 'Branch', 260, 320], ['la', 'GetLoc', 420, 600], ['lb', 'GetLoc', 420, 700], ['dr', 'Dir', 600, 620], ['m', 'MulVF', 780, 620, { p: { b: 500 } }], ['m2', 'MulVF', 940, 600], ['ao', 'AddOffset', 1000, 320]],
    ['o.then>c.in', 'o.other>c.obj', 'c.then>s.in', 'c.as>x.tgt', 'x.rv>a.a', 'a.rv>s.val', 'c.as>s.tgt', 's.then>d.in', 't.then>br.in', 'p.rv>ds.oth', 'ds.rv>lt.a', 'lt.rv>br.c', 'br.T>ao.in', 'p.rv>lb.tgt', 'la.rv>dr.from', 'lb.rv>dr.to', 'dr.rv>m.a', 'm.rv>m2.a', 't.dt>m2.b', 'm2.rv>ao.d']) },
  check(P) {
    const W = run(P, { maxT: 2 }); const e = bad(W); if (e) return e;
    const k = one(W, 'BP_Capybara'), xp = k ? k.vars.XP : 0, left = all(W, 'BP_Crystal').length;
    if (xp === 0) return no('The capybara stands still and has not collected any crystal — the close crystals should fly to it.');
    if (left < 2) return no('Crystals from the other end of the arena flew in too. The magnet should work only up to 350 cm.');
    if (xp !== 3) return no('XP = ' + xp + ', but it should be 3 (three crystals in range).');
    return ok('Three close crystals flew in (XP = 3), two distant ones are waiting.');
  },
});

/* ===== 11. Prototyp: dungeon crawler ===== */
const DC_WALLS = [[450, 500], [450, 400], [450, 600], [150, 300], [250, 200], [350, 300]].map(([x, y]) => ({ c: 'BP_Wall', x, y }));
const DC_KEYS = () => g([['Direction', 'vector', [0, 0, 0]]], [
  ['kw', 'Key', 0, 0, { key: 'W' }], ['sw', 'VarSet', 220, 0, { v: 'Direction', p: { val: [0, -100, 0] } }], ['cw', 'Call', 470, 0, { name: 'Step' }],
  ['ks', 'Key', 0, 130, { key: 'S' }], ['ss', 'VarSet', 220, 130, { v: 'Direction', p: { val: [0, 100, 0] } }], ['cs', 'Call', 470, 130, { name: 'Step' }],
  ['ka', 'Key', 0, 260, { key: 'A' }], ['sa', 'VarSet', 220, 260, { v: 'Direction', p: { val: [-100, 0, 0] } }], ['ca', 'Call', 470, 260, { name: 'Step' }],
  ['kd', 'Key', 0, 390, { key: 'D' }], ['sd', 'VarSet', 220, 390, { v: 'Direction', p: { val: [100, 0, 0] } }], ['cd', 'Call', 470, 390, { name: 'Step' }],
  ['kr', 'Custom', 0, 560, { name: 'Step' }], ['l', 'GetLoc', 0, 700], ['k', 'VarGet', 0, 820, { v: 'Direction' }], ['a', 'AddV', 200, 740], ['sl', 'SetLoc', 760, 560],
], ['kw.pr>sw.in', 'sw.then>cw.in', 'ks.pr>ss.in', 'ss.then>cs.in', 'ka.pr>sa.in', 'sa.then>ca.in', 'kd.pr>sd.in', 'sd.then>cd.in', 'l.rv>a.a', 'k.rv>a.b', 'a.rv>sl.loc']);
const DC_SOL = () => add(DC_KEYS(), [[], [['tr', 'Trace', 260, 560], ['br', 'Branch', 520, 560]], ['kr.then>tr.in', 'l.rv>tr.s', 'a.rv>tr.e', 'tr.then>br.in', 'tr.hit>br.c', 'br.F>sl.in']]);
lesson({
  id: 'dc-siatka', cat: 'dc', title: 'Dungeon: moving on a grid',
  goal: 'The WASD keys set <b>Direction</b> and call the <b>Step</b> event, which moves the capybara by 100 cm. Now it walks through walls! Before moving, send out a ray with <b>LineTraceByChannel</b> and go only when it <b>hits nothing</b>.',
  input: 'WASD — a step of one square',
  concepts: [['Moving on a grid', 'one press = one square (100 cm). A classic of dungeon crawlers and roguelikes.'], ['Line Trace', 'an invisible ray: it checks if there is something blocking on the way.'], ['Custom Event', 'shared “Step” logic for four keys — you do not repeat the nodes 4 times.']],
  examples: [
    { cap: 'A ray 100 cm to the right.', g: g([], [['l', 'GetLoc', 0, 60], ['a', 'AddV', 200, 100, { p: { b: [100, 0, 0] } }], ['t', 'Trace', 360, 0]], ['l.rv>t.s', 'l.rv>a.a', 'a.rv>t.e']) },
  ],
  tasks: ['Print “Bump!” when the capybara walks into a wall.', 'Add a step counter to the HUD.', 'Make the squares 50 cm and see what changes.'],
  hints: ['In Step: first LineTraceByChannel (Start = Get Actor Location, End = Location + Direction).', 'Then Branch(Return Value): False → Set Actor Location. True → nothing (a wall).'],
  scene: { view: 'dungeon', classes: { BP_Capybara: KAPI({ w: 90, h: 62 }), BP_Wall: WALL() }, level: DC_WALLS.concat([{ c: 'BP_Capybara', x: 250, y: 500 }]) },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(DC_KEYS(), [[], [], ['kr.then>sl.in']]) },
  solution: { BP_Capybara: DC_SOL() },
  check(P) {
    const W = run(P, { maxT: 1.6, keys: taps([[0.1, 'D'], [0.3, 'D'], [0.5, 'D'], [0.8, 'W'], [1.1, 'S'], [1.3, 'S']]) }); const e = bad(W); if (e) return e;
    const a = one(W, 'BP_Capybara');
    if (a.x >= 440) return no('The capybara walked through the wall (X = ' + r0(a.x) + '). Check LineTrace before moving.');
    if (r0(a.x) !== 350) return no('After pressing D three times the capybara should stand right before the wall (X = 350), but it is at X = ' + r0(a.x) + '.');
    if (r0(a.y) !== 600) return no('The capybara should reach Y = 600 (W, then S twice), but it is at Y = ' + r0(a.y) + '.');
    return ok('The capybara walks on the grid and stops before the wall.');
  },
});
lesson({
  id: 'dc-klucz', cat: 'dc', title: 'Dungeon: key and door',
  goal: 'When the ray hits a <b>door</b> (Cast To BP_Door on <b>Hit Actor</b>) and the capybara has <b>HasKey</b>, the door disappears. Without the key the door stays. Picking up the key already works.',
  input: 'WASD',
  concepts: [['Hit Actor', 'the actor hit by the ray — you can cast it and check what it is.'], ['Game state', 'the HasKey variable remembers what the player has already done.']],
  examples: [
    { cap: 'What did the ray hit?', g: g([], [['t', 'Trace', 0, 0], ['c', 'Cast', 300, 0, { cls: 'BP_Door' }], ['p', 'Print', 600, 0, { p: { s: 'It is a door!' } }]], ['t.then>c.in', 't.ha>c.obj', 'c.then>p.in']) },
  ],
  tasks: ['Print “Locked. You need a key” when you do not have the key.', 'The key disappears from the inventory after the door opens (HasKey = false).', 'Add a second door and two keys (an Integer variable instead of Boolean).'],
  hints: ['On the True output of Branch (the ray hit something) add Cast To BP_Door with Object = Hit Actor.', 'Then Branch(HasKey) → True → Destroy Actor (Target = As BP_Door).'],
  scene: { view: 'dungeon', classes: { BP_Capybara: KAPI({ w: 90, h: 62 }), BP_Wall: WALL(), BP_Door: C('door', { coll: 'block' }), BP_Key: C('key') },
    level: [[450, 400], [450, 600], [450, 300], [450, 700]].map(([x, y]) => ({ c: 'BP_Wall', x, y })).concat([{ c: 'BP_Door', x: 450, y: 500 }, { c: 'BP_Key', x: 250, y: 300 }, { c: 'BP_Capybara', x: 250, y: 500 }]) },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(DC_SOL(), [[['HasKey', 'bool', false]], [['o', 'Overlap', 0, 960], ['ck', 'Cast', 260, 960, { cls: 'BP_Key' }], ['mk', 'VarSet', 560, 960, { v: 'HasKey', p: { val: true } }], ['dk', 'Destroy', 820, 960]], ['o.then>ck.in', 'o.other>ck.obj', 'ck.then>mk.in', 'mk.then>dk.in', 'ck.as>dk.tgt']]) },
  solution: { BP_Capybara: add(DC_SOL(), [[['HasKey', 'bool', false]], [['o', 'Overlap', 0, 960], ['ck', 'Cast', 260, 960, { cls: 'BP_Key' }], ['mk', 'VarSet', 560, 960, { v: 'HasKey', p: { val: true } }], ['dk', 'Destroy', 820, 960], ['cdr', 'Cast', 760, 420, { cls: 'BP_Door' }], ['hk', 'VarGet', 800, 300, { v: 'HasKey' }], ['b2', 'Branch', 1040, 420], ['dd', 'Destroy', 1260, 420]], ['o.then>ck.in', 'o.other>ck.obj', 'ck.then>mk.in', 'mk.then>dk.in', 'ck.as>dk.tgt', 'br.T>cdr.in', 'tr.ha>cdr.obj', 'cdr.then>b2.in', 'hk.rv>b2.c', 'b2.T>dd.in', 'cdr.as>dd.tgt']]) },
  check(P) {
    const A = run(P, { maxT: 0.8, keys: taps([[0.1, 'D'], [0.3, 'D'], [0.5, 'D']]) }); const e = bad(A); if (e) return e;
    if (!one(A, 'BP_Door')) return no('The door opened without a key! Check HasKey.');
    if (one(A, 'BP_Capybara').x > 400) return no('Without the key the capybara walked through the door.');
    const B = run(P, { maxT: 2.4, keys: taps([[0.1, 'W'], [0.3, 'W'], [0.5, 'S'], [0.7, 'S'], [0.9, 'D'], [1.1, 'D'], [1.3, 'D'], [1.5, 'D']]) }); const e2 = bad(B); if (e2) return e2;
    if (one(B, 'BP_Key')) return no('The capybara did not pick up the key — do not break the collecting.');
    if (one(B, 'BP_Door')) return no('With the key the door should disappear when you walk into it, but it is still there.');
    if (one(B, 'BP_Capybara').x < 440) return no('The door disappeared, but the capybara did not go through.');
    return ok('Without the key — locked. With the key — the door disappears and you can go on.');
  },
});

/* ===== 12. Prototyp: soulslike 3D ===== */
const SL_MOVE = () => MOVE();
lesson({
  id: 'sl-stamina', cat: 'sl', title: 'Soulslike: stamina and dodge',
  goal: 'Stamina comes back at <b>25 per second</b>, but <b>only up to 100</b> (Min). A dodge (Space) costs <b>30</b> and works only when Stamina ≥ 30.',
  input: 'WASD, Space — dodge',
  concepts: [['Stamina', 'a resource for actions: a dodge and an attack use it up. It is the heart of combat in souls games.'], ['Min', 'Min(100, x) — not more than 100.'], ['Dodge', 'Launch Character towards the horizon (−Y).']],
  examples: [
    { cap: 'Recovery with an upper limit.', g: g([['Stamina', 'float', 100]], [['t', 'Tick', 0, 0], ['v', 'VarGet', 0, 140, { v: 'Stamina' }], ['m', 'MulF', 160, 200, { p: { a: 25 } }], ['a', 'AddF', 300, 140], ['n', 'Min', 420, 140, { p: { a: 100 } }], ['s', 'VarSet', 560, 0, { v: 'Stamina' }]], ['t.then>s.in', 't.dt>m.b', 'v.rv>a.a', 'm.rv>a.b', 'a.rv>n.b', 'n.rv>s.val']) },
  ],
  tasks: ['Show stamina in the HUD as a number without decimals.', 'Pause the recovery for 1 s after a dodge.', 'Add an attack (F) that costs 20 stamina.'],
  hints: ['In Tick: connect Stamina + 25 × Delta Seconds to Min (second input = 100), and the result to SET Stamina.', 'Space → Branch(Stamina >= 30) → SET Stamina − 30 → Launch Character.'],
  scene: { view: 'persp', classes: { BP_Capybara: C('knight', { coll: 'pawn', player: true, move: 'top', speed: 420 }), BP_Bonfire: C('fire') }, level: [{ c: 'BP_Bonfire', x: 400, y: 380 }, { c: 'BP_Capybara', x: 800, y: 760 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(SL_MOVE(), [[['Stamina', 'float', 100]], [['t', 'Tick', 0, 420], ['v', 'VarGet', 0, 560, { v: 'Stamina' }], ['m', 'MulF', 160, 620, { p: { a: 25 } }], ['a', 'AddF', 320, 560], ['s', 'VarSet', 560, 420, { v: 'Stamina' }], ['k', 'Key', 0, 760, { key: 'SpaceBar' }], ['v2', 'VarGet', 200, 900, { v: 'Stamina' }], ['sb', 'SubF', 380, 900, { p: { b: 30 } }], ['s2', 'VarSet', 520, 760, { v: 'Stamina' }], ['l', 'Launch', 780, 760, { p: { v: [0, -1400, 0] } }]],
    ['t.then>s.in', 't.dt>m.b', 'v.rv>a.a', 'm.rv>a.b', 'a.rv>s.val', 'k.pr>s2.in', 'v2.rv>sb.a', 'sb.rv>s2.val', 's2.then>l.in']]) },
  solution: { BP_Capybara: add(SL_MOVE(), [[['Stamina', 'float', 100]], [['t', 'Tick', 0, 420], ['v', 'VarGet', 0, 560, { v: 'Stamina' }], ['m', 'MulF', 160, 620, { p: { a: 25 } }], ['a', 'AddF', 320, 560], ['n', 'Min', 440, 560, { p: { a: 100 } }], ['s', 'VarSet', 560, 420, { v: 'Stamina' }], ['k', 'Key', 0, 760, { key: 'SpaceBar' }], ['v2', 'VarGet', 200, 900, { v: 'Stamina' }], ['ge', 'Ge', 360, 980, { p: { b: 30 } }], ['br', 'Branch', 240, 760], ['sb', 'SubF', 380, 900, { p: { b: 30 } }], ['s2', 'VarSet', 520, 760, { v: 'Stamina' }], ['l', 'Launch', 780, 760, { p: { v: [0, -1400, 0] } }]],
    ['t.then>s.in', 't.dt>m.b', 'v.rv>a.a', 'm.rv>a.b', 'a.rv>n.b', 'n.rv>s.val', 'k.pr>br.in', 'v2.rv>ge.a', 'ge.rv>br.c', 'br.T>s2.in', 'v2.rv>sb.a', 'sb.rv>s2.val', 's2.then>l.in']]) },
  check(P) {
    let mx = 0, mn = 999;
    const A = run(P, { maxT: 1.5, each: (w) => { const k = one(w, 'BP_Capybara'); mx = Math.max(mx, k.vars.Stamina); } }); const e = bad(A); if (e) return e;
    if (mx > 100.01) return no('Stamina grows above 100 (it reached ' + r0(mx) + '). Use Min(100, …).');
    const B = run(P, { maxT: 0.8, keys: taps([[0.05, 'SpaceBar'], [0.15, 'SpaceBar'], [0.25, 'SpaceBar'], [0.35, 'SpaceBar'], [0.45, 'SpaceBar']]), each: (w) => { const k = one(w, 'BP_Capybara'); mn = Math.min(mn, k.vars.Stamina); } }); const e2 = bad(B); if (e2) return e2;
    const d = B.events.filter(x => x.k === 'dash').length;
    if (mn < -0.01) return no('Stamina dropped below zero (' + r0(mn) + '). A dodge is possible only when Stamina >= 30.');
    if (d !== 3) return no('Dodges from pressing Space quickly five times: ' + d + '. With 100 stamina there should be 3.');
    return ok('Stamina does not go above 100, and 100 points give exactly 3 dodges.');
  },
});
lesson({
  id: 'sl-ognisko', cat: 'sl', title: 'Soulslike: bonfire and saving',
  goal: 'Touching the <b>bonfire</b> saves the game: Create Save Game Object (BP_SaveData) → SET <b>Position</b> = position of the bonfire → <b>Save Game to Slot</b> “Bonfire”. Loading in BeginPlay already works.',
  input: 'WASD',
  concepts: [['Bonfire', 'in souls games it is a checkpoint and a save point — after death you go back to the last one.'], ['Save Game and Game Instance', 'the Game Instance disappears after closing the game, a Save Game stays on the disk.']],
  examples: [
    { cap: 'Saving a position to a save object.', g: g([], [['c', 'CreateSave', 0, 0, { cls: 'BP_SaveData' }], ['l', 'GetLoc', 0, 160], ['s', 'VarSet', 280, 0, { v: 'Position', cls: 'BP_SaveData' }], ['v', 'SaveSlot', 560, 0, { p: { slot: 'Bonfire' } }]], ['c.then>s.in', 'c.rv>s.tgt', 'l.rv>s.val', 's.then>v.in', 'c.rv>v.obj']) },
  ],
  tasks: ['Also save stamina and the number of souls.', 'Show “Bonfire lit” in the HUD for 2 s.', 'The Q key deletes the save — save an empty object or use another slot name.'],
  hints: ['After Cast To BP_Bonfire: Create Save Game Object (BP_SaveData) → SET Position (Target = Return Value, value = Get Actor Location of As BP_Bonfire).', 'Then Save Game to Slot: Save Game Object = Return Value from Create, Slot Name = “Bonfire”.'],
  scene: { view: 'persp', saveCls: { BP_SaveData: { vars: [{ name: 'Position', type: 'vector', def: [0, 0, 0] }] } }, classes: { BP_Capybara: C('knight', { coll: 'pawn', player: true, move: 'top', speed: 420 }), BP_Bonfire: C('fire') }, level: [{ c: 'BP_Bonfire', x: 800, y: 420 }, { c: 'BP_Capybara', x: 800, y: 820 }] },
  edit: ['BP_Capybara'],
  starter: { BP_Capybara: add(SL_MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['e', 'SaveExists', 0, 560, { p: { slot: 'Bonfire' } }], ['br', 'Branch', 220, 420], ['ld', 'LoadSlot', 440, 420, { p: { slot: 'Bonfire' } }], ['cz', 'Cast', 700, 420, { cls: 'BP_SaveData' }], ['pz', 'VarGet', 760, 580, { v: 'Position', cls: 'BP_SaveData' }], ['sl', 'SetLoc', 1000, 420], ['o', 'Overlap', 0, 760], ['co', 'Cast', 260, 760, { cls: 'BP_Bonfire' }], ['p', 'Print', 560, 760, { p: { s: 'Bonfire lit' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>ld.in', 'ld.then>cz.in', 'ld.rv>cz.obj', 'cz.then>sl.in', 'cz.as>pz.tgt', 'pz.rv>sl.loc', 'o.then>co.in', 'o.other>co.obj', 'co.then>p.in']]) },
  solution: { BP_Capybara: add(SL_MOVE(), [[], [['b', 'BeginPlay', 0, 420], ['e', 'SaveExists', 0, 560, { p: { slot: 'Bonfire' } }], ['br', 'Branch', 220, 420], ['ld', 'LoadSlot', 440, 420, { p: { slot: 'Bonfire' } }], ['cz', 'Cast', 700, 420, { cls: 'BP_SaveData' }], ['pz', 'VarGet', 760, 580, { v: 'Position', cls: 'BP_SaveData' }], ['sl', 'SetLoc', 1000, 420], ['o', 'Overlap', 0, 760], ['co', 'Cast', 260, 760, { cls: 'BP_Bonfire' }], ['p', 'Print', 560, 760, { p: { s: 'Bonfire lit' } }], ['cs', 'CreateSave', 820, 760, { cls: 'BP_SaveData' }], ['lo', 'GetLoc', 820, 920], ['sp', 'VarSet', 1060, 760, { v: 'Position', cls: 'BP_SaveData' }], ['sv', 'SaveSlot', 1320, 760, { p: { slot: 'Bonfire' } }]],
    ['b.then>br.in', 'e.rv>br.c', 'br.T>ld.in', 'ld.then>cz.in', 'ld.rv>cz.obj', 'cz.then>sl.in', 'cz.as>pz.tgt', 'pz.rv>sl.loc', 'o.then>co.in', 'o.other>co.obj', 'co.then>p.in', 'p.then>cs.in', 'cs.then>sp.in', 'cs.rv>sp.tgt', 'co.as>lo.tgt', 'lo.rv>sp.val', 'sp.then>sv.in', 'cs.rv>sv.obj']]) },
  check(P) {
    const store = {};
    const A = run(P, { maxT: 1.6, keys: hold([[0, 1.6, 'W']]), store }); const e = bad(A); if (e) return e;
    if (!store['slot:Bonfire']) return no('The capybara reached the bonfire, but nothing was saved in the “Bonfire” slot.');
    const B = run(P, { maxT: 0.2, store }); const e2 = bad(B); if (e2) return e2;
    const k = one(B, 'BP_Capybara');
    if (Math.hypot(k.x - 800, k.y - 420) > 30) return no('After starting the game again the capybara is at X = ' + r0(k.x) + ', Y = ' + r0(k.y) + ', but it should be at the bonfire (800, 420). Do you save the position of the bonfire?');
    return ok('The game was saved at the bonfire — after restarting, the capybara starts right there.');
  },
});

function initState(L0, which) { const src = which === 'solution' ? L0.solution : L0.starter; const st = { graphs: JSON.parse(JSON.stringify(src)) }; Object.values(st.graphs).forEach(gr => gr.nodes.forEach(n => { n.x = Math.round(n.x * 1.3); n.y = Math.round(n.y * 1.1); })); return st; }
const KPU = { lessons, CATS, project, initState, g, LOOK };
if (typeof module !== 'undefined' && module.exports) module.exports = KPU; else root.KPU = KPU;
})(typeof window !== 'undefined' ? window : globalThis);
