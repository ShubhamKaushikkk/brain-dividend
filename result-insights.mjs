import {games, levels, duration} from './engine.mjs';

const tips = {
  chromatic:[
    'Try scanning a whole row at once. The tile that breaks the pattern can be easier to spot that way.',
    'The creatures are decoys. The clue lives in the background, around their edges.',
    'Try comparing two neighboring corners of the grid where there is less detail to look past.',
    'A shade can look different against stripes, even when the base color is the same.',
    'When a whole board looks alike, try looking at the gaps between tiles and noticing where the two sides differ.',
    'The odd tile has a different lightness. The most colorful creature can be sitting on an ordinary tile.',
    'On a 5×5 board, one odd tile sits among 24 matches.',
    'Try scanning in the opposite direction next time. A second pass can bring a different part of the board into focus.',
    'Start with two tiles that look alike and use them as your reference shade.',
    'Matching creatures can sit on different shades. Their colors give you no shortcut to the answer.',
    'If two tiles look different, compare both with a third. That can reveal which of the first two is the outlier.',
    'A methodical scan turns a 25-tile board into five small comparisons.'
  ],
  target:[
    'Switching a tile from plus to minus changes the total by twice its value.',
    'Try starting from the gap between your current total and the target. That gap is its own small puzzle.',
    'The order of your choices changes the running total along the way. The final total depends on the choices and their signs.',
    'If you overshoot the target, look for a subtractable tile that matches the difference.',
    'Two different sets of tiles can land on the same target. Your solution can differ from the one used to make the round.',
    'Adding one number and subtracting a nearby one is a useful way to make a small adjustment.',
    'A minus sign can let you use a larger number that would otherwise take the total too high.',
    'When the target is odd, count the odd tiles you use. An odd total needs an odd number of them, regardless of their signs.',
    'Leaving a number unused is also a choice. Sometimes a simpler solution starts by clearing one tile.',
    'If a particular total keeps coming up, clear the row and build a second route from another starting number.',
    'Try finding a sum slightly above the target, then look for its exact difference among the unused tiles.',
    'A two-tile difference makes a handy adjustment when neither tile alone is the number you need.'
  ],
  sequence:[
    'A steady gap and a steady ratio tell different stories. Checking both gives you two ways into a sequence.',
    'If the gaps keep changing, write down the gaps themselves. They may follow a simpler rule.',
    'With consecutive squares, the gaps increase by two each time.',
    'Every Fibonacci-style term after the first two depends on both numbers before it.',
    'Test a guessed rule against the entire row. The first pair alone can fit several rules.',
    'When gaps alternate, check the first, third, and fifth positions separately from the even positions.',
    'In a multiplication pattern, the gaps can grow while the ratio stays the same.',
    'Cubing a whole number means multiplying it by itself and by itself again.',
    'Look at the gaps from both ends of the row. A repeating rhythm can be easier to spot from the other end.',
    'The last number is useful for checking a prediction after you have worked out the rule.',
    'Changing the starting terms in a Fibonacci-style sequence can make it look unfamiliar while preserving the same rule.',
    'One way to check a rule is to use it to predict a term you were already given.'
  ],
  circuit:[
    'Four clockwise turns bring any wire tile back to its starting position.',
    'A straight wire has two distinct orientations. A corner has four.',
    'Following the path backward from the receiver can expose a turn you missed from the source.',
    'A tile on the outer edge can rule out several rotations before you trace the rest of the path.',
    'A connection travels through matching sides. One side pointing toward a neighbor is only half the connection.',
    'If the circuit stops, start your search at the last connected tile and look at its next neighbor.',
    'Try getting the source and receiver facing into the board first. That gives you two places to work from.',
    'In a straight tile, a half turn looks exactly like the original orientation.',
    'The direction a wire enters a corner determines where it must exit.',
    'The timer tracks your full run, including every turn you considered before committing.',
    'Try keeping a section that already connects and solving the break just beside it.',
    'Tracing one continuous route is often easier than deciding how every loose tile should face at once.'
  ],
  'memory-grid':[
    'Easy starts with three lights. On Hard, the final round asks you to remember nine in order.',
    'Try remembering the path as turns and stretches instead of a list of individual squares.',
    'The same group of tiles in a different order is a different pattern.',
    'When a path crosses the center, try giving the parts on either side their own short labels.',
    'Corners make handy landmarks for recalling a long pattern.',
    'Try recalling the first and last positions, then filling in the route between them.',
    'Your next practice run starts with a fresh sequence, even at the same difficulty.',
    'A square can be familiar but out of place. In this game, where and when both count.',
    'A line, a turn, and a jump can make a short description of a long path.',
    'Medium has sixteen places to look, and Hard has twenty-five.',
    'Try tracing the flashes with your eyes as if they were one continuous line.',
    'Every practice round adds a tile to the pattern at the same difficulty.'
  ],
  'clue-grid':[
    'Five creatures can stand in 120 different orders. The Hard clues narrow those down to one.',
    'A clue about one creature can pin down another creature even if its name never appears in that clue.',
    'An immediately-left clue lets you think of two creatures as one block.',
    'Somewhere to the left gives a direction without setting a distance. Those two details can unlock different placements.',
    'Two creatures with three between them must occupy opposite ends of a five-spot row.',
    'A next-to clue can be satisfied in either orientation. Check what else fixes their direction.',
    'One easy starting point is a creature with a clue about an end or an exact spot.',
    'The last empty spot can be deduced by elimination after the other placements are settled.',
    'Four creatures have 24 possible starting orders before you read a single Medium clue.',
    'Try picking two clues that mention the same creature and using them together first.',
    'A distance clue can be true in both directions. An order clue can then decide which direction fits.',
    'Each generated row has exactly one arrangement that satisfies all the written clues.'
  ],
  'signal-switch':[
    'Try naming the rule in your head before you choose a direction.',
    'The first signal after a switch is a good place to slow down for a beat.',
    'On Hard, the plane’s nose and its drift never agree.',
    'The nose can point up while the plane slides down. Two directions can be true at once.',
    'Easy changes the rule every three signals. Medium and Hard mix up the timing.',
    'On a red signal, track the body of the plane against the radar behind it.',
    'On a green signal, look at the tip of the nose as soon as the plane appears.',
    'When the two directions agree, either feature points you to the same answer.',
    'A missed signal is a chance to reset your attention before the next one.',
    'Try keeping your fingers over all four arrows so you can focus on reading the signal.',
    'Watch the rule above the radar. A familiar direction can still call for a different response.',
    'A steady run starts with finding a rhythm you can keep through a rule change.'
  ],
  'quick-compare':[
    'If both expressions start with the same amount, compare how much each one adds or subtracts.',
    'Multiplication and division happen before addition and subtraction. Parentheses can change that order.',
    'When two values get close, one small addition can decide which side is greater.',
    'An expression with three numbers can have the same value as one with two.',
    'Round both sides in your head, then check the small difference if they’re close.',
    'Counting up from the smaller number can be quicker than subtracting back.',
    'When you see a division, try reversing it into a multiplication you already know.',
    'A value can look large because of a single big number. Check what gets subtracted from it.',
    'Evaluate what’s inside parentheses first, then carry that result back into the expression.',
    'Try solving the simpler side first so you have a value to compare against.'
  ],
  daily:[
    'The same UTC date gives every player the same Daily Challenge puzzles.',
    'You made different kinds of decisions today, from spotting a shade to tracing a route.',
    'Three rounds per game give each part of the Daily Challenge a rhythm of its own.',
    'Memory Grid asks you to keep an order. Clue Grid asks you to discover one.',
    'Target works with a running total. Circuit works with a continuous path. Both give you something to trace.',
    'The daily timer includes time spent reading clues and deciding on your next move.',
    'The result grid has one group for each game in your daily set.',
    'Your Daily Challenge streak counts the days you finish a set.',
    'A new day brings new puzzles under the same game rules.',
    'If a game felt particularly satisfying today, you can find it again in Puzzle Games.',
    'The Daily Challenge asks you to switch gears each time you finish a set of three rounds.',
    'Picking a tile, testing a sum, and tracing a path each give you a different way to solve a problem.'
  ]
};

const storageKey = 'brain-dividend.result-insights.v1';
let memory;

function notebook() {
  if (memory) return memory;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved?.seen && saved?.runs && Array.isArray(saved.recent)) return saved;
  } catch { /* The current session can keep its own rotation without storage. */ }
  return {seen:{}, runs:{}, recent:[]};
}

function numberWord(count, singular, plural = singular + 's') {
  return count + ' ' + (count === 1 ? singular : plural);
}

export function recordResultInsight(result, rounds) {
  const daily = result.mode === 'daily';
  const dynamic = result.mode === 'dynamic';
  const game = daily ? 'daily' : result.game;
  const choices = tips[game].map((text,i) => ({id:game + '/' + i,text}));
  const state = notebook();
  const key = [game, result.level, result.texture, result.games?.join(','), rounds].join('/');
  const previous = state.runs[key] ?? {times:[], best:null, count:0};
  const context = daily ? 'Daily Challenge' : levels[result.level] + ' ' + games[game].name;
  if (dynamic) {
    const compare = game === 'quick-compare';
    const prompt = compare ? 'comparison' : 'signal';
    if (previous.best !== null && result.correct > previous.best) {
      choices.push({id:'personal-best', text:`New personal best for ${context}. You got ${numberWord(result.correct - previous.best,`more ${prompt}`)} right.`});
    }
    if (result.correct === rounds) choices.push({id:'dynamic-perfect',text:`You got all ${rounds} ${prompt}s right. A perfect run.`});
    if (result.bestStreak >= 4) choices.push({id:'dynamic-streak',text:`You got ${result.bestStreak} ${prompt}s right in a row.`});
    if (compare && result.tiesCorrect > 0) choices.push({id:'ties-hit',text:`You spotted ${result.tiesCorrect} of the ${result.ties} equal pairs this run.`});
    if (result.switchedCorrect > 0) choices.push({id:'switch-accuracy',text:`You got ${result.switchedCorrect} of ${result.switches} signals right immediately after the rule changed.`});
  } else {
    const faster = previous.times.filter(seconds => result.seconds < seconds).length;
    if (previous.best !== null && result.seconds < previous.best) {
      choices.push({id:'personal-best', text:'New personal best for ' + context + '. You took ' + numberWord(previous.best - result.seconds,'second') + ' off your best time on this device.'});
    }
    if (faster && previous.times.length >= 3) {
      choices.push({id:'faster', text:`You finished faster than ${faster} of your last ${previous.times.length} comparable runs on this device.`});
    }
    if (result.mistakes === 0 && game !== 'circuit') {
      choices.push({id:'clean-sweep',text:`A clean sweep. You solved all ${rounds} rounds without a recorded mistake.`});
    }
    if (result.hints === 0) choices.push({id:'no-hints',text:`You finished ${rounds} rounds without using a hint.`});
    if (previous.count >= 2) choices.push({id:'rounds-total',text:`You’ve now solved ${(previous.count + 1) * rounds} rounds in comparable ${context} runs on this device.`});
    if (result.seconds >= rounds * 3) choices.push({id:'time-per-round',text:`Your average was about ${duration(Math.round(result.seconds / rounds))} per round this time.`});
  }

  let seen = state.seen[game] ?? [];
  let available = choices.filter(choice => !seen.includes(choice.id));
  if (available.length === 0) {
    seen = [];
    available = choices;
  }
  const fresh = available.filter(choice => !state.recent.includes(choice.id));
  const pool = fresh.length ? fresh : available;
  const choice = pool.find(item => item.id === 'personal-best') ?? pool[Math.floor(Math.random() * pool.length)];
  state.seen[game] = [...seen,choice.id];
  state.recent = [...state.recent,choice.id].slice(-4);
  state.runs[key] = dynamic ? {best:Math.max(previous.best ?? 0, result.correct), count:previous.count + 1} : {
    best:previous.best === null ? result.seconds : Math.min(previous.best,result.seconds),
    times:[...previous.times,result.seconds].slice(-10),
    count:previous.count + 1
  };
  try { localStorage.setItem(storageKey,JSON.stringify(state)); } catch { memory = state; }
  return choice.text;
}

export function visitResultInsight(result) {
  if (result.insight) return result.insight.replace('the Practice room','Puzzle Games');
  const choices = tips[result.mode === 'daily' ? 'daily' : result.game];
  const date = Number(result.date?.replaceAll('-','')) || 0;
  return choices[(date + (result.seconds ?? result.correct ?? 0)) % choices.length];
}
