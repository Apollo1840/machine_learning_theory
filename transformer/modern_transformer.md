
Modern Transformer variants improve the original architecture through attention, positional encoding, normalization, feed-forward layers, and training objectives.

## 1.1 Attention

Most modern LLMs retain dense causal attention, but alter the attention pattern or the key-value cache to make long-context inference more affordable.

- **GQA (Grouped-Query Attention):** shares key and value heads across groups of query heads, reducing key-value cache memory and inference cost.
- **Sliding-window and global sparse attention:** limits most tokens to local attention while using selected global connections, reducing the cost of long contexts.
- **Multi-head Latent Attention (MLA):** compresses key-value states into a smaller latent representation, substantially reducing cache memory during decoding.

For more details, see [Modern Attention](modern_attention.md).

## 1.2 Positional encoding

Advanced positional encodings represent relative token distance more directly than absolute position embeddings and can improve behavior on long contexts.

- **RoPE (Rotary Positional Embeddings):** rotates query and key vectors according to their positions, making the attention score depend on relative position. It is widely used in modern decoder-only LLMs.
- **ALiBi (Attention with Linear Biases):** adds a head-specific linear penalty based on token distance directly to attention scores. It avoids position embeddings and can extrapolate to longer sequences than those seen during training.
- **Relative position bias:** adds a learned bias to attention scores according to the relative distance between tokens, often using distance buckets. T5 is a prominent example of this approach.

For more details, see [Positional Encoding](modern_PE.md).

## 1.3 Block design

### 1.3.1 Pre-LN

Pre-LN applies normalization before each attention or feed-forward sublayer, then adds the sublayer output back to the residual stream:

$$
x_{l+1} = x_l + \operatorname{Sublayer}\!\big(\operatorname{Norm}(x_l)\big).
$$

This differs from the original Post-LN ordering:

$$
x_{l+1} = \operatorname{Norm}\!\big(x_l + \operatorname{Sublayer}(x_l)\big).
$$

```mermaid
flowchart LR
    subgraph post[Post-LN]
        direction TB
        post_input[x] --> post_sub[Sublayer]
        post_sub --> post_add[Add residual]
        post_input --> post_add
        post_add --> post_norm[LayerNorm] --> post_output[y]
    end

    subgraph pre[Pre-LN]
        direction TB
        pre_input[x] --> pre_norm[Norm]
        pre_norm --> pre_sub[Sublayer]
        pre_sub --> pre_add[Add residual]
        pre_input --> pre_add
        pre_add --> pre_output[y]
    end

    post ~~~ pre
```

The Pre-LN residual path is an identity connection, so gradients can pass through many layers with less dependence on repeated normalization operations. This usually makes very deep Transformers easier to optimize and reduces sensitivity to learning-rate warmup. Modern decoder-only LLMs commonly use Pre-LN, often with RMSNorm as the normalization function.

### 1.3.2 RMSNorm

RMSNorm is a simpler normalization method that is widely used in place of LayerNorm. For one token representation $x \in \mathbb{R}^d$, it rescales by the root mean square of its features:

$$
\operatorname{RMSNorm}(x) = \gamma \odot \frac{x}{\sqrt{\frac{1}{d}\sum_{i=1}^{d} x_i^2 + \epsilon}},
$$

where $\gamma$ is a learned per-feature scale, $\epsilon$ is a small numerical-stability constant, and $\odot$ denotes element-wise multiplication.

LayerNorm also subtracts the feature mean before scaling:

$$
\operatorname{LayerNorm}(x) = \gamma \odot \frac{x - \mu}{\sqrt{\sigma^2 + \epsilon}} + \beta,
$$

$$
\mu = \frac{1}{d}\sum_{i=1}^{d}x_i,
\qquad
\sigma^2 = \frac{1}{d}\sum_{i=1}^{d}(x_i - \mu)^2.
$$

Compared with LayerNorm, RMSNorm omits mean-centering and usually omits the learned bias $\beta$. It therefore needs fewer operations while still controlling the activation scale. In Pre-LN decoder-only LLMs, this simpler normalization is often sufficient and is commonly used with the residual stream.

### 1.3.3 SwiGLU
reference: https://azizbelaweid.substack.com/p/what-is-swiglu-how-to-implement-it

SwiGLU is not a single activation function. It is a gated feed-forward transformation derived from the Gated Linear Unit (GLU), and it is comparable to the full Transformer feed-forward network (FFN) block.

A conventional FFN uses one input projection, an activation, and an output projection:

$$
\operatorname{FFN}(x) = W_2\,\phi(W_1x),
$$

where $\phi$ is typically ReLU or GELU. GLU instead uses two input projections: one produces values and the other produces a gate with the Sigmoid activation, whereas SwiGLU use SiLU:

![Comparison of sigmoid and SiLU (Swish) activations](images/sigmoid_silu.png)

$$
\operatorname{SwiGLU}(x) = \operatorname{SiLU}(W_gx) \odot (W_vx).
$$

The gated result then receives an output projection:

$$
\operatorname{FFN}_{\text{SwiGLU}}(x) = W_o\big(\operatorname{SiLU}(W_gx) \odot (W_vx)\big).
$$

The full form can also include bias terms:

$$
\operatorname{FFN}_{\text{SwiGLU}}(x) = W_o\Big(\operatorname{SiLU}(W_gx + b_g) \odot (W_vx + b_v)\Big) + b_o.
$$

Many modern decoder-only LLMs, including Llama-style architectures, omit $b_g$, $b_v$, and $b_o$. This slightly reduces parameter count and memory operations, and the practical benefit of these biases is often small when Pre-LN or RMSNorm and residual connections are already present. This is an architectural choice, not a requirement of SwiGLU.

Therefore, **SiLU/Swish** is the activation, while **SwiGLU** is the gated FFN layer that uses it. In modern Transformers, it typically replaces the conventional FFN block rather than merely replacing ReLU with another activation.

Other common changes include removing dropout and removing linear-layer biases.

### 1.3.4 Other modern tricks

For examples of these shared architecture components in a modern model family, see [Llama](../llm/Llama.md). 


## 1.4 Pre-training objectives

The Transformer architecture supports encoder-only, causal decoder-only, and encoder-decoder designs, so its training objectives can vary. For most modern decoder-only LLMs, however, the primary pre-training objective is next-token prediction. Given a sequence of tokens $x_1, \ldots, x_T$, the model learns to predict each token from its preceding context:

$$
\mathcal{L}_{\text{NTP}} = -\sum_{t=1}^{T} \log P_\theta(x_t \mid x_{<t}).
$$

This simple causal objective can train on large quantities of unpaired text, code, and other tokenized data. It is the standard base-model objective for decoder-only model families such as [Llama 3](https://arxiv.org/abs/2407.21783), but it is not the only possible pre-training objective.

Other objectives and variations include:

- **Multi-token prediction:** predict several future tokens from each position using auxiliary prediction heads. [DeepSeek-V3](https://arxiv.org/abs/2412.19437) uses this variation alongside autoregressive training.
- **Masked-token or n-gram masking:** hide tokens or spans and train the model to reconstruct them.
- **Token-replacement detection:** detect whether each token was replaced by a generated alternative.
- **Span corruption:** replace spans with sentinel tokens and reconstruct them; this is common in encoder-decoder models such as [T5](https://arxiv.org/abs/1910.10683).
- **Fill-in-the-middle:** train on code with a missing span, so the model learns to generate content between a prefix and suffix.
- **Token-level distillation:** train the model to match a stronger teacher model's output distribution as an additional source of supervision.
- **Multimodal token prediction:** predict text, image, audio, or other discrete tokens when the model is trained across modalities.



Supervised fine-tuning (SFT) is a post-training stage, not base pre-training. It usually keeps the same cross-entropy loss but applies it only to the preferred answer tokens in curated prompt-and-response examples:

$$
\mathcal{L}_{\text{SFT}} = -\sum_{t \in \text{answer tokens}} \log P_\theta(y_t \mid \text{prompt}, y_{<t}).
$$

The prompt tokens are commonly masked from the loss. SFT data is therefore a mixture of target behaviors rather than a single task: chat and instruction following, question answering, writing, translation, mathematics and reasoning, code generation, tool or function calling, structured output, multi-turn dialogue, and safety behavior.

Machine translation is usually a supervised sequence-to-sequence training task rather than an unsupervised pre-training objective, although paired translation data can also be included in a training mixture.
