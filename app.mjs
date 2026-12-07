import {games, gameIds, dailyGameIds, dynamicGameIds, levels, roundCount, dayKey, streaks, makePuzzle, rotate, circuitPath, duration, clueCreatures} from './engine.mjs';
import {renderCompletionArt} from './completion-art.mjs';
import {recordResultInsight, visitResultInsight} from './result-insights.mjs';
import {dynamicBoard, mountDynamicGame} from './dynamic-game.mjs';
import {signalSwitch} from './signal-switch.mjs';
import {quickCompare} from './quick-compare.mjs';
import {mountJungleHero, renderJungleBackdrop} from './jungle-art.mjs';
import {bindSoundToggle, playCelebrationSound, playSound, stopSounds, unlockSound} from './game-audio.mjs';

const main = document.querySelector('#main');
const storageKey = 'brain-dividend.v1';
const originalDailyGames = ['chromatic','target','sequence','circuit'];
const dailyShareMarks = {chromatic:'🟩', target:'🟨', sequence:'🟪', circuit:'🟦', 'memory-grid':'🔹', 'clue-grid':'🟧'};
const dynamicGames = {'signal-switch':signalSwitch, 'quick-compare':quickCompare};
let memory = {};
let run;
let screen;
let lastDay;
let memoryPlaybackTimer;
let dynamicSession;
let stopJungleHero;
function records() {
  try {
    return {...JSON.parse(localStorage.getItem(storageKey) || '{}'), ...memory};
  } catch {
    return memory;
  }
}
function save(key, result) {
  const saved = records();
  if (saved[key]) return saved[key];
  const next = {...saved, [key]:result};
  try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { memory = next; }
  return result;
}
window.addEventListener('storage', () => {
  memory = {};
  if (screen === 'home') showHome(false);
  if (screen === 'stats') showStats(false);
});
function dailyKey(date, ids, rounds) {
  return `${date}/${rounds}/${ids.join('/')}`;
}
function dailyResults(saved = records()) {
  return Object.values(saved).filter(result => result?.mode === 'daily' && /^\d{4}-\d\d-\d\d$/.test(result.date));
}
function resultRounds(result) {
  return (result.games ?? originalDailyGames).length * (result.roundsPerGame ?? 3);
}
function summary(results) {
  const dates = [...new Set(results.map(result => result.date))];
  return {...streaks(dates), total:dates.length};
}
function page(content, nextScreen, focus = true) {
  clearTimeout(memoryPlaybackTimer);
  stopJungleHero?.();
  stopJungleHero = null;
  stopSounds();
  dynamicSession?.stop();
  dynamicSession = null;
  screen = nextScreen;
  main.innerHTML = content;
  for (const canvas of main.querySelectorAll('canvas[data-static-scene]')) {
    renderCompletionArt(canvas,canvas.dataset.staticScene,undefined,false);
  }
  document.querySelector('#home').toggleAttribute('aria-current', screen === 'home');
  document.querySelector('#stats').toggleAttribute('aria-current', screen === 'stats');
  if (focus) {
    main.focus();
    window.scrollTo(0,0);
  }
}
function gameCards(ids, action) {
  return `<div class="cards">${ids.map(id => {
    const game = games[id];
    return `<button class="game-card ${id}" data-game="${id}"><div class="card-art" aria-hidden="true">${gameArt(id)}</div><div class="card-copy"><small>${game.label}</small><strong>${game.name}</strong><span>${game.description}</span><b class="card-action">${action}</b></div></button>`;
  }).join('')}</div>`;
}
function showHome(focus = true) {
  run = null;
  lastDay = dayKey();
  const saved = records();
  const date = new Date(lastDay + 'T00:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
  const key = dailyKey(lastDay,dailyGameIds,roundCount);
  const daily = saved[key];
  const {current,best} = summary(dailyResults(saved));
  page(`
    <section class="hero">
      <div class="hero-copy"><div class="eyebrow"><span></span> THE DAILY BRAIN GAME</div>
        <h1>Give your brain<br> a little <em><s>prey</s> play.</em></h1>
        <p>Play the daily challenge, solve puzzles at your own pace, or test your reflexes in Dynamic Games.</p>
        <div class="hero-actions">
          <button id="hero-daily" class="primary">${daily ? 'View today’s result' : 'Play today’s challenge'}</button>
          <div class="hero-game-links">
            <a class="hero-link" href="#practice-title">Puzzle games</a>
            <a class="hero-link" href="#dynamic-title">Dynamic games</a>
          </div>
        </div>
      </div>
      <div class="hero-art">
        <div class="jungle-scene" aria-hidden="true">
          <canvas class="jungle-hero-canvas"></canvas>
          ${jungleCreatures(['moth','bee'])}
        </div>
        <button type="button" class="jungle-motion" aria-label="Pause jungle animation" hidden></button>
      </div>
    </section>
    <section class="daily" aria-labelledby="daily-title">
      <div class="daily-icon"><img src="./mark.svg" alt="" width="44" height="44"></div>
      <div class="daily-copy"><time class="eyebrow" datetime="${lastDay}">${date}</time><h2 id="daily-title">Daily Challenge</h2><p>${daily ? 'Today’s set is complete. Your results are ready to share.' : `${dailyGameIds.length * roundCount} rounds across ${dailyGameIds.length} games. A new set arrives at midnight UTC.`}</p></div>
      <button id="daily" class="primary">${daily ? 'View result' : 'Play today'}</button>
    </section>
    <section class="practice" aria-labelledby="practice-title">
      <div class="section-title"><div><h2 id="practice-title">Puzzle Games</h2><p>Pick a game and find your rhythm.</p></div>
      <div class="streak-chip"><strong>${current}</strong> day streak <span>·</span> Best ${best}</div></div>
      ${gameCards(gameIds, 'Practice')}
    </section>
    <section class="practice" aria-labelledby="dynamic-title">
      <div class="section-title"><div><h2 id="dynamic-title">Dynamic Games</h2><p>Quick decisions under pressure.</p></div></div>
      ${gameCards(dynamicGameIds, 'Play')}
    </section>`, 'home', focus);
  stopJungleHero = mountJungleHero(main.querySelector('.hero-art'));
  const openDaily = () => {
    if (lastDay !== dayKey()) { showHome(); return; }
    const result = records()[key];
    if (result) showResult(result);
    else start(dailyGameIds, 'daily', 1);
  };
  document.querySelector('#daily').onclick = openDaily;
  document.querySelector('#hero-daily').onclick = openDaily;
  main.querySelectorAll('[data-game]').forEach(button => button.onclick = () => showSetup(button.dataset.game));
}
function backToGame(id) {
  showHome();
  if (dynamicGameIds.includes(id)) main.querySelector(`[data-game="${id}"]`).focus();
}
function dynamicLevelSummary(game, level) {
  const {count, time} = game.levels[level];
  const prompt = game.roundName.toLowerCase();
  return `Timed game · ${count} ${prompt}s · ${time / 1000} seconds per ${prompt}`;
}
function showSetup(id, level = 1) {
  const game = games[id];
  const dynamic = dynamicGames[id];
  page(`<div class="stage"><button class="text-button" id="back">Back to games</button>
    <div class="play-panel ${id}"><div class="card-art setup-art" aria-hidden="true">${gameArt(id)}</div>
    <div class="eyebrow">${dynamic ? 'DYNAMIC GAMES' : 'PRACTICE'} · ${game.label}</div><h1>${game.name}</h1><p>${game.description}</p>
    ${dynamic?.setup ?? ''}
    <fieldset><legend>Difficulty</legend><div class="level-options">${levels.map((name,index) => `<label><input type="radio" name="level" value="${index}" ${index === level ? 'checked' : ''}><span>${name}</span></label>`).join('')}</div></fieldset>
    ${id === 'chromatic' ? '<label class="assist"><input id="assist" type="checkbox"> Add a texture cue to Chromatic tiles</label>' : ''}
    <p class="muted" id="level-summary">${dynamic ? dynamicLevelSummary(dynamic, level) : `${roundCount} rounds · Elapsed timer · ${id === 'memory-grid' ? 'Pattern replay available' : 'Hints available'}`}</p>
    ${dynamic ? `<div class="actions"><button type="button" class="primary" id="begin">Start timed game</button>
      <button type="button" class="secondary" id="begin-trial">Start untimed trial</button></div>` : '<button class="primary" id="begin">Start practice</button>'}</div></div>`, 'setup');
  const selectedLevel = () => Number(main.querySelector('[name=level]:checked').value);
  if (dynamic) {
    main.querySelector('fieldset').onchange = () => {
      main.querySelector('#level-summary').textContent = dynamicLevelSummary(dynamic, selectedLevel());
    };
    main.querySelector('#begin-trial').onclick = () => startDynamic(id, selectedLevel(), {withTrial:true});
  }
  main.querySelector('#back').onclick = () => backToGame(id);
  main.querySelector('#begin').onclick = () => {
    if (dynamic) startDynamic(id, selectedLevel());
    else start([id], 'practice', selectedLevel(), Boolean(main.querySelector('#assist')?.checked));
  };
}
function startDynamic(id, level, {withTrial = false} = {}) {
  run = null;
  const game = dynamicGames[id];
  page(`<div class="stage dynamic-stage"><button class="text-button" id="exit">Exit game</button>
    <section class="play-panel ${id} dynamic-panel">
      <div class="play-meta dynamic-meta"><span>${levels[level]} · <span id="dynamic-round"></span></span><span id="dynamic-score"></span></div>
      <progress aria-label="Signals completed" value="0"></progress>
      <h1>${games[id].name}</h1>
      ${dynamicBoard(game)}
      <div class="dynamic-options"><button class="text-button" id="dynamic-pause">Pause</button></div>
    </section></div>`, 'dynamic');
  main.querySelector('#exit').onclick = () => navigate(() => backToGame(id));
  const finish = score => {
    const result = {mode:'dynamic', game:id, level, date:dayKey(), ...score};
    result.insight = recordResultInsight(result, score.count);
    main.querySelector('#dynamic-view-results').onclick = () => showResult(result, true);
  };
  unlockSound();
  dynamicSession = mountDynamicGame(main.querySelector('.dynamic-panel'), game, level, {withTrial, finish});
}
function start(ids, mode, level, texture = false) {
  unlockSound();
  const date = dayKey();
  run = {ids, mode, level, date, texture, index:0, round:0, mistakes:0, hints:0, started:Date.now(),
    seed:mode === 'daily' ? date : Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')};
  nextPuzzle();
}
function nextPuzzle() {
  run.game = run.ids[run.index];
  run.puzzle = makePuzzle(run.game, run.level, run.seed, run.round);
  run.selected = new Map();
  run.hint = '';
  run.highlight = [];
  run.locked = false;
  if (run.game === 'memory-grid') run.memoryGrid = {phase:'ready', step:0};
  if (run.game === 'clue-grid') run.clueGrid = {spots:run.puzzle.creatures.map(() => null), selected:null};
  play();
}
const directions = ['north','east','south','west'];
function wire(mask) {
  return directions.filter((_,i) => mask & (1 << i)).map(side => `<span class="wire ${side}"></span>`).join('') +
    '<span class="wire-center"></span>';
}
function wireLabel(mask) {
  return directions.filter((_,i) => mask & (1 << i)).join(' and ');
}
function showCurrent(path) {
  playSound('power');
  const animate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const period = path.length * 2 + 5;
  for (const [index, {cell, incoming, outgoing}] of path.entries()) {
    const tile = main.querySelector(`[data-pick="${cell}"]`);
    tile.classList.add('energized');
    if (!animate) continue;
    for (const [half, direction] of [incoming, outgoing].entries()) {
      const pulse = document.createElement('span');
      pulse.className = 'current-pulse';
      tile.querySelector('.' + directions[direction]).append(pulse);
      const axis = direction % 2 ? 'X' : 'Y';
      const outward = direction === 1 || direction === 2 ? 1 : -1;
      const travel = half === 0 ? -outward : outward;
      const start = `translate${axis}(${-travel * 75}%)`;
      const end = `translate${axis}(${travel * 75}%)`;
      const step = index * 2 + half;
      pulse.animate([
        {transform:start, offset:0},
        {transform:start, offset:step / period},
        {transform:end, offset:(step + 1.5) / period},
        {transform:end, offset:1}
      ], {duration:period * 90, iterations:Infinity});
    }
  }
}
const signs = {0:'',1:'+', '-1':'−'};
const numberStates = {0:'unused',1:'added', '-1':'subtracted'};
function targetTileLabel(value, sign = 0) {
  return `${value}, ${numberStates[sign]}`;
}
function creatureArt(kind, hue, {x = 50, y = 50, tilt = 0} = {}) {
  return `<span class="creature ${kind}" aria-hidden="true" style="--creature-hue:${hue};--creature-x:${x}%;--creature-y:${y}%;--creature-tilt:${tilt}deg">
    <span class="creature-body"></span><span class="creature-head"></span>
  </span>`;
}
function clueCreatureArt(kind) {
  return creatureArt(kind, clueCreatures[kind].hue);
}
function jungleCreatures(kinds) {
  return kinds.map(kind => `<span class="jungle-creature jungle-${kind}">${clueCreatureArt(kind)}</span>`).join('');
}
function gameArt(id) {
  if (id === 'clue-grid') {
    return ['beetle','moth','snail'].map(kind => `<span class="clue-art-tile">${clueCreatureArt(kind)}</span>`).join('');
  }
  return games[id].art;
}
function chromaticBoard(puzzle) {
  const {size, odd, hue, light, delta, creatures} = puzzle;
  return `<div class="board chroma-board" data-level="${run.level}" style="--cols:${size}">${creatures.map((creature,i) => {
    const textured = run.texture && i === odd;
    const shade = light + (i === odd ? delta : 0);
    return `<button data-pick="${i}" class="swatch${textured ? ' textured' : ''}" style="--tile:hsl(${hue} 66% ${shade}%)" aria-label="Tile ${i+1}${textured ? ', textured' : ''}">
      ${creatureArt(creature.kind, creature.hue, creature)}
    </button>`;
  }).join('')}</div>`;
}
function clueGridBoard({creatures, clues}) {
  return `<ul class="clue-list" aria-label="Clues">${clues.map(clue => `<li>${clue}</li>`).join('')}</ul>
    <div class="clue-spots" role="group" aria-label="Arrangement" style="--cols:${creatures.length}">${creatures.map((_,i) => `
      <button type="button" class="clue-spot" data-pick="${i}" aria-label="Spot ${i + 1}, empty"><span class="clue-spot-art"></span><span class="clue-spot-number" aria-hidden="true">${i + 1}</span></button>`).join('')}</div>
    <div class="clue-tray" role="group" aria-label="Creatures">${creatures.map(kind => `
      <button type="button" class="clue-piece" data-creature="${kind}" aria-pressed="false"><span class="clue-piece-art">${clueCreatureArt(kind)}</span>${clueCreatures[kind].name}</button>`).join('')}</div>
    <div class="actions"><button id="check" class="primary" disabled>Check arrangement</button><button id="clear" class="secondary">Clear</button></div>`;
}
function board() {
  const p = run.puzzle;
  if (run.game === 'chromatic') return chromaticBoard(p);
  if (run.game === 'target') return `<div class="goal"><span>TARGET</span><strong>${p.total}</strong></div><div class="number-board">${p.values.map((value,i) => `<button data-pick="${i}" data-sign="0" aria-label="${targetTileLabel(value)}"><span class="signed-number"><span class="tile-sign" aria-hidden="true"></span>${value}</span></button>`).join('')}</div><p id="sum" class="muted" aria-live="polite">Selected total 0</p><div class="actions"><button id="check" class="primary" disabled>Check total</button><button id="clear" class="secondary">Clear</button></div>`;
  if (run.game === 'sequence') return `<div class="terms" aria-label="Number sequence">${p.terms.map(value => `<span>${value}</span>`).join('')}<strong>?</strong></div><div class="number-board">${p.options.map((value,i) => `<button data-pick="${i}">${value}</button>`).join('')}</div>`;
  if (run.game === 'memory-grid') return `<div class="board memory-board" role="group" aria-label="Memory tiles" style="--cols:${p.size}">${Array.from({length:p.size ** 2}, (_,i) => `<button type="button" class="memory-tile" data-pick="${i}" aria-label="Tile ${i + 1}" disabled></button>`).join('')}</div><span class="memory-cue" aria-live="polite" id="memory-cue"></span>`;
  if (run.game === 'clue-grid') return clueGridBoard(p);
  return `<div class="circuit-key"><span>⚡ Source</span><span>● Receiver</span></div><div class="board circuit-board" style="--cols:${p.width}">${p.tiles.map((mask,i) => mask ?
    `<button class="wire-tile ${i === p.start ? 'source' : ''} ${i === p.end ? 'receiver' : ''}" data-pick="${i}" aria-label="${terminal(i)}Tile ${i+1}, ${wireLabel(mask)}">${wire(mask)}</button>` : '<span class="empty" aria-hidden="true"></span>').join('')}</div>`;
}
function terminal(i) {
  return i === run.puzzle.start ? 'Source on west side. ' : i === run.puzzle.end ? 'Receiver on east side. ' : '';
}
function play() {
  const game = games[run.game];
  const memoryGame = run.game === 'memory-grid';
  const round = run.index * roundCount + run.round + 1;
  const total = run.ids.length * roundCount;
  let roundInstructions = '';
  if (run.game === 'target') {
    roundInstructions = 'Select a number to cycle through +, −, and unused. Use both signs.';
  } else if (run.game === 'circuit') {
    roundInstructions = 'Each click turns a wire clockwise.';
  } else if (run.game === 'clue-grid') {
    roundInstructions = 'Select a creature, then select a spot.';
  }
  const boardMarkup = `<div id="board">${board()}</div>`;
  const roundTools = `<div class="round-tools"><button class="${memoryGame ? 'primary' : 'secondary'}" id="hint">${memoryGame ? 'Show pattern' : 'Get hint'}</button><button class="primary" id="next" hidden>${round === total ? 'View results' : 'Next round'}</button></div>
    <p class="feedback" id="feedback" role="status">${memoryGame ? `${run.puzzle.pattern.length} tiles to remember.` : ''}</p>`;
  page(`<div class="stage"><button class="text-button" id="exit">Exit game</button>
    <section class="play-panel ${run.game}">
    <div class="play-meta"><span>${run.mode === 'daily' ? 'Daily challenge' : 'Practice'} · ${levels[run.level]}</span><span class="timer" id="timer">${duration(elapsed())}</span></div>
    <progress aria-label="Rounds solved" max="${total}" value="${round-1}"></progress>
    <div class="eyebrow">ROUND ${round} OF ${total}</div><h1>${game.name}</h1><p class="instructions">${game.description} ${roundInstructions}</p>
    ${run.game === 'chromatic' && run.mode === 'daily' ? `<label class="assist"><input id="assist" type="checkbox" ${run.texture ? 'checked' : ''}> Add a texture cue</label>` : ''}
    ${memoryGame ? roundTools + boardMarkup : boardMarkup + roundTools}
    </section></div>`,'play');
  document.querySelector('#exit').onclick = () => navigate(showHome);
  document.querySelector('#hint').onclick = memoryGame ? showMemoryPattern : hint;
  document.querySelector('#next').onclick = advance;
  const assist = document.querySelector('#assist');
  if (assist) assist.onchange = () => {
    run.texture = assist.checked;
    document.querySelectorAll('[data-pick]').forEach((button,i) => {
      const odd = run.texture && i === run.puzzle.odd;
      button.classList.toggle('textured', odd);
      button.setAttribute('aria-label', 'Tile ' + (i + 1) + (odd ? ', textured' : ''));
    });
  };
  document.querySelector('#board').onclick = event => {
    if (run.locked) return;
    const creature = event.target.closest('[data-creature]');
    if (creature) selectClueCreature(creature.dataset.creature);
    const button = event.target.closest('[data-pick]');
    if (button) pick(Number(button.dataset.pick),button);
  };
  const check = document.querySelector('#check');
  if (run.game === 'clue-grid') {
    check.onclick = () => run.clueGrid.spots.every((kind,i) => kind === run.puzzle.solution[i])
      ? solve('All clues satisfied!') : miss('Something is out of place. Recheck the clues and try again.');
    document.querySelector('#clear').onclick = () => {
      playSound('clear');
      run.clueGrid.spots.fill(null);
      run.clueGrid.selected = null;
      updateClueGrid();
    };
  } else if (check) {
    check.onclick = () => targetSelection().total === run.puzzle.total ? solve() : miss('That total is off. Adjust your selection and try again.');
    document.querySelector('#clear').onclick = () => { playSound('clear'); run.selected.clear(); updateSelection(); };
  }
}
function elapsed() {
  return Math.max(0,Math.floor(((run.finished || Date.now()) - run.started)/1000));
}
function targetSelection() {
  let total = 0, hasAddition = false, hasSubtraction = false;
  for (const [i, sign] of run.selected) {
    total += sign * run.puzzle.values[i];
    if (sign === 1) hasAddition = true;
    else hasSubtraction = true;
  }
  return {total, hasAddition, hasSubtraction};
}
function updateSelection() {
  const {values} = run.puzzle;
  main.querySelectorAll('[data-pick]').forEach(button => {
    const i = Number(button.dataset.pick);
    const sign = run.selected.get(i) || 0;
    button.dataset.sign = sign;
    button.querySelector('.tile-sign').textContent = signs[sign];
    button.setAttribute('aria-label', targetTileLabel(values[i], sign));
  });
  const {total, hasAddition, hasSubtraction} = targetSelection();
  document.querySelector('#sum').textContent = `Selected total ${total}`;
  document.querySelector('#check').disabled = !(hasAddition && hasSubtraction);
  feedback(run.hint);
}
function showMemoryPattern() {
  const {memoryGrid, puzzle, level} = run;
  const control = document.querySelector('#hint');
  const cue = document.querySelector('#memory-cue');
  const board = main.querySelector('.memory-board');
  const tiles = board.querySelectorAll('.memory-tile');
  if (memoryGrid.phase === 'recall') run.hints++;
  memoryGrid.phase = 'watch';
  memoryGrid.step = 0;
  control.disabled = true;
  control.textContent = 'Showing pattern…';
  tiles.forEach(tile => {
    tile.disabled = true;
    tile.classList.remove('recalled','wrong');
  });
  feedback('Watch the pattern.');
  board.scrollIntoView({block:'nearest'});

  const lightTime = [680,540,420][level];
  function showTile(step) {
    if (step === puzzle.pattern.length) {
      playSound('memoryReady');
      memoryGrid.phase = 'recall';
      cue.textContent = '';
      tiles.forEach(tile => tile.disabled = false);
      control.disabled = false;
      control.textContent = 'Replay pattern';
      control.classList.replace('primary','secondary');
      feedback('Your turn. Tap the tiles in the same order.');
      if (document.activeElement === document.body || document.activeElement === control) tiles[0].focus({preventScroll:true});
      return;
    }
    const index = puzzle.pattern[step];
    tiles[index].classList.add('lit');
    playSound('memoryTile');
    cue.textContent = `Tile ${index + 1}`;
    memoryPlaybackTimer = setTimeout(() => {
      tiles[index].classList.remove('lit');
      memoryPlaybackTimer = setTimeout(() => showTile(step + 1), 180);
    }, lightTime);
  }
  memoryPlaybackTimer = setTimeout(() => showTile(0), 325);
}
function pickMemoryTile(index, tile) {
  const {memoryGrid, puzzle} = run;
  if (memoryGrid.phase !== 'recall') return;
  main.querySelector('.memory-tile.wrong')?.classList.remove('wrong');
  if (index !== puzzle.pattern[memoryGrid.step]) {
    memoryGrid.step = 0;
    main.querySelectorAll('.memory-tile.recalled').forEach(button => button.classList.remove('recalled'));
    tile.classList.add('wrong');
    miss('That tile was out of order. Start again or replay the pattern.');
    return;
  }
  tile.classList.add('recalled');
  memoryGrid.step++;
  if (memoryGrid.step === puzzle.pattern.length) solve('Pattern matched!');
  else {
    playSound('memoryTap');
    feedback(`${memoryGrid.step} of ${puzzle.pattern.length} tiles matched.`);
  }
}
function updateClueGrid(message = '') {
  const {spots, selected} = run.clueGrid;
  main.querySelectorAll('.clue-spot').forEach((button,i) => {
    const kind = spots[i];
    button.querySelector('.clue-spot-art').innerHTML = kind ? clueCreatureArt(kind) : '';
    button.classList.toggle('filled', Boolean(kind));
    button.classList.toggle('selected', Boolean(kind) && kind === selected);
    button.setAttribute('aria-label', `Spot ${i + 1}, ${kind ? clueCreatures[kind].name : 'empty'}`);
  });
  main.querySelectorAll('[data-creature]').forEach(button => {
    const kind = button.dataset.creature;
    const spot = spots.indexOf(kind);
    button.classList.toggle('placed', spot !== -1);
    button.setAttribute('aria-pressed', kind === selected);
    button.setAttribute('aria-label', clueCreatures[kind].name + (spot === -1 ? '' : `, in spot ${spot + 1}`));
  });
  document.querySelector('#check').disabled = spots.some(spot => spot === null);
  feedback(message || run.hint);
}
function selectClueCreature(kind) {
  const state = run.clueGrid;
  state.selected = state.selected === kind ? null : kind;
  playSound('creatureSelect');
  updateClueGrid(state.selected ? `${clueCreatures[kind].name} selected. Choose a spot.` : '');
}
function placeClueCreature(index) {
  const state = run.clueGrid;
  const {spots, selected} = state;
  if (!selected) {
    if (spots[index]) selectClueCreature(spots[index]);
    else feedback('Select a creature first.');
    return;
  }
  const from = spots.indexOf(selected);
  if (from !== -1) spots[from] = spots[index];
  spots[index] = selected;
  state.selected = null;
  playSound('creaturePlace');
  updateClueGrid();
}
function pick(i,button) {
  const p = run.puzzle;
  if (run.game === 'target') {
    const sign = run.selected.get(i);
    if (sign === -1) {
      run.selected.delete(i);
      playSound('clear');
    } else {
      run.selected.set(i, sign === 1 ? -1 : 1);
      playSound(sign === 1 ? 'subtract' : 'add');
    }
    updateSelection();
  } else if (run.game === 'circuit') {
    p.tiles[i] = rotate(p.tiles[i]);
    button.innerHTML = wire(p.tiles[i]);
    button.setAttribute('aria-label', terminal(i) + 'Tile ' + (i+1) + ', ' + wireLabel(p.tiles[i]));
    const path = circuitPath(p.tiles,p.width,p.start,p.end);
    if (path) {
      showCurrent(path);
      solve('Circuit powered!');
    } else playSound('turn');
  } else if (run.game === 'memory-grid') {
    pickMemoryTile(i,button);
  } else if (run.game === 'clue-grid') {
    placeClueCreature(i);
  } else {
    const correct = run.game === 'chromatic' ? i === p.odd : p.options[i] === p.answer;
    if (correct) { button.classList.add('correct'); solve(run.game === 'sequence' ? 'Solved! ' + p.hint : undefined); }
    else { button.classList.add('wrong'); miss(run.game === 'sequence' ? 'Try another number.' : 'Try another tile.'); }
  }
}
function feedback(message) {
  document.querySelector('#feedback').textContent = message;
}
function miss(message) {
  run.mistakes++;
  playSound('wrong');
  feedback(run.hint ? message + ' ' + run.hint : message);
}
function hint() {
  const p = run.puzzle;
  run.hints++;
  playSound('hint');
  document.querySelector('#hint').disabled = true;
  if (run.game === 'chromatic') {
    run.hint = 'Look in row ' + (Math.floor(p.odd / p.size) + 1) + '.';
    run.highlight = Array.from({length:p.size},(_,i) => Math.floor(p.odd / p.size) * p.size + i);
  } else if (run.game === 'target') {
    const [i] = p.solution.subtract;
    run.hint = `Subtract the highlighted ${p.values[i]} in one possible solution.`;
    run.highlight = [i];
  } else if (run.game === 'sequence') {
    run.hint = p.hint;
  } else if (run.game === 'clue-grid') {
    const i = p.solution.findIndex((kind,index) => kind !== run.clueGrid.spots[index]);
    // A complete correct row may still be waiting for the player to check it.
    run.highlight = i === -1 ? [] : [i];
    run.hint = i === -1 ? 'All creatures are in the right spots. Check your arrangement.' : `The ${clueCreatures[p.solution[i]].name.toLowerCase()} belongs in spot ${i + 1}.`;
  } else {
    const i = p.solution.findIndex((mask,index) => mask !== p.tiles[index]);
    run.highlight = [i];
    run.hint = 'Tile ' + (i + 1) + ' should connect ' + wireLabel(p.solution[i]) + '.';
  }
  for (const i of run.highlight) main.querySelector('[data-pick="' + i + '"]')?.classList.add('highlight');
  feedback(run.hint);
}
function solve(message = 'Solved!') {
  run.locked = true;
  if (run.game !== 'circuit') playSound(run.game === 'sequence' ? 'sequenceMatch' : 'correct');
  const solved = run.index * roundCount + run.round + 1;
  document.querySelector('progress').value = solved;
  if (solved === run.ids.length * roundCount) {
    run.finished = Date.now();
    const result = {mode:run.mode, date:run.date, game:run.ids[0], level:run.level, seconds:elapsed(), mistakes:run.mistakes, hints:run.hints, texture:run.texture};
    if (run.mode === 'daily') {
      result.games = run.ids;
      result.roundsPerGame = roundCount;
      const key = dailyKey(result.date,result.games,result.roundsPerGame);
      run.result = records()[key] ?? save(key,{...result, insight:recordResultInsight(result,solved)});
    } else {
      run.result = {...result, insight:recordResultInsight(result,solved)};
    }
  }
  main.querySelectorAll('#board button, #hint').forEach(button => button.disabled = true);
  document.querySelector('#board').classList.add('solved');
  feedback(message);
  const next = document.querySelector('#next');
  next.hidden = false;
  next.focus({preventScroll:Boolean(run.result)});
}
function advance() {
  run.round++;
  if (run.round === roundCount) { run.index++; run.round = 0; }
  if (run.index < run.ids.length) { nextPuzzle(); return; }
  showResult(run.result, true);
}
function shareCopy(result) {
  const label = result.mode === 'daily' ? 'Daily Challenge · ' + result.date : games[result.game].name + ' · ' + levels[result.level];
  if (result.mode === 'dynamic') {
    return [`Brain Dividend · ${label}`, `${result.correct}/${result.count} correct · Best streak ${result.bestStreak}`, 'https://braindividend.com/'].join('\n');
  }
  const grid = result.mode === 'daily'
    ? (result.games ?? originalDailyGames).map(game => (dailyShareMarks[game] ?? '✓').repeat(result.roundsPerGame ?? 3)).join('  ')
    : '✓ ✓ ✓';
  const mistakes = result.mistakes + (result.mistakes === 1 ? ' mistake' : ' mistakes');
  const hints = result.hints + (result.hints === 1 ? ' hint' : ' hints');
  return ['Brain Dividend · ' + label, grid, [duration(result.seconds),mistakes,hints].join(' · ') + (result.texture ? ' · Texture cue' : ''), 'https://braindividend.com/'].join('\n');
}
function showResult(result, animate = false) {
  if (animate) unlockSound();
  run = null;
  const daily = result.mode === 'daily';
  const dynamic = result.mode === 'dynamic';
  const scene = daily ? 'daily' : result.game;
  const title = daily ? 'Daily challenge complete' : games[result.game].name + ' complete';
  const category = daily ? result.date : `${levels[result.level]} ${dynamic ? '· DYNAMIC GAMES' : 'PRACTICE'}`;
  const prompt = dynamicGames[result.game]?.roundName.toLowerCase();
  const recap = daily ? `All ${resultRounds(result)} rounds solved. Your daily result is saved.` : dynamic
    ? (result.missed ? `${result.missed} ${prompt}${result.missed === 1 ? '' : 's'} timed out.` : `You answered every ${prompt} before the timer ran out.`)
    : 'All three rounds solved.';
  const breakdown = result.game === 'quick-compare' ? ['Equal pairs hit',`${result.tiesCorrect}/${result.ties}`] : ['Rule switches hit',`${result.switchedCorrect}/${result.switches}`];
  const metrics = dynamic
    ? [['Correct',`${result.correct}/${result.count}`],['Best streak',result.bestStreak],breakdown]
    : [['Time',duration(result.seconds)],['Mistakes',result.mistakes],['Hints',result.hints]];
  page(`<div class="stage"><button class="text-button" id="back">Back to games</button>
    <section class="play-panel result">
    <div class="result-celebration${animate ? ' animated' : ''}" data-scene="${scene}" aria-hidden="true"><canvas id="completion-art" width="640" height="380"></canvas></div>
    <div class="eyebrow">${category}</div><h1>${title}</h1><p class="result-message" id="result-insight"></p><p class="muted">${recap}</p>
    <dl class="metrics">${metrics.map(([label,value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <div class="actions"><button class="primary" id="share">Copy shareable result</button>${daily ? '' : '<button class="secondary" id="again">Play again</button>'}</div>
    <p id="feedback" class="feedback" role="status"></p><textarea hidden id="copy-text" readonly aria-label="Shareable result"></textarea></section></div>`, 'result');
  document.querySelector('#result-insight').textContent = visitResultInsight(result);
  const detail = daily ? {games:result.games ?? originalDailyGames} : undefined;
  renderCompletionArt(main.querySelector('#completion-art'),scene,detail,animate);
  if (animate) playCelebrationSound(scene, !matchMedia('(prefers-reduced-motion: reduce)').matches, detail?.games);
  document.querySelector('#back').onclick = () => backToGame(result.game);
  if (!daily) document.querySelector('#again').onclick = () => {
    if (dynamic) startDynamic(result.game, result.level);
    else start([result.game], 'practice', result.level, result.texture);
  };
  document.querySelector('#share').onclick = async () => {
    const copy = shareCopy(result);
    try { await navigator.clipboard.writeText(copy); feedback('Result copied.'); }
    catch {
      const field = document.querySelector('#copy-text');
      if (!field) return;
      field.hidden = false;
      field.value = copy;
      field.focus();
      field.select();
      feedback('Select and copy the result below.');
    }
  };
}
function showStats(focus = true) {
  run = null;
  const results = dailyResults();
  const {current,best,total} = summary(results);
  const history = results.sort((a,b) => b.date.localeCompare(a.date) || resultRounds(b) - resultRounds(a)).slice(0,10);
  page(`<div class="stage"><button class="text-button" id="back">Back to games</button><section class="play-panel result">
    <h1>My stats</h1><p>Finish a daily challenge to count it toward your streak.</p>
    <dl class="metrics"><div><dt>Current streak</dt><dd>${current}</dd></div><div><dt>Best streak</dt><dd>${best}</dd></div><div><dt>Daily sets solved</dt><dd>${total}</dd></div></dl>
    <h2>Recent daily results</h2>${history.length ? '<ul class="history">' + history.map((result,i) => `<li><button class="secondary" data-result="${i}">${result.date} · ${resultRounds(result)} rounds</button></li>`).join('') + '</ul>' : '<p>Your results will appear here after your first daily set.</p>'}
    </section></div>`,'stats',focus);
  document.querySelector('#back').onclick = () => showHome();
  main.querySelectorAll('[data-result]').forEach(button => button.onclick = () => showResult(history[Number(button.dataset.result)]));
}
function navigate(destination) {
  dynamicSession?.pause();
  const unfinished = dynamicSession ? !dynamicSession.completed : run && !run.result;
  if (unfinished && !confirm('Leave this run? Your unfinished progress will be lost.')) return;
  destination();
}
document.querySelector('#home').onclick = () => navigate(showHome);
bindSoundToggle(document.querySelector('#sound-toggle'));
document.querySelector('#stats').onclick = () => navigate(showStats);
document.querySelector('.top .brand').onclick = event => { event.preventDefault(); navigate(showHome); };
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSounds(); });
window.addEventListener('pagehide', stopSounds);
setInterval(() => {
  if (screen === 'play') document.querySelector('#timer').textContent = duration(elapsed());
  if (screen === 'home' && dayKey() !== lastDay) showHome(false);
},250);
const jungleCanvas = document.querySelector('.jungle-backdrop canvas');
document.querySelector('.jungle-critters').innerHTML = jungleCreatures(['beetle','snail','spider']);
new ResizeObserver(() => renderJungleBackdrop(jungleCanvas)).observe(jungleCanvas);
showHome(false);

