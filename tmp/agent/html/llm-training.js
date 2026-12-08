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

  function choose(buttons, selected) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected));
  }

  const pagination = byId('training-pagination');
  const [previousLink, nextLink] = pagination.querySelectorAll('a');
  const treeLinks = [...document.querySelectorAll('[data-lesson-tree] a')];
  const chapters = treeLinks.filter(link => !link.classList.contains('rft-subtopic'));

  function setPageLink(link, chapter, fallbackHref, fallbackLabel) {
    link.href = chapter?.getAttribute('href') ?? fallbackHref;
    link.lastChild.textContent = chapter?.lastChild.textContent.trim() ?? fallbackLabel;
  }

  function updateNavigation() {
    const selected = document.querySelector('.document > [data-lesson]:not([hidden])');
    for (const link of treeLinks) {
      const active = link.getAttribute('href') === '#' + selected.id;
      link.classList.toggle('tree-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
        const branch = link.closest('details');
        if (branch) branch.open = true;
      } else link.removeAttribute('aria-current');
    }

    const section = selected.id === 'policy-update' ? 'rlhf' : selected.id;
    const index = chapters.findIndex(link => link.getAttribute('href') === '#' + section);
    const previous = chapters[selected.id === 'policy-update' ? index : index - 1];
    setPageLink(previousLink, previous, 'index.html', '课程总览');
    setPageLink(nextLink, chapters[index + 1], '02-environment.html', '奖励与环境交互');
    if (selected.id !== 'pretraining') stopTokenPlayback();
  }

  const routes = {
    pretrain: ['大规模文本与代码', '预测语料里的下一个 Token', '基础模型', '#pretraining', '进入预训练'],
    sft: ['指令与示范回答', '提高示范回答的条件概率', '指令模型', '#supervised-training', '进入监督训练'],
    rft: ['提示、模型生成的回答及反馈', '根据奖励提高更有价值的行为出现的概率', '强化微调后的模型', '#rft-overview', '进入 RFT 概览'],
    reasoning: ['推理示范或可验证的任务', '模仿解法，或提高通过验证的概率', '针对推理强化的模型', '#reasoning-training', '进入推理训练'],
  };

  const routeButtons = byId('training-route').querySelectorAll('button');
  for (const button of routeButtons) {
    button.addEventListener('click', () => {
      choose(routeButtons, button);
      const [data, target, result, href, label] = routes[button.dataset.route];
      setText('route-data', data);
      setText('route-target', target);
      setText('route-result', result);
      byId('route-link').href = href;
      setText('route-link', label);
      reveal(byId('route-link').parentElement);
    });
  }

  const tokenSteps = [
    { prefix: '太阳从东方', choices: [['升', 82], ['出', 10], ['落', 4], ['其他', 4]] },
    { prefix: '太阳从东方升', choices: [['起', 88], ['高', 7], ['上', 3], ['其他', 2]] },
    { prefix: '太阳从东方升起', choices: [['。', 74], ['，', 18], ['了', 6], ['其他', 2]] },
    { prefix: '太阳从东方升起。', choices: [['结束符', 71], ['它', 16], ['今', 9], ['其他', 4]] },
  ];
  const tokenChart = byId('token-distribution');
  const tokenRows = Array.from(tokenChart.querySelectorAll('.training-bar'));
  const tokenNext = byId('token-next');
  const tokenPlay = byId('token-play');
  let tokenStep = 0;
  let playbackTimer;

  function renderTokens() {
    const step = tokenSteps[Math.min(tokenStep, tokenSteps.length - 1)];
    const done = tokenStep === tokenSteps.length;
    setText('token-prefix', step.prefix);
    tokenChart.hidden = done;
    tokenNext.disabled = done;
    tokenPlay.disabled = done;
    if (done) {
      setText('token-status', '选中了结束符，生成完成。');
      return;
    }

    for (const [index, [label, probability]] of step.choices.entries()) {
      const [name, meter, value] = tokenRows[index].children;
      name.textContent = label;
      meter.value = probability;
      meter.setAttribute('aria-label', label);
      value.textContent = probability + '%';
    }
    const [target, probability] = step.choices[0];
    const loss = -Math.log(probability / 100);
    setText('token-status', '当前真实下一项是「' + target + '」，该位置损失约为 ' + loss.toFixed(3) + '。');
    reveal(tokenChart);
  }

  function stopTokenPlayback() {
    window.clearInterval(playbackTimer);
    playbackTimer = undefined;
    tokenPlay.textContent = '自动播放';
  }

  function advanceToken() {
    tokenStep += 1;
    if (tokenStep === tokenSteps.length) stopTokenPlayback();
    renderTokens();
  }

  tokenNext.addEventListener('click', advanceToken);
  tokenPlay.addEventListener('click', () => {
    if (playbackTimer !== undefined) {
      stopTokenPlayback();
      return;
    }
    tokenPlay.textContent = '暂停播放';
    playbackTimer = window.setInterval(advanceToken, 950);
    advanceToken();
  });
  byId('token-reset').addEventListener('click', () => {
    stopTokenPlayback();
    tokenStep = 0;
    renderTokens();
  });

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

  updateNavigation();
  window.addEventListener('hashchange', updateNavigation);
})();
