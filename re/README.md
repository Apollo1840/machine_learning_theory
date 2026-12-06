# Rec/RE: Recommendation Engine
The task of Recommendation Engine (RE) is to deliver the most valuable items to users from a massive collection based on their preferences, context, and real-time intent.
P.S. It is very similar to [Retrieval](retrieval.md).

Typical methods are: 
- Content-based Filtering (recommend similar items)
- (based on UIM) Collaborative Filtering
- Reinforcement learning
(UIM: user-item matrix)
  
## 1. Prerequisites

### 1.1 UIM: User-iterm matrix

| User ID | Movie A | Movie B | Movie C | Movie D | Movie E |
|---------|--------|--------|--------|--------|--------|
| 1       | 5      | 3      | 0      | 1      | 4      |
| 2       | **---**      | 0      | 5      | 2      | 0      |
| 3       | 0      | 2      | **---**      | 5      | **---**      |
| 4       | 2      | 5      | 0      | 3      | 1      |
| 5       | **---**      | 0      | 4      | **---**      | **---**      |

Values are ratings given by users to items (on a scale of 0-5).


### 1.2 Concrete problem

#### 1.2.1 Rating 
Predict users value over unrated item. This value could be rating or Click Probability (eg. CTR prediction)

#### 1.2.2 Ranking
Indirect rating, more care about rank instead of accurateness of score

#### 1.2.3 Dynamic Interest
predict users dynamic rating, eg.Target-aware Attention, Sequential Intent Evolution

#### 1.2.4 Ecosystem modeling
Better understand the whole user item interaction system and make multi- or overall- objective optimization. 

## 2. Category of methods

- Traditional
    - Content-based filtering (CBF)
    - Collaborative filtering (CF)
        - Item-based CF
        - User-based CF
        - Matrix factorization
- Deep learning based
    - Deep collaborative filtering
        - Neural CF, e.g. NCF
        - Autoencoder-based, e.g. AutoRec
    - Deep factorization, e.g. DeepFM
    - Sequential recommendation, e.g. DIN, DIEN
    - Graph-based recommendation
        - LightGCN
        - NGCF
- Reinforcement learning

Method selection should follow the available signals and product objective: use CBF when item features matter or interaction data is sparse; use CF or matrix factorization when the UIM is the strongest signal; use deep models when nonlinear feature interactions matter; use sequential models when recent behavior and order matter; use graph models when user-item or social relations are informative; and use reinforcement learning when recommendations must optimize delayed, long-term feedback rather than only an immediate click or rating. In practice, production systems often combine several of these methods across retrieval, ranking, and re-ranking stages.

### 2.1 Traditional Methods

#### 2.1.1 Content-based Filtering (CBF)

CBF recommends items with features similar to items a user has already liked, such as movies with a similar genre, cast, or description.

If $x_u$ is a user profile vector built from liked-item features and $x_i$ is an item's feature vector, a common score is cosine similarity:

$$
s(u,i)=\frac{x_u^\top x_i}{\lVert x_u\rVert\lVert x_i\rVert}.
$$

#### 2.1.2 Collaborative Filtering (CF)

CF uses patterns in the UIM: users with similar histories may like similar items, even when item features are unavailable.

For user-based CF, the predicted preference is a similarity-weighted average of ratings from neighboring users $\mathcal{N}(u)$:

$$
\hat r_{ui}=\frac{\sum_{v\in\mathcal{N}(u)}\operatorname{sim}(u,v)r_{vi}}
{\sum_{v\in\mathcal{N}(u)}|\operatorname{sim}(u,v)|}.
$$

##### 2.1.2.1 Item-based CF

Item-based CF recommends items that have interaction patterns similar to items the target user already liked.

##### 2.1.2.2 User-based CF

User-based CF finds users with similar interaction histories and recommends items that those users liked.

##### 2.1.2.3 Matrix Factorization

Matrix factorization represents users and items with compact latent vectors; their compatibility estimates a user's preference for an item.

$$
\hat r_{ui}=\mu+b_u+b_i+p_u^\top q_i,
$$

where $p_u$ and $q_i$ are latent vectors for user $u$ and item $i$, and $\mu$, $b_u$, and $b_i$ capture global, user, and item biases.

### 2.2 Deep Learning-based Methods

#### 2.2.1 Deep Collaborative Filtering

Deep collaborative filtering uses neural networks to learn nonlinear user-item interaction patterns from the UIM.

##### 2.2.1.1 Neural Collaborative Filtering (NCF)

NCF learns user and item embeddings, then lets a neural network learn how those embeddings interact instead of using only a fixed similarity score.

$$
\hat y_{ui}=\sigma\!\left(\operatorname{MLP}([p_u;q_i])\right),
$$

where $[p_u;q_i]$ concatenates the user and item embeddings and $\hat y_{ui}$ can represent a click probability.

##### 2.2.1.2 AutoRec

AutoRec uses an autoencoder to reconstruct missing entries in the UIM from the ratings or interactions that are already observed.

$$
\hat r_u=W'\,g(Wr_u+b)+b',
$$

where $r_u$ is user $u$'s partially observed interaction vector and the reconstruction $\hat r_u$ supplies scores for missing items.

#### 2.2.2 Deep Factorization

Deep factorization combines explicit feature-interaction models with deep networks to predict user interest; DeepFM is a common example for sparse categorical features.

$$
\hat y=\sigma\!\left(y_{\mathrm{FM}}+y_{\mathrm{DNN}}\right).
$$

The FM term models low-order feature interactions explicitly, while the DNN term learns higher-order interactions.

#### 2.2.3 Sequential

Sequential recommendation predicts what a user is likely to want next from the order of their recent interactions.

$$
p(i_{t+1}=i\mid i_1,\ldots,i_t)=
\operatorname{softmax}_i(h_t^\top e_i),
$$

where $h_t$ summarizes the interaction sequence up to time $t$, and $e_i$ is the embedding of a candidate next item.

##### 2.2.3.1 DIN and DIEN

DIN uses attention to focus on past behaviors relevant to the current candidate item, while DIEN additionally models how a user's interests evolve over time.

$$
h_{\mathrm{interest}}=\sum_{k=1}^{t}\alpha_k h_k,
\qquad
\alpha_k=\operatorname{softmax}_k\bigl(f(h_k,e_i)\bigr),
$$

so behavior states $h_k$ most relevant to candidate item $i$ receive the largest attention weights.

#### 2.2.4 Graph-based

Graph-based recommendation represents users, items, and interactions as a graph, then aggregates information through connected neighbors.

##### 2.2.4.1 LightGCN

LightGCN is a lightweight graph-convolution model that aggregates neighboring user and item signals without unnecessary neural transformations.

$$
e_u^{(l+1)}=\sum_{i\in\mathcal{N}(u)}
\frac{1}{\sqrt{|\mathcal{N}(u)|\,|\mathcal{N}(i)|}}e_i^{(l)}.
$$

The final user and item embeddings are typically layer-wise averages, and their dot product is used to rank items.

##### 2.2.4.2 NGCF

NGCF uses graph convolution to learn higher-order user-item connections, so indirect interaction paths can also influence recommendations.

$$
e_u^{(l+1)}=\sigma\!\left(
\sum_{i\in\mathcal{N}(u)}
\frac{1}{\sqrt{|\mathcal{N}(u)|\,|\mathcal{N}(i)|}}
\left(W_1e_i^{(l)}+W_2(e_i^{(l)}\odot e_u^{(l)})\right)
\right).
$$

### 2.3 Reinforcement Learning

Reinforcement learning learns a recommendation policy from long-term feedback, balancing immediate engagement with future user value.

$$
J(\pi)=\mathbb{E}_{\pi}\!\left[\sum_{t=0}^{\infty}\gamma^t r_t\right],
$$

where the policy $\pi$ selects items, $r_t$ is feedback at step $t$, and $\gamma$ discounts delayed rewards.



## 3. SOTA
- HSTU
- TIGER
- LLM4Rec

### 3.1 HSTU

**HSTU** (*Hierarchical Sequential Transduction Unit*) is a scalable encoder for generative recommendation: it turns a heterogeneous, time-ordered stream of user actions into next-action or next-item predictions. [Paper](https://arxiv.org/abs/2402.17152)

$$
p_\theta(a_{t+1}\mid a_{\le t},c_{\le t})
=\operatorname{softmax}(Wh_t),
$$

where $h_t=\operatorname{HSTU}(a_{\le t},c_{\le t})$ summarizes prior actions and their contextual features, and $a_{t+1}$ is the next action/item target.

### 3.2 TIGER

**TIGER** (*Transformer Index for GEnerative Recommenders*) treats retrieval as generation: it represents an item by a multi-token Semantic ID and autoregressively generates the next item's ID from the session history. [Paper](https://arxiv.org/abs/2305.05065)

$$
p_\theta(s_i\mid H)=\prod_{m=1}^{M}
p_\theta\!\left(s_i^{(m)}\mid H,s_i^{(<m)}\right),
$$

where $H$ is the sequence of prior item Semantic IDs and $s_i=(s_i^{(1)},\ldots,s_i^{(M)})$ is the target item's Semantic ID.

### 3.3 LLM4Rec

**CLLM4Rec** (the model released as LLM4Rec) combines an LLM with explicit user/item ID tokens, then uses a recommendation-oriented item prediction head rather than relying only on free-form text generation. [Paper](https://arxiv.org/abs/2311.01343)

$$
p_\theta(i\mid P)=\operatorname{softmax}(W h_P)_i,
$$

where $P$ is the soft-and-hard prompt built from user/item tokens and context, and $h_P$ is its LLM representation used to score candidate item $i$.
