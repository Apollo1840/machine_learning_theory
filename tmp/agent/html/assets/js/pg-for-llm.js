const llmDemo = document.getElementById('llm-td-demo');
const answerButtons = llmDemo.querySelectorAll('[data-llm-answer]');
const stepButtons = llmDemo.querySelectorAll('[data-llm-step]');
const prefixLabel = llmDemo.querySelector('[data-llm-prefix]');
const actionLabel = llmDemo.querySelector('[data-llm-action]');
const rewardLabel = llmDemo.querySelector('[data-llm-reward]');
const tdLabel = llmDemo.querySelector('[data-llm-td]');
const actorLabel = llmDemo.querySelector('[data-llm-actor]');
const criticLabel = llmDemo.querySelector('[data-llm-critic]');

const answers = {
  correct: { text: '391', score: 1, values: [0.45, 0.75, 0.95] },
  incorrect: { text: '381', score: 0, values: [0.45, 0.75, 0.20] }
};
let answer = answers.correct;
let step = 0;

function drawTokenUpdate() {
  const prefixes = ['尚未生成', '答案是', `答案是 ${answer.text}`];
  const actions = ['答案是', answer.text, '结束符'];
  const terminal = step === actions.length - 1;
  const currentValue = answer.values[step];
  const nextValue = terminal ? 0 : answer.values[step + 1];
  const reward = terminal ? answer.score : 0;
  const target = reward + nextValue;
  const delta = target - currentValue;
  const action = actions[step];
  const tdSign = delta < 0 ? '−' : '+';
  const probabilityDirection = delta < 0 ? '降低' : '提高';
  const valueDirection = delta < 0 ? '下调' : '上调';
  const terminalNote = terminal ? '（终止，后续价值为 0）' : '';

  prefixLabel.textContent = prefixes[step];
  actionLabel.textContent = action;
  rewardLabel.textContent = String(reward);
  tdLabel.textContent = `目标 ${reward} + ${nextValue.toFixed(2)} = ${target.toFixed(2)}${terminalNote}，TD 误差 ${target.toFixed(2)} − ${currentValue.toFixed(2)} = ${tdSign}${Math.abs(delta).toFixed(2)}。`;
  actorLabel.textContent = `${probabilityDirection}在该前缀生成「${action}」的概率。`;
  criticLabel.textContent = `把当前预测 ${currentValue.toFixed(2)} 朝目标 ${target.toFixed(2)} ${valueDirection}。`;
}

function bindTokenChoices(buttons, select) {
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      select(button);
      drawTokenUpdate();
    });
  }
}

bindTokenChoices(answerButtons, (button) => { answer = answers[button.dataset.llmAnswer]; });
bindTokenChoices(stepButtons, (button) => { step = Number(button.dataset.llmStep); });
llmDemo.classList.add('pg-interactive');
