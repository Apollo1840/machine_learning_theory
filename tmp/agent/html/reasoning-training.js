(() => {
  const byId = (id) => document.getElementById(id);
  const setText = (id, value) => { byId(id).textContent = value; };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function reveal(element) {
    if (!reducedMotion.matches) {
      element.animate(
        [{ opacity: 0.5, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 220, easing: 'ease-out' }
      );
    }
  }

  const reasoningLab = byId('reasoning-lab');
  const verdicts = reasoningLab.querySelectorAll('[data-verdict]');
  const phases = reasoningLab.querySelectorAll('.training-phases li');
  const reasoningNext = byId('reasoning-next');
  const candidateAnswers = [928, 918, 900, 918];
  const rewards = candidateAnswers.map((answer) => Number(answer === 27 * 34));
  const mean = rewards.reduce((sum, reward) => sum + reward, 0) / rewards.length;
  const std = Math.sqrt(rewards.reduce((sum, reward) => sum + (reward - mean) ** 2, 0) / rewards.length);
  let reasoningPhase = 0;

  function renderReasoning() {
    reasoningLab.dataset.phase = String(reasoningPhase);
    for (const [index, phase] of phases.entries()) {
      if (index === reasoningPhase) phase.setAttribute('aria-current', 'step');
      else phase.removeAttribute('aria-current');
    }
    for (const [index, verdict] of verdicts.entries()) {
      const reward = rewards[index];
      const advantage = std > 0 ? (reward - mean) / std : 0;
      verdict.parentElement.dataset.correct = String(reward === 1);
      verdict.textContent = ['待验证', '奖励 ' + reward, '优势 ' + (advantage > 0 ? '+' : '') + advantage.toFixed(1)][reasoningPhase];
    }
    reasoningNext.textContent = ['运行验证器', '计算组内优势', '再演示一轮'][reasoningPhase];
    setText('reasoning-status', [
      '四条候选已就绪。本例使用固定候选和 0／1 的结果奖励。',
      '两条候选通过验证。组内平均奖励为 ' + mean.toFixed(1) + '。',
      '用「奖励减去组均值，再除以组标准差」得到优势。正优势鼓励对应轨迹，负优势抑制对应轨迹。',
    ][reasoningPhase]);
    reveal(reasoningLab.querySelector('.training-traces'));
  }

  reasoningNext.addEventListener('click', () => {
    reasoningPhase = (reasoningPhase + 1) % phases.length;
    renderReasoning();
  });
  byId('reasoning-reset').addEventListener('click', () => {
    reasoningPhase = 0;
    renderReasoning();
  });
})();
