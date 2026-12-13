(() => {
  const routes = {
    pretrain: ['大规模文本与代码', '预测语料里的下一个 Token', '基础模型', '#pretraining', '进入预训练'],
    sft: ['指令与示范回答', '提高示范回答的条件概率', '指令模型', '#supervised-training', '进入监督训练'],
    rft: ['提示、模型生成的回答及反馈', '根据奖励提高更有价值的行为出现的概率', '强化微调后的模型', '#rft-overview', '进入 RFT 综述'],
    reasoning: ['推理示范或可验证的任务', '模仿解法，或提高通过验证的概率', '针对推理强化的模型', 'reasoning.html#reasoning-training', '进入推理训练'],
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
})();
