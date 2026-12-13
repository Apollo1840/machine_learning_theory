const examples = {
  token: {
    state: '“请计算 17 × 23”，已有文本为“答案是”',
    action: '选择一个以“3”开头的 Token',
    result: '模型为下一步分配概率，解码规则从分布中选出一个 Token。'
  },
  tool: {
    state: '用户要求核对一段代码；当前对话包含源码和测试失败记录',
    action: '调用测试工具，并提交待运行的命令',
    result: '工具返回的输出成为新观察，下一步决策会以此更新。'
  },
  team: {
    state: '任务需要查证资料、实现代码并检查结果；团队已有分工',
    action: '委派一个检查者审阅候选实现',
    result: '角色选择也是动作；多主体共享目标，但各自看到的上下文可以不同。'
  }
};

document.querySelectorAll('[data-scale]').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-scale]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    const example = examples[button.dataset.scale];
    document.getElementById('state-text').textContent = example.state;
    document.getElementById('action-text').textContent = example.action;
    document.getElementById('demo-result').textContent = example.result;
  });
});

for (const nav of document.querySelectorAll('.course-nav, .method-nav')) {
  const current = nav.querySelector('[aria-current]');
  if (current) {
    nav.scrollLeft = Math.max(0, current.getBoundingClientRect().right - nav.getBoundingClientRect().right);
  }
}
