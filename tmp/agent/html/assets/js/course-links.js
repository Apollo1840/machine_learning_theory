// Historical bookmarks used a single document for each top-level course.
(() => {
  const page = location.pathname.split('/').pop().replace(/\.html$/, '');
  const anchor = location.hash.slice(1);
  if (!anchor) return;
  const moved = {
    'reasoning': {
      'action': [
        'action', 'action-title', 'agent-belief', 'agent-call-action',
        'agent-call-json', 'agent-call-result', 'agent-call-status', 'agent-call-validation',
        'agent-context', 'agent-context-lab', 'agent-context-status', 'agent-credit',
        'agent-credit-lab', 'agent-credit-status', 'agent-credit-title', 'agent-exploration',
        'agent-exploration-title', 'agent-history', 'agent-loop', 'agent-mask-heading',
        'agent-objective', 'agent-observation', 'agent-observation-title', 'agent-observed',
        'agent-policy-gradient', 'agent-probe-lab', 'agent-review', 'agent-runtime',
        'agent-runtime-lab', 'agent-runtime-title', 'probe-confidence', 'probe-confidence-value',
        'probe-cost', 'probe-cost-value', 'probe-direct', 'probe-investigate',
        'probe-status', 'probe-voi',
      ],
    },
    'agent-overview': {
      'react': [
        'react', 'react-loop', 'react-runtime', 'react-title',
        'react-trace',
      ],
      'multi-agent': [
        'agent-count', 'candidate-chance', 'candidate-count', 'candidate-coverage',
        'generate-verifier', 'generate-verifier-title', 'mesh-connections', 'multi-agent',
        'multi-agent-title', 'multi-cost', 'multi-handoff', 'multi-topology',
        'plan-act', 'plan-act-title', 'plan-dag', 'plan-replanning',
        'plan-roles', 'review', 'scaling', 'star-connections',
        'verify-errors', 'verify-loop',
      ],
    },
    'engineering-tools': {
      'engineering-problems': [
        'adapter-quantization', 'delta-finetuning', 'dora', 'dora-decomposition',
        'dora-title', 'dora-training', 'efficient-finetuning', 'efficient-finetuning-title',
        'engineering-problems', 'engineering-problems-title', 'finetuning-methods', 'finetuning-review',
        'gepa', 'gepa-dspy', 'gepa-loop', 'gepa-pareto',
        'gepa-reflection', 'gepa-title', 'loftq', 'loftq-initialization',
        'loftq-residual', 'loftq-title', 'lora', 'lora-low-rank',
        'lora-practice', 'lora-title', 'memory', 'mipro-candidates',
        'mipro-dspy', 'mipro-search', 'mipro-v2', 'mipro-v2-title',
        'mipro-workflow', 'parallelism-cp', 'parallelism-cp-equivalence', 'parallelism-cp-title',
        'parallelism-cp-use', 'parallelism-diagnosis', 'parallelism-dimensions', 'parallelism-dp',
        'parallelism-dp-equivalence', 'parallelism-dp-title', 'parallelism-dp-use', 'parallelism-ep',
        'parallelism-ep-equivalence', 'parallelism-ep-title', 'parallelism-ep-use', 'parallelism-example',
        'parallelism-optimizer-state', 'parallelism-pp', 'parallelism-pp-equivalence', 'parallelism-pp-title',
        'parallelism-pp-use', 'parallelism-sixteen-bytes', 'parallelism-tp', 'parallelism-tp-equivalence',
        'parallelism-tp-title', 'parallelism-tp-use', 'parallelism-training-memory', 'performance',
        'qlora', 'qlora-compute', 'qlora-title', 'quantization-basics',
        'quantization-bits', 'quantization-fp16', 'quantization-int4', 'quantization-methods',
        'quantization-review', 'quantization-title', 'review', 'rslora',
        'rslora-scaling', 'rslora-title', 'rslora-training', 'training-parallelism',
        'training-parallelism-title',
      ],
    },
  };
  for (const [target, ids] of Object.entries(moved[page] ?? {})) {
    if (ids.includes(anchor)) {
      location.replace(target + '.html' + location.search + location.hash);
      break;
    }
  }
})();
