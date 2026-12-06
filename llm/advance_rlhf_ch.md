# 高级 RLHF 与大语言模型强化学习

## 目录

- [1. 从 PPO 式 RLHF 到现代 LLM 强化学习](#1-从-ppo-式-rlhf-到现代-llm-强化学习)
- [2. 共同目标：轨迹、奖励与 Advantage](#2-共同目标轨迹奖励与-advantage)
- [3. 策略更新方法](#3-策略更新方法)
  - [3.1 Actor-Critic：PPO](#31-actor-criticppo)
  - [3.2 去除 Critic：群组相对强化学习](#32-去除-critic群组相对强化学习)
    - [RLOO](#rloo)
    - [GRPO](#grpo)
  - [3.3 绕开 Reward Model 与在线 Rollout：DPO](#33-绕开-reward-model-与在线-rolloutdpo)
- [4. 奖励与监督信号](#4-奖励与监督信号)
  - [4.1 人类偏好与 Reward Model](#41-人类偏好与-reward-model)
  - [4.2 可验证奖励强化学习（RLVR）](#42-可验证奖励强化学习rlvr)
  - [4.3 Outcome 与 Process Supervision](#43-outcome-与-process-supervision)
- [5. 如何选择方法](#5-如何选择方法)
- [6. 参考资料](#6-参考资料)

## 1. 从 PPO 式 RLHF 到现代 LLM 强化学习

经典的 InstructGPT 风格 RLHF（*Reinforcement Learning from Human Feedback*，人类反馈强化学习）流程如下：

```text
预训练模型
    ↓
使用示范数据进行监督微调（SFT）
    ↓
收集人类偏好数据：更好的回答 > 较差的回答
    ↓
训练奖励模型（Reward Model，RM）
    ↓
使用 PPO，根据奖励模型的分数优化语言模型
```

PPO 仍然是 LLM 强化学习的重要基础方法；参见 [PPO](../rl/ppo.md)。不过，将它用于大型语言模型通常成本很高：训练时往往要同时维护当前策略模型、冻结的参考模型、奖励模型与价值模型（critic），并持续生成新的 on-policy rollout。奖励模型和价值模型本身也不容易训练；若奖励模型存在漏洞，模型还可能学会 **reward hacking（奖励投机）**。

现代 LLM 后训练主要尝试简化这些组件，其中两个方向尤其重要：

- **偏好优化（Preference Optimization）**：直接用已收集的“哪个回答更好”的比较数据训练，通常不需要在线 rollout，也不必单独训练 reward model。典型方法是 DPO。
- **无需 Critic 的组式强化学习（Group-based RL）**：对同一个 prompt 一次生成多个回答，以组内相对奖励作为训练信号，而不额外训练价值模型。它特别适合数学、编程、工具调用、游戏和有明确规则的推理任务。

其中最著名的方法之一是 **GRPO（Group Relative Policy Optimization，组相对策略优化）**。注意名称是 **GRPO**，不是 “GPRO”。

### 方法演进与关系

```mermaid
flowchart TB
    subgraph optimizers[优化器 / 策略更新方法]
        direction TB
        base[策略梯度 / REINFORCE]
        ac[Actor-Critic\nActor：Policy；Critic：Value Model]
        ppo[PPO\nCritic-based Advantage\nPPO-style clipped update]
        no_critic[去除 Critic\n以同一 prompt 的群组回答\n构造相对 Advantage]
        direct_pref[直接偏好优化\n绕开 Reward Model 与在线 rollout]
        rloo[RLOO\nLeave-One-Out group baseline\n无 Critic]
        grpo[GRPO\n组内标准化 Advantage\n无 Critic + PPO 式稳定更新]
        dpo[DPO\nChosen vs. Rejected\n离线偏好优化]

        base --> ac --> ppo
        ppo -. "组件简化路线" .-> no_critic
        ppo -. "组件简化路线" .-> direct_pref
        no_critic --> rloo
        no_critic --> grpo
        direct_pref --> dpo
    end

    subgraph supervision[上游监督数据]
        direction LR
        human[人类偏好对\nChosen > Rejected]
        labels[标准答案、单元测试、\n规则与环境状态]
    end

    subgraph rewards[Rollout 时的直接奖励]
        direction LR
        rm[Learned Reward Model\n输出标量 reward]
        verifier[Verifier\n输出可验证 reward]
        rlvr[RLVR\n使用 Verifier 的训练设定]
    end

    human -->|训练| rm
    human -->|直接作为偏好对| dpo
    labels -->|构建| verifier
    verifier --> rlvr
    rm -->|标量 reward| ppo
    rm -->|标量 reward| rloo
    rm -->|标量 reward| grpo
    rlvr -. "可搭配" .-> ppo
    rlvr -. "常见组合" .-> rloo
    rlvr -. "常见组合" .-> grpo

    classDef base fill:#e8f1ff,stroke:#4c78a8,color:#111
    classDef method fill:#edf7ed,stroke:#59a14f,color:#111
    classDef data fill:#f4e8ff,stroke:#b279a2,color:#111
    classDef reward fill:#fff3dc,stroke:#f28e2b,color:#111
    class base,ac base
    class ppo,rloo,grpo,dpo method
    class no_critic,direct_pref base
    class human,labels data
    class rm,verifier,rlvr reward
```

上半部分按“从经典 PPO 式 RLHF 简化组件”的概念关系组织：去除 Critic 的群组分支下，RLOO 与 GRPO 是并列方法；直接偏好优化分支下是 DPO。严格的算法谱系中，RLOO 直接继承 REINFORCE 的 critic-free baseline 思路，而 GRPO 是 PPO 的变体。下半部分是奖励与监督通路：人类偏好在经典 RLHF 中通常先用于训练 Reward Model，Reward Model 再向 PPO、RLOO 或 GRPO 提供标量 reward；只有 DPO 直接消费 chosen / rejected 偏好对。RLVR 不是 optimizer，而是以 Verifier 取得直接奖励的训练设定。

## 2. 共同目标：轨迹、奖励与 Advantage

对于输入 prompt $x$ 和模型回答 $y$，基于 rollout 的强化学习通常希望提高奖励，同时不让模型偏离参考模型太远：

$$
\max_{\pi_\theta}\;\mathbb{E}_{y\sim\pi_\theta(\cdot\mid x)}
\left[
r(x,y)-\beta D_{\mathrm{KL}}\!\left(
\pi_\theta(\cdot\mid x)\,\|\,\pi_{\mathrm{ref}}(\cdot\mid x)
\right)
\right].
$$

其中：

- $\pi_\theta$：当前训练的模型；
- $\pi_{\mathrm{ref}}$：参考模型，通常为 SFT 后的模型；
- $r(x,y)$：回答得到的奖励；
- $D_{\mathrm{KL}}$：当前模型与参考模型的差异；
- $\beta$：控制偏离参考模型力度的系数。

奖励可来自人类偏好、AI Judge、学习得到的奖励模型，或数学答案检查器、单元测试等自动验证器。KL 项相当于告诉模型：“可以为了更高奖励而改变，但不要变化得太离谱。”它有助于保持语言流畅度、防止能力退化并减少 reward hacking。

在语言模型中，一条完整回答可视为一条 trajectory（轨迹），每生成一个 token 就相当于执行一次 action；通常回答完成后才获得最终奖励。策略梯度可概念化为：

$$
\nabla_\theta J(\theta)\approx
\mathbb{E}\left[A(x,y)\nabla_\theta\log\pi_\theta(y\mid x)\right].
$$

$A(x,y)$ 是 **Advantage（优势值）**，即这个回答比合适的基准水平好多少。$A>0$ 时，提高类似回答的生成概率；$A<0$ 时，降低其概率。PPO、RLOO 与 GRPO 的关键差异之一，正是 Advantage 的计算方式。

## 3. 策略更新方法

### 3.1 Actor-Critic：PPO

PPO（*Proximal Policy Optimization*，近端策略优化）训练额外的价值函数 $V_\phi(x)$ 作为 baseline（基准）。若回答奖励为 $r=8$，而模型面对该问题的正常预期为 $V(x)=7$，则其优势大致为 $A\approx 8-7=1$。

价值模型估计“正常情况下大概能拿多少分”，从而降低直接使用原始 reward 时的梯度方差。PPO 还会对策略更新比例进行 clipping：即使某个回答表现极佳，也不应因一次样本而突然大幅修改策略。

代价是系统较复杂，通常包含 Policy Model、Reference Model、Reward Model 和 Value Model / Critic；critic 会占用显存，且其 value loss 也需要调试。PPO 常适用于学习得到的、细腻的奖励，或无法仅通过同一 prompt 下多个回答比较来可靠处理的奖励。

### 3.2 去除 Critic：群组相对强化学习

这一分支针对 PPO 中 Critic 的显存与训练成本：对同一 prompt 采样多个回答，以组内相对 reward 构造 Advantage。RLOO 与 GRPO 的 baseline 不同，但都不需要单独训练 Value Model。

#### RLOO

RLOO（*REINFORCE Leave-One-Out*）不训练 Critic。对于同一个 prompt $x$，生成 $G$ 个回答 $y_1,\ldots,y_G$，对应奖励 $r_1,\ldots,r_G$。第 $i$ 个回答使用其余回答的平均奖励作为 baseline：

$$
A_i=r_i-\frac{1}{G-1}\sum_{j\ne i}r_j.
$$

其中 $j\ne i$：计算第 $i$ 个回答的 baseline 时，不纳入它自己的 reward，因此称为 **Leave-One-Out**。

例如四个回答的奖励为 $[1,1,0,0]$。第一个回答的优势为 $1-(1+0+0)/3\approx0.667$；第三个回答的优势为 $0-(1+1+0)/3\approx-0.667$。训练因此提高前者、降低后者的概率。

RLOO 的主要优点是不需要 Value Model，因而更简单、显存开销更小；代价是每个 prompt 仍需多个 rollout，组大小 $G$ 越大，生成成本越高。

#### GRPO

GRPO（*Group Relative Policy Optimization*，组相对策略优化）同样为同一 prompt 生成 $G$ 个回答，并以组内相对表现替代 Critic。

先计算组内平均奖励与标准差：

$$
\bar r=\frac{1}{G}\sum_{i=1}^{G}r_i,
\qquad
\sigma_r=\sqrt{\frac{1}{G}\sum_{i=1}^{G}(r_i-\bar r)^2}.
$$

再得到标准化优势：

$$
A_i=\frac{r_i-\bar r}{\sigma_r+\epsilon},
$$

其中 $\epsilon$ 是避免除以零的小常数。随后使用类似 PPO 的 clipped objective 更新策略。

直观而言，比同组平均表现更好的回答得到正 Advantage，较差的回答得到负 Advantage。若数学题的四个候选奖励为 $[1,0,1,0]$，正确回答会被强化，错误回答的概率则被降低。若一组奖励完全相同，例如 $[0,0,0,0]$，则没有相对排名信息；实践中会产生零优势，或直接跳过该组。

GRPO 的优点是无需独立 Critic，减少显存、模型数量与训练复杂度；组内标准化也让绝对奖励尺度没那么重要。它最早在 DeepSeekMath 中提出，并在 DeepSeek-R1 风格的推理强化学习中广受关注。不过它并不局限于“推理”：关键条件是能可靠比较同一输入的多个候选回答。

### 3.3 绕开 Reward Model 与在线 Rollout：DPO

DPO（*Direct Preference Optimization*，直接偏好优化）是 PPO 式 RLHF 的重要替代方案，但严格来说不是 online RL 算法。它使用固定的偏好数据 $(x,y_w,y_l)$：$y_w$ 为 winner / chosen，$y_l$ 为 loser / rejected。

$$
\mathcal{L}_{\mathrm{DPO}}(\theta)=
-\log\sigma\!\left(
\beta\left[
\log\frac{\pi_\theta(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}
-\log\frac{\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}
\right]\right).
$$

核心思想很简单：提高 chosen response 相对于 rejected response 的概率，同时由 Reference Model 提供“不要偏离太远”的锚点。

传统 RLHF 是 `Preference Data → Reward Model → PPO → Policy`；DPO 则是 `Preference Data → DPO → Policy`。因此它不需要独立 Reward Model、在线 rollout 或 Value Model，训练显著更简单。

其限制是只能学习固定偏好数据覆盖到的内容。对于高难推理、数学、coding、Agent 或长链任务，online RL 可从当前不断改进的模型采样新回答、评分、再训练，从而持续探索新行为。实际后训练流程常是 `SFT → Preference Optimization → Online RL`，而非三者只能择一。

## 4. 奖励与监督信号

优化器决定“如何更新模型”；奖励与监督信号决定“什么行为算好”。这两层可以自由组合：PPO、RLOO 和 GRPO 都可接收 Reward Model 或 Verifier 的直接 reward，而 DPO 直接使用偏好对。

### 4.1 人类偏好与 Reward Model

在经典 RLHF 中，人类偏好通常不是 PPO、RLOO 或 GRPO 在 rollout 时直接接收的 reward，而是用于训练 Reward Model 的上游监督数据：

```text
人类偏好对（chosen > rejected）
        ↓
训练 Learned Reward Model
        ↓
对新 rollout 输出标量 reward
        ↓
PPO / RLOO / GRPO
```

DPO 是例外：它直接使用 $(x,y_w,y_l)$ 偏好对作为训练样本，不训练独立的 Reward Model。

| rollout 时的直接信号 | 常见适用方法 | 上游来源或构建方式 | 主要问题 |
| --- | --- | --- | --- |
| Learned Reward Model 的标量分数 | PPO、RLOO、GRPO | 人类或 AI 偏好数据 | reward hacking、泛化失败 |
| AI Judge 的评分 | PPO、RLOO、GRPO | 更强模型的评判 | Judge 偏见、自我强化 |
| Outcome Verifier 的分数 | PPO、RLOO、GRPO | 标准答案、测试或规则 | 奖励稀疏、验证规则不完整 |
| Process Reward Model 的步骤分数 | PPO、GRPO | 中间步骤标签或验证器 | 步骤标签难以可靠 |

### 4.2 可验证奖励强化学习（RLVR）

RLVR（*Reinforcement Learning with Verifiable Rewards*）不是某个具体 optimizer，而是一种训练设定：用自动 verifier 提供直接 reward。常见 verifier 包括数学最终答案检查器、代码单元测试与编译器、Exact Match、JSON Schema、API / Tool 调用检查、游戏得分、模拟器输出和 SQL 查询结果。

例如答案正确可给 $reward=1$，错误则给 $reward=0$；代码任务也可按通过测试的比例给连续分数。奖励便宜、可重复且自动化，因此可以大量生成在线 rollout，再强化正确行为。GRPO 经常与 RLVR 搭配：**RLVR 决定奖励怎么得到，GRPO 决定拿到奖励后怎样更新模型。**

RLVR 的局限也很重要：verifier 只奖励它能测量到的内容。若单元测试薄弱，模型可能学会“通过测试但未真正解决问题”的投机实现。因此仍需认真设计 reward 与 verifier，并使用独立测试集和 held-out evaluation 防范 reward hacking。

### 4.3 Outcome 与 Process Supervision

**Outcome supervision** 只看最终答案是否正确；例如 20 步推理最终正确即 $reward=1$，错误即 $reward=0$。**Process supervision** 则评价中间推理步骤，能为长链推理提供更密集、更准确的 **credit assignment（信用分配 / 奖励归因）**。两者均可与不同的 policy optimizer 搭配。

## 5. 如何选择方法

| 情况 | 常见起点 | 原因 |
| --- | --- | --- |
| 已有高质量固定偏好数据，且算力有限 | DPO | 简单、稳定，不需要在线 rollout |
| 有 Learned Reward Model，或 reward 很细腻 | PPO | 成熟、灵活，critic 可降低梯度方差 |
| 对同一问题可便宜地生成、比较多个回答 | RLOO 或 GRPO | 不需要训练 critic |
| 数学、代码、工具调用等可自动验证的任务 | GRPO + RLVR | 支持在线探索，奖励相对可靠 |
| 长链推理且有可靠中间步骤标签 | PPO / GRPO + Process Reward | 比只看最终答案有更好的 credit assignment |

可以用下面的速记理解这些方法：

- **PPO**：“这个回答比 Value Model 预测的正常水平好多少？”——需要 Critic，复杂但成熟通用。
- **RLOO**：“这个回答比同组其他回答的平均表现好多少？”——不用 Critic，采用 Leave-One-Out baseline。
- **GRPO**：“这个回答在同组中相对表现如何？”——不用 Critic，采用组内标准化 reward。
- **DPO**：“如何让模型更偏向 chosen，而非 rejected？”——离线训练，无 online rollout。
- **RLVR**：“奖励能否由程序自动验证？”——不是 optimizer，特别适合数学、代码等场景。

没有任何算法自动保证模型更对齐、更安全或更聪明。数据、Reward Model / verifier 质量、KL 约束、rollout 的探索能力、prompt 分布、reward hacking 防护，以及独立的 held-out evaluation，往往与算法选择同等重要。

## 6. 参考资料

- [Training language models to follow instructions with human feedback（InstructGPT）](https://arxiv.org/abs/2203.02155)
- [Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347)
- [Direct Preference Optimization](https://arxiv.org/abs/2305.18290)
- [DeepSeekMath: Group Relative Policy Optimization](https://arxiv.org/abs/2402.03300)
- [DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning](https://arxiv.org/abs/2501.12948)
- [Let’s Verify Step by Step: Process Supervision](https://arxiv.org/abs/2305.20050)
