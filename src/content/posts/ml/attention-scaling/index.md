---
title: "缩放点积注意力：为什么要除以根号 d_k"
description: "从点积的方差出发，说明缩放因子对 softmax 梯度的稳定作用，并核对一个可复现的小实验。"
published: "2026-12-06"
tags: ["Transformer", "注意力机制", "论文精读"]
draft: true
prototype: true
kind: "论文精读"
direction: "模型架构"
paperYear: 2017
paperUrl: "https://arxiv.org/abs/1706.03762"
---

## 问题与符号约定

缩放点积注意力写作：

$$
\operatorname{Attention}(Q, K, V) = \operatorname{softmax}\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
$$

其中 $Q, K \in \mathbb{R}^{n \times d_k}$，$V \in \mathbb{R}^{n \times d_v}$。问题是：为什么分母是 $\sqrt{d_k}$ 而不是别的常数？

## 公式推导

假设 $q$ 与 $k$ 的每个分量独立、均值为 $0$、方差为 $1$，则它们的点积满足：

$$
\mathbb{E}[q \cdot k] = 0, \qquad \operatorname{Var}[q \cdot k] = d_k
$$

维度越大，点积的方差越大，softmax 的输入越容易落入饱和区，梯度随之消失。除以 $\sqrt{d_k}$ 后方差回到 $1$：

$$
\operatorname{Var}\left[\frac{q \cdot k}{\sqrt{d_k}}\right] = \frac{d_k}{d_k} = 1
$$

## 数值验证

```python
import numpy as np

def softmax(x, axis=-1):
    x = x - x.max(axis=axis, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=axis, keepdims=True)

rng = np.random.default_rng(0)
d_k = 64
scores = rng.normal(size=(1024, 64)) @ rng.normal(size=(64, 64))
scaled = scores / np.sqrt(d_k)
print(np.var(scores), np.var(scaled))
print(softmax(scores).max(axis=-1).mean(), softmax(scaled).max(axis=-1).mean())
```

## 结论

缩放因子把点积的方差拉回常数尺度，使注意力权重更平滑、梯度更稳定。实验中未缩放的 softmax 最大权重明显更接近 $1$。
