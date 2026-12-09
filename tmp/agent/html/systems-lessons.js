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
