# How to build chatGPT

reference: https://huyenchip.com/2023/05/02/rlhf.html

![ChatGPT dev steps](./images/1-chatgpt-training.png)

There are three steps to build chatGPT:
- Pretrain LLM.
- Finetune a SFT for dialog.
- RLHF.

## Details of pretraining and finetuning


### During pretraining
- Obviously, data scale is big (TBs), model is big as well (trillions of parameters)
- Sentences are tokenized with subwords(precision between characters and words). (method like: BPE)

```python
  # BPE: Byte Pair Encoding
  "unbelievable runners ran unbelievably fast."
  # ->
  ["un", "believable", " ", "runner", "s", " ", "ran", " ", "unbelievable", "ly", " ", "fast", "."]
    
```
- Next token prediction includes long documents.
- Obviously, training skills are applied:
    - Data augmentation (noise adding, sentences swap)
    - Gradient clipping
    - Weights warm up
- Some calculation tricks are applied:
    - Mix precision

    
### During finetuning
- Data in high-quality and diverse.
- Data includes long conversation.

After the finetuning, the LLM already knows how to **follow human instructions**, ie. act like a chatBot.

## RLHF (Reinforcement Learning from Human Feedback)
It is the 3rd step where 
- a Reward Model(RM) is trained 
- and the RM  is used to further finetune the SFT through Proximal Policy Optimization (PPO).

### How to train a RM

After we get a bunch of preference pairs (A, B), meaning A is more preferable over B. 
We can define the loss as following:

$$
L = -\log\left(\frac{\exp(RM(A))}{\exp(RM(A)) + \exp(RM(B))}\right)
$$

Lets write RM as $RM(x, y)$: 

We have a pair $(y_t^{(a)} \| x_t, y_t^{(b)} \| x_t)$, 
- $x_t$ is the current prompt.
- $y_t^{(a)}$ means one response of the model,
- $y_t^{(b)}$ means another response of the model, 
  
and $y_t^{(a)}$ is more preferable than $y_t^{(b)}$.
the loss is:

$$
L = -\log\left(\frac{\exp(RM(x_t, y_t^{(a)}))}{\exp(RM(x_t, y_t^{(a)})) + \exp(RM(x_t, y_t^{(b)}))}\right)
$$

### How to use PPO to finetune the SFT

For an introduction to PPO, see [Proximal Policy Optimization](../rl/ppo.md).

PPO is a policy gradient method that constrains policy updates through a clipped surrogate objective. In LLM-based RLHF, text generation can be formulated as a token-level Markov Decision Process (MDP).

|In Policy Gradient|In LLM-based RLHF|
|---|---|
|$s_t$|Prompt and previously generated tokens|
|$a_t$|The next generated token $w_t$|
|$\pi_\theta(a_t\mid s_t)$|$P_\theta(w_t\mid x,w_{<t})$|
|$r_t$|Terminal RM reward (if applicable) + token-level KL penalty|
|$V_\phi(s_t)$|Estimated expected future return|

Note that:
- $x$ is the prompt, and $y=(w_1,\ldots,w_T)$ is the generated response.
- $P_\theta$ is the language model we want to optimise.
- The Reward Model typically evaluates the entire response after generation is completed. Its score is assigned to the terminal generation step.
- Intermediate tokens receive training signals through cumulative returns and advantage estimation, even though they do not receive direct RM scores.
- The Value Model $V_\phi(s_t)$ estimates the expected future return given the current state and is trained during PPO.
- The probability of generating the entire response is:
$$  
\pi_\theta(y\mid x)=\prod_{t=1}^{T}P_\theta(w_t\mid x,w_{<t})  
$$

Since the release of GPT models, RLHF has advanced well beyond PPO. See [Advanced RLHF and LLM Reinforcement Learning](advance_rlhf.md) for DPO, RLOO, GRPO, and RL with verifiable rewards.
