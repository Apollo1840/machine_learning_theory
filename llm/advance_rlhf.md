# Advanced RLHF and LLM Reinforcement Learning

## Table of contents

- [1. From PPO-based RLHF to modern LLM RL](#from-ppo-based-rlhf-to-modern-llm-rl)
- [2. The common alignment objective](#the-common-alignment-objective)
- [3. Improvements to rollout-based RL](#improvements-to-rollout-based-rl)
  - [3.1 PPO](#ppo)
  - [3.2 RLOO](#rloo)
  - [3.3 GRPO](#grpo)
  - [3.4 RL with verifiable rewards](#rl-with-verifiable-rewards)
- [4. Direct preference optimization](#direct-preference-optimization)
- [5. Reward sources](#reward-sources)
- [6. Choosing a method](#choosing-a-method)
- [7. References](#references)

<a id="from-ppo-based-rlhf-to-modern-llm-rl"></a>

## 1. From PPO-based RLHF to modern LLM RL

The influential InstructGPT-style RLHF pipeline is:

```text
Pretrained model
    ↓
Supervised fine-tuning (SFT) on demonstrations
    ↓
Collect preference comparisons: chosen response > rejected response
    ↓
Train a reward model (RM)
    ↓
Optimize the policy with PPO against the reward model
```

PPO remains an important baseline; see [Proximal Policy Optimization](../rl/ppo.md). However, applying it to large language models is expensive. It usually requires a policy, a frozen reference policy, a reward model, and a learned value model (critic), as well as on-policy generation during training. The critic and reward model can each be difficult to train and can become targets for reward hacking.

Modern methods simplify or change one of these pieces. Two directions are especially important:

- **Preference optimization** trains directly from a fixed dataset of comparisons, avoiding online rollouts and often avoiding a separately trained reward model.
- **Critic-free, group-based RL** generates several answers to the same prompt and uses their relative rewards as a baseline. This is especially effective when correctness can be checked automatically, such as for mathematics, code, tool use, or games.

The name is **GRPO** (*Group Relative Policy Optimization*), not “GPRO.”

<a id="the-common-alignment-objective"></a>

## 2. The common alignment objective

For a prompt $x$ and completion $y$, rollout-based RL commonly maximizes a reward while preventing the model from drifting too far from a reference policy $\pi_{\mathrm{ref}}$:

$$
\max_{\pi_\theta}\; \mathbb{E}_{y \sim \pi_\theta(\cdot \mid x)}
\left[r(x,y) - \beta D_{\mathrm{KL}}\!\left(\pi_\theta(\cdot \mid x)\,\|\,\pi_{\mathrm{ref}}(\cdot \mid x)\right)\right].
$$

Here, $r(x,y)$ can come from human preferences, an AI judge, a learned reward model, or a deterministic verifier. The KL term is a regularizer: it keeps the policy close to the SFT/reference model, helping preserve fluency and reduce reward hacking.

In a language model, one generated completion is a trajectory: each generated token is an action and the completed answer usually receives a final reward. The policy-gradient form is conceptually:

$$
\nabla_\theta J(\theta) \approx \mathbb{E}\left[A(x,y)\nabla_\theta\log\pi_\theta(y\mid x)\right],
$$

where $A(x,y)$ is an **advantage**: how much better this completion was than an appropriate baseline. Much of the difference between PPO, RLOO, and GRPO is how this advantage is estimated and how the update is stabilized.

<a id="improvements-to-rollout-based-rl"></a>

## 3. Improvements to rollout-based RL

<a id="ppo"></a>

### 3.1 PPO

PPO uses a learned value function $V_\phi(x)$ as a baseline and clips the policy-ratio update so that a rollout cannot cause an excessively large policy change. The value model reduces gradient variance, but it adds another large model head and a value-loss training problem. PPO is often used when rewards are learned, dense, or otherwise difficult to compare only within a group.

<a id="rloo"></a>

### 3.2 RLOO

**RLOO** (*REINFORCE Leave-One-Out*) removes the learned critic. For each prompt $x$, sample $G$ completions with rewards $r_1,\ldots,r_G$. For completion $i$, use the mean reward of the *other* completions as the baseline:

$$
A_i = r_i - \frac{1}{G-1}\sum_{j\ne i}r_j.
$$

This is called leave-one-out because $r_i$ is excluded from its own baseline. It is a simple, unbiased control variate under the usual sampling assumptions, and it avoids training a value model. It still needs multiple rollouts per prompt, so its cost grows with group size.

<a id="grpo"></a>

### 3.3 GRPO

**GRPO** also samples a group of $G$ responses for the same prompt, but replaces the critic with a group-relative, normalized advantage:

$$
\bar r = \frac{1}{G}\sum_{i=1}^{G}r_i,
\qquad
\sigma_r = \sqrt{\frac{1}{G}\sum_{i=1}^{G}(r_i-\bar r)^2},
$$

$$
A_i = \frac{r_i-\bar r}{\sigma_r + \epsilon}.
$$

The policy is then updated with a PPO-style clipped objective, using $A_i$ in place of a critic-based advantage. Intuitively, GRPO increases the probability of answers that outperform their sibling samples and decreases the probability of worse answers. The relative baseline makes absolute reward scale less important and eliminates the separate critic, reducing memory and training cost.

GRPO works particularly naturally with binary or verifiable outcome rewards. For example, for one math problem, several sampled solutions may receive rewards $[1, 0, 1, 0]$ from an answer checker; the correct solutions are reinforced relative to the incorrect ones. A group with no reward variation contains no ranking signal, so its normalized advantages are all zero (or the group is skipped in practice).

GRPO was introduced in DeepSeekMath and used prominently in DeepSeek-R1-style reasoning training. It is not inherently limited to reasoning: its useful condition is that one can obtain reliable comparable rewards for several responses to the same input.

<a id="rl-with-verifiable-rewards"></a>

### 3.4 RL with verifiable rewards

**RLVR** (*reinforcement learning with verifiable rewards*) is a training setting rather than one single optimizer. It uses automatically checked rewards instead of subjective human preferences or a learned reward model. Examples include:

- a math final-answer checker;
- unit tests or a compiler for code;
- exact-match, schema-validity, or tool-execution checks;
- a game or simulator score.

Because the reward is cheap and reproducible, RLVR can generate many online rollouts and directly optimize capabilities such as reasoning and coding. GRPO is a common optimizer in this setting. The limitation is equally important: a verifier only rewards what it measures. Weak tests or imperfect answer extraction can encourage shortcut behavior, so reward design and evaluation remain essential.

<a id="direct-preference-optimization"></a>

## 4. Direct preference optimization

**DPO** (*Direct Preference Optimization*) is a major alternative to PPO-based RLHF, although it is not an online RL algorithm. Given an offline preference pair $(x, y_w, y_l)$—a chosen completion $y_w$ and rejected completion $y_l$—it directly optimizes:

$$
\mathcal{L}_{\mathrm{DPO}}(\theta) =
-\log \sigma\!\left(
\beta \left[
\log\frac{\pi_\theta(y_w\mid x)}{\pi_{\mathrm{ref}}(y_w\mid x)}
- \log\frac{\pi_\theta(y_l\mid x)}{\pi_{\mathrm{ref}}(y_l\mid x)}
\right]\right).
$$

DPO increases the relative likelihood of the chosen response compared with the rejected response, while the reference model supplies an implicit regularization anchor. It avoids both reward-model training and rollout generation during optimization, making it substantially simpler than PPO.

The trade-off is that DPO learns only from the coverage of its fixed comparison dataset. Online RL can sample new responses from the improving policy and score them, which can be valuable for difficult reasoning or agent tasks. In practice, modern post-training pipelines often combine SFT, preference optimization, and online RL rather than treating them as mutually exclusive choices.

<a id="reward-sources"></a>

## 5. Reward sources

The optimizer and the reward source are separate design choices:

| Reward source | Typical signal | Suitable methods | Main limitation |
| --- | --- | --- | --- |
| Human preferences | Which of two answers is better | PPO, DPO | Expensive and subjective |
| Learned reward model | Scalar score trained from comparisons | PPO, GRPO | Reward hacking and generalization error |
| AI feedback / judge | Score or preference from a stronger model | PPO, DPO, GRPO | Judge bias and self-reinforcement |
| Outcome verifier | Correct/incorrect final result | GRPO, PPO, RLOO | Sparse reward; incomplete checking |
| Process reward model | Scores intermediate reasoning steps | PPO, GRPO | Step labels/models are hard to make reliable |

**Outcome supervision** scores only the final answer. **Process supervision** provides rewards for intermediate steps, potentially giving denser credit assignment for long reasoning chains. Both can be used with the same underlying policy optimizer.

<a id="choosing-a-method"></a>

## 6. Choosing a method

| Situation | Often a good starting point | Why |
| --- | --- | --- |
| High-quality fixed preference pairs; limited compute | DPO | Simple, stable offline training |
| Learned reward model or nuanced scalar rewards | PPO | Mature, flexible, critic-based variance reduction |
| Several sampled answers can be cheaply compared | RLOO or GRPO | Avoid a learned critic |
| Math, code, tool use, or other checkable tasks | GRPO with RLVR | Online exploration plus reliable verifiers |
| Long multi-step reasoning with meaningful step labels | PPO/GRPO plus process rewards | Better credit assignment than final-only reward |

No method automatically produces aligned behavior. Data quality, reward/verifier quality, KL control, exploration, and held-out evaluation usually matter as much as the specific objective.

<a id="references"></a>

## 7. References

- [Training language models to follow instructions with human feedback (InstructGPT)](https://arxiv.org/abs/2203.02155)
- [Proximal Policy Optimization Algorithms](https://arxiv.org/abs/1707.06347)
- [Direct Preference Optimization](https://arxiv.org/abs/2305.18290)
- [DeepSeekMath: Group Relative Policy Optimization](https://arxiv.org/abs/2402.03300)
- [DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning](https://arxiv.org/abs/2501.12948)
- [OpenAI: Let’s verify step by step (process supervision)](https://arxiv.org/abs/2305.20050)
