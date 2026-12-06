const pgNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const pgTdNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 });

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

const percent = new Intl.NumberFormat('zh-CN', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1
});
const subscripts = ['₀', '₁', '₂'];
const superscripts = ['⁰', '¹', '²'];

const probabilityDemo = document.getElementById('pg-probability');
const probabilityBars = probabilityDemo.querySelectorAll('[data-pg-bar]');
const probabilityLabels = probabilityDemo.querySelectorAll('[data-pg-percent]');
const feedbackResult = probabilityDemo.querySelector('[data-pg-feedback-result]');
const feedbackWeights = { before: 0, positive: 0.75, negative: -0.5 };

bindPgChoices(probabilityDemo, '[data-pg-feedback]', (choice) => {
  const weight = feedbackWeights[choice.dataset.pgFeedback];
  // For the sampled "on" action, the two weight derivatives are 2/3 and -2/3.
  // Scale their difference by the feature value to get the change in logit gap.
  const weightDelta = 0.1 * weight * (2 / 3);
  const logitGap = Math.log(2) + 2 * weightDelta * temperatureState;
  const onProbability = 1 / (1 + Math.exp(-logitGap));
  [onProbability, 1 - onProbability].forEach((value, index) => {
    probabilityBars[index].style.setProperty('--bar-size', `${100 * value}%`);
    probabilityLabels[index].textContent = percent.format(value);
  });

  feedbackResult.textContent = weight === 0
    ? '在 28 ℃，策略按 2/3 和 1/3 的概率抽样。假设这次抽中开空调。'
    : `同一次开空调，样本权重为 ${formatPgNumber(weight)}，学习率为 0.1。开空调的概率从 66.7% ${weight > 0 ? '升' : '降'}到 ${percent.format(onProbability)}。`;
});

const returnLab = document.getElementById('pg-return-lab');
const gammaSlider = document.getElementById('pg-gamma');
const gammaOutput = document.getElementById('pg-gamma-value');
const returnResult = document.getElementById('pg-return-result');
const rewardSteps = returnLab.querySelectorAll('[data-pg-reward-step]');
const episodeRewards = [0, 0, 3];
let selectedStep = 0;

function drawReturn() {
  const gamma = gammaSlider.valueAsNumber;
  const future = episodeRewards.slice(selectedStep);
  const total = future.reduce((sum, reward, offset) => sum + gamma ** offset * reward, 0);
  const symbol = subscripts[selectedStep];
  const discount = superscripts[selectedStep];
  const terms = future.map((reward, offset) => {
    if (offset === 0) return String(reward);
    const factor = formatPgNumber(gamma) + (offset === 1 ? '' : superscripts[offset]);
    return `${factor} × ${reward}`;
  });

  rewardSteps.forEach((item, step) => {
    const window = step < selectedStep ? 'past' : step === selectedStep ? 'current' : 'future';
    item.dataset.window = window;
    item.querySelector('em').textContent = { past: '已发生，略过', current: '当前步', future: '计入' }[window];
  });
  gammaOutput.value = formatPgNumber(gamma);
  const calculation = future.length === 1 ? formatPgNumber(total) : `${terms.join(' + ')} = ${formatPgNumber(total)}`;
  returnResult.textContent = `G${symbol} = ${calculation}。回合起点权重 γ${discount}G${symbol} = ${formatPgNumber(gamma ** selectedStep * total)}。`;
}

bindPgChoices(returnLab, '[data-pg-step]', (choice) => {
  selectedStep = Number(choice.dataset.pgStep);
  drawReturn();
});
gammaSlider.addEventListener('input', drawReturn);

function signedPgNumber(value) {
  return (value > 0 ? '+' : '') + formatPgNumber(value);
}

function pgDirection(weight, action) {
  if (weight > 0) return `推动${action}的概率上升`;
  if (weight < 0) return `推动${action}的概率下降`;
  return '这条样本对策略的梯度贡献为零';
}

const baselineLab = document.getElementById('pg-baseline-lab');
const baselineSlider = document.getElementById('pg-baseline');
const baselineOutput = document.getElementById('pg-baseline-value');
const baselineResult = document.getElementById('pg-baseline-result');
const baselineLabel = baselineLab.querySelector('[data-pg-baseline-label]');
const baselineBar = baselineLab.querySelector('[data-pg-baseline-bar]');

function drawBaseline() {
  const baseline = baselineSlider.valueAsNumber;
  const actual = 0.75;
  const difference = actual - baseline;
  baselineOutput.value = formatPgNumber(baseline);
  baselineLabel.textContent = formatPgNumber(baseline);
  baselineBar.style.setProperty('--bar-size', `${100 * baseline / Number(baselineSlider.max)}%`);
  baselineResult.textContent = `${actual} − ${formatPgNumber(baseline)} = ${signedPgNumber(difference)}。${pgDirection(difference, '开空调')}。`;
}

baselineSlider.addEventListener('input', drawBaseline);
baselineLab.classList.add('pg-interactive');

const tdLab = document.getElementById('pg-td-lab');
const nextValue = document.getElementById('pg-next-value');
const nextOutput = document.getElementById('pg-next-output');
const transitionLabel = document.getElementById('pg-transition-label');
const errorResult = document.getElementById('pg-td-error');
const actorResult = document.getElementById('pg-td-actor');
const criticResult = document.getElementById('pg-td-critic');
const transitions = {
  cool: { step: 0, state: '28 ℃', action: '开空调', feedback: '26 ℃，回合继续', current: 0.5, reward: 0, terminal: false },
  flower: { step: 2, state: '24 ℃', action: '关空调', feedback: '植物开花，回合终止', current: 1.5, reward: 3, terminal: true },
  death: { step: 0, state: '28 ℃', action: '开空调', feedback: '植物死亡，回合终止', current: 0.5, reward: 0, terminal: true }
};
let transition = transitions.cool;

function drawTd() {
  const { step, state, action, feedback, current, reward, terminal } = transition;
  const gamma = 0.5;
  const prediction = terminal ? 0 : nextValue.valueAsNumber;
  const target = reward + gamma * prediction;
  const delta = target - current;
  const actorWeight = gamma ** step * delta;
  const updatedValue = current + 0.1 * delta;
  const sub = subscripts[step];
  const sup = superscripts[step];
  const targetText = terminal
    ? `${reward}（终止，后续价值为 0）`
    : `${reward} + ${gamma} × ${formatPgNumber(prediction)} = ${formatPgNumber(target)}`;

  nextValue.disabled = terminal;
  nextOutput.value = formatPgNumber(prediction);
  transitionLabel.textContent = `${state} ${action} → ${feedback}。γ = ${gamma}。`;
  errorResult.textContent = `y${sub} = ${targetText}。δ${sub} = ${formatPgNumber(target)} − ${formatPgNumber(current)} = ${signedPgNumber(delta)}。`;
  const weightLabel = (actorWeight > 0 ? '+' : '') + pgTdNumber.format(actorWeight).replace('-', '−');
  actorResult.textContent = `权重 γ${sup}δ${sub} = ${weightLabel}。${pgDirection(actorWeight, action)}。`;
  if (delta === 0) {
    criticResult.textContent = `预测已等于目标 ${formatPgNumber(target)}，这次更新量为 0。`;
  } else {
    const direction = delta > 0 ? '上调' : '下调';
    criticResult.textContent = `预测 ${formatPgNumber(current)} 朝目标 ${formatPgNumber(target)} ${direction}。表格更新后为 ${pgTdNumber.format(updatedValue)}。`;
  }
}

bindPgChoices(tdLab, '[data-pg-transition]', (choice) => {
  transition = transitions[choice.dataset.pgTransition];
  drawTd();
});
nextValue.addEventListener('input', drawTd);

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
