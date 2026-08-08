# Transformer Explanablity
Reference:
- Bertology: https://arxiv.org/pdf/2002.12327
- LRP for Transformer: https://arxiv.org/pdf/2012.09838

For transformer, we have transformer as:
 - Encoder
 - Encoder-Decoder
 - Decoder-only

We have:
  - Time-series transformer
  - Vision transformer
  - Multi-modual transformer (CLIP)

There are **general visualization methods** for each transformer. 

However, it might also be true that different type of transformer, different scenario suits different visualization methods.

## Attention map

### Straight-forward map

Multiple heatmap of the attention scores of different head on different layer

### Multi-head study

Use threshold to ignore low attention, then we can use colored lines to plot all head attention in a sankey diagram (scaled bipartite graph). 


### Attention Rollout/Flow

$$
\hat A^{(l)} \;=\; \sum_{h=1}^{H} A_h^{(l)}/H
$$

$$
\tilde A^{(l)} \;=\; \text{rownorm}(\hat A^{(l)} + \beta I\big)
$$

$$
R^{(L)} \;=\; \tilde A^{(L)} \tilde A^{(L-1)} \cdots \tilde A^{(1)}.
$$

If first token is [CLS], then the first

## Gradient-based

## intervention-based

在不改动权重的前提下，把某个 head 的注意力输出置零或用均值替换，观察验证集上 ΔLoss/ΔMetric。

“多头”并不意味着每个头都必要：大量冗余被反复验证

