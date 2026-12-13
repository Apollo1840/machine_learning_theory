const lesson = (label, id, number) => ({ label, id, number });

module.exports = [
  { label: '课程总览', page: 'index.html' },
  {
    label: 'LLM 训练',
    page: '01-alignment.html',
    description: '从预测下一个 Token、学习示范，到依据奖励和偏好优化模型。',
    children: [
      lesson('总览', 'training-overview'),
      lesson('预训练', 'pretraining'),
      lesson('监督训练（SFT）', 'supervised-training'),
      {
        label: '强化后训练（RFT）',
        children: [
          lesson('综述', 'rft-overview', '1.3.0'),
          {
            label: '策略优化',
            number: '1.3.1',
            children: [
              lesson('策略梯度基础', 'pg-basics'),
              lesson('REINFORCE', 'reinforce'),
              lesson('Actor–Critic', 'actor-critic'),
              lesson('TRPO', 'trpo'),
              lesson('PPO', 'ppo'),
              lesson('RLOO', 'rloo'),
              lesson('GRPO', 'grpo'),
            ],
          },
          lesson('奖励模型', 'reward-model', '1.3.2'),
          {
            label: '基于奖励模型：RLHF',
            number: '1.3.3',
            children: [
              lesson('综述', 'rlhf'),
              lesson('PG for LLM', 'pg-for-llm'),
              lesson('PPO 训练', 'policy-update'),
            ],
          },
          lesson('无奖励模型：RLVF 与 DPO', 'dpo', '1.3.4'),
        ],
      },
    ],
  },
  {
    label: '推理与行动',
    page: '02-environment.html',
    description: '从推理示范和可验证奖励，到工具调用与多轮环境反馈。',
    children: [
      {
        label: '推理',
        children: [
          lesson('综述', 'reasoning-training', '2.1.1'),
          lesson('推理 SFT', 'reasoning-sft', '2.1.2'),
          lesson('RLVR', 'reasoning-rlvr', '2.1.3'),
        ],
      },
      {
        label: '行动',
        children: [
          lesson('综述', 'action', '2.2.1'),
          lesson('观测、历史与 POMDP', 'agent-observation', '2.2.2'),
          lesson('从 Token 到行动', 'agent-runtime', '2.2.3'),
          lesson('信用分配与 Action Mask', 'agent-credit', '2.2.4'),
          lesson('探索与信息价值', 'agent-exploration', '2.2.5'),
        ],
      },
    ],
  },
  {
    label: '智能体与智能体协作',
    page: '03-inference.html',
    description: '从 ReAct 的观察与行动闭环，到规划、验证和多智能体分工。',
    children: [
      lesson('综述', 'agent-overview'),
      lesson('单智能体', 'react'),
      {
        label: '多智能体',
        children: [
          lesson('Plan-Act', 'plan-act', '3.2.1'),
          lesson('Generate-Verifier', 'generate-verifier', '3.2.2'),
          lesson('Multi-agent', 'multi-agent', '3.2.3'),
        ],
      },
    ],
  },
  {
    label: '工程化',
    page: '04-systems.html',
    description: '按训练和部署环节选择工具，分析上下文、并发与显存之间的关系。',
    children: [
      {
        label: '工程工具',
        children: [
          {
            label: '制造工具',
            number: '4.1.1',
            children: [
              {
                label: 'SFT 辅助',
                number: '4.1.1.1',
                children: [
                  lesson('HF SFTTrainer', 'hf-sfttrainer'),
                  lesson('LLaMA Factory', 'llama-factory'),
                  lesson('Unsloth', 'unsloth'),
                ],
              },
              {
                label: 'RLHF 辅助',
                number: '4.1.1.2',
                children: [
                  lesson('综述', 'rlhf-tools-overview'),
                  lesson('HF TRL', 'hf-trl'),
                  lesson('OpenRLHF', 'openrlhf'),
                  lesson('verl', 'verl'),
                ],
              },
              {
                label: '训练工程',
                number: '4.1.1.3',
                children: [
                  lesson('Megatron-LM', 'megatron-lm'),
                  lesson('DeepSpeed', 'deepspeed'),
                ],
              },
            ],
          },
          {
            label: '服务工具',
            number: '4.1.2',
            children: [
              lesson('vLLM', 'vllm'),
              lesson('SGLang', 'sglang'),
            ],
          },
          {
            label: '下游工具',
            number: '4.1.3',
            children: [
              {
                label: '聊天层',
                number: '4.1.3.1',
                children: [
                  lesson('综述', 'chat-layer-overview'),
                  lesson('llama.cpp', 'llama-cpp'),
                  lesson('Ollama', 'ollama'),
                  lesson('Open WebUI', 'open-webui'),
                ],
              },
              {
                label: '智能体',
                number: '4.1.3.2',
                children: [
                  lesson('综述', 'agent-tools-overview'),
                  lesson('OpenCode', 'opencode'),
                  lesson('OpenClaw', 'openclaw'),
                  lesson('Hermes Agent', 'hermes-agent'),
                ],
              },
            ],
          },
        ],
      },
      {
        label: '工程问题',
        children: [
          lesson('综述', 'engineering-problems'),
          {
            label: '高效训练',
            children: [
              {
                label: '并行化',
                children: [
                  lesson('综述', 'training-parallelism'),
                  lesson('数据并行（DP）', 'parallelism-dp'),
                  lesson('张量并行（TP）', 'parallelism-tp'),
                  lesson('流水线并行（PP）', 'parallelism-pp'),
                  lesson('上下文并行（CP）', 'parallelism-cp'),
                  lesson('专家并行（EP）', 'parallelism-ep'),
                ],
              },
            ],
          },
          {
            label: '高效微调',
            children: [
              {
                label: 'Delta Finetuning',
                children: [
                  lesson('综述', 'efficient-finetuning'),
                  lesson('LoRA', 'lora'),
                  lesson('QLoRA', 'qlora'),
                  lesson('RS-LoRA', 'rslora'),
                  lesson('LoftQ', 'loftq'),
                  lesson('DoRA', 'dora'),
                ],
              },
            ],
          },
          lesson('高效储存', 'quantization-basics'),
          {
            label: '提示词工程',
            children: [
              lesson('MIPRO v2', 'mipro-v2'),
              lesson('GEPA', 'gepa'),
            ],
          },
        ],
      },
    ],
  },
];
