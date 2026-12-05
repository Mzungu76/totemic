// Agenti artificiali per MAKOKA. Ogni agente sceglie una mossa legale; tutti usano lo stesso motore (makoka.hpp).
//   rand        mosse casuali uniformi
//   greedy      vince subito se può; altrimenti la mossa che chiude più collegamenti (vantaggio immediato)
//   tact        vince subito se può; evita le mosse che lasciano all'avversario una vittoria immediata; risparmia le Magie
//   abN         alpha-beta (negamax) a N mezzi turni con tabella delle trasposizioni e valutazione euristica
//   mctsK       Monte Carlo Tree Search (UCT) con K iterazioni e simulazioni casuali fino alla fine della partita
//   perf        gioco perfetto dal solutore esatto (sceglie a caso tra le mosse vincenti; se perde, la mossa che lascia
//               all'avversario la percentuale più bassa di risposte vincenti)
//   epsX        perfetto, ma con probabilità X gioca una mossa a caso
// Restrizioni (restricted play, Jaffe et al. 2012): suffisso ":r<maschera>" (vedi RESTR_* in solver.hpp).
#pragma once
#include <cmath>
#include <map>
#include <unordered_map>

#include "solver.hpp"

namespace mk {

struct AgentStats {
  uint64_t nodes = 0;
  uint64_t moves = 0;
  double seconds = 0;
};

struct Agent {
  std::string name;
  uint32_t restr = 0;
  AgentStats st;
  virtual ~Agent() {}
  virtual Move choose(const Rules& R, const State& s, Rng& rng) = 0;
  int moves(const Rules& R, const State& s, Move* ms) const { return filterMoves(s, restr, ms, legal(R, s, ms)); }
};

// vincitore della Luna (o della partita) immediatamente dopo la mossa, -1 se nessuno
inline int immediateLapWinner(const State& t) { return t.lapWinner; }

struct RandomAgent : Agent {
  Move choose(const Rules& R, const State& s, Rng& rng) override {
    Move ms[MAXMOVES];
    int k = moves(R, s, ms);
    return ms[rng.below(k)];
  }
};

inline int closedLinks(const State& s) {
  int c = 0;
  for (int l = 0; l < s.n; l++) c += linkClosed(s.o, l);
  return c;
}

struct GreedyAgent : Agent {
  Move choose(const Rules& R, const State& s, Rng& rng) override {
    Move ms[MAXMOVES];
    int k = moves(R, s, ms);
    std::vector<int> best;
    int bv = -1000;
    for (int i = 0; i < k; i++) {
      State t = apply(R, s, ms[i]);
      int v;
      if (t.lapWinner == s.cur) v = 1000;
      else if (t.lapWinner >= 0) v = -1000;
      else v = s.opening ? 0 : closedLinks(t) * 10 - (ms[i].steps <= 0 ? 5 : 0);  // Magie solo se non c'è di meglio
      if (v > bv) bv = v, best.clear();
      if (v == bv) best.push_back(i);
    }
    return ms[best[rng.below((int)best.size())]];
  }
};

// l'avversario (chi muove in t) ha una vittoria di Luna immediata?
inline bool opponentWinsNow(const Rules& R, const State& t, int me) {
  if (t.over || t.lapWinner >= 0) return false;
  if (t.cur == me) return false;  // l'avversario ha saltato il turno
  Move ms[MAXMOVES];
  int k = legal(R, t, ms);
  for (int i = 0; i < k; i++)
    if (apply(R, t, ms[i]).lapWinner == t.cur) return true;
  return false;
}

struct TacticalAgent : Agent {
  Move choose(const Rules& R, const State& s, Rng& rng) override {
    Move ms[MAXMOVES];
    int k = moves(R, s, ms);
    std::vector<int> win, safeRot, safeFx;
    for (int i = 0; i < k; i++) {
      State t = apply(R, s, ms[i]);
      if (t.lapWinner == s.cur) win.push_back(i);
      else if (t.lapWinner < 0 && !opponentWinsNow(R, t, s.cur)) (ms[i].steps > 0 ? safeRot : safeFx).push_back(i);
    }
    st.moves++;
    if (!win.empty()) return ms[win[rng.below((int)win.size())]];
    if (!safeRot.empty()) return ms[safeRot[rng.below((int)safeRot.size())]];
    if (!safeFx.empty()) return ms[safeFx[rng.below((int)safeFx.size())]];
    return ms[rng.below(k)];
  }
};

// ───────────── Alpha-beta ─────────────
struct ABAgent : Agent {
  int depth;
  double wTok = 60, wPts = 1000;
  struct TT {
    int8_t depth;
    int8_t flag;  // 0 esatto, 1 limite inferiore, 2 superiore
    int32_t val;
    int8_t best;
  };
  std::unordered_map<uint64_t, TT> tt;
  const Rules* Rp = nullptr;
  int n = 0;
  explicit ABAgent(int d) : depth(d) {}
  uint64_t hkey(const State& s) const {
    uint64_t c = 0;
    for (int i = 0; i < s.n; i++) c = c * 6 + (s.opening ? s.open[i] : s.o[i]);
    c = c * 2 + s.opening;
    c = c * 13 + (s.sleeper + 1);
    c = c * 13 + (s.angry + 1);
    c = c * 64 + s.slept;
    c = c * 4 + s.tok[0];
    c = c * 4 + s.tok[1];
    c = c * 3 + s.pts[0];
    c = c * 3 + s.pts[1];
    c = c * 2 + s.cur;
    return c;
  }
  int eval(const State& s) const {
    int me = s.cur, ot = 1 - me;
    return (int)(wPts * (s.pts[me] - s.pts[ot]) + wTok * (s.tok[me] - s.tok[ot]));
  }
  static constexpr int WIN = 1000000;
  int negamax(const State& s, int d, int ply, int alpha, int beta) {
    st.nodes++;
    if (d <= 0) return eval(s);
    uint64_t hk = hkey(s);
    int a0 = alpha;
    int ttBest = -1;
    auto it = tt.find(hk);
    if (it != tt.end()) {
      ttBest = it->second.best;
      if (it->second.depth >= d) {
        int v = it->second.val;
        if (it->second.flag == 0) return v;
        if (it->second.flag == 1 && v >= beta) return v;
        if (it->second.flag == 2 && v <= alpha) return v;
      }
    }
    Move ms[MAXMOVES];
    int k = legal(*Rp, s, ms);  // la ricerca considera tutte le mosse dell'avversario; le restrizioni valgono alla radice
    if (ttBest >= 0 && ttBest < k) std::swap(ms[0], ms[ttBest]);
    int best = -2 * WIN, bi = 0;
    for (int i = 0; i < k; i++) {
      State t = apply(*Rp, s, ms[i]);
      int v;
      if (t.over) v = t.winner == s.cur ? WIN - ply : -WIN + ply;
      else if (t.cur == s.cur) v = negamax(t, d - 1, ply + 1, alpha, beta);
      else v = -negamax(t, d - 1, ply + 1, -beta, -alpha);
      if (v > best) best = v, bi = i;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    // ordine originale dell'indice migliore (dopo lo scambio)
    int origBest = bi;
    if (ttBest >= 0 && ttBest < k) {
      if (bi == 0) origBest = ttBest;
      else if (bi == ttBest) origBest = 0;
    }
    TT e{(int8_t)d, (int8_t)(best <= a0 ? 2 : best >= beta ? 1 : 0), best, (int8_t)origBest};
    tt[hk] = e;
    return best;
  }
  Move choose(const Rules& R, const State& s, Rng& rng) override {
    Rp = &R;
    if (tt.size() > 2000000) tt.clear();
    Move ms[MAXMOVES];
    int k = moves(R, s, ms);
    std::vector<int> vals(k);
    for (int d = 1; d <= depth; d++) {
      for (int i = 0; i < k; i++) {
        State t = apply(R, s, ms[i]);
        if (t.over) vals[i] = t.winner == s.cur ? WIN : -WIN;
        else if (t.cur == s.cur) vals[i] = negamax(t, d - 1, 1, -2 * WIN, 2 * WIN);
        else vals[i] = -negamax(t, d - 1, 1, -2 * WIN, 2 * WIN);
      }
    }
    int bv = *std::max_element(vals.begin(), vals.end());
    std::vector<int> best;
    for (int i = 0; i < k; i++)
      if (vals[i] == bv) best.push_back(i);
    // a parità preferisce le rotazioni (risparmia le Magie)
    std::vector<int> rot;
    for (int i : best)
      if (ms[i].steps > 0) rot.push_back(i);
    auto& pool = rot.empty() ? best : rot;
    st.moves++;
    return ms[pool[rng.below((int)pool.size())]];
  }
};

// ───────────── MCTS (UCT) ─────────────
struct MCTSAgent : Agent {
  int iters;
  double c = 1.4;
  bool smart = false;  // simulazioni «informate»: chi può chiudere la Luna subito lo fa
  explicit MCTSAgent(int k, bool sm = false) : iters(k), smart(sm) {}
  struct Node {
    State s;
    int parent;
    Move mv;
    int mover;  // chi ha giocato la mossa che porta qui
    std::vector<int> kids;
    std::vector<Move> untried;
    double w = 0;
    int v = 0;
  };
  Move choose(const Rules& R, const State& root, Rng& rng) override {
    std::vector<Node> T;
    T.reserve(iters + 64);
    Node r0;
    r0.s = root;
    r0.parent = -1;
    r0.mover = 1 - root.cur;
    {
      Move ms[MAXMOVES];
      int k = moves(R, root, ms);
      r0.untried.assign(ms, ms + k);
    }
    T.push_back(r0);
    // vittoria immediata alla radice
    for (auto& m : T[0].untried) {
      State t = apply(R, root, m);
      if (t.lapWinner == root.cur && (t.over || true)) {
        st.moves++;
        if (t.over || t.lapWinner == root.cur) return m;
      }
    }
    for (int it = 0; it < iters; it++) {
      int x = 0;
      while (T[x].untried.empty() && !T[x].kids.empty() && !T[x].s.over) {
        double lnN = std::log((double)T[x].v);
        int bestK = -1;
        double bu = -1e9;
        for (int ch : T[x].kids) {
          double u = T[ch].w / T[ch].v + c * std::sqrt(lnN / T[ch].v);
          if (u > bu) bu = u, bestK = ch;
        }
        x = bestK;
      }
      if (!T[x].s.over && !T[x].untried.empty()) {
        int j = rng.below((int)T[x].untried.size());
        Move m = T[x].untried[j];
        T[x].untried[j] = T[x].untried.back();
        T[x].untried.pop_back();
        Node nd;
        nd.s = apply(R, T[x].s, m);
        nd.parent = x;
        nd.mv = m;
        nd.mover = T[x].s.cur;
        if (!nd.s.over) {
          Move ms[MAXMOVES];
          int k = legal(R, nd.s, ms);
          nd.untried.assign(ms, ms + k);
        }
        T.push_back(nd);
        T[x].kids.push_back((int)T.size() - 1);
        x = (int)T.size() - 1;
      }
      // simulazione casuale fino alla fine della partita
      State s = T[x].s;
      int guard = 0;
      while (!s.over && guard++ < 600) {
        Move ms[MAXMOVES];
        int k = legal(R, s, ms);
        st.nodes++;
        if (smart && !s.opening) {
          bool done = false;
          for (int i = 0; i < k && !done; i++)
            if (ms[i].steps > 0) {
              State t = apply(R, s, ms[i]);
              if (t.lapWinner == s.cur) s = t, done = true;
            }
          if (done) continue;
        }
        s = apply(R, s, ms[rng.below(k)]);
      }
      int w = s.over ? s.winner : -1;
      for (int y = x; y >= 0; y = T[y].parent) {
        T[y].v++;
        if (w == T[y].mover) T[y].w += 1;
        else if (w < 0) T[y].w += 0.5;
      }
    }
    int bk = -1, bv = -1;
    for (int ch : T[0].kids)
      if (T[ch].v > bv) bv = T[ch].v, bk = ch;
    st.moves++;
    return T[bk].mv;
  }
};

// ───────────── Perfetto ─────────────
struct PerfectAgent : Agent {
  Solver* S;
  double eps = 0;
  explicit PerfectAgent(Solver* s, double e = 0) : S(s), eps(e) {}
  Move choose(const Rules& R, const State& s, Rng& rng) override {
    Move ms[MAXMOVES];
    int k = moves(R, s, ms);
    st.moves++;
    if (eps > 0 && rng.unit() < eps) return ms[rng.below(k)];
    bool val[MAXMOVES];
    for (int i = 0; i < k; i++) val[i] = S->moverWins(s, apply(R, s, ms[i]));
    std::vector<int> w;
    for (int i = 0; i < k; i++)
      if (val[i]) w.push_back(i);
    if (!w.empty()) return ms[w[rng.below((int)w.size())]];
    // posizione persa: la mossa che lascia all'avversario meno risposte vincenti (in proporzione)
    double bestFrac = 2;
    std::vector<int> cand;
    for (int i = 0; i < k; i++) {
      State t = apply(R, s, ms[i]);
      double frac = 1;
      if (!t.over && t.cur != s.cur) {
        Move rs[MAXMOVES];
        int kr = legal(R, t, rs);
        int good = 0;
        for (int j = 0; j < kr; j++) good += S->moverWins(t, apply(R, t, rs[j]));
        frac = kr ? (double)good / kr : 1;
      }
      if (frac < bestFrac - 1e-12) bestFrac = frac, cand.clear();
      if (std::fabs(frac - bestFrac) < 1e-12) cand.push_back(i);
    }
    return ms[cand[rng.below((int)cand.size())]];
  }
};

}  // namespace mk
