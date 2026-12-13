const gpuCalculator = document.querySelector('[data-gpu-calculator]');
const parallelFactors = [...gpuCalculator.querySelectorAll('select')];
const gpuResult = gpuCalculator.querySelector('output');

function showGpuCount() {
  const [tensor, pipeline, context, data] = parallelFactors.map(select => Number(select.value));
  const replica = tensor * pipeline * context;
  gpuResult.textContent = `${tensor} × ${pipeline} × ${context} × ${data} = ${replica * data} 张 GPU，每个副本占 ${replica} 张。`;
}

gpuCalculator.addEventListener('change', showGpuCount);
showGpuCount();

const rolloutCalculator = document.querySelector('[data-rollout-calculator]');
const rolloutInputs = [...rolloutCalculator.querySelectorAll('select')];
const rolloutOutput = rolloutCalculator.querySelector('output');
const rolloutTokenFormat = new Intl.NumberFormat('zh-CN');

function showRolloutBudget() {
  const [prompts, candidates, length, throughput] = rolloutInputs.map(select => Number(select.value));
  const tokens = prompts * candidates * length;
  const minutes = tokens / throughput / 60;
  const duration = minutes < 1 ? `${(minutes * 60).toFixed(1)} 秒` : `${minutes.toFixed(1)} 分钟`;
  rolloutOutput.textContent = `生成 ${rolloutTokenFormat.format(tokens)} 个 token，约 ${duration}。`;
}

rolloutCalculator.addEventListener('change', showRolloutBudget);
showRolloutBudget();

const prefixDemo = document.querySelector('[data-prefix-demo]');
const prefixNodes = [...prefixDemo.querySelectorAll('[data-prefix-node]')];
const prefixResult = prefixDemo.querySelector('[role="status"]');
const prefixExamples = {
  order: {
    hits: ['root', 'order'],
    text: '复用系统提示、工具定义和订单对话的 KV，只需预填充新增的订单追问。'
  },
  policy: {
    hits: ['root', 'policy'],
    text: '复用系统提示、工具定义和退货政策的 KV，只需预填充新增的退货问题。'
  },
  fresh: {
    hits: [],
    text: '开头的系统提示发生变化，这棵树上没有可用的前缀，需要重新预填充整条输入。'
  }
};

function showPrefixMatch() {
  const selected = prefixDemo.querySelector('input:checked').value;
  const { hits, text } = prefixExamples[selected];
  for (const node of prefixNodes) {
    const matched = hits.includes(node.dataset.prefixNode);
    node.classList.toggle('is-hit', matched);
    node.querySelector('small').textContent = matched ? '命中' : '';
  }
  prefixResult.textContent = text;
}

prefixDemo.addEventListener('change', showPrefixMatch);
showPrefixMatch();

const chatReplay = document.querySelector('[data-chat-loop-demo]');
const chatNext = chatReplay.querySelector('[data-chat-loop-next]');
const chatReset = chatReplay.querySelector('[data-chat-loop-reset]');
const chatStatus = chatReplay.querySelector('[data-chat-loop-status]');
const chatHistory = chatReplay.querySelector('[data-chat-loop-history]');
const chatPrefix = chatReplay.querySelector('[data-chat-loop-prefix]');

function chatLoopFrames() {
  const turns = [
    { question: '我叫小林。', pieces: ['你好', '，', '小林', '！'] },
    { question: '我叫什么？', pieces: ['你叫', '小林', '。'] }
  ];
  const messages = [];
  const frames = [];
  function addFrame(status, prefix = '') {
    frames.push({
      status, prefix,
      history: messages.map(({ role, text }) => `${role}: ${text}`).join('\n')
    });
  }

  addFrame('外循环 · 等待用户输入');
  for (const { question, pieces } of turns) {
    messages.push({ role: 'user', text: question });
    addFrame('外循环 · 用户消息已加入历史');

    const rows = messages.map(({ role, text }) => `<${role}>${text}<end>`);
    const prompt = [...rows, '<assistant>'].join('\n');
    addFrame('外循环 · 套模板后，调用 generate', prompt);

    let answer = '';
    for (const piece of pieces) {
      answer += piece;
      addFrame(`内循环 · 生成「${piece}」，接回前缀`, prompt + answer);
    }
    messages.push({ role: 'assistant', text: answer });
    addFrame('结束 Token · 退出内循环，完整回复写入历史', prompt + answer + '<end>');
  }
  return frames;
}

const chatFrames = chatLoopFrames();
let chatStep = 0;
function showChatStep() {
  const frame = chatFrames[chatStep];
  chatStatus.textContent = frame.status;
  chatHistory.textContent = frame.history || '（空）';
  chatPrefix.textContent = frame.prefix || '（尚未生成）';
  chatNext.disabled = chatStep === chatFrames.length - 1;
  chatReset.disabled = chatStep === 0;
}
chatNext.addEventListener('click', () => {
  chatStep++;
  showChatStep();
});
chatReset.addEventListener('click', () => {
  chatStep = 0;
  showChatStep();
});
showChatStep();

const templateDemo = document.querySelector('[data-chat-template-demo]');
const assistantStart = templateDemo.querySelector('[data-chat-template-start]');
const templateSuffix = templateDemo.querySelector('[data-chat-template-suffix]');
const templateOutput = templateDemo.querySelector('output');

function showChatTemplate() {
  templateSuffix.hidden = !assistantStart.checked;
  templateOutput.textContent = assistantStart.checked
    ? '前缀末尾是助手角色标记，提示模型从这里续写回答正文。'
    : '前缀停在用户消息的结尾。这次模板没有加上新的助手开头。';
}

assistantStart.addEventListener('change', showChatTemplate);
showChatTemplate();
