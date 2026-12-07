import {playSound} from './game-audio.mjs';

export function dynamicBoard(game) {
  return `${game.board}
    <div class="dynamic-meter" id="dynamic-meter" aria-hidden="true" hidden><span id="dynamic-meter-fill"></span></div>
    <p class="dynamic-feedback" id="dynamic-feedback"></p>
    <div class="dynamic-controls" role="group" aria-label="Answer controls">${game.controls.map(({name,symbol}, i) =>
      `<button type="button" class="secondary" data-choice="${i}" aria-label="${name}">${symbol}</button>`).join('')}</div>
    <button type="button" class="primary" id="dynamic-start-timed" hidden>Start timed game</button>
    <button type="button" class="primary" id="dynamic-view-results" hidden>View results</button>
    <span class="dynamic-announcement" id="dynamic-announcement" aria-live="polite" aria-atomic="true"></span>`;
}

export function mountDynamicGame(panel, game, level, {withTrial, finish}) {
  const prompts = game.makePrompts(level);
  const {trialPrompts, roundName} = game;
  const {time} = game.levels[level];
  const {length:count} = prompts;
  const events = new AbortController();
  const {signal} = events;
  const field = id => panel.querySelector('#dynamic-' + id);
  const board = panel.querySelector('[data-prompt-board]');
  const meter = field('meter-fill');
  const pauseButton = field('pause');
  const startTimed = field('start-timed');
  const viewResults = field('view-results');
  const controls = panel.querySelector('.dynamic-controls');
  const progress = panel.querySelector('progress');
  board.style.setProperty('--prompt-time', `${time}ms`);
  const answers = [];
  let trial = withTrial, trialIndex = 0;
  let index = 0, correct = 0, streak = 0, bestStreak = 0, missed = 0;
  let phase, paused = false, remaining, nextAction, deadline, timeout, clock;
  const currentPrompt = () => trial ? trialPrompts[trialIndex] : prompts[index];

  function beginMode() {
    panel.toggleAttribute('data-trial', trial);
    field('meter').hidden = trial;
    field('score').textContent = trial ? 'Untimed' : '0 correct';
    progress.setAttribute('aria-label', trial ? 'Trial prompts completed' : `${roundName}s completed`);
    progress.max = trial ? trialPrompts.length : count;
    progress.value = 0;
    nextPrompt();
  }

  function schedule(action, delay) {
    nextAction = action;
    deadline = performance.now() + delay;
    timeout = setTimeout(() => {
      nextAction = null;
      action();
    }, delay);
  }

  function feedback(message) {
    field('feedback').textContent = message;
    field('announcement').textContent = message;
  }

  function closePrompt(right) {
    phase = 'feedback';
    board.dataset.phase = phase;
    board.dataset.outcome = right ? 'correct' : 'miss';
    controls.setAttribute('aria-disabled', 'true');
  }

  function nextPrompt() {
    if (trial && trialIndex === trialPrompts.length) {
      phase = 'ready';
      field('round').textContent = 'Trial complete';
      feedback(`The timer starts with the next ${roundName.toLowerCase()}.`);
      controls.hidden = true;
      pauseButton.hidden = true;
      startTimed.hidden = false;
      startTimed.focus();
      return;
    }
    const prompt = currentPrompt();
    phase = 'answer';
    const round = trial ? `Trial ${trialIndex + 1} of ${trialPrompts.length}` : `${roundName} ${index + 1} of ${count}`;
    field('round').textContent = round;
    field('feedback').textContent = '';
    board.dataset.phase = phase;
    delete board.dataset.outcome;
    game.renderPrompt(panel, board, prompt, trial);
    if (game.promptSound) playSound(game.promptSound);
    controls.removeAttribute('aria-disabled');
    field('announcement').textContent = `${round}. ${game.describe(prompt)}`;
    if (trial) return;
    clock?.cancel();
    clock = meter.animate([{transform:'scaleX(1)'}, {transform:'scaleX(0)'}], {duration:time, fill:'forwards'});
    schedule(() => answer(null), time);
  }

  function answerTrial(choice, prompt) {
    const expected = game.answer(prompt);
    const name = game.controls[expected].name.toLowerCase();
    const explanation = game.trialExplanation(prompt);
    if (choice !== expected) {
      board.dataset.outcome = 'miss';
      feedback(`${explanation} Press ${name} to try again.`);
      playSound('wrong');
      return;
    }
    closePrompt(true);
    feedback(`Correct. ${explanation}`);
    progress.value = ++trialIndex;
    playSound('correct');
    schedule(nextPrompt, 650);
  }

  function answer(choice) {
    if (paused || phase !== 'answer') return;
    const prompt = currentPrompt();
    if (trial) {
      answerTrial(choice, prompt);
      return;
    }
    clearTimeout(timeout);
    nextAction = null;
    clock.pause();
    if (performance.now() >= deadline) choice = null;
    const right = choice === game.answer(prompt);
    answers.push(choice);
    closePrompt(right);
    if (right) {
      correct++;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
      if (choice === null) missed++;
    }
    feedback(right ? game.correctMessage : `${choice === null ? 'Time’s up' : 'Incorrect'}. ${game.explain(prompt)}`);
    field('score').textContent = `${correct} correct`;
    progress.value = ++index;
    playSound(right ? 'correct' : choice === null ? 'timeout' : 'wrong');
    if (index < count) {
      schedule(nextPrompt, right ? 370 : 650);
      return;
    }
    phase = 'complete';
    controls.hidden = true;
    pauseButton.hidden = true;
    finish({count, correct, bestStreak, missed, ...game.summarize(prompts, answers)});
    viewResults.hidden = false;
    viewResults.focus({preventScroll:true});
  }

  function pause() {
    if (paused || pauseButton.hidden) return;
    paused = true;
    if (nextAction) {
      remaining = Math.max(0, deadline - performance.now());
      clearTimeout(timeout);
    }
    clock?.pause();
    panel.dataset.paused = 'true';
    controls.setAttribute('aria-disabled', 'true');
    pauseButton.textContent = 'Resume';
    field('announcement').textContent = 'Game paused.';
  }

  function resume() {
    paused = false;
    delete panel.dataset.paused;
    pauseButton.textContent = 'Pause';
    if (phase === 'answer') {
      controls.removeAttribute('aria-disabled');
      clock?.play();
      field('announcement').textContent = game.describe(currentPrompt());
    }
    if (nextAction) schedule(nextAction, remaining);
  }

  startTimed.addEventListener('click', () => {
    if (phase !== 'ready') return;
    trial = false;
    startTimed.hidden = true;
    pauseButton.hidden = false;
    controls.hidden = false;
    panel.closest('main').focus();
    beginMode();
  }, {signal});
  pauseButton.addEventListener('click', () => paused ? resume() : pause(), {signal});
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-choice]');
    if (button) answer(Number(button.dataset.choice));
  }, {signal});
  document.addEventListener('keydown', event => {
    const choice = game.controls.findIndex(control => control.key === event.key);
    if (choice === -1 || paused || controls.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) answer(choice);
  }, {signal});
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, {signal});

  beginMode();
  return {get completed() { return phase === 'complete'; }, pause, stop() {
    clearTimeout(timeout);
    clock?.cancel();
    events.abort();
  }};
}
