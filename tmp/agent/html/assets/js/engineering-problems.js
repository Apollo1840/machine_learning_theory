const weightSize = document.querySelector('[data-weight-size]');
const parameterCount = weightSize.querySelector('[data-weight-count]');
const weightBits = weightSize.querySelector('[data-weight-bits]');
const weightOutput = weightSize.querySelector('output');

function showWeightSize() {
  const billions = Number(parameterCount.value);
  const bytesPerParameter = Number(weightBits.value) / 8;
  const gigabytes = billions * bytesPerParameter;
  const gibibytes = gigabytes * 1e9 / 2 ** 30;
  weightOutput.textContent = `${billions * 10} 亿 × ${bytesPerParameter} 字节 = ${gigabytes} GB（约 ${gibibytes.toFixed(2)} GiB）`;
}

weightSize.addEventListener('change', showWeightSize);
showWeightSize();

const int4Demo = document.querySelector('[data-int4-demo]');
const int4Weight = int4Demo.querySelector('[data-int4-weight]');
const int4WeightLabel = int4Demo.querySelector('[data-int4-weight-label]');
const int4Scale = int4Demo.querySelector('[data-int4-scale]');
const int4Output = int4Demo.querySelector('output');

function showInt4() {
  // Both controls use thousandths so an exact halfway value stays exact.
  const weight = int4Weight.valueAsNumber;
  const scale = Number(int4Scale.value);
  const magnitude = Math.abs(weight);
  const lower = Math.floor(magnitude / scale);
  const doubledRemainder = 2 * (magnitude % scale);
  const roundUp = doubledRemainder > scale || (doubledRemainder === scale && lower % 2 === 1);
  const rounded = Math.sign(weight) * (lower + Number(roundUp));
  const code = Math.max(-8, Math.min(7, rounded));
  const bits = ((code + 16) % 16).toString(2).padStart(4, '0');
  const restored = code * scale;
  const weightText = (weight / 1000).toFixed(3);

  int4WeightLabel.textContent = weightText;
  int4Weight.setAttribute('aria-valuetext', weightText);
  const rounding = code === rounded ? `舍入为 ${rounded}` : `舍入为 ${rounded}，再截断为 ${code}`;
  int4Output.textContent = `${rounding}，存入 ${bits}，近似值 ${(restored / 1000).toFixed(3)}，绝对误差 ${(Math.abs(restored - weight) / 1000).toFixed(3)}。`;
}

int4Weight.addEventListener('input', showInt4);
int4Scale.addEventListener('change', showInt4);
showInt4();

const deltaDemo = document.querySelector('[data-delta-steps]');
const deltaSteps = deltaDemo.querySelector('input');
const deltaStepLabel = deltaDemo.querySelector('[data-delta-step]');
const directWeight = deltaDemo.querySelector('[data-delta-direct]');
const deltaWeight = deltaDemo.querySelector('[data-delta-value]');
const effectiveWeight = deltaDemo.querySelector('[data-delta-effective]');
const deltaOutput = deltaDemo.querySelector('output');

function showDeltaStep() {
  const steps = deltaSteps.valueAsNumber;
  const initial = 2;
  const target = 5;
  const rate = 0.1;
  let direct = initial;
  let change = 0;
  for (let i = 0; i < steps; i++) {
    direct -= rate * (direct - target);
    change -= rate * (initial + change - target);
  }
  const loss = 0.5 * (direct - target) ** 2;
  deltaStepLabel.textContent = String(steps);
  directWeight.textContent = direct.toFixed(4);
  deltaWeight.textContent = change.toFixed(4);
  effectiveWeight.textContent = (initial + change).toFixed(4);
  deltaOutput.textContent = `两种写法的损失都是 ${loss.toFixed(4)}。`;
}
deltaSteps.addEventListener('input', showDeltaStep);
showDeltaStep();

const loraDemo = document.querySelector('[data-lora-rank]');
const loraRank = loraDemo.querySelector('select');
const loraWidth = loraDemo.querySelector('[data-lora-width]');
const loraOutput = loraDemo.querySelector('output');

function showLoraRank() {
  const rank = Number(loraRank.value);
  const dimension = 4096;
  const trained = rank * (dimension + dimension);
  const percent = 100 * trained / dimension ** 2;
  loraWidth.textContent = String(rank);
  loraOutput.textContent = `A 和 B 合计 ${trained.toLocaleString('zh-CN')} 个可训练参数，为直接微调该层的 ${percent.toFixed(2)}%。`;
}
loraRank.addEventListener('change', showLoraRank);
showLoraRank();
