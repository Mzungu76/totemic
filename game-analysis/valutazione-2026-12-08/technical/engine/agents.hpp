// Agenti artificiali per MAKOKA (valutazione del 08/12/2026).
#pragma once
#include "solver.hpp"
#include <random>
#include <unordered_map>
#include <cmath>
#include <chrono>

namespace mk {

// Informazioni sulla partita a Lune che l'agente può usare.
struct MatchInfo { int lap = 1; int myPts = 0, oppPts = 0; int target = 2; };

struct Agent {
  std::string name;
  long nodes = 0;  // nodi esplorati (per il costo)
  virtual ~Agent() {}
  virtual Mv choose(const St& s, const MatchInfo& mi, std::mt19937_64& rng) = 0;
};

template <class T> static const T& pickOne(const std::vector<T>& v, std::mt19937_64& rng) { return v[std::uniform_int_distribution<size_t>(0, v.size() - 1)(rng)]; }

// 1. Casuale.
struct RandomAgent : Agent {
  RandomAgent() { name = "rand"; }
  Mv choose(const St& s, const MatchInfo&, std::mt19937_64& rng) override { std::vector<Mv> v; gen(s, v); nodes += v.size(); return pickOne(v, rng); }
};

// Chi muove in `t` (dopo la mossa che ha prodotto nx) può chiudere subito la Luna a suo favore?
static inline bool oppWinsNow(const Next& nx) {
  if (nx.res) return nx.res < 0;
  std::vector<Mv> v; gen(nx.s, v);
  for (auto& m : v) { Next y = apply(nx.s, m); if (y.res > 0) return !nx.again; if (y.res < 0) return nx.again; }
  return false;
}

// 2. Greedy: vantaggio immediato. Prende la vittoria se c'è, non lascia all'avversario una vittoria immediata, per il resto a caso
//    (preferendo le mosse che non spendono Magie).
struct GreedyAgent : Agent {
  GreedyAgent() { name = "greedy"; }
  Mv choose(const St& s, const MatchInfo&, std::mt19937_64& rng) override {
    std::vector<Mv> v; gen(s, v); std::vector<Mv> safe, safeNoMagic;
    for (auto& m : v) {
      Next nx = apply(s, m); nodes++;
      if (nx.res > 0) return m;
      if (nx.res < 0) continue;
      if (!oppWinsNow(nx)) { safe.push_back(m); if (!isMagic(m)) safeNoMagic.push_back(m); }
    }
    if (!safeNoMagic.empty()) return pickOne(safeNoMagic, rng);
    if (!safe.empty()) return pickOne(safe, rng);
    return pickOne(v, rng);
  }
};

// 3–5. Alpha-beta (negamax) a profondità fissa con tabella delle trasposizioni.
// Valutazione: fine Luna ±1000 (meno i mezzi turni, per vincere presto e perdere tardi) più W_TOK × (Magie mie − Magie dell'avversario);
// nelle posizioni non finali solo il termine delle Magie: la Tre Lune premia chi le conserva. Mosse in ordine casuale (varietà).
struct ABAgent : Agent {
  int depth; double wTok; bool restricted = false; Restrict R;
  void genFor(const St& s, bool mine, std::vector<Mv>& v) const { gen(s, v, (restricted && mine) ? &R : nullptr); if (v.empty()) gen(s, v); }
  struct TT { int depth; double v; int flag; };
  std::unordered_map<uint64_t, TT> tt;
  ABAgent(int d, double w = 30.0) : depth(d), wTok(w) { name = "ab" + std::to_string(d); }
  double term(bool moverWins, int kM, int kO, int ply) const { return (moverWins ? 1000.0 - ply : -1000.0 + ply) + wTok * (tokCount(kM) - tokCount(kO)); }
  double search(const St& s, int d, double a, double b, int ply, bool mine) {
    nodes++;
    if (d <= 0) return wTok * (tokCount(s.tM) - tokCount(s.tO));
    uint64_t k = key(s, mine ? 1 : 0);
    auto it = tt.find(k);
    if (it != tt.end() && it->second.depth >= d) {
      const TT& e = it->second;
      if (e.flag == 0) return e.v;
      if (e.flag == 1 && e.v >= b) return e.v;
      if (e.flag == -1 && e.v <= a) return e.v;
    }
    std::vector<Mv> v; genFor(s, mine, v);
    double a0 = a, best = -1e9;
    for (auto& m : v) {
      Next nx = apply(s, m); double val;
      if (nx.res) val = term(nx.res > 0, nx.kMover, nx.kOther, ply + 1);
      else if (nx.again) val = search(nx.s, d - 2, a, b, ply + 2, mine);
      else val = -search(nx.s, d - 1, -b, -a, ply + 1, !mine);
      if (val > best) best = val;
      if (val > a) a = val;
      if (a >= b) break;
    }
    tt[k] = {d, best, best <= a0 ? -1 : best >= b ? 1 : 0};
    return best;
  }
  Mv choose(const St& s, const MatchInfo&, std::mt19937_64& rng) override {
    if (tt.size() > 3000000) tt.clear();
    std::vector<Mv> v; genFor(s, true, v); std::shuffle(v.begin(), v.end(), rng);
    // radice: valuta ogni mossa a finestra piena (per scegliere a caso tra le migliori)
    std::vector<double> val(v.size());
    double best = -1e9;
    for (size_t i = 0; i < v.size(); i++) {
      Next nx = apply(s, v[i]);
      if (nx.res) val[i] = term(nx.res > 0, nx.kMover, nx.kOther, 1);
      else if (nx.again) val[i] = search(nx.s, depth - 2, -1e9, 1e9, 2, true);
      else val[i] = -search(nx.s, depth - 1, -1e9, 1e9, 1, false);
      best = std::max(best, val[i]);
    }
    std::vector<Mv> top; for (size_t i = 0; i < v.size(); i++) if (val[i] >= best - 1e-9) top.push_back(v[i]);
    tt.clear();  // la tabella vale per la posizione (profondità relativa)
    return pickOne(top, rng);
  }
};

// 6. MCTS (UCT) con simulazioni casuali fino alla fine della Luna; ricompensa = Luna vinta, più un piccolo premio per le Magie conservate.
struct MCTSAgent : Agent {
  int iters; double c;
  MCTSAgent(int it, double cc = 1.0) : iters(it), c(cc) { name = "mcts" + std::to_string(it); }
  struct Node { St s; bool term = false; double termR = 0; std::vector<Mv> mv; std::vector<int> ch; int vis = 0; double w = 0; bool again = false; };
  std::vector<Node> T;
  // ricompensa per chi ha MOSSO per arrivare al nodo
  double rollout(St s, std::mt19937_64& rng, bool& sameAsRoot) {
    // restituisce la ricompensa per chi muove in s
    bool flip = false; std::vector<Mv> v;
    for (int ply = 0; ply < 400; ply++) {
      gen(s, v); nodes++;
      const Mv& m = pickOne(v, rng);
      Next nx = apply(s, m);
      if (nx.res) {
        double r = (nx.res > 0 ? 1.0 : 0.0) + 0.03 * (tokCount(nx.kMover) - tokCount(nx.kOther));
        r = std::min(1.0, std::max(0.0, r));
        return flip ? 1.0 - r : r;
      }
      if (!nx.again) flip = !flip;
      s = nx.s;
    }
    (void)sameAsRoot;
    return 0.5;
  }
  Mv choose(const St& s0, const MatchInfo&, std::mt19937_64& rng) override {
    T.clear(); T.reserve(iters * 2 + 10);
    T.push_back(Node{}); T[0].s = s0; gen(s0, T[0].mv);
    if (T[0].mv.size() == 1) return T[0].mv[0];
    for (int it = 0; it < iters; it++) {
      std::vector<int> path{0}; int cur = 0;
      // selezione / espansione
      while (true) {
        Node& nd = T[cur];
        if (nd.term) break;
        if (nd.ch.size() < nd.mv.size()) {
          Mv m = nd.mv[nd.ch.size()];
          Next nx = apply(nd.s, m);
          Node child; child.s = nx.s; child.again = nx.again;
          if (nx.res) { child.term = true; double r = (nx.res > 0 ? 1.0 : 0.0) + 0.03 * (tokCount(nx.kMover) - tokCount(nx.kOther)); child.termR = std::min(1.0, std::max(0.0, r)); }
          else gen(child.s, child.mv);
          T.push_back(child); int id = (int)T.size() - 1; T[cur].ch.push_back(id); path.push_back(id); cur = id; break;
        }
        // UCT dal punto di vista di chi muove in nd
        double best = -1; int bi = 0; double lnN = std::log((double)nd.vis + 1);
        for (size_t i = 0; i < nd.ch.size(); i++) {
          const Node& ch = T[nd.ch[i]];
          double q = ch.vis ? ch.w / ch.vis : 0.5;
          double u = q + c * std::sqrt(lnN / (ch.vis + 1e-9));
          if (u > best) { best = u; bi = nd.ch[i]; }
        }
        path.push_back(bi); cur = bi;
      }
      // valore per chi ha mosso verso il nodo foglia
      Node& leaf = T[cur]; double rMover;
      if (leaf.term) rMover = leaf.termR;
      else { bool d; double rNext = rollout(leaf.s, rng, d); rMover = leaf.again ? rNext : 1.0 - rNext; }
      // propagazione: ogni nodo memorizza la ricompensa di chi ha mosso per arrivarci
      double r = rMover;
      for (int i = (int)path.size() - 1; i >= 0; i--) {
        Node& nd = T[path[i]]; nd.vis++; nd.w += r;
        if (i > 0 && !T[path[i - 1]].again) r = 1.0 - r;  // passando al padre cambia chi ha mosso (salvo salto del turno)
      }
    }
    int best = -1, bi = 0;
    for (size_t i = 0; i < T[0].ch.size(); i++) if (T[T[0].ch[i]].vis > best) { best = T[T[0].ch[i]].vis; bi = (int)i; }
    return T[0].mv[bi];
  }
};

// 7. Perfetto (oracolo esatto della Tre Lune o della Scintilla), con ε di mosse casuali. Solo dove la soluzione esatta entra in memoria.
struct Oracle {
  int n; Solver S3, S2, S1; bool ready = false;
  explicit Oracle(int nn) : n(nn) {}
  void build() {
    S3.ctx = LUNA; S3.collect = false;
    for (int a = 0; a < tokRange(n); a++) for (int b = 0; b < tokRange(n); b++) S3.V3[a][b] = S3.solve(lunaStart(n, a, b), false).win;
    S2.ctx = L2; S2.collect = false; memcpy(S2.V3, S3.V3, sizeof S3.V3);
    for (int a = 0; a < tokRange(n); a++) for (int b = 0; b < tokRange(n); b++) S2.V2[a][b] = S2.solve(lunaStart(n, a, b), false).win;
    S1.ctx = L1; S1.collect = false; memcpy(S1.V3, S3.V3, sizeof S3.V3); memcpy(S1.V2, S2.V2, sizeof S2.V2);
    S1.solve(lunaStart(n, tokFull(n), tokFull(n)), true);
    S1.frozen = S2.frozen = S3.frozen = true;
    ready = true;
  }
  // solutore e flag A per il contesto
  Solver& ctxSolver(const MatchInfo& mi, bool& A) {
    if (mi.target == 1 || mi.lap >= 3 || (mi.myPts == 1 && mi.oppPts == 1)) { A = false; return S3; }
    if (mi.myPts + mi.oppPts == 1) { A = mi.myPts == 1; return S2; }
    A = true; return S1;
  }
  Solver::Val value(const St& s, const MatchInfo& mi) { bool A; Solver& S = ctxSolver(mi, A); return S.solve(s, A); }
  std::vector<std::pair<Mv, Solver::Val>> moveVals(const St& s, const MatchInfo& mi) {
    bool A; Solver& S = ctxSolver(mi, A); std::vector<Mv> v; gen(s, v);
    std::vector<std::pair<Mv, Solver::Val>> out; for (auto& m : v) out.push_back({m, S.evalMove(s, m, A)});
    return out;
  }
};

struct PerfectAgent : Agent {
  Oracle* O; double eps;
  PerfectAgent(Oracle* o, double e) : O(o), eps(e) { name = e > 0 ? "eps" + std::to_string((int)std::lround(e * 100)) : "perf"; }
  Mv choose(const St& s, const MatchInfo& mi, std::mt19937_64& rng) override {
    auto mv = O->moveVals(s, mi); nodes += mv.size();
    if (eps > 0 && std::uniform_real_distribution<double>(0, 1)(rng) < eps) return pickOne(mv, rng).first;
    std::vector<Mv> win; int bestLoss = -1; std::vector<Mv> resist;
    for (auto& x : mv) if (x.second.win) win.push_back(x.first);
    if (!win.empty()) return pickOne(win, rng);
    for (auto& x : mv) bestLoss = std::max(bestLoss, x.second.plies);
    for (auto& x : mv) if (x.second.plies == bestLoss) resist.push_back(x.first);
    return pickOne(resist, rng);
  }
};

}  // namespace mk
