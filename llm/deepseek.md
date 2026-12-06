# How to build Deepseek

Compare to chatGPT.

Deepseek has three major differences:
- Heavier SFT
- GRPO instead of PPO (introduced `rl/PPO.md`)
- Multi-head Latent Attention (MLA)

## Multi-head Latent Attention (MLA)

For the architecture and its KV-cache compression mechanism, see [Multi-head Latent Attention](../transformer/modern_attention.md).
