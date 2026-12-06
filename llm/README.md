# 1. Large Language Models (LLM)

## 1.1 Introduction

An area significantly improved performance of solving classic Doc2Doc problem. 
The reason behind it is its true emerged 'intelligence'.
Hence we use it solve modern Doc2Doc Problem (or modern NLP Problem) such as:
- small talk
  - role play
- direct Q&A 
  - common sense, common reasoning
  - clear defined STEM challenges
- creation
  - problem-solving code
  - artworks
- high-level pattern learning
  - input-output pair learning, figure out the pattern
- tool usage
  - use information-processing helper tools
    - to answer question
    - to create
  - interact with simulation tools


## 1.2 Theory

| Model | Type | Encoder | Decoder |
| --- | --- | :---: | :---: |
| Native Transformer; T5 | Encoder-Decoder | x | x |
| BERT | Encoder-Only | x | |
| GPT | Decoder-Only | | x |

Decoder-only Transformers use repeated decoder-style blocks without an encoder-decoder cross-attention module. Their causal mask lets each token attend only to itself and earlier tokens, so the model learns to predict the next token from its preceding context.

The **causal mask** is not merely a training trick: it defines the information available at each position and enables the key-value cache used for incremental generation.

### 1.2.1 T5

```mermaid
flowchart TB
    input[Input text] --> enc_embed[Token embedding]

    subgraph encoder[Transformer encoder layer]
        direction TB
        enc_embed --> enc_q[Q = X W_Q]
        enc_embed --> enc_k[K = X W_K]
        enc_embed --> enc_v[V = X W_V]
        enc_bias[Relative-position bias] --> enc_scores
        enc_q --> enc_scores[softmax Q K^T / sqrt d_k]
        enc_k --> enc_scores
        enc_scores --> enc_weighted[Attention weights times V]
        enc_v --> enc_weighted
        enc_weighted --> enc_mha[Concatenate heads + W_O]
        enc_mha --> enc_norm1[Residual connection + RMSNorm]
        enc_norm1 --> enc_ffn[Feed-forward network]
        enc_ffn --> enc_norm2[Residual connection + RMSNorm]
    end

    enc_norm2 --> enc_states[Encoder hidden states]
    target[Shifted target tokens] --> dec_embed[Token embedding]

    subgraph decoder[Transformer decoder layer]
        direction TB
        dec_embed --> dec_self_q[Q = Y W_Q]
        dec_embed --> dec_self_k[K = Y W_K]
        dec_embed --> dec_self_v[V = Y W_V]
        dec_bias[Relative-position bias] --> dec_self_scores
        dec_self_q --> dec_self_scores[Masked softmax Q K^T / sqrt d_k]
        dec_self_k --> dec_self_scores
        dec_self_scores --> dec_self_weighted[Attention weights times V]
        dec_self_v --> dec_self_weighted
        dec_self_weighted --> dec_self_mha[Concatenate heads + W_O]
        dec_self_mha --> dec_norm1[Residual connection + RMSNorm]

        dec_norm1 --> cross_q[Q = decoder states W_Q]
        enc_states --> cross_k[K = encoder states W_K]
        enc_states --> cross_v[V = encoder states W_V]
        cross_q --> cross_scores[softmax Q K^T / sqrt d_k]
        cross_k --> cross_scores
        cross_scores --> cross_weighted[Attention weights times V]
        cross_v --> cross_weighted
        cross_weighted --> cross_mha[Concatenate heads + W_O]
        cross_mha --> dec_norm2[Residual connection + RMSNorm]
        dec_norm2 --> dec_ffn[Feed-forward network]
        dec_ffn --> dec_norm3[Residual connection + RMSNorm]
    end

    dec_norm3 --> output[Next-token probabilities]
```

### 1.2.2 BERT (Bidirectional Encoder Representations from Transformers)
reference: https://arxiv.org/pdf/1810.04805

Based on **Token trick**. Use MLM and NSP to pretrain the model.

```bash

# Masked Language Modeling (MLM)
# Input: A sentence with some tokens masked.
Input:  "The quick [MASK] fox jumps over the lazy dog."
Output: "The quick brown  fox jumps over the lazy dog."

# Next Sentence Prediction (NSP)
# Input: Two sentences with a label indicating whether the second sentence follows the first.
Input:  "[CLS]  The sky is blue. [SEP] It is a beautiful day. [SEP]"
Output: "IsNext The sky is blue. [SEP] It is a beautiful day. [SEP]"  

```

### 1.2.3 GPT (Generative Pre-trained Transformer)
reference: https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf


Based on **Natural Language Generation(NLG) trick**. Use text generation to pretrain the model and use text generation to reform other NLP tasks.

```bash

# Classifier reform
"The movie was fantastic!" => "Positive" 
# Reform to :
Input:  "The movie was fantastic! Sentiment: "
Output: "The movie was fantastic! Sentiment: Positive"

```

#### 1.2.3.1 Why frontier general-purpose LLMs are usually decoder-only

- **scalable objective.** Next-token prediction can train on almost any unpaired sequence data—web text, code, documents, and tokenized multimodal data—without task-specific input-output pairs or labels. Supervised fine-tuning, preference optimization, and reinforcement learning can then all be expressed as changes to the desired continuation.
- **Generation approximate intelligence.** A prompt is simply a prefix, and the model continues it token by token. The same mechanism supports chat, question answering, translation, summarization, code generation, tool calls, and in-context learning without separate task heads or an explicit source-target architecture.
- **Practical large-scale serving.** Causal attention permits key-value caching: after processing the prompt, the server reuses the previous keys and values while producing each new token. This matches the streaming, token-by-token interaction expected from general-purpose assistants.

### 1.2.4 Modern Transformer

See [Modern Transformer](../transformer/modern_transformer.md).

## 1.3 Theory behind LLM

### 1.3.1 Scaling law

| Year | Model Name / Version | Number of Parameters | Training Tokens |
| :--- | :--- | :--- | :--- |
| 2020 | GPT-3 (OpenAI) | 175B | 500B |
| 2023 | **Llama 2** (Meta) | 7B, 13B, 70B | 2T |
| 2023 | GPT-4 (OpenAI) | ~1.76T (Est. MoE) | N/A (Est. ~13T) |
| 2023 | Deepseek Coder (V1) | 1.3B, 6.7B, 33B | 2T |
| 2024 | **Llama 3.x** (Meta) | 1B, 3B (Text),8B, 70B, 405B  | 15T |
| 2024 | Qwen 2 (Alibaba) | 0.5B, 1.5B, 7B, 57B (MoE), 72B | 3T+ |
| 2025 | **Llama 4** (Meta) | Scout (109B), Maverick (400B) | N/A |
| 2025 | Deepseek V3 | 671B (MoE, 37B,  active) | > 4T |

Modern(2025) LLM normally has a context window of 128K, Llama4 has 1~10M.

### 1.3.2 Context window
- Theoretical Possibility: It's theoretically possible to greatly extend the context window using improved PE design.

- Main Limitation: A model's useful context window is a balance between what it learned from its **training data**, and what is affordable given **hardware costs**, considering the optimize attention mechanism rather than native $O(n^{2})$ MHA .

- The Problem with Evaluation: There's no standard way to measure this capability. The large context numbers advertised by companies are more like a statement of potential or a system specification, not a guarantee of consistent performance on all long-text tasks.

### 1.3.3 Emergent Properties

About Emergent Properties, there are two aspect:
- As to the **training process**, model reaches its bottleneck on training set performance but increased its generalizaiton ablity "suddenly".
- As to the **model capacity**, large model gains significant abilities which small models can not have. Or in a more dynamic way, some complex model functionality get suddenly improved from unable to capable respect to increasing of model capacity.

See [emergent properties](emergent_properties.md) for details.

### 1.3.4 Limitations

See [weaknesses of LLMs](Weakness%20of%20LLM.md) for philosophical, fundamental technical, and current practical limitations.


## 1.4 Tech based on LLM

### 1.4.1 Chatbot

See [how ChatGPT is built](chatGPT.md).

### 1.4.2 Prompt engineering

See [prompt engineering](prompt_engineering.md).

### 1.4.3 RAG
Refer to [retrieval-augmented generation (RAG)](RAG.md).

### 1.4.4 Reasoning AI

For the training pipeline used by a reasoning model, see [How DeepSeek R1 is built](deepseek_r1.md).
