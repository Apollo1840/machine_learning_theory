# Transformer

## Introduction

- Detailed introduction with a PyTorch implementation (TrnPPT): https://docs.google.com/presentation/d/1uDqKkrXPaOFeKrQXSwY7KXhvx2aVZ07x3pVVM4OVfH8/edit#slide=id.g31d09b857a6_0_55

### Word embedding
Word embeddings are fully trainable, and the transpose can be used for reverse lookup. Key insight: the dot product measures similarity.

### Positional encoding
Introduced in TrnPPT.

See [Positional Encoding](modern_PE.md).

### Scaled dot-product attention
Introduced in TrnPPT.

Key points to remember:

- We scale by $\sqrt{d_k}$ to keep the variance of raw attention scores from becoming too large. Large score differences make the Softmax gradient small. This scaling is also applied to embeddings to keep their scales aligned.

For more about attention, see [Attention in Neural Networks](modern_attention.md).

### Multi-head Attention (MHA)
Introduced in TrnPPT.

Key points to remember:

- The length of each token's implicit representation does not change. Increasing the number of heads makes each head's representation smaller.

### Transformer Encoder Block
Introduced in TrnPPT.

Key points to remember:

- The feed-forward network consists of two linear projections with a ReLU activation.
- Apply dropout after MHA and the feed-forward network.
- In Post-LN, the skip connection comes before LayerNorm.
  
$x_{l+1} = \mathrm{LN}\!\Big(x_l + \mathrm{SubLayer}(x_l)\Big)$.

Modern Transformers prefer Pre-LN, i.e.,

$x_{l+1} = x_l + \mathrm{SubLayer}\!\big(\mathrm{LN}(x_l)\big)$


### Transformer Decoder Block
Introduced in TrnPPT.

Key points to remember:

- A decoder block has three submodules.
- The output of the first block is used as the **queries** for the next attention block.

## Transformer visualizations
https://github.com/Apollo1840/transformer/blob/main/visual_model_attn.py

- A straightforward heatmap for global overview.
- Detailed line-based plots to understand token-to-token interactions.
- Extended multi-head visualizations compare contributions across attention heads. Focusing on a token can reveal the different aspects captured by each head.

## Training a Transformer

- How to train a Transformer for machine translation: https://docs.google.com/presentation/d/1XLpuKlBQSuXCXQS1cbYu4S7LsuWVqzutIMuD2mAaEsU/edit#slide=id.g31d00a118d9_0_81

## Transformer variants
https://www.notion.so/Transformer-variants-1605e815919080acb611faed9de730fa?pvs=4

### Modern Transformer

Modern Transformers retain the attention-and-MLP backbone of the original Transformer, but revise key components to train more reliably, handle longer contexts, and serve large models more efficiently.

Three fundamental changes are:

- **RoPE (Rotary Positional Embeddings):** encodes relative token positions directly in attention, helping the model reason about token order across long contexts.
- **GQA (Grouped-Query Attention):** shares key and value heads across groups of query heads, substantially reducing key-value cache memory during generation.
- **Modern block design:** Pre-LN and RMSNorm improve optimization stability, while SwiGLU provides a stronger gated alternative to the original feed-forward activation.

For more details, see [Modern Transformer](modern_transformer.md).
