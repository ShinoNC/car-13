'use strict';
/* CAR 13 logic selftest — every lock, cable, decision, rescue, ending
   and seeded shift, exercised without a browser. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = { module: { exports: {} } };
vm.runInNewContext(readFileSync(new URL('../game/js/logic.js', import.meta.url), 'utf8'), ctx);
const L = ctx.module.exports;
let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; }
  else { fail++; console.log('FAIL', name); }
}
function fresh(id) { return L.newRun(L.makeShift(id || 1)); }
function equipped(s) { s.items.wrench = true; s.items.uv = true; return s; }

// canonical car
{
  const sh = L.makeShift(1);
  ok('shift1 dial 4-8-1', sh.dial.join('-') === '4-8-1');
  ok('shift1 keypad 4719', sh.keypad.join('') === '4719');
  ok('shift1 brake 240', sh.time === 240);
  ok('shift1 hung at 7', sh.litFloor === 7);
}
// wrong codes snap cables, tilt follows
{
  const s = equipped(fresh());
  ok('wrong dial snaps', L.testDial(s, [1, 2, 3]).snapped && s.cables === 2);
  ok('tilt at 2 cables -3.5', L.TILT[s.cables] === -3.5);
  ok('right dial opens', L.testDial(s, [4, 8, 1]).ok && s.items.breakerKey);
  ok('dial cannot retest', !L.testDial(s, [1, 1, 1]).snapped && s.cables === 2);
  L.decision1(s, 'trace');
  ok('wrong keypad snaps', L.enterKeypad(s, [1, 1, 1, 1]).snapped && s.cables === 1);
  ok('tilt at 1 cable +6.5', L.TILT[s.cables] === 6.5);
  ok('right keypad opens', L.enterKeypad(s, [4, 7, 1, 9]).ok && s.items.keycard);
}
// three guesses is the plunge
{
  const s = fresh();
  L.testDial(s, [1, 2, 3]); L.testDial(s, [4, 8, 7]); L.testDial(s, [9, 9, 9]);
  ok('0 cables = plunge', s.cables === 0 && s.ending === 'plunge');
  ok('snaps recorded', s.snaps.length === 3);
}
// keypad dead before breaker
{
  const s = fresh();
  ok('keypad no power', L.enterKeypad(s, [4, 7, 1, 9]).reason === 'no-power' && s.cables === 3);
}
// decision 1 both ways
{
  const a = equipped(fresh()); L.testDial(a, [4, 8, 1]);
  const r = L.decision1(a, 'overload');
  ok('overload costs cable + reveals hidden', a.cables === 2 && (r.revealed===2||r.revealed===3));
  const b = equipped(fresh()); L.testDial(b, [4, 8, 1]);
  const t0 = b.timeLeft; L.decision1(b, 'trace');
  ok('trace adds exactly 20s, safe', b.cables === 3 && b.timeLeft === t0 + 20 && b.seen.blue && b.seen.floor);
}
// decision 2: fatal on one cable, master otherwise, brake bonus
{
  const s = equipped(fresh());
  L.testDial(s, [1, 2, 3]); L.testDial(s, [4, 8, 1]); L.decision1(s, 'overload');
  L.enterKeypad(s, [4, 7, 1, 9]);
  ok('one cable before phone', s.cables === 1);
  L.decision2(s, 'pry');
  ok('pry on one cable is fatal', s.ending === 'plunge' && s.items.master);
  const b = equipped(fresh());
  L.testDial(b, [4, 8, 1]); L.decision1(b, 'trace'); L.enterKeypad(b, [4, 7, 1, 9]);
  const t0 = b.timeLeft; L.decision2(b, 'stabilize');
  ok('stabilize +45s', b.timeLeft === t0 + 45 && b.cables === 3);
}
// rescue rules
{
  const s = fresh();
  ok('rescue needs wrench', L.rescueEli(s).reason === 'no-wrench');
  s.items.wrench = true;
  const t0 = s.timeLeft;
  ok('rescue costs 35s', L.rescueEli(s).ok && s.eli === 'free' && s.timeLeft === t0 - 35);
  ok('rescue once only', !L.rescueEli(s).ok);
  const b = equipped(fresh()); b.timeLeft = 20;
  ok('rescue needs time', L.rescueEli(b).reason === 'no-time');
}
// all four endings
function toGate(s, pry) {
  equipped(s);
  L.testDial(s, s.shift.dial.slice());
  L.decision1(s, 'trace');
  L.enterKeypad(s, s.shift.keypad.slice());
  L.decision2(s, pry ? 'pry' : 'stabilize');
  L.insertKey(s, 'left'); L.insertKey(s, 'right');
  return s;
}
{
  const lobby = toGate(fresh()); L.rescueEli(lobby);
  ok('lobby ending', L.pullLever(lobby, 'lobby').ending === 'lobby' && lobby.eli === 'free');
  const left = toGate(fresh());
  L.pullLever(left, 'lobby');
  ok('leaving Eli recorded', left.eli === 'left');
  ok('rescue scores more', L.score(lobby).points > L.score(left).points);
  const roof = toGate(fresh(), true); L.rescueEli(roof);
  ok('roof needs+uses master', roof.items.master && L.pullLever(roof, 'roof').ending === 'roof');
  const noMaster = toGate(fresh());
  ok('roof refused without master', L.pullLever(noMaster, 'roof').reason === 'no-master' && !noMaster.ending);
  const m = equipped(fresh());
  L.testDial(m, [4, 8, 7]); L.testDial(m, [4, 8, 1]); L.decision1(m, 'overload');
  L.enterKeypad(m, [4, 7, 1, 9]); L.decision2(m, 'stabilize'); L.rescueEli(m);
  L.insertKey(m, 'left'); L.insertKey(m, 'right');
  ok('one-cable miracle', m.cables === 1 && L.pullLever(m, 'lobby').ending === 'miracle');
  const noKeys = fresh();
  ok('lever needs both keys', L.pullLever(noKeys, 'lobby').reason === 'keys');
  const exp = fresh(); L.expire(exp);
  ok('brake expiry = plunge', exp.ending === 'plunge');
}
// twelve shifts + daily: deterministic, distinct, solvable, clues = codes
{
  const seen = new Set();
  for (let i = 1; i <= 12; i++) {
    const a = L.makeShift(i), b = L.makeShift(i);
    ok('shift ' + i + ' deterministic', JSON.stringify(a.dial) === JSON.stringify(b.dial) &&
       JSON.stringify(a.keypad) === JSON.stringify(b.keypad));
    ok('shift ' + i + ' digits 1-9 distinct',
       new Set(a.dial).size === 3 && new Set(a.keypad).size === 4 &&
       a.dial.concat(a.keypad).every(d => d >= 1 && d <= 9));
    ok('shift ' + i + ' lit floor is red digit', a.litFloor === a.keypad[1]);
    seen.add(a.dial.join('') + '/' + a.keypad.join(''));
    const s = toGate(L.newRun(a));
    L.rescueEli(s);
    ok('shift ' + i + ' solvable clean', L.pullLever(s, 'lobby').ok && s.cables === 3 && s.wrongCodes === 0);
  }
  ok('12 shifts all different', seen.size === 12);
  const d1 = L.makeShift('daily', '2026-12-21'), d2 = L.makeShift('daily', '2026-12-21');
  const d3 = L.makeShift('daily', '2026-12-22');
  ok('daily deterministic', d1.keypad.join('') === d2.keypad.join(''));
  ok('daily changes tomorrow', d1.dial.join('') + d1.keypad.join('') !== d3.dial.join('') + d3.keypad.join(''));
  const s = toGate(L.newRun(d1)); L.rescueEli(s);
  ok('daily solvable', L.pullLever(s, 'lobby').ok);
  // every shift leaves enough brake for trace + rescue + reading the room
  for (let i = 1; i <= 12; i++) {
    const sh = L.makeShift(i);
    ok('shift ' + i + ' time budget', sh.time + 20 - sh.rescue >= 110);
  }
}
// hints walk the real path
{
  const s = fresh();
  ok('hint wrench first', /wrench/i.test(L.hint(s)));
  s.items.wrench = true; ok('hint uv', /UV/.test(L.hint(s)));
  s.items.uv = true; ok('hint dial plate', /CROWN/.test(L.hint(s)));
}
{
  const a=fresh(); L.testDial(a,[4,8,1]);
  ok('fuse never reveals visible blue/red', [2,3].includes(L.fuseTarget(a)));
  a.seen.mirror=true; ok('fuse falls to yellow', L.fuseTarget(a)===2);
  a.seen.card=true; ok('fuse nothing hidden refused', L.fuseTarget(a)===-1 && !L.decision1(a,'overload').ok && a.cables===3 && a.decisions.length===0);
}
console.log(`SELFTEST ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
