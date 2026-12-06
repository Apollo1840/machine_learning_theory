const pgNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });

let openTermTip = null;

function closeTermTip() {
  if (!openTermTip) return;
  openTermTip.hidden = true;
  openTermTip = null;
}

for (const help of document.querySelectorAll('#pg-basics .term-help')) {
  const button = help.querySelector('button');
  const tip = help.querySelector('[role="tooltip"]');
  button.hidden = false;

  function showTip() {
    if (tip === openTermTip) return;
    closeTermTip();
    tip.hidden = false;
    const anchor = help.getBoundingClientRect();
    const trigger = button.getBoundingClientRect();
    const edge = 12;
    const maxLeft = document.documentElement.clientWidth - tip.offsetWidth - edge;
    const left = Math.max(edge, Math.min(trigger.left, maxLeft));
    tip.style.setProperty('--term-tip-offset', `${left - anchor.left}px`);
    const fitsBelow = anchor.bottom + tip.offsetHeight + edge <= window.innerHeight;
    tip.classList.toggle('term-help-above', !fitsBelow && anchor.top > window.innerHeight - anchor.bottom);
    openTermTip = tip;
  }

  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') showTip();
  });
  help.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse' && tip === openTermTip && !button.matches(':focus-visible')) {
      closeTermTip();
    }
  });
  button.addEventListener('focus', () => {
    if (button.matches(':focus-visible')) showTip();
  });
  button.addEventListener('blur', () => {
    if (tip === openTermTip && !tip.matches(':hover')) closeTermTip();
  });
  button.addEventListener('click', (event) => {
    if (event.pointerType === 'mouse') return;
    if (tip === openTermTip) closeTermTip();
    else showTip();
  });
}

document.addEventListener('pointerdown', (event) => {
  if (openTermTip && !openTermTip.parentElement.contains(event.target)) closeTermTip();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeTermTip();
});
window.addEventListener('resize', closeTermTip);
window.addEventListener('hashchange', closeTermTip);

function formatPgNumber(value) {
  return pgNumber.format(value).replace('-', '−');
}

function bindPgChoices(figure, selector, update) {
  const choices = [...figure.querySelectorAll(selector)];
  for (const choice of choices) {
    choice.addEventListener('click', () => {
      for (const item of choices) item.setAttribute('aria-pressed', String(item === choice));
      update(choice);
    });
  }
  update(choices.find((choice) => choice.getAttribute('aria-pressed') === 'true'));
  figure.classList.add('pg-interactive');
}

const matrixDemo = document.getElementById('pg-matrix-demo');
const differences = [...matrixDemo.querySelectorAll('[data-pg-difference]')];
const cells = [...matrixDemo.querySelectorAll('[data-pg-cell]')];
const matrixResult = document.getElementById('pg-matrix-result');
const resultAction = matrixResult.querySelector('[data-pg-result-action]');
const resultNumerators = [...matrixResult.querySelectorAll('[data-pg-result-numerator]')];
const probabilityNumerators = [2, 1];
const temperatureState = 2;

bindPgChoices(matrixDemo, '[data-pg-action]', (choice) => {
  const action = Number(choice.dataset.pgAction);
  const numerators = probabilityNumerators.map((value, index) => 3 * Number(index === action) - value);
  const fraction = (numerator) => formatPgNumber(numerator) + '/3';
  const gradientNumerators = numerators.map((value) => value * temperatureState);

  differences.forEach((item, index) => { item.textContent = fraction(numerators[index]); });
  cells.forEach((item, index) => { item.textContent = fraction(gradientNumerators[index]); });
  resultAction.textContent = choice.textContent;
  const resultValues = numerators.flatMap((value, index) => [value, gradientNumerators[index]]);
  resultNumerators.forEach((item, index) => { item.textContent = formatPgNumber(resultValues[index]); });
});

const ppoDemo = document.getElementById('pg-ppo-demo');
const ppoRatio = document.getElementById('pg-ratio');
const ratioValue = document.getElementById('pg-ratio-value');
const ppoPlain = document.getElementById('pg-ppo-plain');
const ppoCurve = document.getElementById('pg-ppo-curve');
const ppoPoint = document.getElementById('pg-ppo-point');
const ppoResult = document.getElementById('pg-ppo-result');
let ppoAdvantage = 1;

function drawPpo() {
  const low = 0.8;
  const high = 1.2;
  const ratio = ppoRatio.valueAsNumber;
  const ratioClipped = (q) => Math.max(low, Math.min(high, q));
  const objective = (q) => Math.min(q * ppoAdvantage, ratioClipped(q) * ppoAdvantage);
  const x = (q) => 65 + (q - 0.5) * 380;
  const y = (value) => 99 - value * 48;
  const drawPath = (ratios, valueAt) => ratios.map((q, index) =>
    `${index === 0 ? 'M' : 'L'}${x(q)},${y(valueAt(q))}`).join(' ');

  ppoPlain.setAttribute('d', drawPath([0.5, 1.5], (q) => q * ppoAdvantage));
  ppoCurve.setAttribute('d', drawPath([0.5, low, high, 1.5], objective));
  ppoPoint.setAttribute('cx', x(ratio));
  ppoPoint.setAttribute('cy', y(objective(ratio)));
  ratioValue.value = formatPgNumber(ratio);
  const advantage = formatPgNumber(ppoAdvantage);
  const flatEnd = ppoAdvantage > 0 ? '右侧（q > 1.2）' : '左侧（q < 0.8）';
  ppoResult.textContent =
    `min(${formatPgNumber(ratio)} × ${advantage}, ${formatPgNumber(ratioClipped(ratio))} × ${advantage}) = ${formatPgNumber(objective(ratio))}。实线在${flatEnd}变平。`;
}

bindPgChoices(ppoDemo, '[data-pg-advantage]', (choice) => {
  ppoAdvantage = Number(choice.dataset.pgAdvantage);
  drawPpo();
});
ppoRatio.addEventListener('input', drawPpo);

const grpoDemo = document.getElementById('pg-grpo-demo');
const rewardBars = [...grpoDemo.querySelectorAll('[data-pg-reward]')];
const rewardLabels = [...grpoDemo.querySelectorAll('[data-pg-reward-label]')];
const advantageBars = [...grpoDemo.querySelectorAll('[data-pg-normal]')];
const advantageLabels = [...grpoDemo.querySelectorAll('[data-pg-normal-label]')];
const meanLine = document.getElementById('pg-grpo-mean');
const grpoResult = document.getElementById('pg-grpo-result');
const flowerReward = 3;

bindPgChoices(grpoDemo, '[data-pg-rewards]', (choice) => {
  const rewards = choice.dataset.pgRewards.split(',').map(Number);
  const mean = rewards.reduce((sum, value) => sum + value, 0) / rewards.length;
  const variance = rewards.reduce((sum, value) => sum + (value - mean) ** 2, 0) / rewards.length;
  const std = Math.sqrt(variance);
  const advantages = rewards.map((value) => (value - mean) / (std + 1e-8));
  const meanY = 154 - (mean / flowerReward) * 92;
  meanLine.setAttribute('d', `M35 ${meanY}H230`);

  rewards.forEach((reward, index) => {
    const rewardHeight = (reward / flowerReward) * 92;
    rewardBars[index].setAttribute('y', 154 - rewardHeight);
    rewardBars[index].setAttribute('height', rewardHeight);
    rewardLabels[index].setAttribute('y', 146 - rewardHeight);
    rewardLabels[index].textContent = formatPgNumber(reward);

    const advantage = advantages[index];
    const height = Math.abs(advantage) * 41;
    const negative = advantage < 0;
    const top = negative ? 132 : 132 - height;
    advantageBars[index].setAttribute('y', top);
    advantageBars[index].setAttribute('height', height);
    advantageBars[index].setAttribute('class', negative ? 'pg-weight-box' : 'pg-score-box');
    advantageLabels[index].setAttribute('y', negative ? 148 + height : top - 8);
    advantageLabels[index].textContent = formatPgNumber(advantage);
  });

  const values = advantages.map(formatPgNumber).join(', ');
  const ending = std === 0 ? '组内没有相对强弱。' : '虚线标出组均值。';
  grpoResult.textContent =
    `组均值 ${formatPgNumber(mean)}，标准差 ${formatPgNumber(std)}。优势约为 [${values}]。${ending}`;
});
