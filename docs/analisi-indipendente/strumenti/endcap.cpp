#include "solver.hpp"
#include <map>
#include <cstdio>
using namespace mk;
int main(int argc, char** argv) {
  int n = atoi(argv[1]); Solver so;
  std::map<std::tuple<int,int,int,int>, std::pair<int,int>> m4; std::map<std::tuple<int,int,int>, std::pair<int,int>> mMid, mTop;
  int P = 1; for (int i = 0; i < n; i++) P *= 6;
  for (int c = 0; c < P; c++) {
    S s = initial(n, 1, 0, 0, 63); s.t0 = 0; s.op = 0; int x = c; for (int i = 0; i < n; i++) { s.o[i] = x % 6; x /= 6; }
    if (allZero(s) || openLinks(s) != 2) continue;
    int L[2], k = 0; for (int l = 0; l < n; l++) if (!linkClosed(s.o, l)) L[k++] = l;
    int v1 = m6((L[0] ? s.o[L[0] - 1] : 0) - s.o[L[0]]), v2 = m6(s.o[L[1] - 1] - s.o[L[1]]);
    int mid = L[1] - L[0], top = n - L[1];
    bool w = so.solve(s) & 1;
    auto add = [&](auto& mp, auto key) { auto& a = mp[key]; a.first += w; a.second++; };
    add(m4, std::make_tuple(v1, v2, std::min(mid,9), std::min(top,9))); add(mMid, std::make_tuple(v1, v2, mid)); add(mTop, std::make_tuple(v1, v2, top));
  }
  auto pur = [](auto& mp) { long p = 0, t = 0; for (auto& [_, v] : mp) { p += std::max(v.first, v.second - v.first); t += v.second; } return 100.0 * p / t; };
  printf("n=%d CAP=%d: (v1,v2,mid,top) %zu classi purezza %.1f%%; (v1,v2,mid) %zu %.1f%%; (v1,v2,top) %zu %.1f%%\n", n, g_cap, m4.size(), pur(m4), mMid.size(), pur(mMid), mTop.size(), pur(mTop));
}
