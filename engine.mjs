export const games = {
  chromatic: {name:'Chromatic', label:'Visual perception', description:'Spot the tile with the different shade.', art:'<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>'},
  target: {name:'Target', label:'Mental math', description:'Pick the numbers that add up to the target.', art:'<i></i><i></i><i></i><b>+</b>'},
  sequence: {name:'Sequence', label:'Pattern recognition', description:'Figure out the rule and find the next number.', art:'<b>2</b><b>4</b><b>8</b><b>?</b>'},
  circuit: {name:'Circuit', label:'Spatial reasoning', description:'Rotate the wires to connect both terminals.', art:'<i></i><i></i><i></i><i></i><i></i>'}
};
export const gameIds = Object.keys(games);
export const levels = ['Easy','Medium','Hard'];
export const roundCount = 3;
export function dayKey(date = new Date()) {
  return date.toISOString().slice(0,10);
}
export function shiftDay(day, distance) {
  return dayKey(new Date(Date.parse(day + 'T00:00:00Z') + distance * 86400000));
}
export function streaks(days, today = dayKey()) {
  const dates = [...new Set(days.filter(day => day <= today))].sort();
  let best = 0, chain = 0, previous;
  for (const day of dates) {
    chain = previous && shiftDay(previous, 1) === day ? chain + 1 : 1;
    previous = day;
    best = Math.max(best, chain);
  }
  return {current: previous === today || previous === shiftDay(today,-1) ? chain : 0, best};
}
function randomFor(seed) {
  let value = 2166136261;
  for (const character of seed) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return (limit) => {
    value = (value + 0x6d2b79f5) | 0;
    let n = Math.imul(value ^ value >>> 15, 1 | value);
    n ^= n + Math.imul(n ^ n >>> 7, 61 | n);
    return ((n ^ n >>> 14) >>> 0) % limit;
  };
}
function shuffle(values, next) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}
export function rotate(mask) {
  return ((mask << 1) | (mask >> 3)) & 15;
}
export function powered(tiles, width, start, end) {
  let cell = start, side = 3;
  const visited = new Set();
  while (!visited.has(cell)) {
    visited.add(cell);
    const mask = tiles[cell];
    if (!(mask & (1 << side))) return false;
    const out = mask ^ (1 << side);
    if (out === 2 && cell === end) return true;
    if (out === 1 && cell >= width) cell -= width;
    else if (out === 2 && cell % width < width - 1) cell++;
    else if (out === 4 && cell < tiles.length - width) cell += width;
    else if (out === 8 && cell % width > 0) cell--;
    else return false;
    side = (Math.log2(out) + 2) % 4;
  }
  return false;
}
export function makePuzzle(game, level, seed, round) {
  const next = randomFor([game,level,seed,round].join('/'));
  if (game === 'chromatic') {
    const size = level + 3;
    return {size, odd:next(size ** 2), hue:next(360), light:42 + next(12), delta:[20,12,7][level]};
  }
  if (game === 'target') {
    const count = level + 5;
    const values = shuffle(Array.from({length:count}, (_,i) => i + 1 + next(8) + level * 3), next);
    const solution = shuffle(values.map((_,i) => i), next).slice(0, level + 2);
    return {values, solution, total:solution.reduce((sum,i) => sum + values[i],0)};
  }
  if (game === 'sequence') {
    const first = 2 + next(9), step = 2 + next(6), factor = 2 + next(2);
    const patterns = [
      [[0,1,2,3,4].map(i => first + step * i), 'The difference between neighbors is constant.'],
      [[0,1,2,3,4].map(i => first + step * i * (i + 1) / 2), 'The gaps grow by the same amount each time.'],
      next(2) ? [[0,1,2,3,4].map(i => first * factor ** i), 'Multiply by the same factor each time.'] :
        [[0,1,2,3,4,5].map(i => first + step * Math.ceil(i / 2) + factor * Math.floor(i / 2)), 'The gaps alternate between two values.']
    ];
    const [terms, hint] = patterns[level];
    const answer = terms.pop();
    return {terms, answer, hint, options:shuffle([answer,answer-step,answer+step,answer+step*2], next)};
  }
  const width = level + 3;
  let row = next(width), cell = row * width;
  const start = cell;
  const solution = Array(width ** 2).fill(0);
  let incoming = 8;
  for (let column = 0; column < width; column++) {
    const goal = (column === 0 || column === width - 1) ? (row + 1 + next(width - 1)) % width : next(width);
    while (row !== goal) {
      const down = row < goal;
      solution[cell] = incoming | (down ? 4 : 1);
      row += down ? 1 : -1;
      cell += down ? width : -width;
      incoming = down ? 1 : 4;
    }
    solution[cell] = incoming | 2;
    if (column < width - 1) cell++;
    incoming = 8;
  }
  const end = cell;
  const tiles = solution.map(mask => {
    for (let turn = next(4); turn > 0; turn--) mask = rotate(mask);
    return mask;
  });
  if (powered(tiles,width,start,end)) tiles[start] = rotate(tiles[start]);
  return {width, start, end, solution, tiles};
}
export function duration(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');
}

