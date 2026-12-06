# 1. Positional Encoding

Self-attention is permutation-equivariant: without positional information, it cannot distinguish a sequence from a reordering of the same tokens. Positional encoding (PE) supplies token-order information either by adding vectors to token embeddings or by modifying attention scores.

## 1.1 Traditional sinusoidal PE

The original Transformer adds a fixed sinusoidal positional encoding to each token embedding before the Transformer layers:

$$
\operatorname{PE}(pos, 2i) = \sin\!\left(\frac{pos}{10000^{2i / d_{\text{model}}}}\right),
$$

$$
\operatorname{PE}(pos, 2i + 1) = \cos\!\left(\frac{pos}{10000^{2i / d_{\text{model}}}}\right),
$$

where $pos$ is the token position, $i$ indexes embedding dimensions, and $d_{\text{model}}$ is the model width.

Advantages of sinusoidal PE:

- Unlimited
- Unique
- Smooth
- Implicitly captures short- and long-range relative positions through periodicity and different wavelengths.

## 1.2 Absolute positional encoding

Absolute PE assigns a vector to each token position and adds it to the token embedding before attention.

### 1.2.1 Fixed, learned, and dynamic PE

Absolute PE is added to the input embeddings before the Transformer layers. Common variants are:

- **Random PE:** fixed random vectors for a fixed maximum length.
- **Learned PE:** a trainable embedding table, as used by BERT. Its maximum input length is limited by the size of that table.
- **Dynamic PE:** a position vector computed by a learnable function instead of a lookup table. It can be evaluated at arbitrary positions, although useful extrapolation still depends on training.

### 1.2.2 High-dimensional Fourier features

Fourier PE generalizes sinusoidal encoding by applying multiple frequencies to a coordinate $x$:

$$
\gamma(x) = [\sin(2\pi Bx), \cos(2\pi Bx)],
$$

where $B$ is a high-dimensional matrix of fixed random or learned frequencies. Fourier features are particularly useful when positions are continuous or multidimensional, such as image coordinates.

## 1.3 Relative and attention-aware PE

Relative approaches encode the distance between tokens rather than only their absolute positions. Unlike traditional PE, they introduce position-dependent terms while calculating attention scores. They usually:

- incorporate relative distances explicitly;
- apply the positional information in every attention layer.

### 1.3.1 Linear-biased PE: ALiBi

ALiBi adds a head-specific linear distance penalty to each attention score:

$$
\operatorname{score}_{i,j} = \frac{q_i k_j^\top}{\sqrt{d_k}} - m_h |i-j|,
$$

where $m_h$ is the slope for attention head $h$. It introduces no learned position-embedding table and can be evaluated at longer positions than those used in training. T5 also adds relative-position biases to attention scores, but uses learned distance buckets rather than ALiBi's fixed linear bias.

### 1.3.2 Relative-position PE: Transformer-XL

Transformer-XL includes content and relative-position terms in its attention score:

$$
\operatorname{score}_{i,j} = \frac{q_i k_j^\top + q_i r_{i-j}^\top + u k_j^\top + v r_{i-j}^\top}{\sqrt{d_k}},
$$

where $r_{i-j}$ represents the relative displacement between positions $i$ and $j$, and $u$ and $v$ are learned global bias vectors.

For example, the relative-position term changes with the displacement between the query position $i$ and key position $j$:

```text
score(i=5, j=3) includes Q[5] · R[+2]
score(i=5, j=4) includes Q[5] · R[+1]
score(i=5, j=5) includes Q[5] · R[0]
score(i=5, j=6) includes Q[5] · R[-1]
score(i=5, j=7) includes Q[5] · R[-2]
```

### 1.3.3 RoPE (Rotary Positional Embeddings)

RoPE encodes position by rotating each pair of query and key dimensions by a position-dependent angle. Its goal is to make the attention relationship depend on the relative offset between a query and a key, without adding a separate position vector to the token embedding. For a query at position $p$ and a key at position $t$, this relationship can be written compactly as:

$$
\mathbf{h}_{\text{rot}}(q, k) = q^\top R^{pos} k,
$$

where $pos = t-p$ is the relative offset and $R^{pos}$ is its rotation matrix. To construct this matrix, RoPE first rotates one pair of dimensions. For frequency $\theta_i = 10000^{-2i / d_{\text{model}}}$, the rotation at absolute position $p$ is:

$$
R(p, \theta_i) =
\begin{bmatrix}
\cos(p\theta_i) & -\sin(p\theta_i) \\
\sin(p\theta_i) & \cos(p\theta_i)
\end{bmatrix}.
$$

Each $R(p, \theta_i)$ is a $2 \times 2$ rotation with angle $p\theta_i$. The full $d_{\text{head}} \times d_{\text{head}}$ matrix $R(p)$ places one such rotation along each diagonal block, so it rotates every selected dimension pair within one attention head. When a query at $p$ is compared with a key at $t$, these absolute rotations combine as $R(p)^\top R(t) = R(t-p)$, producing the relative rotation $R(t-p)$.

For example, if $d_{\text{head}} = 3$, one pair of dimensions can be rotated while the last dimension is left unchanged:

$$
R(p) =
\begin{bmatrix}
\cos(p\theta_0) & -\sin(p\theta_0) & 0 \\
\sin(p\theta_0) & \cos(p\theta_0) & 0 \\
0 & 0 & 1
\end{bmatrix}.
$$

In practice, the rotary dimension is normally even, so every selected dimension belongs to a two-dimensional rotation pair. The $d_{\text{head}} = 3$ case is a simple example of partial RoPE.

For $d_{\text{head}} = 5$, two pairs are rotated with different frequencies and the final dimension is unchanged:

$$
R(p) =
\begin{bmatrix}
\cos(p\theta_0) & -\sin(p\theta_0) & 0 & 0 & 0 \\
\sin(p\theta_0) & \cos(p\theta_0) & 0 & 0 & 0 \\
0 & 0 & \cos(p\theta_1) & -\sin(p\theta_1) & 0 \\
0 & 0 & \sin(p\theta_1) & \cos(p\theta_1) & 0 \\
0 & 0 & 0 & 0 & 1
\end{bmatrix}.
$$

The connection to attention is now direct: RoPE rotates the query and key separately at their absolute positions,

$$
q'_p = R(p)q_p, \qquad k'_t = R(t)k_t.
$$

Their dot product is then:

$$
\begin{aligned}
{q'_p}^{\top} k'_t
&= \big(R(p)q_p\big)^\top \big(R(t)k_t\big) \\
&= q_p^\top R(p)^\top R(t)k_t \\
&= q_p^\top R(t-p)k_t.
\end{aligned}
$$

The final equality uses the identity $R(p)^\top R(t) = R(t-p)$ introduced above.

Therefore, the inner product depends on the relative displacement $t-p$. This is why RoPE is a widely used relative-position method in modern decoder-only LLMs. Each two-dimensional block is a rotation matrix, so $R^{-1} = R^\top$ and $\det(R) = 1$.
