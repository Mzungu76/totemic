// Motore indipendente della modalità «Tre giri» (Tre Lune / Scintilla) di Makoka/TOTEM.
// Ricostruito dal codice TS (src/domain/interlock/sleep.ts, model.ts). Stato dal punto di vista di chi muove.
#pragma once
#include <cstdint>
#include <cstring>
#include <vector>
#include <array>
#include <cstdlib>

namespace mk {

inline int m6(int x) { return ((x % 6) + 6) % 6; }

// bit di inventario: 0 sonno usato (chi muove), 1 rabbia, 2 paura, 3..5 lo stesso per l'avversario
enum { I_SLEEP = 1, I_RAGE = 2, I_FEAR = 4 };
// restrizioni (per giocatore) per il «restricted play»
enum { R_PASS = 1, R_ONESTEP = 2, R_NOFXOPEN = 4, R_MAXONLY = 8, R_NOFXCLASSIC = 16 };

struct S {
  int8_t n = 4;
  int8_t o[6] = {0, 0, 0, 0, 0, 0};
  int8_t op = 1;       // apertura in corso
  int8_t sl = -1;      // testa che dorme (posizione)
  int8_t an = -1;      // testa arrabbiata
  uint8_t inv = 0;     // effetti già usati
  uint8_t slm = 0;     // posizioni che hanno ricevuto un effetto in questo giro
  int8_t t0 = 1;       // prima mossa della partita
  int8_t pm = 0, po = 0; // punti (chi muove, avversario)
  int8_t target = 2;
  uint8_t rm = 0, ro = 0; // restrizioni di chi muove / dell'avversario
  int8_t who = 0;      // giocatore assoluto che muove (non entra nella chiave)
};

struct Move {
  int8_t type; // 0 rotazione, 1 sonno, 2 rabbia, 3 paura, 4 passo (solo con R_PASS)
  int8_t pos, steps, to;
  bool operator==(const Move& b) const { return type == b.type && pos == b.pos && steps == b.steps && to == b.to; }
};

// variante sperimentale: nel classico un gruppo gira al massimo di tanti scatti quante sono le sue teste
inline int g_cap = getenv("CAP") ? atoi(getenv("CAP")) : 0;
// variante: a ogni nuovo giro gli effetti tornano (RENEW = maschera a 3 bit degli effetti NON disponibili, uguale per i due)
inline int g_renew = getenv("RENEW") ? atoi(getenv("RENEW")) : -1;
inline int g_invEnv = getenv("INV") ? atoi(getenv("INV")) : 0;
inline bool allZero(const S& s) { for (int i = 0; i < s.n; i++) if (s.o[i]) return false; return true; }
inline bool linkClosed(const int8_t* o, int l) { return l == 0 ? o[0] == 0 : o[l] == o[l - 1]; }
inline bool closesAngry(const S& s, const int8_t* o2) {
  if (s.an < 0) return false;
  for (int l = s.an; l <= s.an + 1; l++) if (l < s.n && !linkClosed(s.o, l) && linkClosed(o2, l)) return true;
  return false;
}
inline bool detachAligns(const S& s, int i) {
  int v = m6(s.o[i] + 1);
  return (i > 0 && s.o[i - 1] == v) || (i < s.n - 1 && s.o[i + 1] == v) || (i == 0 && v == 0);
}
inline bool isAlignedAt(const S& s, int i) {
  return (i > 0 && s.o[i - 1] == s.o[i]) || (i < s.n - 1 && s.o[i + 1] == s.o[i]) || (i == 0 && s.o[0] == 0);
}

struct Group { int lo, hi, max; bool upper; int below; };

// gruppi svegli (come awakeGroups): il dormiente divide il totem
template <class F> inline void eachGroup(const S& s, F cb) {
  auto scan = [&](int a, int b, bool fromBase) {
    for (int lo = a; lo < b;) {
      int v = s.o[lo], hi = lo;
      while (hi + 1 < b && s.o[hi + 1] == v) hi++;
      bool anchored = fromBase && lo == 0 && v == 0;
      int below = (lo == a && !fromBase) ? 99 : m6((lo == 0 ? 0 : s.o[lo - 1]) - v);
      int above = hi < b - 1 ? m6(s.o[hi + 1] - v) : 99;
      int mx = anchored ? 0 : std::min(std::min(below, above), 5);
      cb(Group{lo, hi, mx, !fromBase, below});
      lo = hi + 1;
    }
  };
  int n = s.n;
  if (s.sl >= 0) {
    if (s.sl > 0) scan(0, s.sl, true);
    if (s.sl < n - 1) scan(s.sl + 1, n, false);
  } else scan(0, n, true);
}

inline void fearShift(const int8_t* o, int n, int from, int to, int8_t* out, int* ids) {
  int tmp[6], k = 0;
  for (int i = 0; i < n; i++) if (i != from) tmp[k++] = i;
  // inserisci from in posizione to
  int m = 0;
  for (int i = 0; i < n; i++) {
    if (i == to) ids[i] = from; else ids[i] = tmp[m++];
  }
  for (int i = 0; i < n; i++) out[i] = o[ids[i]];
}

inline void genMoves(const S& s, std::vector<Move>& out, bool withPass = true) {
  out.clear();
  int n = s.n;
  bool one = s.rm & R_ONESTEP, maxOnly = s.rm & R_MAXONLY;
  if (s.op) {
    for (int p = 0; p < n; p++) {
      if (p == s.sl) continue;
      int mx = 5 - s.o[p];
      for (int k = 1; k <= mx; k++) {
        if (one && k > 1) break;
        if (maxOnly && k != mx) continue;
        int8_t o2[6]; memcpy(o2, s.o, 6); o2[p] = s.o[p] + k;
        if (!closesAngry(s, o2)) out.push_back({0, (int8_t)p, (int8_t)k, -1});
      }
    }
  } else {
    eachGroup(s, [&](const Group& g) {
      int mx = g.max;
      if (g_cap == 1) mx = std::min(mx, g.hi - g.lo + 1);
      if (s.t0) mx = std::min(mx, 1);
      for (int k = 1; k <= mx; k++) {
        if (one && k > 1) break;
        if (maxOnly && k != mx) continue;
        int8_t o2[6]; memcpy(o2, s.o, 6);
        for (int j = g.lo; j <= g.hi; j++) o2[j] = m6(o2[j] + k);
        if (!closesAngry(s, o2)) out.push_back({0, (int8_t)g.lo, (int8_t)k, -1});
      }
    });
  }
  bool fxOk = !s.t0 && s.sl < 0 && s.an < 0 && !((s.rm & R_NOFXOPEN) && s.op) && !((s.rm & R_NOFXCLASSIC) && !s.op);
  if (fxOk) {
    if (!(s.inv & I_SLEEP))
      for (int i = 0; i < n; i++) if (!(s.slm >> i & 1)) out.push_back({1, (int8_t)i, 0, -1});
    if (!(s.inv & I_RAGE))
      for (int i = 0; i < n; i++) {
        if (s.slm >> i & 1) continue;
        if (detachAligns(s, i)) continue;
        if (s.op && isAlignedAt(s, i) && s.o[i] >= 5) continue;
        out.push_back({2, (int8_t)i, -1, -1});
      }
    if (!(s.inv & I_FEAR))
      for (int i = 0; i < n; i++) {
        if (s.slm >> i & 1) continue;
        for (int j = 0; j < n; j++) {
          if (j == i) continue;
          int8_t o2[6]; int ids[6];
          fearShift(s.o, n, i, j, o2, ids);
          bool same = true;
          for (int k = 0; k < n; k++) if (o2[k] != s.o[k]) { same = false; break; }
          if (same) continue;
          out.push_back({3, (int8_t)i, -2, (int8_t)j});
        }
      }
  }
  if (withPass && (s.rm & R_PASS)) out.push_back({4, -1, -9, -1});
}

// collegamenti aperti (0 = base-Fuoco)
inline int openLinks(const S& s) { int c = 0; for (int l = 0; l < s.n; l++) if (!linkClosed(s.o, l)) c++; return c; }
inline bool hasMoves(const S& s) {
  static thread_local std::vector<Move> v;
  genMoves(s, v, false);
  return !v.empty();
}

inline S swapPersp(const S& s) {
  S t = s;
  t.pm = s.po; t.po = s.pm;
  t.inv = (uint8_t)(((s.inv & 7) << 3) | ((s.inv >> 3) & 7));
  t.rm = s.ro; t.ro = s.rm;
  t.who = 1 - s.who;
  return t;
}

struct Out {
  S s;            // stato successivo (dal punto di vista di chi muove dopo), valido se !over
  bool over;      // partita finita
  bool prevWins;  // (se over) ha vinto chi ha appena mosso
  bool same;      // muove ancora chi ha appena mosso (salto del turno dell'avversario o nuovo giro iniziato da lui)
  int lapEnd;     // -1 nessuno; 1 giro vinto da chi ha mosso; 0 giro vinto dall'avversario
  bool skipped;   // l'avversario ha saltato il turno
};

// nuovo giro: inizia chi ha perso (`winnerStarts` per la variante)
inline Out endLap(const S& me /* prospettiva di chi ha mosso, prima del reset */, bool moverWon, bool winnerStarts = false) {
  Out r{};
  S t = me;
  if (moverWon) t.pm++; else t.po++;
  r.lapEnd = moverWon ? 1 : 0;
  if (t.pm >= t.target || t.po >= t.target) { r.over = true; r.prevWins = t.pm >= t.target; r.s = t; return r; }
  for (int i = 0; i < 6; i++) t.o[i] = 0;
  t.op = 1; t.sl = -1; t.an = -1; t.slm = 0; t.t0 = 0;
  if (g_renew >= 0) t.inv = (uint8_t)((g_renew & 7) | (g_renew & 7) << 3);
  bool moverStarts = winnerStarts ? moverWon : !moverWon;
  r.over = false;
  r.same = moverStarts;
  r.s = moverStarts ? t : swapPersp(t);
  return r;
}

inline bool g_winnerStarts = false;

inline Out apply(const S& s, const Move& m) {
  S t = s; // prospettiva di chi muove
  t.t0 = 0;
  int n = s.n;
  bool lapOver = false, moverWon = false;
  if (m.type == 4) { // passo (tempo scaduto): l'altro muove, dormiente e rabbia finiscono
    t.sl = -1; t.an = -1;
    Out r{}; r.over = false; r.same = false; r.lapEnd = -1; r.s = swapPersp(t); return r;
  } else if (m.type == 3) {
    int ids[6]; int8_t o2[6];
    fearShift(s.o, n, m.pos, m.to, o2, ids);
    memcpy(t.o, o2, 6);
    uint8_t sm = 1 << m.to;
    for (int p = 0; p < n; p++) if (s.slm >> p & 1) { for (int q = 0; q < n; q++) if (ids[q] == p) sm |= 1 << q; }
    t.slm = sm; t.inv |= I_FEAR;
  } else if (m.type == 2) {
    bool glued = isAlignedAt(s, m.pos);
    if (glued) t.o[m.pos] = m6(t.o[m.pos] + 1);
    t.an = m.pos; t.slm |= 1 << m.pos; t.inv |= I_RAGE;
  } else if (m.type == 1) {
    t.sl = m.pos; t.slm |= 1 << m.pos; t.inv |= I_SLEEP;
  } else if (s.op) {
    t.o[m.pos] = s.o[m.pos] + m.steps;
    t.sl = -1; t.an = -1;
  } else {
    Group gg{-1, -1, 0, false, 0};
    eachGroup(s, [&](const Group& g) { if (m.pos >= g.lo && m.pos <= g.hi) gg = g; });
    for (int j = gg.lo; j <= gg.hi; j++) t.o[j] = m6(t.o[j] + m.steps);
    bool done = allZero(t);
    bool wake = done && s.sl >= 0;
    t.sl = -1; t.an = -1;
    if (done) { lapOver = true; moverWon = !wake; }
  }
  // fine dell'apertura: tutte le teste hanno lasciato il Fuoco
  if (t.op) { bool any0 = false; for (int i = 0; i < n; i++) if (t.o[i] == 0) any0 = true; if (!any0) t.op = 0; }
  if (lapOver) return endLap(t, moverWon, g_winnerStarts);
  // finish: l'avversario ha mosse?
  S nx = swapPersp(t);
  if (hasMoves(nx)) { Out r{}; r.s = nx; r.over = false; r.same = false; r.lapEnd = -1; return r; }
  if (t.an >= 0) return endLap(t, true, g_winnerStarts); // rabbia: l'avversario è bloccato e perde il giro
  // salto del turno
  S ps = t; ps.sl = -1; ps.an = -1;
  if (hasMoves(ps)) { Out r{}; r.s = ps; r.over = false; r.same = true; r.lapEnd = -1; r.skipped = true; return r; }
  return endLap(t, true, g_winnerStarts);
}

inline S initial(int n, int target, uint8_t rA = 0, uint8_t rB = 0, uint8_t invInit = 0) {
  S s; s.n = n; s.target = target; s.rm = rA; s.ro = rB; s.inv = invInit; s.who = 0;
  return s;
}

// chiave compatta (senza `who`)
inline uint64_t key(const S& s) {
  uint64_t c = 0;
  for (int i = s.n - 1; i >= 0; i--) c = c * 6 + s.o[i];
  uint8_t slm = s.slm;
  if ((s.inv & 63) == 63) slm = 0;
  uint64_t k = c;                       // 16 bit
  k = k * 2 + s.op;
  k = k * 7 + (s.sl + 1);
  k = k * 7 + (s.an + 1);
  k = k * 64 + s.inv;
  k = k * 64 + slm;
  k = k * 2 + s.t0;
  k = k * 3 + s.pm;
  k = k * 3 + s.po;
  k = k * 32 + s.rm;
  k = k * 32 + s.ro;
  k = k * 8 + s.n;
  k = k * 4 + s.target;
  return k;
}

} // namespace mk
