import {games, gameIds, levels, roundCount, dayKey, streaks, makePuzzle, rotate, powered, duration} from './engine.mjs';

const main = document.querySelector('#main');
const storageKey = 'brain-dividend.v1';
let memory = {};
let run;
let screen;
let lastDay;
function records() {
  try {
    return {...JSON.parse(localStorage.getItem(storageKey) || '{}'), ...memory};
  } catch {
    return memory;
  }
}
function save(key, result) {
  if (records()[key]) return;
  const next = {...records(), [key]:result};
  try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { memory = next; }
}
window.addEventListener('storage', () => {
  memory = {};
  if (screen === 'home') showHome(false);
  if (screen === 'stats') showStats(false);
});
function summary() {
  const dates = Object.keys(records()).filter(day => /^\d{4}-\d\d-\d\d$/.test(day));
  return {...streaks(dates), total:dates.length};
}
function page(content, nextScreen, focus = true) {
  screen = nextScreen;
  main.innerHTML = content;
  document.querySelector('#home').toggleAttribute('aria-current', screen === 'home');
  document.querySelector('#stats').toggleAttribute('aria-current', screen === 'stats');
  if (focus) {
    main.focus();
    window.scrollTo(0,0);
  }
}
function showHome(focus = true) {
  run = null;
  lastDay = dayKey();
  const daily = records()[lastDay];
  const date = new Date(lastDay + 'T00:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
  const {current,best} = summary();
  page(`
    <section class="hero">
      <div class="hero-copy"><div class="eyebrow"><span></span> THE DAILY BRAIN GAME</div>
        <h1>Give your brain<br> a little <em>play.</em></h1>
        <p>Four quick puzzles for curious minds. Take on the daily challenge or practice at your own pace.</p>
        <div class="hero-actions">
          <button id="hero-daily" class="primary">${daily ? 'View today’s result' : 'Play today’s challenge'}</button>
          <a class="hero-link" href="#practice-title">Explore the games</a>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="orbit orbit-outer"></div><div class="orbit orbit-inner"></div>
        <div class="block block-one"><span>✳</span></div>
        <div class="block block-two"><span></span><span></span><span></span></div>
        <div class="block block-three"><i></i><i></i><i></i><i></i></div>
        <div class="block block-four"><span></span></div>
        <span class="art-spark spark-one">+</span><span class="art-spark spark-two">+</span>
      </div>
    </section>
    <section class="daily" aria-labelledby="daily-title">
      <div class="daily-icon"><img src="./mark.svg" alt="" width="44" height="44"></div>
      <div class="daily-copy"><time class="eyebrow" datetime="${lastDay}">${date}</time><h2 id="daily-title">Daily Challenge</h2><p>${daily ? 'Today’s set is complete. Your results are ready to share.' : '12 rounds across four games. A new set arrives at midnight UTC.'}</p></div>
      <button id="daily" class="primary">${daily ? 'View result' : 'Play today'}</button>
    </section>
    <section class="practice" aria-labelledby="practice-title">
      <div class="section-title"><div><h2 id="practice-title">Practice room</h2><p>Pick a game and find your rhythm.</p></div>
      <div class="streak-chip"><strong>${current}</strong> day streak <span>·</span> Best ${best}</div></div>
      <div class="cards">${gameIds.map(id => {
        const game = games[id];
        return `<button class="game-card ${id}" data-game="${id}"><div class="card-art" aria-hidden="true">${game.art}</div><div class="card-copy"><small>${game.label}</small><strong>${game.name}</strong><span>${game.description}</span><b class="card-action">Practice</b></div></button>`;
      }).join('')}</div>
    </section>`, 'home', focus);
  const openDaily = () => {
    if (lastDay !== dayKey()) { showHome(); return; }
    if (daily) showResult(daily);
    else start(gameIds, 'daily', 1);
  };
  document.querySelector('#daily').onclick = openDaily;
  document.querySelector('#hero-daily').onclick = openDaily;
  main.querySelectorAll('[data-game]').forEach(button => button.onclick = () => showSetup(button.dataset.game));
}
function showSetup(id, level = 1) {
  const game = games[id];
  page(`<div class="stage"><button class="text-button" id="back">Back to games</button>
    <div class="play-panel ${id}"><div class="card-art setup-art" aria-hidden="true">${game.art}</div>
    <div class="eyebrow">PRACTICE · ${game.label}</div><h1>${game.name}</h1><p>${game.description}</p>
    <fieldset><legend>Difficulty</legend><div class="level-options">${levels.map((name,index) => `<label><input type="radio" name="level" value="${index}" ${index === level ? 'checked' : ''}><span>${name}</span></label>`).join('')}</div></fieldset>
    ${id === 'chromatic' ? '<label class="assist"><input id="assist" type="checkbox"> Add a texture cue to Chromatic tiles</label>' : ''}
    <p class="muted">${roundCount} rounds · Elapsed timer · Hints available</p><button class="primary" id="begin">Start practice</button></div></div>`, 'setup');
  document.querySelector('#back').onclick = () => showHome();
  document.querySelector('#begin').onclick = () => start([id], 'practice', Number(document.querySelector('[name=level]:checked').value), Boolean(document.querySelector('#assist')?.checked));
}
function start(ids, mode, level, texture = false) {
  const date = dayKey();
  run = {ids, mode, level, date, texture, index:0, round:0, mistakes:0, hints:0, started:Date.now(),
    seed:mode === 'daily' ? date : Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-')};
  nextPuzzle();
}
function nextPuzzle() {
  run.game = run.ids[run.index];
  run.puzzle = makePuzzle(run.game, run.level, run.seed, run.round);
  run.selected = new Set();
  run.hint = '';
  run.highlight = [];
  run.locked = false;
  play();
}
function wire(mask) {
  return '<span class="wire-center"></span>' + ['north','east','south','west'].map((side,i) =>
    mask & (1 << i) ? '<span class="wire ' + side + '"></span>' : '').join('');
}
const directions = ['north','east','south','west'];
function wireLabel(mask) {
  return directions.filter((_,i) => mask & (1 << i)).join(' and ');
}
function board() {
  const p = run.puzzle;
  if (run.game === 'chromatic') return `<div class="board chroma-board" style="--cols:${p.size}">${Array.from({length:p.size**2},(_,i) => `
    <button data-pick="${i}" class="swatch ${run.texture && i === p.odd ? 'textured' : ''}" style="--tile:hsl(${p.hue} 66% ${p.light + (i === p.odd ? p.delta : 0)}%)" aria-label="Tile ${i+1}${run.texture && i === p.odd ? ', textured' : ''}"></button>`).join('')}</div>`;
  if (run.game === 'target') return `<div class="goal"><span>TARGET</span><strong>${p.total}</strong></div><div class="number-board">${p.values.map((value,i) => `<button data-pick="${i}" aria-pressed="false">${value}</button>`).join('')}</div><p id="sum" class="muted" aria-live="polite">Selected total 0</p><div class="actions"><button id="check" class="primary" disabled>Check total</button><button id="clear" class="secondary">Clear</button></div>`;
  if (run.game === 'sequence') return `<div class="terms" aria-label="Number sequence">${p.terms.map(value => `<span>${value}</span>`).join('')}<strong>?</strong></div><div class="number-board">${p.options.map((value,i) => `<button data-pick="${i}">${value}</button>`).join('')}</div>`;
  return `<div class="circuit-key"><span>⚡ Source</span><span>● Receiver</span></div><div class="board circuit-board" style="--cols:${p.width}">${p.tiles.map((mask,i) => mask ?
    `<button class="wire-tile ${i === p.start ? 'source' : ''} ${i === p.end ? 'receiver' : ''}" data-pick="${i}" aria-label="${terminal(i)}Tile ${i+1}, ${wireLabel(mask)}">${wire(mask)}</button>` : '<span class="empty" aria-hidden="true"></span>').join('')}</div>`;
}
function terminal(i) {
  return i === run.puzzle.start ? 'Source on west side. ' : i === run.puzzle.end ? 'Receiver on east side. ' : '';
}
function play() {
  const game = games[run.game];
  const round = run.index * roundCount + run.round + 1;
  const total = run.ids.length * roundCount;
  page(`<div class="stage"><button class="text-button" id="exit">Exit game</button>
    <section class="play-panel ${run.game}">
    <div class="play-meta"><span>${run.mode === 'daily' ? 'Daily challenge' : 'Practice'} · ${levels[run.level]}</span><span class="timer" id="timer">${duration(elapsed())}</span></div>
    <progress aria-label="Rounds solved" max="${total}" value="${round-1}"></progress>
    <div class="eyebrow">ROUND ${round} OF ${total}</div><h1>${game.name}</h1><p class="instructions">${game.description} ${run.game === 'circuit' ? 'Each click turns a wire clockwise.' : ''}</p>
    ${run.game === 'chromatic' && run.mode === 'daily' ? `<label class="assist"><input id="assist" type="checkbox" ${run.texture ? 'checked' : ''}> Add a texture cue</label>` : ''}
    <div id="board">${board()}</div>
    <div class="round-tools"><button class="secondary" id="hint">Get hint</button><button class="primary" id="next" hidden>${round === total ? 'See results' : 'Next round'}</button></div>
    <p class="feedback" id="feedback" role="status"></p>
    </section></div>`,'play');
  document.querySelector('#exit').onclick = () => { if (confirm('Leave this run? Your unfinished rounds will be lost.')) showHome(); };
  document.querySelector('#hint').onclick = hint;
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
    const button = event.target.closest('[data-pick]');
    if (button && !run.locked) pick(Number(button.dataset.pick),button);
  };
  const check = document.querySelector('#check');
  if (check) {
    check.onclick = () => selectedTotal() === run.puzzle.total ? solve() : miss('That total is off. Adjust your selection and try again.');
    document.querySelector('#clear').onclick = () => { run.selected.clear(); updateSelection(); };
  }
}
function elapsed() {
  return Math.max(0,Math.floor(((run.finished || Date.now()) - run.started)/1000));
}
function selectedTotal() {
  return [...run.selected].reduce((total,i) => total + run.puzzle.values[i],0);
}
function updateSelection() {
  main.querySelectorAll('[data-pick]').forEach(button => button.setAttribute('aria-pressed',run.selected.has(Number(button.dataset.pick))));
  document.querySelector('#sum').textContent = 'Selected total ' + selectedTotal();
  document.querySelector('#check').disabled = !run.selected.size;
  feedback(run.hint);
}
function pick(i,button) {
  const p = run.puzzle;
  if (run.game === 'target') {
    if (run.selected.has(i)) run.selected.delete(i);
    else run.selected.add(i);
    updateSelection();
  } else if (run.game === 'circuit') {
    p.tiles[i] = rotate(p.tiles[i]);
    button.innerHTML = wire(p.tiles[i]);
    button.setAttribute('aria-label', terminal(i) + 'Tile ' + (i+1) + ', ' + wireLabel(p.tiles[i]));
    if (powered(p.tiles,p.width,p.start,p.end)) solve();
  } else {
    const correct = run.game === 'chromatic' ? i === p.odd : p.options[i] === p.answer;
    if (correct) { button.classList.add('correct'); solve(); }
    else { button.classList.add('wrong'); miss('Try another tile.'); }
  }
}
function feedback(message) {
  document.querySelector('#feedback').textContent = message;
}
function miss(message) {
  run.mistakes++;
  feedback(run.hint ? message + ' ' + run.hint : message);
}
function hint() {
  const p = run.puzzle;
  run.hints++;
  document.querySelector('#hint').disabled = true;
  if (run.game === 'chromatic') {
    run.hint = 'Look in row ' + (Math.floor(p.odd / p.size) + 1) + '.';
    run.highlight = Array.from({length:p.size},(_,i) => Math.floor(p.odd / p.size) * p.size + i);
  } else if (run.game === 'target') {
    run.hint = 'One possible solution uses the highlighted tile (' + p.values[p.solution[0]] + ').';
    run.highlight = [p.solution[0]];
  } else if (run.game === 'sequence') {
    run.hint = p.hint;
  } else {
    const i = p.solution.findIndex((mask,index) => mask !== p.tiles[index]);
    run.highlight = [i];
    run.hint = 'Tile ' + (i + 1) + ' should connect ' + wireLabel(p.solution[i]) + '.';
  }
  for (const i of run.highlight) main.querySelector('[data-pick="' + i + '"]')?.classList.add('highlight');
  feedback(run.hint);
}
function solve() {
  run.locked = true;
  const solved = run.index * roundCount + run.round + 1;
  document.querySelector('progress').value = solved;
  if (solved === run.ids.length * roundCount) {
    run.finished = Date.now();
    run.result = {mode:run.mode, date:run.date, game:run.ids[0], level:run.level, seconds:elapsed(), mistakes:run.mistakes, hints:run.hints, texture:run.texture};
    if (run.mode === 'daily') save(run.date,run.result);
  }
  main.querySelectorAll('#board button, #hint').forEach(button => button.disabled = true);
  document.querySelector('#board').classList.add('solved');
  feedback('Solved!');
  const next = document.querySelector('#next');
  next.hidden = false;
  next.focus();
}
function advance() {
  run.round++;
  if (run.round === roundCount) { run.index++; run.round = 0; }
  if (run.index < run.ids.length) { nextPuzzle(); return; }
  const result = run.result;
  showResult(result.mode === 'daily' ? records()[result.date] : result);
}
function shareCopy(result) {
  const label = result.mode === 'daily' ? 'Daily Challenge · ' + result.date : games[result.game].name + ' · ' + levels[result.level];
  const grid = result.mode === 'daily' ? '🟩🟩🟩  🟨🟨🟨  🟪🟪🟪  🟦🟦🟦' : '✓ ✓ ✓';
  const mistakes = result.mistakes + (result.mistakes === 1 ? ' mistake' : ' mistakes');
  const hints = result.hints + (result.hints === 1 ? ' hint' : ' hints');
  return ['Brain Dividend · ' + label, grid, [duration(result.seconds),mistakes,hints].join(' · ') + (result.texture ? ' · Texture cue' : ''), 'https://braindividend.com/'].join('\n');
}
function showResult(result) {
  run = null;
  const daily = result.mode === 'daily';
  const title = daily ? 'Daily challenge complete' : games[result.game].name + ' complete';
  page(`<div class="stage"><button class="text-button" id="back">Back to games</button>
    <section class="play-panel result"><img src="./mark.svg" alt="" width="56" height="56"><div class="eyebrow">${daily ? result.date : levels[result.level] + ' PRACTICE'}</div><h1>${title}</h1><p>${daily ? 'All 12 rounds solved. Your daily result is saved.' : 'All three rounds solved.'}</p>
    <dl class="metrics"><div><dt>Time</dt><dd>${duration(result.seconds)}</dd></div><div><dt>Mistakes</dt><dd>${result.mistakes}</dd></div><div><dt>Hints</dt><dd>${result.hints}</dd></div></dl>
    <div class="actions"><button class="primary" id="share">Copy shareable result</button>${daily ? '' : '<button class="secondary" id="again">Play again</button>'}</div>
    <p id="feedback" class="feedback" role="status"></p><textarea hidden id="copy-text" readonly aria-label="Shareable result"></textarea></section></div>`, 'result');
  document.querySelector('#back').onclick = () => showHome();
  if (!daily) document.querySelector('#again').onclick = () => start([result.game], 'practice', result.level, result.texture);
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
  const {current,best,total} = summary();
  const history = Object.keys(records()).filter(day => /^\d{4}-\d\d-\d\d$/.test(day)).sort().reverse().slice(0,10);
  page(`<div class="stage"><button class="text-button" id="back">Back to games</button><section class="play-panel result">
    <h1>My stats</h1><p>Finish a daily challenge to count it toward your streak.</p>
    <dl class="metrics"><div><dt>Current streak</dt><dd>${current}</dd></div><div><dt>Best streak</dt><dd>${best}</dd></div><div><dt>Daily sets solved</dt><dd>${total}</dd></div></dl>
    <h2>Recent daily results</h2>${history.length ? '<ul class="history">' + history.map(day => `<li><button class="secondary" data-day="${day}">${day}</button></li>`).join('') + '</ul>' : '<p>Your results will appear here after your first daily set.</p>'}
    </section></div>`,'stats',focus);
  document.querySelector('#back').onclick = () => showHome();
  main.querySelectorAll('[data-day]').forEach(button => button.onclick = () => showResult(records()[button.dataset.day]));
}
function navigate(destination) {
  if (run && !run.result && !confirm('Leave this run? Your unfinished rounds will be lost.')) return;
  destination();
}
document.querySelector('#home').onclick = () => navigate(showHome);
document.querySelector('#stats').onclick = () => navigate(showStats);
document.querySelector('.top .brand').onclick = event => { event.preventDefault(); navigate(showHome); };
setInterval(() => {
  if (screen === 'play') document.querySelector('#timer').textContent = duration(elapsed());
  if (screen === 'home' && dayKey() !== lastDay) showHome(false);
},250);
showHome(false);

