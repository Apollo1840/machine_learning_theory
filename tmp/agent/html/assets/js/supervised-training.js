(() => {
  const sftLab = byId('sft-lab');
  const turnButtons = sftLab.querySelectorAll('[data-sft-turns]');
  const maskButton = byId('sft-mask');
  const dialog = byId('sft-dialog');
  let multiTurn = true;
  let showMask = true;

  function renderSft() {
    choose(turnButtons, multiTurn ? turnButtons[1] : turnButtons[0]);
    maskButton.setAttribute('aria-pressed', String(showMask));
    dialog.dataset.showMask = String(showMask);
    for (const followup of dialog.querySelectorAll('[data-followup]')) followup.hidden = !multiTurn;
    const turns = multiTurn ? '多轮' : '单轮';
    const mask = showMask ? '0 表示该段只作上下文，1 表示该段作为损失目标。' : '已隐藏掩码，整段对话仍作为模型输入。';
    setText('sft-status', turns + '监督。' + mask);
    reveal(dialog);
  }

  for (const button of turnButtons) {
    button.addEventListener('click', () => {
      multiTurn = button.dataset.sftTurns === 'multi';
      renderSft();
    });
  }
  maskButton.addEventListener('click', () => {
    showMask = !showMask;
    renderSft();
  });

  const rejectionLab = byId('rejection-lab');
  const rejectionButtons = rejectionLab.querySelectorAll('[data-rejection-rule]');
  const rejectionCandidates = rejectionLab.querySelectorAll('[data-rejection-candidate]');
  for (const button of rejectionButtons) {
    button.addEventListener('click', () => {
      choose(rejectionButtons, button);
      const checkFormat = button.dataset.rejectionRule === 'format';
      const accepted = [];
      for (const candidate of rejectionCandidates) {
        const ending = candidate.querySelector('[data-candidate-ending]').textContent;
        const correctAnswer = Number(ending.match(/\d+(?=。?$)/)?.[0]) === 17 * 23;
        const correctFormat = /^答案：\d+$/.test(ending);
        const passed = correctAnswer && (!checkFormat || correctFormat);
        candidate.dataset.accepted = String(passed);
        candidate.querySelector('[data-verdict]').textContent = passed ? '保留' : correctAnswer ? '淘汰 · 格式不符' : '淘汰 · 答案错误';
        if (passed) accepted.push(candidate.querySelector('strong').textContent);
      }
      setText('rejection-status', '筛选结束。' + accepted.join('、') + '进入 SFT 示范集，共 ' + accepted.length + ' 条。');
      reveal(rejectionLab.querySelector('.training-traces'));
    });
  }
})();
