(() => {
  const preferenceButtons = byId('preference-lab').querySelectorAll('[data-preference]');
  for (const button of preferenceButtons) {
    button.addEventListener('click', () => {
      choose(preferenceButtons, button);
      const selectedA = button.dataset.preference === 'a';
      const feedback = selectedA
        ? '已标注 A 优于 B。A 礼貌拒绝并保留了事实边界。'
        : '已标注 B 优于 A。按题目准则再检查一下，B 加入了题目没有提供的出差理由与承诺。';
      setText('preference-status', feedback);
      reveal(byId('preference-status'));
    });
  }

  const groupLab = byId('rlhf-group-lab');
  const groupButtons = groupLab.querySelectorAll('[data-group-method]');
  const groupResults = [...groupLab.querySelectorAll('[data-group-score]')];
  const groupScores = groupResults.map(result => Number(result.dataset.groupScore));
  const groupTotal = groupScores.reduce((sum, score) => sum + score, 0);
  const groupMean = groupTotal / groupScores.length;
  const groupStd = Math.sqrt(groupScores.reduce((sum, score) => sum + (score - groupMean) ** 2, 0) / groupScores.length);

  for (const button of groupButtons) {
    button.addEventListener('click', () => {
      choose(groupButtons, button);
      const useRloo = button.dataset.groupMethod === 'rloo';
      for (const [index, score] of groupScores.entries()) {
        const leaveOneOut = (groupTotal - score) / (groupScores.length - 1);
        const advantage = useRloo ? score - leaveOneOut : (score - groupMean) / groupStd;
        groupResults[index].textContent = '优势 ' + (advantage < 0 ? '−' : '+') + Math.abs(advantage).toFixed(3);
      }
      setText('group-status', useRloo
        ? '以回答 A 为例，其他三份回答的均值是 1/3，所以优势为 1 − 1/3 ≈ 0.667。'
        : '全组均值和总体标准差都是 0.5。回答 A 的优势为 (1 − 0.5) ÷ 0.5 = 1。');
      reveal(byId('group-results'));
    });
  }

  const chosen = byId('dpo-chosen');
  const rejected = byId('dpo-rejected');
  const beta = byId('dpo-beta');

  function renderDpo() {
    const gap = beta.valueAsNumber * (Math.log(chosen.valueAsNumber / 10) - Math.log(rejected.valueAsNumber / 10));
    const probability = 100 / (1 + Math.exp(-gap));
    const loss = Math.log1p(Math.exp(-gap));
    setText('dpo-chosen-value', chosen.value + '%');
    setText('dpo-rejected-value', rejected.value + '%');
    setText('dpo-beta-value', beta.valueAsNumber.toFixed(1));
    setText('dpo-gap', gap.toFixed(3));
    setText('dpo-loss', loss.toFixed(3));
    setText('dpo-probability', probability.toFixed(1) + '%');
    byId('dpo-meter').value = probability;
  }

  for (const input of [chosen, rejected, beta]) input.addEventListener('input', renderDpo);
  byId('dpo-equal').addEventListener('click', () => {
    chosen.value = 10;
    rejected.value = 10;
    renderDpo();
  });
  byId('dpo-reset').addEventListener('click', () => {
    chosen.value = 20;
    rejected.value = 5;
    beta.value = 1;
    renderDpo();
  });
})();
