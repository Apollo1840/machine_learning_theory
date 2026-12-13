(() => {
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
  window.addEventListener('pagehide', stopTokenPlayback);
  document.addEventListener('lantai:lessonchange', ({ detail }) => {
    if (detail.previousLesson?.id === 'pretraining') stopTokenPlayback();
  });
})();
