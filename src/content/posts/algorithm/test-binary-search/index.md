---
title: "测试文章：二分答案的单调性检查"
description: "用于检查线上文章排版、公式、代码块、标签筛选与搜索的测试文章。"
published: "2026-12-31"
tags: ["二分", "基础"]
draft: false
kind: "算法专题"
platform: "Codeforces"
problemId: "1201C"
problemUrl: "https://codeforces.com/problemset/problem/1201/C"
rating: 1600
timeComplexity: "O(n log n)"
spaceComplexity: "O(n)"
---

## 问题与条件

给定一个长度为 $n$ 的序列 $a$ 和一个目标条件 $P(x)$，其中 $P$ 关于 $x$ 单调：若 $P(x)$ 成立，则所有比 $x$ 更宽松的取值也成立。

我们希望找到满足 $P(x)$ 的最小整数 $x$。当答案空间很大（例如达到 $10^{18}$）时，逐个枚举并不可行。

## 二分流程

维护答案所在的左闭右开区间 $[lo, hi)$，每次取中点：

$$
mid = \left\lfloor \frac{lo + hi}{2} \right\rfloor
$$

若 $P(mid)$ 成立，则令 $hi = mid$；否则令 $lo = mid + 1$。区间长度每轮减半，直到 $lo = hi$。

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  long long n, k;
  cin >> n >> k;
  vector<long long> a(n);
  for (auto &x : a) cin >> x;
  sort(a.begin(), a.end());

  auto check = [&](long long x) {
    long long need = 0;
    for (int i = n / 2; i < n; ++i) {
      if (a[i] < x) need += x - a[i];
      if (need > k) return false;
    }
    return true;
  };

  long long lo = a[n / 2], hi = a[n / 2] + k + 1;
  while (lo + 1 < hi) {
    long long mid = lo + (hi - lo) / 2;
    if (check(mid)) lo = mid;
    else hi = mid;
  }
  cout << lo << '\n';
  return 0;
}
```

## 复杂度与易错点

- 排序需要 $O(n \log n)$，二分答案需要 $O(n \log k)$，总时间 $O(n \log n + n \log k)$。
- 中点写成 `lo + (hi - lo) / 2`，避免 `lo + hi` 溢出。
- 边界条件要明确：本文使用左闭右开区间，最终答案落在 `lo`。
- 这是一篇测试文章，用于确认线上排版、公式与搜索效果，之后可随时删除或替换为正式内容。
