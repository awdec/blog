---
title: "Dijkstra 算法与堆优化：从松弛操作到过期堆元素"
description: "从松弛与势能的角度出发，解释为什么优先队列里过期的堆元素可以直接跳过，并给出可复用的 C++ 模板。"
published: "2026-12-24"
tags: ["图论", "最短路", "优先队列"]
draft: true
prototype: true
kind: "算法专题"
series: "图论"
seriesOrder: 1
platform: "Codeforces"
problemId: "20C"
problemUrl: "https://codeforces.com/problemset/problem/20/C"
rating: 1900
timeComplexity: "O((n + m) log n)"
spaceComplexity: "O(n + m)"
---

## 问题与条件

给定一张 $n$ 个点、$m$ 条边的非负权图，源点为 $s$。我们希望在 $O((n+m)\log n)$ 时间内求出源点到每个点的最短距离。

**约定**：图中可能存在重边与自环，边权 $w \ge 0$。设 $d_v$ 为从 $s$ 到 $v$ 的最短距离，初始时 $d_s = 0$，其余 $d_v = +\infty$。

## 思路与正确性证明

Dijkstra 的核心操作是松弛（relaxation）：

$$
d_v \leftarrow \min\left(d_v,\ d_u + w(u,v)\right)
$$

每轮从未确定集合中取出 $d_u$ 最小的点 $u$，尝试用它去松弛所有出边。

### 为什么可以跳过过期的堆元素

设堆中弹出的点对为 $(du, u)$，若 $du > d_u$，说明在它入堆之后，$u$ 的最短距离已经被其他点更新过。由于边权非负，这一对不可能再产生有效松弛，直接 `continue` 即可。

## C++ 实现

```cpp
#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  int n, m, s;
  cin >> n >> m >> s;
  vector<vector<pair<int, int>>> g(n + 1);
  for (int i = 0; i < m; ++i) {
    int u, v, w;
    cin >> u >> v >> w;
    g[u].push_back({v, w});
  }

  const long long INF = (1LL << 62);
  vector<long long> dist(n + 1, INF);
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> pq;
  dist[s] = 0;
  pq.push({0, s});

  while (!pq.empty()) {
    auto [du, u] = pq.top();
    pq.pop();
    if (du > dist[u]) continue;
    for (auto [v, w] : g[u]) {
      if (dist[v] > du + w) {
        dist[v] = du + w;
        pq.push({dist[v], v});
      }
    }
  }
  return 0;
}
```

## 复杂度与易错点

| 操作 | 复杂度 | 说明 |
| --- | --- | --- |
| 入堆 / 出堆 | $O(\log m)$ | 每条边最多触发一次入堆 |
| 总时间 | $O((n+m)\log n)$ | 使用二叉堆 |
| 总空间 | $O(n+m)$ | 邻接表与距离数组 |

- 边权必须非负，出现负权时需改用 Bellman–Ford 或 SPFA。
- 判断条件写 `du > dist[u]` 而不是 `>=`，否则可能误删刚更新的有效点对。
- 距离初始值要足够大，松弛时注意 `4 * INF` 的溢出风险。
