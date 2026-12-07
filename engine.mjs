export const games = {
  chromatic: {name:'Chromatic', label:'Visual perception', description:'Spot the tile with the different background shade.', art:'<span class="chroma-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'},
  target: {name:'Target', label:'Mental math', description:'Add and subtract numbers to reach the target.', art:'<i></i><i></i><i></i><b>±</b>'},
  sequence: {name:'Sequence', label:'Pattern recognition', description:'Figure out the rule and find the next number.', art:'<b>2</b><b>4</b><b>8</b><b>?</b>'},
  circuit: {name:'Circuit', label:'Spatial reasoning', description:'Rotate the wires to connect both terminals.', art:'<i></i><i></i><i></i><i></i><i></i>'},
  'memory-grid': {name:'Memory Grid', label:'Working memory', description:'Watch the tiles light up, then tap them in the same order.', art:'<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>'},
  'clue-grid': {name:'Clue Grid', label:'Logical deduction', description:'Arrange the creatures in a row so every clue is true.'},
  'signal-switch': {name:'Signal Switch', label:'Quick reactions', description:'Read a plane’s heading or drift as the signal changes.', art:'<span class="switch-card-trail"></span><span class="switch-drone"></span>'},
  'quick-compare': {name:'Quick Compare', label:'Mental math', description:'Compare two expressions before time runs out.', art:'<canvas data-static-scene="quick-compare" width="640" height="380"></canvas>'}
};
export const dynamicGameIds = ['signal-switch','quick-compare'];
export const gameIds = Object.keys(games).filter(id => !dynamicGameIds.includes(id));
export const dailyGameIds = ['chromatic','target','sequence','circuit','memory-grid','clue-grid'];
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

function makeChromatic(level, next) {
  const size = level + 3;
  const odd = next(size ** 2);
  const hue = next(360);
  const light = 42 + next(12);
  const delta = [20,12,7][level];
  const species = ['beetle','moth','snail'];
  const hueOffsets = [135,180,225];
  const variants = Array.from({length:3 + level * 2}, (_,i) => ({
    kind:species[i % species.length],
    hue:(hue + hueOffsets[(i + Math.floor(i / species.length)) % hueOffsets.length]) % 360,
    x:50 + level * (next(13) - 6),
    y:50 + level * (next(13) - 6),
    tilt:level * (next(19) - 9)
  }));
  // Repeat each full decoration so the odd tile never has a unique creature.
  const creatures = shuffle(Array.from({length:size ** 2}, (_,i) => variants[i % variants.length]), next);
  return {size, odd, hue, light, delta, creatures};
}

export function rotate(mask) {
  return ((mask << 1) | (mask >> 3)) & 15;
}
export function circuitPath(tiles, width, start, end) {
  let cell = start, side = 3;
  const visited = new Set();
  const path = [];
  while (!visited.has(cell)) {
    visited.add(cell);
    const mask = tiles[cell];
    if (!(mask & (1 << side))) return null;
    const out = mask ^ (1 << side);
    const outgoing = Math.log2(out);
    path.push({cell, incoming:side, outgoing});
    if (out === 2 && cell === end) return path;
    if (out === 1 && cell >= width) cell -= width;
    else if (out === 2 && cell % width < width - 1) cell++;
    else if (out === 4 && cell < tiles.length - width) cell += width;
    else if (out === 8 && cell % width > 0) cell--;
    else return null;
    side = (outgoing + 2) % 4;
  }
  return null;
}
export function powered(tiles, width, start, end) {
  return Boolean(circuitPath(tiles,width,start,end));
}

const sequencePatterns = {
  arithmetic: {
    hint:'The difference between neighbors is constant.',
    terms:(_, first, step) => Array.from({length:5}, (_,i) => first + step * i)
  },
  growingGaps: {
    hint:'The gaps grow by the same amount each time.',
    terms:(_, first, step) => Array.from({length:5}, (_,i) => first + step * i * (i + 1) / 2)
  },
  geometric: {
    hint:'Multiply by the same factor each time.',
    terms:(next, first) => {
      const factor = 2 + next(2);
      return Array.from({length:5}, (_,i) => first * factor ** i);
    }
  },
  fibonacci: {
    hint:'Each term after the first two is the sum of the previous two.',
    terms:(next, first) => {
      const terms = [first, first + 1 + next(7)];
      while (terms.length < 5) terms.push(terms.at(-1) + terms.at(-2));
      return terms;
    }
  },
  squares: {
    hint:'Each term is the square of the next whole number.',
    terms:next => {
      const start = 1 + next(5);
      return Array.from({length:5}, (_,i) => (start + i) ** 2);
    }
  },
  cubes: {
    hint:'Each term is the cube of the next whole number.',
    terms:next => {
      const start = 1 + next(4);
      return Array.from({length:5}, (_,i) => (start + i) ** 3);
    }
  },
  alternating: {
    hint:'The gaps alternate between two values.',
    terms:(next, first, step) => {
      const other = step + 2 + next(5);
      return Array.from({length:6}, (_,i) => first + step * Math.ceil(i / 2) + other * Math.floor(i / 2));
    }
  }
};
const sequencePools = [
  ['arithmetic','geometric','fibonacci','squares'],
  ['growingGaps','geometric','fibonacci','squares','cubes'],
  ['growingGaps','geometric','fibonacci','cubes','alternating']
];

function makeSequence(level, seed, round, next) {
  const order = shuffle([...sequencePools[level]], randomFor(['sequence',level,seed].join('/')));
  const pattern = sequencePatterns[order[round % order.length]];
  const terms = pattern.terms(next, 1 + level * 3 + next(7), 2 + next(6));
  const answer = terms.pop();
  const last = terms.at(-1);
  const offset = Math.max(1, Math.round((answer - last) / 4));
  const candidates = [last + (last - terms.at(-2)), last + (terms.at(-2) - terms.at(-3)),
    answer - offset, answer + offset, answer - 2 * offset, answer + 2 * offset, answer + 3 * offset];
  const distractors = [...new Set(candidates)].filter(value => value > last && value !== answer);
  return {terms, answer, hint:pattern.hint, options:shuffle([answer, ...shuffle(distractors, next).slice(0, 3)], next)};
}

function makeTarget(level, next) {
  const count = level + 5;
  const range = [14,23,33][level];
  const values = shuffle(Array.from({length:range}, (_,i) => i + 1 + 2 * level), next).slice(0, count);
  const indices = values.map((_,i) => i);
  const pairDifferences = new Set(values.flatMap(value => values.map(other => value - other)));
  const minUsed = level + 3;
  let add, subtract, total;
  do {
    const used = minUsed + next(count - minUsed + 1);
    const addCount = 1 + next(used - 1);
    shuffle(indices, next);
    add = indices.slice(0, addCount);
    subtract = indices.slice(addCount, used);
    total = add.reduce((sum,i) => sum + values[i],0) - subtract.reduce((sum,i) => sum + values[i],0);
  } while (total <= 0 || pairDifferences.has(total));
  return {values, solution:{add, subtract}, total};
}

function makeMemoryGrid(level, round, next) {
  const size = level + 3;
  const length = 3 + level * 2 + round;
  const tiles = Array.from({length:size ** 2}, (_,i) => i);
  return {size, pattern:shuffle(tiles, next).slice(0, length)};
}

export const clueCreatures = {
  beetle:{name:'Beetle', hue:8},
  moth:{name:'Moth', hue:266},
  snail:{name:'Snail', hue:116},
  bee:{name:'Bee', hue:45},
  spider:{name:'Spider', hue:190}
};

function creatureOrders(creatures) {
  if (creatures.length === 0) return [[]];
  return creatures.flatMap(creature => creatureOrders(creatures.filter(other => other !== creature))
    .map(rest => [creature, ...rest]));
}

function makeClueGrid(level, next) {
  const creatures = Object.keys(clueCreatures).slice(0, level + 3);
  const solution = shuffle([...creatures], next);
  const name = creature => clueCreatures[creature].name.toLowerCase();
  const candidates = [];
  const clues = [];

  if (level === 0) {
    const spot = next(solution.length);
    const creature = solution[spot];
    clues.push({text:`The ${name(creature)} is in spot ${spot + 1}.`, matches:order => order[spot] === creature});
  }

  for (const [left, first] of solution.entries()) {
    if (level > 0 && (left === 0 || left === solution.length - 1)) {
      candidates.push({text:`The ${name(first)} is at one end of the row.`, matches:order => order[0] === first || order.at(-1) === first});
    }
    for (const second of solution.slice(left + 1)) {
      const gap = solution.indexOf(second) - left;
      const distance = order => order.indexOf(second) - order.indexOf(first);
      candidates.push({text:`The ${name(first)} is somewhere to the left of the ${name(second)}.`, matches:order => distance(order) > 0});
      if (gap === 1) {
        candidates.push({text:`The ${name(first)} is next to the ${name(second)}.`, matches:order => Math.abs(distance(order)) === 1});
        if (level === 1) {
          candidates.push({text:`The ${name(first)} is immediately left of the ${name(second)}.`, matches:order => distance(order) === 1});
        }
      } else if (level === 2) {
        const between = solution[left + 1];
        const amount = ['one creature sits','two creatures sit','three creatures sit'][gap - 2];
        candidates.push({text:`Exactly ${amount} between the ${name(first)} and the ${name(second)}.`, matches:order => Math.abs(distance(order)) === gap});
        candidates.push({text:`The ${name(between)} is somewhere between the ${name(first)} and the ${name(second)}.`, matches:order =>
          (order.indexOf(between) - order.indexOf(first)) * (order.indexOf(between) - order.indexOf(second)) < 0});
      }
    }
  }

  // Every clue describes the chosen order. Eliminate all other orders, then remove redundant clues.
  const alternatives = creatureOrders(creatures).filter(order => order.some((creature,i) => creature !== solution[i]));
  let remaining = alternatives.filter(order => clues.every(clue => clue.matches(order)));
  const fixedClues = clues.length;
  for (const clue of shuffle(candidates, next)) {
    const narrowed = remaining.filter(clue.matches);
    if (narrowed.length < remaining.length) {
      clues.push(clue);
      remaining = narrowed;
    }
    if (remaining.length === 0) break;
  }
  for (let i = clues.length - 1; i >= fixedClues; i--) {
    if (!alternatives.some(order => clues.every((clue,j) => i === j || clue.matches(order)))) clues.splice(i, 1);
  }
  return {creatures, solution, clues:clues.map(clue => clue.text)};
}

export function makePuzzle(game, level, seed, round) {
  const next = randomFor([game,level,seed,round].join('/'));
  if (game === 'chromatic') return makeChromatic(level, next);
  if (game === 'target') return makeTarget(level, next);
  if (game === 'sequence') return makeSequence(level, seed, round, next);
  if (game === 'memory-grid') return makeMemoryGrid(level, round, next);
  if (game === 'clue-grid') return makeClueGrid(level, next);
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

