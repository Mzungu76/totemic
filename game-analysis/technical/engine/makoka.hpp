// Motore indipendente di MAKOKA (regole «Tre Lune con le Magie», versione del repository al commit b2ab60d).
// Scritto da zero a partire dalle regole documentate e dalla lettura del codice; NON riusa codice del repository.
// Validato contro il motore TypeScript del gioco con technical/validation (dump di partite casuali).
//
// Stato: n teste (4..6), orientamenti o[i] in 0..5 (0 = verso il Fuoco), apertura (open[i] = scatti cumulati dal Fuoco),
// animale addormentato / arrabbiato (durano la sola mossa dell'avversario), maschera degli animali che hanno già ricevuto
// una Magia in questa Luna, Magie (gettoni) a testa, punti delle Lune, chi muove.
#pragma once
#include <array>
#include <cstdint>
#include <cstring>
#include <string>
#include <vector>

namespace mk {

struct Rules {
  int tokens = 3;        // Magie a testa per la partita
  int refill = 1;        // Magie aggiunte allo spareggio (1-1), fino a `tokens`
  bool sleep = true;     // Sonno disponibile
  bool rage = true;      // Rabbia disponibile
  int target = 2;        // Lune per vincere (2 = Tre Lune, 1 = Scintilla)
  bool winnerStarts = false;  // ablazione: la Luna dopo la inizia chi ha vinto (regola reale: chi ha perso)
  bool noOpening = false;     // ablazione: niente apertura (si parte da un totem casuale fornito)
  int tokens2 = -1;           // variante «komi»: Magie di chi NON inizia la partita (-1 = come `tokens`)
  bool wakeWin = true;        // ablazione: false = completare il totem mentre un animale dorme vince normalmente
  bool rageStuckLoses = true; // ablazione: false = chi resta senza mosse per la Rabbia salta il turno invece di perdere la Luna
  int cap() const { return tokens2 > tokens ? tokens2 : tokens; }
};

struct Move {
  int8_t pos = 0;
  int8_t steps = 0;  // >0 rotazione; 0 Sonno; -1 Rabbia
  bool operator==(const Move& b) const { return pos == b.pos && steps == b.steps; }
};

struct State {
  int8_t n = 4;
  int8_t o[6] = {0, 0, 0, 0, 0, 0};
  int8_t open[6] = {0, 0, 0, 0, 0, 0};
  bool opening = true;
  int8_t sleeper = -1, angry = -1;
  uint8_t slept = 0;
  int8_t tok[2] = {3, 3};
  int8_t pts[2] = {0, 0};
  int8_t cur = 0;
  bool over = false;      // partita (match) finita
  int8_t winner = -1;     // vincitore della partita
  // informazioni per le statistiche (non fanno parte dello stato di gioco)
  int8_t lapWinner = -1;  // vincitore dell'ultima Luna chiusa dall'ultima mossa (-1 = nessuna)
  int8_t lapHow = 0;      // 1 Makoka, 2 Makoka durante il Sonno (vince chi ha addormentato), 3 avversario bloccato dalla Rabbia
  bool skipped = false;   // l'ultima mossa ha fatto saltare il turno all'avversario
  int16_t lap = 1;
};

inline int mod6(int x) { return ((x % 6) + 6) % 6; }

inline State initial(const Rules& R, int n, int starter) {
  State s;
  s.n = n;
  for (int i = 0; i < 6; i++) s.o[i] = 0, s.open[i] = 0;
  s.opening = !R.noOpening;
  s.tok[0] = s.tok[1] = R.tokens;
  if (R.tokens2 >= 0) s.tok[1 - starter] = R.tokens2;
  s.cur = starter;
  return s;
}

inline bool allZero(const State& s) {
  for (int i = 0; i < s.n; i++)
    if (s.o[i]) return false;
  return true;
}

// collegamento l (0 = base-Fuoco, l>=1 = testa l-1 / testa l) chiuso?
inline bool linkClosed(const int8_t* o, int l) { return l == 0 ? o[0] == 0 : o[l] == o[l - 1]; }

struct Group {
  int lo, hi, max;
};

// Gruppi mobili (teste sveglie allineate e contigue). L'animale che dorme è un muro: divide il totem in due tratti;
// il tratto sopra non ha limiti dal basso; il gruppo sotto il muro non ha limiti dall'alto. Max 5 scatti.
inline int groups(const State& s, Group* out) {
  int k = 0;
  auto scan = [&](int a, int b, bool fromBase) {  // [a, b)
    int lo = a;
    while (lo < b) {
      int hi = lo;
      while (hi + 1 < b && s.o[hi + 1] == s.o[lo]) hi++;
      bool anchored = fromBase && lo == 0 && s.o[0] == 0;
      if (!anchored) {
        int below = (lo == a && !fromBase) ? 99 : mod6((lo == 0 ? 0 : s.o[lo - 1]) - s.o[lo]);
        int above = (hi < b - 1) ? mod6(s.o[hi + 1] - s.o[hi]) : 99;
        int mx = std::min(std::min(below, above), 5);
        if (mx > 0) out[k++] = {lo, hi, mx};
      }
      lo = hi + 1;
    }
  };
  if (s.sleeper < 0) scan(0, s.n, true);
  else {
    if (s.sleeper > 0) scan(0, s.sleeper, true);
    if (s.sleeper < s.n - 1) scan(s.sleeper + 1, s.n, false);
  }
  return k;
}

inline bool detachAligns(const State& s, int i) {
  int v = mod6(s.o[i] + 1);
  return (i > 0 && s.o[i - 1] == v) || (i < s.n - 1 && s.o[i + 1] == v) || (i == 0 && v == 0);
}
inline bool alignedAt(const State& s, int i) {
  return (i > 0 && s.o[i - 1] == s.o[i]) || (i < s.n - 1 && s.o[i + 1] == s.o[i]) || (i == 0 && s.o[0] == 0);
}

// La rotazione da o a o2 chiude un collegamento dell'animale arrabbiato?
inline bool closesAngry(const State& s, const int8_t* o2) {
  if (s.angry < 0) return false;
  for (int l = s.angry; l <= s.angry + 1; l++)
    if (l < s.n && !linkClosed(s.o, l) && linkClosed(o2, l)) return true;
  return false;
}

inline bool effectsAllowedNow(const Rules& R, const State& s) {
  return !s.over && !s.opening && s.tok[s.cur] > 0 && s.sleeper < 0 && s.angry < 0;
}

// Mosse legali di chi muove.
inline int legal(const Rules& R, const State& s, Move* out) {
  int k = 0;
  if (s.over) return 0;
  if (s.opening) {
    for (int p = 0; p < s.n; p++) {
      if (p == s.sleeper) continue;
      int mx = 5 - s.open[p];
      for (int st = 1; st <= mx; st++) {
        if (s.angry >= 0) {
          int8_t o2[6];
          memcpy(o2, s.o, 6);
          o2[p] = mod6(o2[p] + st);
          if (closesAngry(s, o2)) continue;
        }
        out[k++] = {(int8_t)p, (int8_t)st};
      }
    }
  } else {
    Group g[6];
    int ng = groups(s, g);
    for (int j = 0; j < ng; j++)
      for (int st = 1; st <= g[j].max; st++) {
        if (s.angry >= 0) {
          int8_t o2[6];
          memcpy(o2, s.o, 6);
          for (int q = g[j].lo; q <= g[j].hi; q++) o2[q] = mod6(o2[q] + st);
          if (closesAngry(s, o2)) continue;
        }
        out[k++] = {(int8_t)g[j].lo, (int8_t)st};
      }
  }
  if (effectsAllowedNow(R, s)) {
    if (R.sleep)
      for (int i = 0; i < s.n; i++)
        if (!(s.slept >> i & 1)) out[k++] = {(int8_t)i, 0};
    if (R.rage)
      for (int i = 0; i < s.n; i++)
        if (!(s.slept >> i & 1) && !detachAligns(s, i)) out[k++] = {(int8_t)i, -1};
  }
  return k;
}
constexpr int MAXMOVES = 6 * 5 + 12;

inline bool hasMoves(const Rules& R, const State& s) {
  Move tmp[MAXMOVES];
  return legal(R, s, tmp) > 0;
}

// Fine Luna: punti, spareggio, nuova Luna (la inizia chi ha perso, salvo ablazione).
inline void endLap(const Rules& R, State& s, int w, int how) {
  s.pts[w]++;
  s.lapWinner = w;
  s.lapHow = how;
  if (R.target == 2 && s.pts[0] == 1 && s.pts[1] == 1)
    for (int p = 0; p < 2; p++) s.tok[p] = std::min<int>(R.cap(), s.tok[p] + R.refill);
  if (s.pts[w] >= R.target) {
    s.over = true;
    s.winner = w;
    s.cur = w;
    return;
  }
  for (int i = 0; i < 6; i++) s.o[i] = 0, s.open[i] = 0;
  s.opening = !R.noOpening;
  s.sleeper = s.angry = -1;
  s.slept = 0;
  s.cur = R.winnerStarts ? w : 1 - w;
  s.lap++;
}

// Applica una mossa legale (non controlla la legalità: usare legal()).
inline State apply(const Rules& R, const State& s0, Move m) {
  State s = s0;
  s.lapWinner = -1;
  s.lapHow = 0;
  s.skipped = false;
  int me = s.cur, other = 1 - me;
  bool lapDone = false;
  int lapW = -1, how = 0;
  if (m.steps == 0) {  // Sonno
    s.sleeper = m.pos;
    s.slept |= 1 << m.pos;
    s.tok[me]--;
    s.cur = other;
  } else if (m.steps == -1) {  // Rabbia
    if (alignedAt(s, m.pos)) s.o[m.pos] = mod6(s.o[m.pos] + 1);
    s.angry = m.pos;
    s.slept |= 1 << m.pos;
    s.tok[me]--;
    s.cur = other;
  } else if (s.opening) {
    s.o[m.pos] = mod6(s.o[m.pos] + m.steps);
    s.open[m.pos] += m.steps;
    bool any0 = false;
    for (int i = 0; i < s.n; i++) any0 |= s.open[i] == 0;
    s.opening = any0;
    s.sleeper = s.angry = -1;
    s.cur = other;
  } else {
    Group g[6];
    int ng = groups(s, g);
    int lo = -1, hi = -1;
    for (int j = 0; j < ng; j++)
      if (g[j].lo == m.pos) lo = g[j].lo, hi = g[j].hi;
    for (int q = lo; q <= hi; q++) s.o[q] = mod6(s.o[q] + m.steps);
    bool done = allZero(s);
    bool wake = done && s.sleeper >= 0 && R.wakeWin;
    s.sleeper = s.angry = -1;
    s.cur = other;
    if (done) lapDone = true, lapW = wake ? other : me, how = wake ? 2 : 1;
  }
  if (!lapDone && !hasMoves(R, s)) {
    if (s.angry >= 0 && R.rageStuckLoses) lapDone = true, lapW = me, how = 3;  // bloccato dalla Rabbia: perde la Luna
    else {
      s.cur = me;  // salta il turno: l'animale si sveglia, muove ancora chi ha mosso
      s.sleeper = s.angry = -1;
      s.skipped = true;
      if (!hasMoves(R, s)) lapDone = true, lapW = me, how = 1;  // non dovrebbe accadere
    }
  }
  if (lapDone) endLap(R, s, lapW, how);
  return s;
}

inline std::string moveStr(Move m) {
  if (m.steps == 0) return "S" + std::to_string(m.pos);
  if (m.steps == -1) return "R" + std::to_string(m.pos);
  return std::to_string(m.pos) + "+" + std::to_string(m.steps);
}

inline std::string stateStr(const State& s) {
  std::string r;
  for (int i = 0; i < s.n; i++) r += char('0' + s.o[i]);
  r += s.opening ? " op:" : " --:";
  for (int i = 0; i < s.n; i++) r += char('0' + s.open[i]);
  r += " z" + std::to_string(s.sleeper) + " a" + std::to_string(s.angry) + " m" + std::to_string(s.slept);
  r += " t" + std::to_string(s.tok[0]) + std::to_string(s.tok[1]) + " p" + std::to_string(s.pts[0]) + std::to_string(s.pts[1]);
  r += " c" + std::to_string(s.cur) + (s.over ? " W" + std::to_string(s.winner) : "");
  return r;
}

// Generatore pseudo-casuale riproducibile (SplitMix64).
struct Rng {
  uint64_t x;
  explicit Rng(uint64_t seed) : x(seed * 0x9E3779B97F4A7C15ULL + 12345) {}
  uint64_t next() {
    uint64_t z = (x += 0x9E3779B97F4A7C15ULL);
    z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
    z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
    return z ^ (z >> 31);
  }
  int below(int k) { return (int)(next() % (uint64_t)k); }
  double unit() { return (next() >> 11) * (1.0 / 9007199254740992.0); }
};

}  // namespace mk
