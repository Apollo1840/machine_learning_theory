# Multi-task learning
Also called multi-head learning.

A backbone is trained across multiple tasks, multiple task heads are responsible for multiple-tasks.
Those tasks can be
- Simultiouly done (eg. Faster R-CNN, one-shot Object detection)
- Seperately done (eg. cross dataset)

Combines well with Mix-of-Experts(MoE) methods.


## Solve Multi-loss problem

### Linear combination
- Static weights
- Dynamic weights
- Training schedule
- Gradient Handling: PCGrad

### Pareto training