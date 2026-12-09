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
      observation: '缺陷报告：空购物车总额显示为 5 元。',
      history: '收到空购物车总额错误的报告。',
      context: '修复任务、工具定义和初始缺陷报告。',
      status: '准备选择第一次工具调用。',
    },
    {
      observation: '结算测试失败：预期总额 0 元，实际 5 元。',
      history: '收到缺陷报告 → 运行结算测试 → 复现总额错误。',
      context: '修复任务、工具定义和失败测试的调用与输出。',
      status: '先确认这 5 元来自求和函数还是展示层。',
    },
    {
      observation: '源码片段：return sum(prices, 5)',
      history: '收到缺陷报告 → 复现测试失败 → 读取 cart.py → 找到求和初值 5。',
      context: '修复任务、工具定义、测试失败摘要和 cart.py 的相关片段。',
      status: '旧日志已压缩。源码显示求和从 5 开始，下一步可以修正初值并验证回归。',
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
    valid: '{"tool":"read_file","path":"cart.py"}',
    missing: '{"tool":"read_file"}',
  };

  showSelection('[data-agent-call]', (button) => {
    const rawCall = calls[button.dataset.agentCall];
    const call = JSON.parse(rawCall);
    const valid = call.tool === 'read_file' && call.path === 'cart.py';
    setText('agent-call-json', rawCall);
    setText('agent-call-validation', valid ? '工具存在，必需参数齐全。' : '缺少必需参数 path。');
    setText('agent-call-action', valid ? '读取模拟仓库中的 cart.py。' : '未向环境派发动作。');
    setText('agent-call-result', valid ? turns[2].observation : '运行时错误：请指定文件路径。');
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
      ? '格式修改后测试仍失败，Critic 估值从 0.60 降到 0.15，TD 误差为 −0.45。'
      : '共享终局信号时，无效的格式修改也得到正优势。');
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
      setText('probe-status', '两种修复路线的期望回报相同。');
    } else {
      setText('probe-status', investigate > direct ? '先诊断再提交的期望回报较高。' : '直接提交补丁的期望回报较高。');
    }
  }

  confidence.addEventListener('input', compareProbe);
  cost.addEventListener('input', compareProbe);
})();
