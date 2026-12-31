---
title: "测试文章：数值梯度检查"
description: "用于检查线上公式、代码块、标签筛选与搜索的测试文章。"
published: "2026-12-31"
tags: ["数值计算", "基础"]
draft: false
kind: "理论推导"
direction: "基础工具"
paperYear: 2026
---

## 问题与符号约定

给定标量函数 $f(\theta)$，解析梯度 $\nabla f(\theta)$ 通常由反向传播计算。为了确认实现没有写错，可以用有限差分计算数值梯度并逐一比较：

$$
g_i^{\text{num}} = \frac{f(\theta + \varepsilon e_i) - f(\theta - \varepsilon e_i)}{2\varepsilon}
$$

其中 $\varepsilon$ 是一个很小的正数，$e_i$ 是第 $i$ 个标准基向量。

## 公式推导

对 $f(\theta + \varepsilon e_i)$ 与 $f(\theta - \varepsilon e_i)$ 分别在 $\theta$ 处做二阶泰勒展开并相减，偶次项相互抵消：

$$
f(\theta + \varepsilon e_i) - f(\theta - \varepsilon e_i)
= 2\varepsilon \frac{\partial f}{\partial \theta_i} + O(\varepsilon^3)
$$

两边除以 $2\varepsilon$，得到中心差商的截断误差为 $O(\varepsilon^2)$。当 $\varepsilon$ 过小时，浮点舍入误差会占主导，因此通常取 $10^{-6}$ 到 $10^{-4}$ 之间。

## Python 实现

```python
import numpy as np

def numerical_gradient(f, theta, eps=1e-6):
    grad = np.zeros_like(theta)
    for i in range(theta.size):
        step = np.zeros_like(theta)
        step.flat[i] = eps
        grad.flat[i] = (f(theta + step) - f(theta - step)) / (2 * eps)
    return grad

theta = np.array([1.0, -2.0, 0.5])
f = lambda x: np.sum(x ** 3 + 2 * x)
analytic = 3 * theta ** 2 + 2
numeric = numerical_gradient(f, theta)
print(np.max(np.abs(analytic - numeric)))
```

## 结论与参考资料

数值梯度适合作为反向传播实现后的快速自检：如果相对误差在 $10^{-6}$ 量级以内，通常可以认为解析梯度实现正确。

- 这是一篇测试文章，用于确认线上公式、代码块与频道筛选效果，之后可随时删除或替换为正式内容。
