(() => {
  const byId = (id) => document.getElementById(id);
  const setText = (id, text) => { byId(id).textContent = text; };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function showSelection(selector, render) {
    const buttons = document.querySelectorAll(selector);
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const option of buttons) option.setAttribute('aria-pressed', String(option === button));
        const changed = render(button);
        if (!reducedMotion.matches) {
          changed.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
        }
      });
    }
  }

  const turns = [
    {
      observation: '灌溉报警，原因未知。',
      history: '收到灌溉报警。',
      context: '任务、工具定义、灌溉报警。',
      status: '准备选择第一次工具调用。',
    },
    {
      observation: '流量：0 L/min。',
      history: '收到报警 → 读取流量 → 流量为零。',
      context: '任务、工具定义、读取流量的调用和结果。',
      status: '零流量可能由缺水或堵塞引起，下一步可以检查水箱。',
    },
    {
      observation: '水箱水位：0%。',
      history: '收到报警 → 读取流量 → 流量为零 → 检查水箱 → 水位为零。',
      context: '任务、工具定义、摘要「无流量」、最新水位 0%。',
      status: '运行时压缩了早先的日志。零水位成为下一步决策的新证据。',
    },
  ];

  showSelection('[data-agent-turn]', (button) => {
    const turn = turns[Number(button.dataset.agentTurn)];
    setText('agent-observed', turn.observation);
    setText('agent-history', turn.history);
    setText('agent-context', turn.context);
    setText('agent-context-status', turn.status);
    return byId('agent-context').closest('dl');
  });

  const calls = {
    valid: '{"tool":"read_sensor","sensor":"flow"}',
    missing: '{"tool":"read_sensor"}',
  };

  showSelection('[data-agent-call]', (button) => {
    const rawCall = calls[button.dataset.agentCall];
    const call = JSON.parse(rawCall);
    const valid = call.tool === 'read_sensor' && call.sensor === 'flow';
    setText('agent-call-json', rawCall);
    setText('agent-call-validation', valid ? '工具存在，必需参数齐全。' : '缺少必需参数 sensor。');
    setText('agent-call-action', valid ? '读取流量传感器。' : '未向环境派发动作。');
    setText('agent-call-result', valid ? '流量：0 L/min。' : '运行时错误：请指定传感器。');
    setText('agent-call-status', valid ? '校验通过，调用已在模拟环境中执行。' : '校验失败，错误会进入下一轮上下文。');
    return byId('agent-call-result').closest('dl');
  });

  const values = [0.40, 0.60, 0.15, 0.80, 0];
  const rewards = [0, 0, 0, 1];
  const creditSteps = document.querySelectorAll('[data-credit-step]');

  showSelection('[data-agent-credit]', (button) => {
    const byStep = button.dataset.agentCredit === 'step';
    for (const [index, step] of creditSteps.entries()) {
      const credit = byStep ? rewards[index] + values[index + 1] - values[index] : 1;
      step.dataset.credit = credit < 0 ? 'negative' : 'positive';
      step.querySelector('[data-credit-value]').textContent =
        (credit < 0 ? '−' : '+') + Math.abs(credit).toFixed(2);
    }
    setText('agent-credit-status', byStep
      ? '重启后价值从 0.60 降到 0.15，TD 误差为 −0.45。'
      : '共享终局信号时，失败的重启步骤也得到正优势。');
    return creditSteps[0].parentElement;
  });

  const confidence = byId('probe-confidence');
  const cost = byId('probe-cost');

  function compareProbe() {
    const direct = confidence.valueAsNumber;
    const price = Math.round(cost.valueAsNumber * 100);
    const investigate = 100 - price;
    setText('probe-confidence-value', direct + '%');
    setText('probe-cost-value', (price / 100).toFixed(2));
    setText('probe-direct', (direct / 100).toFixed(2));
    setText('probe-investigate', (investigate / 100).toFixed(2));
    setText('probe-voi', ((100 - direct) / 100).toFixed(2));
    if (investigate === direct) {
      setText('probe-status', '两种行动的期望回报相同。');
    } else {
      setText('probe-status', investigate > direct ? '主动探查的期望回报较高。' : '直接行动的期望回报较高。');
    }
  }

  confidence.addEventListener('input', compareProbe);
  cost.addEventListener('input', compareProbe);
})();
