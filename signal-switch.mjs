const levels = [
  {count:12, time:3400, sameDirection:.4},
  {count:16, time:2400, switchChance:.5, sameDirection:.2},
  {count:20, time:1650, switchChance:.75, sameDirection:0}
];

const directions = ['Up', 'Right', 'Down', 'Left'];
const arrows = ['↑', '→', '↓', '←'];
const rules = {
  heading:{label:'Heading', color:'Green', instruction:'Which way is the plane pointing?', action:'pointing', symbol:'◢'},
  drift:{label:'Drift', color:'Red', instruction:'Which way is the plane moving?', action:'moving', symbol:'≋'}
};

const trialPrompts = [
  {rule:'heading', heading:0, drift:0},
  {rule:'drift', heading:2, drift:2},
  {rule:'heading', heading:1, drift:0},
  {rule:'drift', heading:0, drift:1},
  {rule:'heading', heading:2, drift:1},
  {rule:'drift', heading:2, drift:0},
  {rule:'heading', heading:3, drift:1},
  {rule:'drift', heading:0, drift:3}
];

export function makeSignalPrompts(level, random = Math.random) {
  const {count, switchChance, sameDirection} = levels[level];
  const prompts = [];
  let rule = 'heading';
  for (let i = 0; i < count; i++) {
    const switched = i > 0 && (level === 0 ? i % 3 === 0 : i === 3 || random() < switchChance);
    if (switched) rule = rule === 'heading' ? 'drift' : 'heading';
    const heading = Math.floor(random() * directions.length);
    const drift = random() < sameDirection ? heading : (heading + 1 + Math.floor(random() * 3)) % directions.length;
    const previous = prompts.at(-1);
    const offset = previous?.heading === heading && previous.drift === drift ? 1 : 0;
    prompts.push({rule, switched, heading:(heading + offset) % 4, drift:(drift + offset) % 4});
  }
  return prompts;
}

export const signalSwitch = {
  levels, trialPrompts, makePrompts:makeSignalPrompts, roundName:'Signal', correctMessage:'On course!', promptSound:'wind',
  controls:directions.map((name,i) => ({name, symbol:arrows[i], key:'Arrow' + name})),
  setup:'<p>For a <strong>green plane</strong>, press the direction it’s pointing. For a <strong>red plane</strong>, press the direction it’s moving. Use the arrow keys or tap a direction.</p>',
  board:`<div class="switch-signal">
      <span id="switch-symbol" aria-hidden="true"></span>
      <div><strong id="switch-rule"></strong><span id="switch-instruction"></span></div>
    </div>
    <div class="switch-sky" data-prompt-board aria-hidden="true">
      <span class="switch-radar"></span>
      <div class="switch-course">
        <span class="switch-wind"></span><span class="switch-motion-mark"></span>
        <div class="switch-flight"><span class="switch-drone"></span></div>
      </div>
      <span class="dynamic-paused">Paused</span>
    </div>`,
  answer:prompt => prompt[prompt.rule],
  describe({rule, heading, drift}) {
    return `${rules[rule].color} plane. ${rules[rule].label}. Nose points ${directions[heading]}. Plane moves ${directions[drift]}.`;
  },
  trialExplanation(prompt) {
    const {color, action} = rules[prompt.rule];
    return `The ${color.toLowerCase()} plane is ${action} ${directions[prompt[prompt.rule]].toLowerCase()}.`;
  },
  explain(prompt) {
    return `${rules[prompt.rule].label} was ${directions[prompt[prompt.rule]].toLowerCase()}.`;
  },
  renderPrompt(panel, board, prompt, trial) {
    const rule = rules[prompt.rule];
    panel.dataset.rule = prompt.rule;
    panel.querySelector('#switch-symbol').textContent = rule.symbol;
    panel.querySelector('#switch-rule').textContent = `${rule.color} plane · ${rule.label}`;
    panel.querySelector('#switch-instruction').textContent = trial ? `Press the direction the plane is ${rule.action}.` : rule.instruction;
    board.style.setProperty('--heading', `${prompt.heading * 90}deg`);
    board.style.setProperty('--drift', `${prompt.drift * 90}deg`);
    for (const animation of board.querySelector('.switch-flight').getAnimations()) animation.currentTime = 0;
  },
  summarize(prompts, answers) {
    const switches = prompts.filter(prompt => prompt.switched).length;
    const switchedCorrect = prompts.filter((prompt,i) => prompt.switched && answers[i] === prompt[prompt.rule]).length;
    return {switches, switchedCorrect};
  }
};
