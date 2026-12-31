---
title: "线段树与懒标记：区间加与区间求和的写法整理"
description: "把区间修改拆成对节点整体打标记与下传标记两步，整理一份不需要分类讨论的懒标记实现。"
published: "2026-12-11"
tags: ["数据结构", "线段树"]
draft: true
prototype: true
kind: "算法专题"
platform: "洛谷"
problemId: "P3372"
rating: "普及+/提高"
timeComplexity: "O(log n)"
spaceComplexity: "O(n)"
---

## 问题与条件

维护长度为 $n$ 的序列 $a$，支持两种操作：

1. 将区间 $[l, r]$ 内的每个数加上 $k$；
2. 询问区间 $[l, r]$ 内所有数的和。

## 思路

线段树上每个节点维护区间和 `sum` 与懒标记 `add`。当修改区间完全覆盖当前节点时，直接更新 `sum` 并累加 `add`；否则先下传标记，再递归左右儿子。

对于长度为 $len$ 的区间，整体加 $k$ 后区间和的变化为：

$$
\text{sum} \leftarrow \text{sum} + k \times \text{len}
$$

## C++ 实现

```cpp
struct SegTree {
  int n;
  vector<long long> sum, add;
  SegTree(int n) : n(n), sum(4 * n + 4), add(4 * n + 4) {}

  void apply(int p, int l, int r, long long k) {
    sum[p] += k * (r - l + 1);
    add[p] += k;
  }

  void push(int p, int l, int r) {
    if (add[p] == 0 || l == r) return;
    int mid = (l + r) >> 1;
    apply(p << 1, l, mid, add[p]);
    apply(p << 1 | 1, mid + 1, r, add[p]);
    add[p] = 0;
  }

  void update(int p, int l, int r, int ql, int qr, long long k) {
    if (ql <= l && r <= qr) return apply(p, l, r, k);
    push(p, l, r);
    int mid = (l + r) >> 1;
    if (ql <= mid) update(p << 1, l, mid, ql, qr, k);
    if (qr > mid) update(p << 1 | 1, mid + 1, r, ql, qr, k);
    sum[p] = sum[p << 1] + sum[p << 1 | 1];
  }
};
```

## 易错点

- `push` 时注意叶子节点直接返回，避免越界写入。
- 标记叠加使用加法即可，区间和的增量等于标记乘以区间长度。
- 多组数据时记得清空数组。
