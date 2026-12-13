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
