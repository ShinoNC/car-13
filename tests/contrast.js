'use strict';
/* WCAG contrast for every text element in CAR 13, smallest text first.
   Backgrounds are the lightest surface each label can sit on. */
function lum(hex) {
  const c = hex.replace('#', '');
  const v = [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16) / 255)
    .map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4));
  return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
}
// [label, size px, fg, bg, large?]
const T = [
  ['inventory item label 10px', 10, '#FFFFFF', '#1E434B'],
  ['lock plate KEY/CARD 10px', 10, '#2E2004', '#D4A853'],
  ['report row label 10.5px', 10.5, '#C9D8D2', '#143036'],
  ['IN YOUR HANDS 11.5px', 11.5, '#C9D8D2', '#10262C'],
  ['clue where 11.5px', 11.5, '#C9D8D2', '#1E434B'],
  ['NOT READ YET 11px', 11, '#FFB3A8', '#143036'],
  ['HUD labels CABLES/BRAKE 12.5px', 12.5, '#C9D8D2', '#143036'],
  ['shift name HUD 12.5px', 12.5, '#F2D58A', '#143036'],
  ['Eli sub HUD 12.5px', 12.5, '#C9D8D2', '#143036'],
  ['turn left 12.5px', 12.5, '#C9D8D2', '#26525A'],
  ['unread warning 12.5px', 12.5, '#FFB3A8', '#0C1E22'],
  ['dialogue who Eli 13px', 13, '#F6DE9C', '#041014'],
  ['dialogue who desk 13px', 13, '#8FD8FF', '#041014'],
  ['TILT pill 13.5px', 13.5, '#FFB3A8', '#061013'],
  ['FLOOR pill 13.5px', 13.5, '#F4E8CF', '#061013'],
  ['objective 14.5px', 14.5, '#FFFFFF', '#061013'],
  ['hover label 14.5px', 14.5, '#F6DE9C', '#061013'],
  ['choice body 14.5px', 14.5, '#DCE9E4', '#1E434B'],
  ['choice body danger 14.5px', 14.5, '#DCE9E4', '#3E1420'],
  ['dialogue text 16.5px', 16.5, '#FFFFFF', '#041014'],
  ['scale line 16.5px', 16.5, '#FFFFFF', '#061013'],
  ['cost pill danger 18px', 18, '#FFB3A8', '#64121D', true],
  ['cost pill safe 18px', 18, '#8FFFC4', '#0A2E22', true],
  ['brass button 18px', 18, '#2E2004', '#D4A853', true],
  ['tagline 18.5px', 18.5, '#FFFFFF', '#0A1C21', true],
  ['PINNED 19px', 19, '#FF8A7E', '#143036', true],
  ['FREE 19px', 19, '#5FE0A0', '#143036', true],
  ['mechanism banner 21px', 21, '#FFFFFF', '#8E1D29', true],
  ['mechanism title 26px', 26, '#FFFFFF', '#8E1D29', true],
  ['dial digits 27px', 27, '#F4E8CF', '#102227', true],
  ['keypad display 40px', 40, '#AFFFF2', '#04141A', true],
  ['crown digit 24px', 24, '#FFFFFF', '#1E434B', true],
  ['bell plate digit 26px', 26, '#2E2004', '#D4A853', true],
  ['carpet digit 60px', 60, '#FFFFFF', '#5E1220', true],
  ['carpet anchor gold', 72, '#F6DE9C', '#5E1220', true],
  ['cabinet anchor medallion', 35, '#FFE9AE', '#10262C', true],
  ['cabinet crown medallion', 31, '#F6DE9C', '#10262C', true],
  ['frieze turn arrows 13px', 13, '#241702', '#D4A853'],
  ['UV badge 16px', 16, '#FFFFFF', '#45207E'],
  ['UV TORCH pill 15px', 15, '#FFFFFF', '#180A30'],
  ['ENTER CAR brass 22px', 22, '#2E2004', '#D4A853', true],
  ['THE GATE IS OPEN pill 16px', 16, '#F6DE9C', '#061013'],
  ['mirror UV digit 84px', 84, '#AFFFF2', '#12262C', true],
  ['CAR 13 wordmark 82px', 82, '#D4A853', '#0A1C21', true],
  ['grade letter 58px', 58, '#2E2004', '#D4A853', true],
  ['ending title 40px', 40, '#FFFFFF', '#143036', true],
  ['FATAL stamp 24px', 24, '#FFFFFF', '#B8323E', true],
  ['disabled button 16px', 16, '#9FB4BC', '#22303A'],
  ['endings ??? 12px', 12, '#9FB4BC', '#143036'],
  ['BETWEEN FLOORS 10.5px', 10.5, '#FFB3A8', '#3E2212'],
  ['STAFF ONLY 13px', 13, '#F4E8CF', '#52141B'],
  ['LIVE RAIL 11px', 11, '#FFB3A8', '#52141B'],
  ['NIGHT DESK intercom 13px', 13, '#F4E8CF', '#173037'],
];
let fail = 0;
for (const [name, size, fg, bg, large] of T) {
  const r = ratio(fg, bg), need = large ? 3 : 4.5;
  const ok = r >= need;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${r.toFixed(2)}:1 (need ${need})  ${name}`);
}
console.log(`CONTRAST ${T.length - fail}/${T.length} pass`);
process.exit(fail ? 1 : 0);
