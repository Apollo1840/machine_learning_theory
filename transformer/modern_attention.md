# 1. Attention

Attention develops from weighted aggregation over input features into the multi-head, causal, and efficiency-oriented variants used by modern LLMs.

## 1.1 Traditional attention

Attention mechanisms enable a model to focus on relevant parts of the input data (or feature map). They calculate a weighted sum of value vectors, where the weights are determined by alignment, or attention, scores.

In dot-product attention, scores are calculated from queries and keys:

$$
\operatorname{Attention}(Q, K, V) = \operatorname{softmax}\!\left(\frac{QK^T}{\sqrt{d_k}}\right)V.
$$

The query vector can be uniform for all output positions, as in **Luong attention**, or generated from each input token alongside the keys, as in **self-attention**. Scaling by $\sqrt{d_k}$ keeps attention scores from becoming too large and prevents the Softmax gradient from becoming too small.

Attention is also a general weighted aggregation pattern:

$$
y = \sum_i \operatorname{softmax}(W_gx)_i f_i(x).
$$

This view is the foundation of mixture-of-experts (MoE), where a router weights or selects expert modules; in sparse MoE, only the top-$k$ experts are activated.

## 1.2 Transformer multi-head attention (MHA)

MHA projects the input into multiple query, key, and value spaces, runs attention independently in each head, then concatenates the head outputs and applies an output projection. Different heads can capture different relationships, while the total representation size remains fixed: increasing the number of heads reduces the dimension of each head.

## 1.3 Causal attention

Decoder-only LLMs apply a causal mask to self-attention, so each token can attend only to itself and earlier tokens. This makes next-token prediction possible and enables key-value caching: after the prompt is processed, the model reuses previous keys and values while generating each new token.

## 1.4 Advanced attention patterns

Modern LLMs often retain causal attention, but alter the attention pattern or key-value cache to make long-context inference more affordable.

### 1.4.1 GQA (Grouped-Query Attention)

GQA shares key and value heads across groups of query heads. It reduces key-value cache memory and attention costs while retaining multiple query heads.

### 1.4.2 Sliding-window and global sparse attention

[Longformer](https://arxiv.org/abs/2004.05150) combines a fixed local attention window with global attention for selected tokens. This reduces the quadratic cost of full attention while preserving a route for important tokens to access the whole sequence.

The same principle is used in autoregressive LLMs. [Mistral 7B](https://arxiv.org/abs/2310.06825) combines sliding-window attention with GQA. Hybrid designs use inexpensive local attention in most layers and occasional full global-attention layers to propagate long-range information; [Gemma 3](https://developers.googleblog.com/en/gemma-explained-whats-new-in-gemma-3/) interleaves five local-attention layers with one global-attention layer.

### 1.4.3 Multi-head Latent Attention (MLA)

[DeepSeek-V2](https://arxiv.org/abs/2405.04434) uses MLA to replace the usual per-head key-value cache with a smaller shared latent representation. For each token hidden state $h_t$, it first produces a compressed KV latent vector:

$$
c_t^{KV} = W_D^{KV} h_t.
$$

Each attention head reconstructs its keys and values from this latent vector, while queries are produced separately:

$$
k_{t,h} = W_{U,h}^{K} c_t^{KV}, \qquad v_{t,h} = W_{U,h}^{V} c_t^{KV}.
$$

Attention then proceeds as usual between each query and the reconstructed keys and values. By caching $c_t^{KV}$ instead of a separate $K$ and $V$ vector for every head, MLA sharply reduces KV-cache memory and memory-bandwidth cost during autoregressive decoding.
