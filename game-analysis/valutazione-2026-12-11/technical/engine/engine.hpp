// Motore indipendente di MAKOKA (regole ufficiali al 11/12/2026: apertura, rotazioni a gruppi, Magie Sonno/Rabbia a gettoni,
// Volo, Balzo, Tre Lune / Scintilla). Scritto da zero a partire dalla lettura del regolamento e di src/domain/interlock/sleep.ts;
// nessuna riga del gioco è copiata. Validato contro il motore dell'app con technical/validation (vedi validate.cpp).
#pragma once
#include <cstdint>
#include <cstring>
#include <string>
#include <vector>
#include <algorithm>

namespace mk {

constexpr int INF = 99;
inline int mod6(int x) { return ((x % 6) + 6) % 6; }

// Regole (per varianti e restricted play). `deny[p]` = mosse vietate al giocatore p (bit: K_*).
enum Kind : uint8_t { ROT = 0, SLEEP = 1, RAGE = 2, VOLO = 3, BALZO = 4 };
enum Deny : uint32_t {
  D_SLEEP = 1, D_RAGE = 2, D_VOLO = 4, D_BALZO = 8,
  D_OPEN_REPEAT = 16,   // in apertura non si rigira una testa già mossa
  D_ROT_PARTIAL = 32,   // dopo l'apertura si gira solo fino al primo allineamento (mai meno)
  D_OPEN_ONESTEP = 64,  // in apertura solo 1 scatto
  D_OPEN_NOALIGN = 128, // variante 12/12: in apertura non si allinea una testa a una vicina già girata
  D_OPEN_LOCK = 1024,   // variante 12/12: in apertura una testa girata e allineata a una vicina non si gira più
  D_OPEN_MAXLINK = 512, // variante 12/12: in apertura al massimo Rules::maxLink collegamenti tra teste girate
  D_OPEN_DISTINCT = 256, // variante 12/12: ogni testa girata in una posizione diversa da tutte le altre; a 6 teste una resta al Fuoco
};
struct Rules {
  int tokens = 3;      // Magie a testa per la partita
  int refill = 1;      // +1 allo spareggio (1-1), fino a `tokens`
  int target = 2;      // 2 = Tre Lune, 1 = Scintilla
  bool volo = true, balzo = true, sleep = true, rage = true;
  bool wakeWin = true;     // completare il totem mentre una testa dorme = Luna a chi l'ha addormentata
  bool stuckLoss = true;   // dopo la Rabbia, chi resta senza mosse perde la Luna (altrimenti salta il turno)
  bool winnerStarts = false; // la Luna dopo la inizia chi ha vinto (default: chi ha perso)
  bool magicReply = false;   // permette di rispondere a una Magia con una Magia (variante)
  int maxLink = 1;           // con D_OPEN_MAXLINK
  bool closerStarts = false; // variante 12/12: chi chiude l'apertura (gira l'ultima testa davanti al Fuoco) muove ancora
  bool noMagic2 = false;     // variante 12/12: niente Magia con 2 o meno collegamenti aperti
  bool shiftAligned = false; // variante 12/12 «sciolta»: Volo e Balzo anche per un animale allineato (tutti gli altri limiti uguali)
  uint32_t deny[2] = {0, 0};
};

struct Mv {
  uint8_t k, pos, a;  // ROT: pos = testa più bassa del gruppo (in apertura: la testa), a = scatti; VOLO/BALZO: a = destinazione
  bool operator==(const Mv& m) const { return k == m.k && pos == m.pos && a == m.a; }
};

struct St {
  int8_t n = 4;
  int8_t o[6] = {0, 0, 0, 0, 0, 0};
  int8_t perm[6] = {0, 1, 2, 3, 4, 5};  // animale (indice di partenza) in ogni posizione; uccelli = n-2, n-1
  bool opening = true;
  uint8_t fx = 0;      // animali che hanno ricevuto una Magia in questa Luna
  uint8_t jumped = 0;  // animali che hanno balzato in questa Luna
  int8_t sleeper = -1, angry = -1;  // posizioni
  int8_t tok[2] = {3, 3};
  int8_t pts[2] = {0, 0};
  int8_t cur = 0;
  bool over = false;   // partita finita
  int8_t winner = -1;  // vincitore della partita
  int8_t lapWinner = -1;  // vincitore dell'ultima Luna conclusa (per le statistiche)
  bool lapEnded = false;  // l'ultima mossa ha chiuso una Luna
  uint8_t lapEndKind = 0; // 0 normale, 1 risveglio (wakeWin), 2 blocco da Rabbia
  int16_t lap = 1;
  int16_t ply = 0;
};

inline St start(int n, int starter, const Rules& R) {
  St s;
  s.n = (int8_t)n;
  for (int i = 0; i < 6; i++) { s.o[i] = 0; s.perm[i] = (int8_t)i; }
  s.tok[0] = s.tok[1] = (int8_t)R.tokens;
  s.cur = (int8_t)starter;
  return s;
}

inline bool isBird(const St& s, int p) { return s.perm[p] >= s.n - 2; }
inline bool aligned(const int8_t* o, int n, int i) {
  return (i > 0 && o[i - 1] == o[i]) || (i < n - 1 && o[i + 1] == o[i]) || (i == 0 && o[0] == 0);
}
inline bool linkClosed(const int8_t* o, int l) { return l == 0 ? o[0] == 0 : o[l] == o[l - 1]; }
// la mossa da o a o2 (stesse posizioni) chiude un legame della testa arrabbiata in `an`?
inline bool closesAngryRot(const int8_t* o, const int8_t* o2, int n, int an) {
  for (int l = an; l <= an + 1; l++)
    if (l < n && !linkClosed(o, l) && linkClosed(o2, l)) return true;
  return false;
}
// dopo uno spostamento (ids[k] = posizione di prima della testa che ora sta in k): la testa arrabbiata (che era in `an`) è ora
// allineata con un vicino (o con il Fuoco) con cui prima non lo era?
inline bool closesAngryShift(const int8_t* o, const int8_t* o2, const int8_t* ids, int n, int an) {
  int b = -1;
  for (int k = 0; k < n; k++) if (ids[k] == an) b = k;
  auto before = [&](int l) -> bool {
    if (l == 0) return ids[0] == 0 && o[0] == 0;
    int a = ids[l], c = ids[l - 1];
    return std::abs(a - c) == 1 && linkClosed(o, std::max(a, c));
  };
  for (int l = b; l <= b + 1; l++)
    if (l < n && linkClosed(o2, l) && !before(l)) return true;
  return false;
}

struct Group { int lo, hi, below, above, max; bool anchored; };

// Gruppi di teste sveglie incollate; la testa che dorme divide il totem in due tronconi (quello sopra non ha limite dal basso).
inline int groups(const St& s, Group* out) {
  int n = s.n, cnt = 0;
  int seg[2][6], len[2] = {0, 0};
  for (int i = 0; i < n; i++) {
    if (i == s.sleeper) continue;
    int w = (s.sleeper >= 0 && i > s.sleeper) ? 1 : 0;
    seg[w][len[w]++] = i;
  }
  for (int w = 0; w < 2; w++) {
    if (!len[w]) continue;
    const int* up = seg[w];
    bool fromBase = up[0] == 0;
    int a = 0;
    while (a < len[w]) {
      int b = a;
      while (b + 1 < len[w] && s.o[up[b + 1]] == s.o[up[a]]) b++;
      int first = up[a], last = up[b];
      bool anch = fromBase && a == 0 && s.o[first] == 0;
      int belowIdx = a > 0 ? up[a - 1] : (fromBase ? -1 : -2);
      int aboveIdx = b < len[w] - 1 ? up[b + 1] : -1;
      int below = belowIdx == -2 ? INF : mod6((belowIdx < 0 ? 0 : s.o[belowIdx]) - s.o[first]);
      int above = aboveIdx < 0 ? INF : mod6(s.o[aboveIdx] - s.o[last]);
      Group g{first, last, anch ? 0 : below, above, anch ? 0 : std::min(std::min(below, above), 5), anch};
      out[cnt++] = g;
      a = b + 1;
    }
  }
  return cnt;
}

inline bool magicAllowed(const St& s, const Rules& R) {
  if (s.over || s.opening || s.tok[s.cur] <= 0) return false;
  if (!R.magicReply && (s.sleeper >= 0 || s.angry >= 0)) return false;
  if (R.noMagic2) { int op = 0; for (int i = 0; i < s.n; i++) op += s.o[i] != (i ? s.o[i - 1] : 0); if (op <= 2) return false; }
  return true;
}
inline bool detachAligns(const int8_t* o, int n, int i) {
  int v = mod6(o[i] + 1);
  return (i > 0 && o[i - 1] == v) || (i < n - 1 && o[i + 1] == v) || (i == 0 && v == 0);
}

inline void shiftIds(int n, int from, int to, int8_t* ids) {
  int8_t tmp[6]; int c = 0;
  for (int k = 0; k < n; k++) if (k != from) tmp[c++] = (int8_t)k;
  // inserisci `from` in posizione `to`
  int j = 0;
  for (int k = 0; k < n; k++) ids[k] = (k == to) ? (int8_t)from : tmp[j++];
}
inline int balzoTarget(const St& s, int i, int d) {
  int j = i + d;
  while (j >= 0 && j < s.n && !isBird(s, j) && (s.jumped >> s.perm[j] & 1)) j += d;
  return (j >= 0 && j < s.n) ? j : -1;
}

// Tutte le mosse legali (in ordine stabile).
inline int moves(const St& s, const Rules& R, Mv* out) {
  int c = 0, n = s.n;
  if (s.over) return 0;
  uint32_t dn = R.deny[s.cur];
  if (s.opening) {
    for (int p = 0; p < n; p++) {
      if (p == s.sleeper) continue;
      if ((dn & D_OPEN_REPEAT) && s.o[p] != 0) continue;
      if ((dn & D_OPEN_LOCK) && s.o[p] != 0 && ((p > 0 && s.o[p - 1] == s.o[p]) || (p < n - 1 && s.o[p + 1] == s.o[p]))) continue;
      int mx = 5 - s.o[p];
      if (dn & D_OPEN_ONESTEP) mx = std::min(mx, 1);
      for (int k = 1; k <= mx; k++) {
        if (dn & D_OPEN_MAXLINK) {
          int8_t o2[6]; memcpy(o2, s.o, 6); o2[p] = (int8_t)(s.o[p] + k); int cl = 0;
          for (int j = 0; j + 1 < n; j++) cl += o2[j] != 0 && o2[j] == o2[j + 1];
          if (cl > R.maxLink) continue;
        }
        if (dn & D_OPEN_DISTINCT) {
          int v = s.o[p] + k; bool used = false;
          for (int j = 0; j < n; j++) if (j != p && s.o[j] == v) used = true;
          if (used) continue;
        }
        if (dn & D_OPEN_NOALIGN) {
          int v = s.o[p] + k;
          if ((p > 0 && s.o[p - 1] != 0 && s.o[p - 1] == v) || (p < n - 1 && s.o[p + 1] != 0 && s.o[p + 1] == v)) continue;
        }
        if (s.angry >= 0) {
          int8_t o2[6]; memcpy(o2, s.o, 6); o2[p] = (int8_t)mod6(o2[p] + k);
          if (closesAngryRot(s.o, o2, n, s.angry)) continue;
        }
        out[c++] = {ROT, (uint8_t)p, (uint8_t)k};
      }
    }
    return c;
  }
  Group g[6];
  int ng = groups(s, g);
  for (int q = 0; q < ng; q++) {
    int mx = g[q].max;
    for (int k = 1; k <= mx; k++) {
      if ((dn & D_ROT_PARTIAL) && k < mx) continue;
      if (s.angry >= 0) {
        int8_t o2[6]; memcpy(o2, s.o, 6);
        for (int j = g[q].lo; j <= g[q].hi; j++) o2[j] = (int8_t)mod6(o2[j] + k);
        if (closesAngryRot(s.o, o2, n, s.angry)) continue;
      }
      out[c++] = {ROT, (uint8_t)g[q].lo, (uint8_t)k};
    }
  }
  if (magicAllowed(s, R)) {
    if (R.sleep && !(dn & D_SLEEP))
      for (int i = 0; i < n; i++) if (!(s.fx >> s.perm[i] & 1)) out[c++] = {SLEEP, (uint8_t)i, 0};
    if (R.rage && !(dn & D_RAGE))
      for (int i = 0; i < n; i++) if (!(s.fx >> s.perm[i] & 1) && !detachAligns(s.o, n, i)) out[c++] = {RAGE, (uint8_t)i, 0};
  }
  if (R.volo && !(dn & D_VOLO)) {
    for (int i = 0; i < n; i++) {
      if (i == s.sleeper || !isBird(s, i) || (!R.shiftAligned && aligned(s.o, n, i))) continue;
      for (int j = 0; j < i; j++) {
        if (isBird(s, j)) continue;
        int8_t ids[6], o2[6];
        shiftIds(n, i, j, ids);
        bool same = true;
        for (int k = 0; k < n; k++) { o2[k] = s.o[ids[k]]; if (o2[k] != s.o[k]) same = false; }
        if (same) continue;
        if (s.angry >= 0 && closesAngryShift(s.o, o2, ids, n, s.angry)) continue;
        out[c++] = {VOLO, (uint8_t)i, (uint8_t)j};
      }
    }
  }
  if (R.balzo && !(dn & D_BALZO)) {
    for (int i = 0; i < n; i++) {
      if (i == s.sleeper || isBird(s, i) || (s.jumped >> s.perm[i] & 1) || (!R.shiftAligned && aligned(s.o, n, i))) continue;
      for (int d = -1; d <= 1; d += 2) {
        int j = balzoTarget(s, i, d);
        if (j < 0) continue;
        if (s.angry >= 0) {
          int8_t ids[6], o2[6];
          for (int k = 0; k < n; k++) ids[k] = (int8_t)(k == i ? j : k == j ? i : k);
          for (int k = 0; k < n; k++) o2[k] = s.o[ids[k]];
          if (closesAngryShift(s.o, o2, ids, n, s.angry)) continue;
        }
        out[c++] = {BALZO, (uint8_t)i, (uint8_t)j};
      }
    }
  }
  return c;
}

// Fine Luna: punti, eventuale fine partita, nuova Luna (inizia chi ha perso), ricarica allo spareggio.
inline void endLap(St& t, int w, const Rules& R) {
  t.pts[w]++;
  t.lapWinner = (int8_t)w;
  t.lapEnded = true;
  if (t.pts[w] >= R.target) { t.over = true; t.winner = (int8_t)w; t.cur = (int8_t)w; return; }
  if (R.target == 2 && t.pts[0] == 1 && t.pts[1] == 1) {
    for (int p = 0; p < 2; p++) t.tok[p] = (int8_t)std::min(R.tokens, t.tok[p] + R.refill);
  }
  for (int i = 0; i < 6; i++) { t.o[i] = 0; t.perm[i] = (int8_t)i; }
  t.opening = true; t.fx = 0; t.jumped = 0; t.sleeper = -1; t.angry = -1;
  t.cur = (int8_t)(R.winnerStarts ? w : 1 - w);
  t.lap++;
}

inline St apply(const St& s, const Mv& m, const Rules& R) {
  St t = s;
  t.lapEnded = false; t.lapEndKind = 0;
  t.ply++;
  int me = s.cur, other = 1 - me, n = s.n;
  bool done = false, wake = false, closedNow = false;
  switch (m.k) {
    case ROT: {
      if (s.opening) {
        t.o[m.pos] = (int8_t)mod6(t.o[m.pos] + m.a);
        bool all = true;
        for (int i = 0; i < n; i++) if (t.o[i] == 0) all = false;
        if (R.deny[0] & D_OPEN_DISTINCT) { int tu = 0; for (int i = 0; i < n; i++) tu += t.o[i] != 0; all = tu >= std::min(n, 5); }
        if (all) { t.opening = false; if (R.closerStarts) closedNow = true; }
      } else {
        Group g[6]; int ng = groups(s, g); int lo = m.pos, hi = m.pos;
        for (int q = 0; q < ng; q++) if (g[q].lo == m.pos) hi = g[q].hi;
        for (int j = lo; j <= hi; j++) t.o[j] = (int8_t)mod6(t.o[j] + m.a);
        done = true;
        for (int i = 0; i < n; i++) if (t.o[i] != 0) done = false;
        wake = done && s.sleeper >= 0 && R.wakeWin;
      }
      t.sleeper = -1; t.angry = -1; t.cur = (int8_t)(closedNow ? me : other);
      break;
    }
    case SLEEP:
      t.sleeper = (int8_t)m.pos; t.fx |= (uint8_t)(1 << s.perm[m.pos]); t.tok[me]--; t.cur = (int8_t)other;
      break;
    case RAGE:
      if (aligned(s.o, n, m.pos)) t.o[m.pos] = (int8_t)mod6(t.o[m.pos] + 1);
      t.angry = (int8_t)m.pos; t.fx |= (uint8_t)(1 << s.perm[m.pos]); t.tok[me]--; t.cur = (int8_t)other;
      break;
    case VOLO:
    case BALZO: {
      int8_t ids[6];
      if (m.k == VOLO) shiftIds(n, m.pos, m.a, ids);
      else for (int k = 0; k < n; k++) ids[k] = (int8_t)(k == m.pos ? m.a : k == m.a ? m.pos : k);
      for (int k = 0; k < n; k++) { t.o[k] = s.o[ids[k]]; t.perm[k] = s.perm[ids[k]]; }
      if (m.k == BALZO) t.jumped |= (uint8_t)(1 << s.perm[m.pos]);
      t.sleeper = -1; t.angry = -1; t.cur = (int8_t)other;
      break;
    }
  }
  if (done) {
    int w = wake ? other : me;
    t.lapEndKind = wake ? 1 : 0;
    endLap(t, w, R);
    return t;
  }
  // chi deve muovere non ha mosse?
  Mv buf[160];
  if (moves(t, R, buf) == 0) {
    if (t.angry >= 0 && R.stuckLoss) { t.lapEndKind = 2; endLap(t, me, R); return t; }
    t.cur = (int8_t)me; t.sleeper = -1; t.angry = -1;
    if (moves(t, R, buf) == 0) { endLap(t, me, R); return t; }
  }
  return t;
}

inline std::string mvStr(const Mv& m) {
  char b[32];
  switch (m.k) {
    case ROT: snprintf(b, sizeof b, "R%d+%d", m.pos, m.a); break;
    case SLEEP: snprintf(b, sizeof b, "S%d", m.pos); break;
    case RAGE: snprintf(b, sizeof b, "A%d", m.pos); break;
    case VOLO: snprintf(b, sizeof b, "V%d>%d", m.pos, m.a); break;
    default: snprintf(b, sizeof b, "B%d>%d", m.pos, m.a); break;
  }
  return b;
}

// Chiave compatta (60 bit) dello stato, per le tabelle del solutore.
inline uint64_t key(const St& s) {
  uint64_t k = 0;
  for (int i = 0; i < s.n; i++) k |= (uint64_t)s.o[i] << (3 * i);
  for (int i = 0; i < s.n; i++) k |= (uint64_t)s.perm[i] << (18 + 3 * i);
  k |= (uint64_t)s.fx << 36;
  k |= (uint64_t)(s.jumped & 15) << 42;
  k |= (uint64_t)(s.sleeper + 1) << 46;
  k |= (uint64_t)(s.angry + 1) << 49;
  k |= (uint64_t)s.tok[0] << 52;
  k |= (uint64_t)s.tok[1] << 54;
  k |= (uint64_t)s.pts[0] << 56;
  k |= (uint64_t)s.pts[1] << 57;
  k |= (uint64_t)s.cur << 58;
  k |= (uint64_t)s.opening << 59;
  return k;
}

}  // namespace mk
