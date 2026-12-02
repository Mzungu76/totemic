#pragma once
#include "solver.hpp"
#include <random>
#include <string>
#include <cmath>
#include <chrono>
#include <memory>
#include <unordered_map>
namespace mk {

using Rng = std::mt19937_64;
inline int rnd(Rng& r, int n) { return (int)(r() % (uint64_t)n); }

inline int popc(unsigned x) { return __builtin_popcount(x); }
// effetti ancora in mano a chi muove / all'avversario
inline int fxLeft(const S& s, bool me) { unsigned b = me ? (s.inv & 7) : (s.inv >> 3 & 7); return 3 - popc(b); }
inline int closedLinks(const S& s) { int c = 0; for (int l = 0; l < s.n; l++) if (linkClosed(s.o, l)) c++; return c; }

// valore di una transizione dal punto di vista di chi ha mosso: +1 vince la partita, -1 la perde; 0 altrimenti
inline int terminalFor(const Out& r) { return r.over ? (r.prevWins ? 1 : -1) : 0; }
// il giro è stato vinto da chi ha mosso?
inline bool lapWonBy(const Out& r) { return r.lapEnd == 1 || (r.over && r.prevWins); }

struct Agent {
  std::string name;
  virtual ~Agent() {}
  virtual Move pick(const S& s, const std::vector<Move>& mv, Rng& r) = 0;
};

struct RandomAgent : Agent { RandomAgent() { name = "Random"; } Move pick(const S&, const std::vector<Move>& mv, Rng& r) override { return mv[rnd(r, mv.size())]; } };

// Greedy: vantaggio immediato. Vince il giro se può; altrimenti massimizza i collegamenti chiusi dopo la mossa (avanza verso il Makoka),
// non spende effetti se non per vincere subito.
struct GreedyAgent : Agent {
  GreedyAgent() { name = "Greedy"; }
  Move pick(const S& s, const std::vector<Move>& mv, Rng& r) override {
    std::vector<Move> best; int bv = -999;
    for (auto& m : mv) {
      Out o = apply(s, m);
      int v;
      if (lapWonBy(o)) v = 1000;
      else if (m.type != 0) v = -500;
      else { S after = o.same ? o.s : swapPersp(o.s); v = o.lapEnd >= 0 ? -900 : closedLinks(after); }
      if (v > bv) { bv = v; best.clear(); }
      if (v == bv) best.push_back(m);
    }
    return best[rnd(r, best.size())];
  }
};

// Tactical: 2 mezzi turni. Vince il giro se può; evita le mosse che lasciano all'avversario una vittoria del giro immediata;
// preferisce le rotazioni (gli effetti sono risorse); a parità, a caso.
struct TacticalAgent : Agent {
  TacticalAgent() { name = "Tactical"; }
  static bool oppWinsNow(const Out& o) {
    if (o.over) return !o.prevWins;
    if (o.lapEnd >= 0) return o.lapEnd == 0;
    if (o.same) return false;
    std::vector<Move> v2; genMoves(o.s, v2);
    for (auto& m2 : v2) { Out o2 = apply(o.s, m2); if (lapWonBy(o2)) return true; }
    return false;
  }
  Move pick(const S& s, const std::vector<Move>& mv, Rng& r) override {
    std::vector<Move> safeRot, safeFx;
    for (auto& m : mv) {
      Out o = apply(s, m);
      if (lapWonBy(o)) return m;
      if (!oppWinsNow(o)) (m.type == 0 ? safeRot : safeFx).push_back(m);
    }
    if (!safeRot.empty()) return safeRot[rnd(r, safeRot.size())];
    if (!safeFx.empty()) return safeFx[rnd(r, safeFx.size())];
    return mv[rnd(r, mv.size())];
  }
};

// Alpha-beta (negamax) con valutazione euristica a livello di partita: punti, effetti in mano; profondità fissa o tempo.
struct AlphaBetaAgent : Agent {
  int depth; double ms; long nodes = 0; std::chrono::steady_clock::time_point dl; bool timeout = false;
  struct TE { int8_t d; int16_t v; int8_t flag; };
  std::unordered_map<uint64_t, TE> tt;
  AlphaBetaAgent(int d, double timeMs = 0) : depth(d), ms(timeMs) { name = timeMs > 0 ? "Minimax" : ("AB" + std::to_string(d)); }
  static int eval(const S& s) { return 100 * (s.pm - s.po) + 8 * (fxLeft(s, true) - fxLeft(s, false)); }
  int nega(const S& s, int d, int a, int b) {
    if (d == 0) return eval(s);
    if ((++nodes & 1023) == 0 && ms > 0 && std::chrono::steady_clock::now() > dl) { timeout = true; return 0; }
    uint64_t k = key(s);
    auto it = tt.find(k);
    if (it != tt.end() && it->second.d >= d) {
      auto& e = it->second;
      if (e.flag == 0) return e.v; if (e.flag == 1 && e.v >= b) return e.v; if (e.flag == 2 && e.v <= a) return e.v;
    }
    std::vector<Move> mv; genMoves(s, mv);
    int a0 = a, best = -100000;
    for (auto& m : mv) {
      Out o = apply(s, m);
      int v;
      if (o.over) v = o.prevWins ? 10000 + d : -10000 - d;
      else if (o.same) v = nega(o.s, d - 1, a, b);
      else v = -nega(o.s, d - 1, -b, -a);
      if (timeout) return 0;
      if (v > best) best = v;
      if (best > a) a = best;
      if (a >= b) break;
    }
    tt[k] = TE{(int8_t)d, (int16_t)std::max(-32000, std::min(32000, best)), (int8_t)(best <= a0 ? 2 : best >= b ? 1 : 0)};
    return best;
  }
  std::vector<int> rootScores(const S& s, const std::vector<Move>& mv, int d) {
    std::vector<int> sc;
    for (auto& m : mv) {
      Out o = apply(s, m); int v;
      if (o.over) v = o.prevWins ? 20000 : -20000;
      else if (o.same) v = nega(o.s, d - 1, -100000, 100000);
      else v = -nega(o.s, d - 1, -100000, 100000);
      if (timeout) return {};
      // gli effetti costano: a parità si preferisce la rotazione
      sc.push_back(v * 4 - (m.type != 0 && m.type != 4 ? 1 : 0));
    }
    return sc;
  }
  Move pick(const S& s, const std::vector<Move>& mv, Rng& r) override {
    if (tt.size() > 3000000) tt.clear();
    std::vector<int> best;
    timeout = false; nodes = 0;
    if (ms > 0) {
      dl = std::chrono::steady_clock::now() + std::chrono::microseconds((long)(ms * 1000));
      for (int d = 1; d <= 60; d++) { auto sc = rootScores(s, mv, d); if (sc.empty()) break; best = sc; }
      if (best.empty()) { timeout = false; best = rootScores(s, mv, 1); }
    } else best = rootScores(s, mv, depth);
    int bv = *std::max_element(best.begin(), best.end());
    std::vector<int> idx; for (size_t i = 0; i < best.size(); i++) if (best[i] == bv) idx.push_back(i);
    return mv[idx[rnd(r, idx.size())]];
  }
};

// MCTS (UCT) sull'intera partita; simulazioni casuali con presa delle vittorie immediate del giro.
struct MCTSAgent : Agent {
  int iters; double c = 1.0;
  struct Node { S s; int who; std::vector<Move> mv; std::vector<int> child; std::vector<Out> outs; double w = 0; int n = 0; bool term = false; int winner = -1; };
  std::vector<Node> pool;
  MCTSAgent(int it) : iters(it) { name = "MCTS"; }
  int newNode(const S& s) { Node nd; nd.s = s; nd.who = s.who; genMoves(s, nd.mv); nd.child.assign(nd.mv.size(), -1); pool.push_back(nd); return pool.size() - 1; }
  int rollout(S s, Rng& r) {
    std::vector<Move> mv;
    for (int guard = 0; guard < 2000; guard++) {
      genMoves(s, mv);
      // prende una vittoria del giro immediata se c'è (politica «leggera»)
      int pickI = -1;
      for (size_t i = 0; i < mv.size() && pickI < 0; i++) if (mv[i].type == 0) { Out o = apply(s, mv[i]); if (lapWonBy(o)) pickI = i; }
      Move m;
      if (pickI >= 0) m = mv[pickI];
      else {
        // politica di simulazione: rotazioni nel 90% dei casi (gli effetti sono risorse rare)
        int nr = 0; for (auto& x : mv) if (x.type == 0) nr++;
        if (nr && std::uniform_real_distribution<double>(0, 1)(r) < 0.9) { int k = rnd(r, nr); for (auto& x : mv) if (x.type == 0 && k-- == 0) { m = x; break; } }
        else m = mv[rnd(r, mv.size())];
      }
      Out o = apply(s, m);
      if (o.over) return o.prevWins ? s.who : 1 - s.who;
      s = o.s;
    }
    return rnd(r, 2);
  }
  Move pick(const S& s0, const std::vector<Move>& mv0, Rng& r) override {
    pool.clear(); pool.reserve(iters + 8);
    int root = newNode(s0);
    for (int it = 0; it < iters; it++) {
      std::vector<int> path{root}; int cur = root; int winner = -1;
      while (true) {
        Node& nd = pool[cur];
        if (nd.term) { winner = nd.winner; break; }
        // espansione
        int un = -1;
        for (size_t i = 0; i < nd.child.size(); i++) if (nd.child[i] < 0) { un = i; break; }
        if (un >= 0) {
          Out o = apply(nd.s, nd.mv[un]);
          int whoMoved = nd.who;
          int id;
          if (o.over) { Node t; t.term = true; t.winner = o.prevWins ? whoMoved : 1 - whoMoved; t.who = -1; pool.push_back(t); id = pool.size() - 1; }
          else id = newNode(o.s);
          pool[cur].child[un] = id;
          path.push_back(id);
          winner = pool[id].term ? pool[id].winner : rollout(pool[id].s, r);
          break;
        }
        // selezione UCT
        double best = -1e9; int bi = 0; double ln = std::log((double)nd.n + 1);
        for (size_t i = 0; i < nd.child.size(); i++) {
          Node& ch = pool[nd.child[i]];
          double q = ch.n ? (ch.w / ch.n) : 0.5; // ch.w = vittorie di chi ha mosso verso ch (nd.who)
          double u = q + c * std::sqrt(ln / (ch.n + 1e-9));
          if (u > best) { best = u; bi = i; }
        }
        cur = nd.child[bi]; path.push_back(cur);
      }
      // retropropagazione: ogni nodo conserva le vittorie del giocatore che ha mosso verso di lui (il padre)
      for (size_t i = 0; i < path.size(); i++) {
        Node& nd = pool[path[i]]; nd.n++;
        if (i > 0) { int mover = pool[path[i - 1]].who; if (winner == mover) nd.w += 1; }
      }
    }
    Node& rt = pool[root]; int bi = 0, bn = -1;
    for (size_t i = 0; i < rt.child.size(); i++) if (rt.child[i] >= 0 && pool[rt.child[i]].n > bn) { bn = pool[rt.child[i]].n; bi = i; }
    return rt.mv[bi];
  }
};

// Perfetto (solutore esatto), con errore eps (mossa a caso). Tra le mosse vincenti sceglie a caso; se perde allunga la partita.
struct PerfectAgent : Agent {
  Solver* so; double eps;
  PerfectAgent(Solver* s, double e = 0) : so(s), eps(e) { name = e > 0 ? ("Perfetto-eps" + std::to_string(e).substr(0, 4)) : "Perfetto"; }
  Move pick(const S& s, const std::vector<Move>& mv, Rng& r) override {
    if (eps > 0 && std::uniform_real_distribution<double>(0, 1)(r) < eps) return mv[rnd(r, mv.size())];
    std::vector<Move> win, slow; uint32_t worst = 0;
    for (auto& m : mv) {
      Out o = apply(s, m);
      uint32_t c = Solver::child(o, &Solver::solve, so);
      if (c & 1) win.push_back(m);
      else { uint32_t p = c >> 1; if (p > worst) { worst = p; slow.clear(); } if (p == worst) slow.push_back(m); }
    }
    if (!win.empty()) return win[rnd(r, win.size())];
    return slow[rnd(r, slow.size())];
  }
};

} // namespace mk
