---
title: "扩散模型的前向加噪过程：重参数化与闭式采样"
description: "推导如何从原始样本直接采样任意时刻的带噪样本，并解释重参数化技巧在训练目标中的作用。"
published: "2026-12-18"
tags: ["图像生成", "Diffusion", "生成模型"]
draft: true
prototype: true
kind: "理论推导"
direction: "生成模型"
paperYear: 2020
paperUrl: "https://arxiv.org/abs/2006.11239"
---

## 问题与符号约定

扩散模型的前向过程是一串逐步加噪的马尔可夫链：

$$
q(x_t \mid x_{t-1}) = \mathcal{N}\left(x_t;\ \sqrt{1-\beta_t}\,x_{t-1},\ \beta_t I\right)
$$

记 $\alpha_t = 1 - \beta_t$，$\bar{\alpha}_t = \prod_{i=1}^{t}\alpha_i$。我们希望直接写出 $q(x_t \mid x_0)$ 的闭式形式，而不必逐步采样。

## 公式推导

利用高斯分布的可加性，两个独立噪声的叠加仍服从高斯分布。对递推式展开并合并方差，可以得到：

$$
x_t = \sqrt{\bar{\alpha}_t}\,x_0 + \sqrt{1-\bar{\alpha}_t}\,\epsilon, \qquad \epsilon \sim \mathcal{N}(0, I)
$$

这意味着对任意时刻 $t$，训练时只需要一次采样就能得到带噪样本，并对噪声做出预测：

$$
\mathcal{L} = \mathbb{E}_{t, x_0, \epsilon}\left[\left\|\epsilon - \epsilon_\theta(x_t, t)\right\|^2\right]
$$

## 数值验证

```python
import numpy as np

def q_sample(x0, t, betas):
    alphas = 1.0 - betas
    alpha_bar = np.cumprod(alphas)[t]
    eps = np.random.randn(*x0.shape)
    return np.sqrt(alpha_bar) * x0 + np.sqrt(1.0 - alpha_bar) * eps

x0 = np.random.randn(2, 8)
betas = np.linspace(1e-4, 0.02, 1000)
xt = q_sample(x0, 500, betas)
print(xt.shape, float(np.mean(xt)))
```

## 结论与参考资料

- 前向过程无需学习参数，闭式采样让训练可以随机挑选任意时间步。
- 噪声预测目标等价于以 $\bar{\alpha}_t$ 加权的最小二乘问题。
- 参考：Ho et al., *Denoising Diffusion Probabilistic Models*, 2020。
