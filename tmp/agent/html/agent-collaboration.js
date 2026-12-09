const replay = document.querySelector('[data-react-demo]');
const rounds = Array.from(replay.querySelectorAll('.collab-rounds li'));
const replayControls = replay.querySelector('.collab-controls');
const previousRound = replay.querySelector('[data-react-step="-1"]');
const nextRound = replay.querySelector('[data-react-step="1"]');
const roundProgress = replay.querySelector('[data-react-progress]');
let roundIndex = 0;

function renderRound() {
  rounds.forEach((round, index) => { round.hidden = index !== roundIndex; });
  previousRound.disabled = roundIndex === 0;
  nextRound.disabled = roundIndex === rounds.length - 1;
  roundProgress.textContent = `第 ${roundIndex + 1} / ${rounds.length} 轮`;
}

replayControls.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-react-step]');
  if (!button) return;

  const step = Number(button.dataset.reactStep);
  roundIndex = step === 0 ? 0 : roundIndex + step;
  renderRound();
});
renderRound();
replayControls.hidden = false;

const chance = document.getElementById('candidate-chance');
const candidateCount = document.getElementById('candidate-count');
const coverage = document.getElementById('candidate-coverage');
const coverageResult = document.querySelector('[data-lab-result]');
const agentCount = document.getElementById('agent-count');
const starConnections = document.getElementById('star-connections');
const meshConnections = document.getElementById('mesh-connections');

function updateCoverage() {
  const probability = chance.valueAsNumber / 100;
  const count = candidateCount.valueAsNumber;
  const percent = 100 * (1 - (1 - probability) ** count);
  coverage.value = percent;
  coverageResult.value = `${percent.toFixed(2)}%`;
}

function updateConnections() {
  const count = agentCount.valueAsNumber;
  starConnections.value = count - 1;
  meshConnections.value = count * (count - 1) / 2;
}

for (const input of [chance, candidateCount, agentCount]) {
  const valueLabel = document.querySelector(`[data-value-for="${input.id}"]`);
  const update = input === agentCount ? updateConnections : updateCoverage;
  input.addEventListener('input', () => {
    valueLabel.value = input === chance ? `${input.value}%` : input.value;
    update();
  });
}

document.querySelectorAll('[data-lab-controls]').forEach((controls) => { controls.hidden = false; });
