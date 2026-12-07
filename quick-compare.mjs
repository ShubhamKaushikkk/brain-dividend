const levels = [
  {count:12, time:5200, min:12, max:42, gap:8},
  {count:16, time:4600, min:18, max:65, gap:6},
  {count:20, time:4200, min:20, max:80, gap:4}
];

function expression(text, value) {
  return {text, value};
}

const trialPrompts = [
  {left:expression('7 + 6',13), right:expression('20 − 9',11)},
  {left:expression('16 − 5',11), right:expression('3 × 4',12)},
  {left:expression('14 × 2 + 1',29), right:expression('30 − 1',29)},
  {left:expression('5 × 6 − 2',28), right:expression('9 + 18',27)},
  {left:expression('24 ÷ 3 + 8',16), right:expression('2 × 9',18)},
  {left:expression('(8 + 4) × 2',24), right:expression('7 × 3 + 3',24)}
];

function shifted(base, change) {
  if (change === 0) return base;
  return `${base} ${change > 0 ? '+' : '−'} ${Math.abs(change)}`;
}

function expressionOptions(value, level, integer) {
  const a = integer(4, value - 3);
  const b = integer(3, 14);
  const sum = `${a} + ${value - a}`;
  const difference = `${value + b} − ${b}`;
  const divisor = [2,3,4,5,6].find(n => value % n === 0 && value / n <= 12);
  if (level === 0) return divisor ? [sum, difference, `${divisor} × ${value / divisor}`] : [sum, difference];

  const factor = integer(2, 8);
  const multiple = Math.max(2, Math.floor(value / factor) + integer(0, 1));
  const product = shifted(`${factor} × ${multiple}`, value - factor * multiple);
  const adjustment = integer(2, 7);
  const quotient = `${(value - adjustment) * factor} ÷ ${factor} + ${adjustment}`;
  if (level === 1) return [sum, difference, product, quotient];

  const groupedDivision = `(${value * factor + b} − ${b}) ÷ ${factor}`;
  const addend = integer(1, multiple - 1);
  const groupedProduct = shifted(`(${multiple - addend} + ${addend}) × ${factor}`, value - multiple * factor);
  return [product, quotient, groupedDivision, groupedProduct];
}

export function makeComparePrompts(level, random = Math.random) {
  const {count, min, max, gap} = levels[level];
  const integer = (low, high) => low + Math.floor(random() * (high - low + 1));
  const equalCount = Math.floor(count / 4) + integer(-1, 1);
  const leftCount = Math.floor((count - equalCount) / 2) + integer(-1, 1);
  const outcomes = Array.from({length:count}, (_,i) => i < leftCount ? -1 : i < leftCount + equalCount ? 0 : 1);
  for (let i = outcomes.length - 1; i > 0; i--) {
    const j = integer(0, i);
    [outcomes[i], outcomes[j]] = [outcomes[j], outcomes[i]];
  }
  return outcomes.map(outcome => {
    const base = integer(min, max);
    const difference = outcome ? integer(1, gap) : 0;
    const leftValue = base + (outcome < 0 ? difference : 0);
    const rightValue = base + (outcome > 0 ? difference : 0);
    const leftOptions = expressionOptions(leftValue, level, integer);
    const leftText = leftOptions[integer(0, leftOptions.length - 1)];
    const rightOptions = expressionOptions(rightValue, level, integer).filter(text => text !== leftText);
    const rightText = rightOptions[integer(0, rightOptions.length - 1)];
    return {left:expression(leftText,leftValue), right:expression(rightText,rightValue)};
  });
}

function answer({left, right}) {
  return left.value > right.value ? 0 : left.value === right.value ? 1 : 2;
}

function explain({left, right}) {
  return `Left is ${left.value}. Right is ${right.value}.`;
}

export const quickCompare = {
  levels, trialPrompts, makePrompts:makeComparePrompts, roundName:'Comparison', correctMessage:'Correct!',
  controls:[{name:'Left', symbol:'←', key:'ArrowLeft'}, {name:'Equal', symbol:'=', key:'ArrowDown'}, {name:'Right', symbol:'→', key:'ArrowRight'}],
  setup:'<p>Press <strong>←</strong> or <strong>→</strong> for the greater value, or <strong>↓</strong> if both values are equal. On a phone, tap <strong>←</strong>, <strong>=</strong>, or <strong>→</strong>.</p>',
  board:`<p class="compare-cue">Which side has the greater value?</p>
    <div class="compare-board" data-prompt-board aria-hidden="true">
      <div class="compare-expressions"><span id="compare-left"></span><span id="compare-right"></span></div>
      <span class="dynamic-paused">Paused</span>
    </div>`,
  answer, explain, trialExplanation:explain,
  describe({left, right}) {
    return `Left: ${left.text}. Right: ${right.text}.`;
  },
  renderPrompt(panel, board, {left, right}) {
    board.querySelector('#compare-left').textContent = left.text;
    board.querySelector('#compare-right').textContent = right.text;
  },
  summarize(prompts, answers) {
    const ties = prompts.filter(prompt => answer(prompt) === 1).length;
    const tiesCorrect = prompts.filter((prompt,i) => answer(prompt) === 1 && answers[i] === 1).length;
    return {ties, tiesCorrect};
  }
};
