// Agenti artificiali per le simulazioni. Tutti usano soltanto il motore indipendente.
#pragma once
#include "solver.hpp"
#include <cmath>
#include <memory>
#include <random>
#include <unordered_map>

namespace mk {

using Rng = std::mt19937_64;
inline int rnd(Rng& r, int n) { return (int)(r() % (uint64_t)n); }
inline double unif(Rng& r) { return (r() >> 11) * (1.0 / 9007199254740992.0); }

struct Agent {
  std::string name;
  long nodes = 0;  // nodi esplorati (per il costo di calcolo)
  virtual Mv choose(const St& s, const Rules& R, Rng& r) = 0;
  virtual ~Agent() {}
};

// La mossa chiude una Luna a favore di chi la gioca?
inline bool winsLap(const St& s, const St& t) { return t.lapEnded && t.lapWinner == s.cur; }
inline bool losesLap(const St& s, const St& t) { return t.lapEnded && t.lapWinner != s.cur; }
inline bool isMagic(const Mv& m) { return m.k == SLEEP || m.k == RAGE; }

struct RandomAgent : Agent {
  RandomAgent() { name = "rand"; }
  Mv choose(const St& s, const Rules& R, Rng& r) override {
    Mv b[160]; int n = moves(s, R, b); return b[rnd(r, n)];
  }
};

// Prende la vittoria immediata della Luna, altrimenti gioca a caso.
struct GreedyAgent : Agent {
  GreedyAgent() { name = "greedy"; }
  Mv choose(const St& s, const Rules& R, Rng& r) override {
    Mv b[160]; int n = moves(s, R, b);
    std::vector<Mv> w;
    for (int i = 0; i < n; i++) if (winsLap(s, apply(s, b[i], R))) w.push_back(b[i]);
    nodes += n;
    if (!w.empty()) return w[rnd(r, (int)w.size())];
    return b[rnd(r, n)];
  }
};

// Tattico: prende la vittoria; evita le mosse che lasciano all'avversario una vittoria immediata; non spende Magie se ha
// un'alternativa sicura.
struct TacticalAgent : Agent {
  TacticalAgent() { name = "tact"; }
  Mv choose(const St& s, const Rules& R, Rng& r) override {
    Mv b[160]; int n = moves(s, R, b);
    std::vector<Mv> safe, safeNoMagic;
    for (int i = 0; i < n; i++) {
      St t = apply(s, b[i], R); nodes++;
      if (winsLap(s, t)) return b[i];
      if (t.lapEnded) continue;
      bool danger = false;
      if (t.cur != s.cur) {
        Mv c[160]; int m = moves(t, R, c);
        for (int j = 0; j < m && !danger; j++) { St u = apply(t, c[j], R); nodes++; if (u.lapEnded && u.lapWinner == t.cur) danger = true; }
      }
      if (!danger) { safe.push_back(b[i]); if (!isMagic(b[i])) safeNoMagic.push_back(b[i]); }
    }
    if (!safeNoMagic.empty()) return safeNoMagic[rnd(r, (int)safeNoMagic.size())];
    if (!safe.empty()) return safe[rnd(r, (int)safe.size())];
    return b[rnd(r, n)];
  }
};

// Alfa-beta a profondità fissa (mezze mosse) sulla partita; foglie valutate con: Lune vinte (±1000 per punto), Magie in mano (±10).
// Le Lune concluse durante la ricerca contano come foglie esatte (vittoria della partita ±100000).
struct ABAgent : Agent {
  int depth;
  explicit ABAgent(int d) : depth(d) { name = "ab" + std::to_string(d); }
  int me = 0;
  int eval(const St& t, int pov) {
    if (t.over) return t.winner == pov ? 100000 : -100000;
    int e = 1000 * (t.pts[pov] - t.pts[1 - pov]) + 10 * (t.tok[pov] - t.tok[1 - pov]);
    return e;
  }
  int search(const St& s, const Rules& R, int d, int alpha, int beta, Rng& r) {
    nodes++;
    int pov = s.cur;
    if (s.over || d == 0) return eval(s, pov);
    Mv b[160]; int n = moves(s, R, b);
    int best = -1000000;
    for (int i = 0; i < n; i++) {
      St t = apply(s, b[i], R);
      int v;
      // la fine di una Luna è un evento: si valuta subito (la Luna successiva è un'altra partita a sé, oltre l'orizzonte)
      if (t.lapEnded || d == 1) v = eval(t, pov);
      else v = (t.cur == pov) ? search(t, R, d - 1, alpha, beta, r) : -search(t, R, d - 1, -beta, -alpha, r);
      if (v > best) best = v;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  Mv choose(const St& s, const Rules& R, Rng& r) override {
    Mv b[160]; int n = moves(s, R, b);
    int best = -10000000; std::vector<Mv> bm;
    for (int i = 0; i < n; i++) {
      St t = apply(s, b[i], R);
      int v;
      if (t.lapEnded || depth == 1) v = eval(t, s.cur);
      else v = (t.cur == s.cur) ? search(t, R, depth - 1, -10000000, 10000000, r) : -search(t, R, depth - 1, -10000000, 10000000, r);
      if (v > best) { best = v; bm.clear(); }
      if (v == best) bm.push_back(b[i]);
    }
    return bm[rnd(r, (int)bm.size())];
  }
};

// MCTS (UCT) con simulazioni d'istinto (prende la vittoria della Luna se c'è, altrimenti a caso) fino alla fine della partita.
struct MCTSAgent : Agent {
  int iters; double C;
  struct Node { St s; std::vector<Mv> mv; std::vector<int> ch; int vis = 0; double w = 0; int parentCur = 0; size_t next = 0; };
  MCTSAgent(int it, double c = 1.0) : iters(it), C(c) { name = "mcts" + std::to_string(it); }
  int rollout(St s, const Rules& R, Rng& r) {
    int guard = 0;
    while (!s.over && guard++ < 600) {
      Mv b[160]; int n = moves(s, R, b);
      Mv pick = b[rnd(r, n)];
      for (int i = 0; i < n; i++) { St t = apply(s, b[i], R); if (winsLap(s, t)) { pick = b[i]; break; } }
      s = apply(s, pick, R); nodes++;
    }
    return s.winner;
  }
  Mv choose(const St& root, const Rules& R, Rng& r) override {
    std::vector<Node> T; T.reserve(iters + 2);
    auto add = [&](const St& s, int pc) { Node x; x.s = s; x.parentCur = pc; Mv b[160]; int n = s.over ? 0 : moves(s, R, b); x.mv.assign(b, b + n); std::shuffle(x.mv.begin(), x.mv.end(), r); T.push_back(x); return (int)T.size() - 1; };
    add(root, 1 - root.cur);
    for (int it = 0; it < iters; it++) {
      std::vector<int> path{0}; int cur = 0;
      while (!T[cur].s.over && T[cur].next >= T[cur].mv.size() && !T[cur].ch.empty()) {
        int best = -1; double bv = -1e9;
        for (int c : T[cur].ch) {
          double q = T[c].w / T[c].vis + C * std::sqrt(std::log((double)T[cur].vis) / T[c].vis);
          if (q > bv) { bv = q; best = c; }
        }
        cur = best; path.push_back(cur);
      }
      if (!T[cur].s.over && T[cur].next < T[cur].mv.size()) {
        St t = apply(T[cur].s, T[cur].mv[T[cur].next++], R);
        int c = add(t, T[cur].s.cur);
        T[cur].ch.push_back(c); cur = c; path.push_back(c);
      }
      int w = T[cur].s.over ? T[cur].s.winner : rollout(T[cur].s, R, r);
      for (int p : path) { T[p].vis++; if (w == T[p].parentCur) T[p].w += 1; }
    }
    int best = -1; int bv = -1;
    for (size_t i = 0; i < T[0].ch.size(); i++) { int c = T[0].ch[i]; if (T[c].vis > bv) { bv = T[c].vis; best = (int)i; } }
    return T[0].mv[best];
  }
};

// Perfetto (solo dove il solutore è praticabile): sceglie a caso tra le mosse vincenti; da una posizione persa gioca a caso
// (con `eps` > 0, con probabilità eps gioca una mossa a caso anche quando può vincere: modello di errore). Da una posizione persa
// non si arrende: sceglie con la ricerca alfa-beta a 4 mezze mosse (correzione dell'11/12: prima giocava a caso e regalava le rimonte).
struct PerfectAgent : Agent {
  Solver* S; double eps; ABAgent fallback{4};
  PerfectAgent(Solver* s, double e) : S(s), eps(e) { name = e > 0 ? "eps" + std::to_string(e).substr(0, 4) : "perf"; }
  Mv choose(const St& s, const Rules& R, Rng& r) override {
    Mv b[160]; int n = moves(s, R, b);
    if (eps > 0 && unif(r) < eps) return b[rnd(r, n)];
    std::vector<Mv> w;
    for (int i = 0; i < n; i++) if (S->moveWins(s, b[i])) w.push_back(b[i]);
    if (!w.empty()) return w[rnd(r, (int)w.size())];
    return fallback.choose(s, R, r);
  }
};

}  // namespace mk
